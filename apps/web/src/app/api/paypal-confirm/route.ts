import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { createOrder, getConfig, getOrder, getOrderByPaypalId, updateOrder } from '@/lib/backend/firestore'
import { sendOrderConfirmation, sendNewOrderAlert } from '@/lib/backend/resend'
import { getWhatsAppAlertLink } from '@/lib/backend/whatsapp'
import { verifyPrice, calcServerPrice, calcCataloguePrice } from '@/lib/backend/pricing'
import { paypalConfirmSchema, paypalCartConfirmSchema } from '@/lib/backend/validate'

async function getPayPalAccessToken(): Promise<string> {
  const clientId     = process.env.PAYPAL_CLIENT_ID!
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET!
  const base         = process.env.PAYPAL_BASE_URL || 'https://api-m.paypal.com'
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method:  'POST',
    headers: {
      'Content-Type':  'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
    },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) throw new Error(`PayPal auth failed: ${res.status}`)
  const data = await res.json() as { access_token: string }
  return data.access_token
}

async function verifyPayPalCapture(orderId: string, token: string) {
  const base = process.env.PAYPAL_BASE_URL || 'https://api-m.paypal.com'
  const res = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`PayPal order lookup failed: ${res.status}`)
  const data = await res.json() as {
    status: string
    purchase_units: Array<{ payments?: { captures?: Array<{ amount: { value: string; currency_code: string } }> } }>
  }
  const capture  = data.purchase_units?.[0]?.payments?.captures?.[0]
  const amount   = capture?.amount?.value   || '0'
  const currency = capture?.amount?.currency_code || 'USD'
  return { status: data.status, amount, currency }
}

type VerifiedCapture = { status: string; amount: string; currency: string }

/**
 * Verify a capture with PayPal. Returns an error response when the payment
 * cannot be accepted. UNVERIFIED only occurs outside production when
 * PayPal credentials are absent, matching the previous single-order flow.
 */
async function verifyCapture(
  paypalOrderId: string,
  currency: string,
): Promise<{ verified: VerifiedCapture } | { error: NextResponse }> {
  let verified: VerifiedCapture = { status: 'UNVERIFIED', amount: '0', currency: currency || 'USD' }
  try {
    const token = await getPayPalAccessToken()
    verified    = await verifyPayPalCapture(paypalOrderId, token)
  } catch (verifyErr) {
    console.error('PayPal verification error:', verifyErr)
    if (process.env.NODE_ENV === 'production') {
      return { error: NextResponse.json({ message: 'Could not verify payment with PayPal' }, { status: 500 }) }
    }
  }

  if (verified.status !== 'COMPLETED' && verified.status !== 'UNVERIFIED') {
    console.warn('PayPal capture not completed:', verified.status, paypalOrderId)
    return { error: NextResponse.json({ message: `Payment not completed (status: ${verified.status})` }, { status: 402 }) }
  }
  return { verified }
}

function amountMatches(captured: number, capturedCurrency: string, expectedTotal: number, currency: string) {
  return capturedCurrency === currency
    && expectedTotal > 0
    && Math.abs(captured - expectedTotal) / expectedTotal <= 0.02
}

/**
 * Cart checkout: the orders already exist as pending (created at cart
 * step 1) and one PayPal capture covers all of them. Previously the cart
 * client marked those orders paid by writing to Firestore directly, with
 * no server verification of the capture at all. Here the capture, the
 * amount and the server catalogue price of every order are verified
 * before any order is marked paid, and the status write happens
 * server-side via the Admin SDK.
 */
async function confirmCartOrders(body: any) {
  const { error } = paypalCartConfirmSchema.validate(body, { abortEarly: false })
  if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })

  const { paypalOrderId, orderIds, email, total, currency } = body as {
    paypalOrderId: string; orderIds: string[]; email: string; total: number; currency: string
  }

  const orders = await Promise.all(orderIds.map(id => getOrder(id)))
  if (orders.some(o => !o)) {
    return NextResponse.json({ message: 'Order not found' }, { status: 404 })
  }
  const found = orders as NonNullable<(typeof orders)[number]>[]

  // Every order must belong to this checkout: same customer email and
  // currency, still pending (or already confirmed by this same capture,
  // which makes a retry after a partial failure safe).
  for (const order of found) {
    const alreadyConfirmed = order.status === 'utr_submitted' && order.paypalOrderId === paypalOrderId
    if (order.status !== 'pending' && !alreadyConfirmed) {
      return NextResponse.json({ message: 'Order is not awaiting payment' }, { status: 409 })
    }
    if (String(order.email || '').toLowerCase() !== email.toLowerCase() || order.currency !== currency) {
      return NextResponse.json({ message: 'Order does not match this checkout' }, { status: 409 })
    }
  }
  if (found.every(o => o.status === 'utr_submitted' && o.paypalOrderId === paypalOrderId)) {
    return NextResponse.json({ message: 'Order already confirmed', orderId: orderIds[0], orderIds }, { status: 200 })
  }

  // Replay protection: one PayPal capture pays for one checkout only.
  const existing = await getOrderByPaypalId(paypalOrderId)
  if (existing && !orderIds.includes(existing.id)) {
    return NextResponse.json({ message: 'This PayPal payment has already been used for another order' }, { status: 409 })
  }

  // Expected total from server catalogue pricing (including admin
  // discounts/custom prices), not from totals the client wrote.
  const catalogue = await getConfig()
  let expectedTotal = 0
  for (const order of found) {
    const priced = calcCataloguePrice(String(order.product), Number(order.duration), currency, catalogue)
    if (!priced) {
      console.warn('Cart PayPal order cannot be priced server-side:', { orderId: order.id, product: order.product, duration: order.duration, currency })
      return NextResponse.json({ message: 'Could not verify the price for this order. Please contact support on WhatsApp.' }, { status: 400 })
    }
    expectedTotal += priced.expectedTotal
  }
  expectedTotal = parseFloat(expectedTotal.toFixed(2))

  const ordersTotal = found.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
  if (!amountMatches(ordersTotal, currency, expectedTotal, currency)
    || !amountMatches(Number(total), currency, expectedTotal, currency)) {
    console.warn('Price mismatch on cart PayPal order:', { orderIds, currency, submitted: total, ordersTotal, expected: expectedTotal })
    return NextResponse.json({ message: 'Price mismatch, please refresh and try again', expectedTotal, currency }, { status: 400 })
  }

  const result = await verifyCapture(paypalOrderId, currency)
  if ('error' in result) return result.error
  const { verified } = result

  if (verified.status === 'COMPLETED') {
    const captured = parseFloat(verified.amount)
    if (!amountMatches(captured, verified.currency, expectedTotal, currency)) {
      console.warn('Cart PayPal captured amount mismatch:', { paypalOrderId, captured, capturedCurrency: verified.currency, expectedTotal, currency })
      return NextResponse.json({ message: 'Payment amount does not match order total' }, { status: 402 })
    }
  }

  await Promise.all(found.map(order => updateOrder(order.id, {
    status: 'utr_submitted',
    paymentMethod: 'paypal',
    paypalOrderId,
  })))

  console.log('Cart PayPal orders confirmed:', orderIds.join(', '))
  return NextResponse.json({ message: 'Order confirmed', orderId: orderIds[0], orderIds }, { status: 201 })
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'paypal-confirm', 15, 60000)
  if (limited) return limited
  try {
    const body = await req.json()

    // Cart checkout sends the pending order ids it created at step 1.
    if (Array.isArray(body?.orderIds) && body.orderIds.length > 0) {
      return await confirmCartOrders(body)
    }

    const { error } = paypalConfirmSchema.validate(body, { abortEarly: false })
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })

    const { paypalOrderId, name, email, phone, product, duration, total, currency } = body
    const durationNum = Number(duration)

    if (!verifyPrice(product, durationNum, currency, Number(total))) {
      const { expectedTotal } = calcServerPrice(product, durationNum, currency)
      console.warn('Price mismatch on PayPal order:', { product, duration: durationNum, currency, submitted: total, expected: expectedTotal })
      return NextResponse.json({ message: 'Price mismatch, please refresh and try again', expectedTotal, currency }, { status: 400 })
    }

    const result = await verifyCapture(paypalOrderId, currency)
    if ('error' in result) return result.error
    const { verified } = result

    // The amount actually captured must match the expected price, not
    // just the total the client claims. (UNVERIFIED only occurs outside
    // production when PayPal credentials are absent.)
    if (verified.status === 'COMPLETED') {
      const { expectedTotal } = calcServerPrice(product, durationNum, currency)
      const captured = parseFloat(verified.amount)
      const amountOk = amountMatches(captured, verified.currency, expectedTotal, currency)
      if (!amountOk) {
        console.warn('PayPal captured amount mismatch:', { paypalOrderId, captured, capturedCurrency: verified.currency, expectedTotal, currency })
        return NextResponse.json({ message: 'Payment amount does not match order total' }, { status: 402 })
      }
      // Replay protection: one PayPal capture = one order.
      const existing = await getOrderByPaypalId(paypalOrderId)
      if (existing) {
        return NextResponse.json({ message: 'Order already confirmed', orderId: existing.id }, { status: 200 })
      }
    }

    const orderId = await createOrder({
      name, email, phone: phone || '', product,
      duration: durationNum, total: Number(total), currency,
      paypalOrderId, paymentMethod: 'paypal', status: 'utr_submitted',
    })

    await Promise.allSettled([
      sendOrderConfirmation({ to: email, name, orderId, product, duration: durationNum, total: Number(total), currency, paymentMethod: 'paypal', paypalOrderId }),
      sendNewOrderAlert({ orderId, name, email, phone: phone || 'N/A', product, duration: durationNum, total: Number(total), currency, paymentMethod: 'paypal' }),
    ])
    const waLink = getWhatsAppAlertLink({ name, product, duration: durationNum, total: Number(total), currency, orderId })
    console.log('PayPal order confirmed:', orderId, '| WA:', waLink)
    return NextResponse.json({ message: 'Order confirmed', orderId, waLink }, { status: 201 })
  } catch (err) {
    console.error('paypal-confirm error:', err)
    return NextResponse.json({ message: 'Failed to confirm PayPal order' }, { status: 500 })
  }
}
