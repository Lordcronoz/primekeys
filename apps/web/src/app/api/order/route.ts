import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { createOrder, getOrder, validateReferralCode } from '@/lib/backend/firestore'
import { calcServerPrice } from '@/lib/backend/pricing'
import { sendOrderConfirmation, sendNewOrderAlert } from '@/lib/backend/resend'
import { getWhatsAppAlertLink } from '@/lib/backend/whatsapp'
import { orderSchema } from '@/lib/backend/validate'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import { readJsonBody } from '@/lib/backend/requestBody'

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'order', 15, 60000)
  if (limited) return limited
  let orderId: string | null = null
  let stage = 'parse'

  try {
    stage = 'parse'
    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const body = parsed.body

    stage = 'validate'
    const { error, value } = orderSchema.validate(body, { abortEarly: false })
    if (error) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.details.map(d => d.message) },
        { status: 400 },
      )
    }

    const { name, email, phone, product, duration, total, currency, referralCode } = value

    // ── Price sanity check ─────────────────────────────────
    // The catalogue can carry admin discounts/custom prices the server
    // price table does not know about, so do not hard-reject here.
    // Flag totals far below the expected price for manual review
    // before credentials are sent. PayPal orders are hard-verified
    // in /api/paypal-confirm.
    const PRODUCT_IDS: Record<string, string> = {
      netflix: 'netflix', spotify: 'spotify', youtube: 'youtube',
      'youtube premium': 'youtube', chatgpt: 'chatgpt',
      'chatgpt plus': 'chatgpt', disney: 'disney',
      'disney+ hotstar': 'disney', canva: 'canva', 'canva pro': 'canva',
      amazon: 'amazon', 'amazon prime': 'amazon', linkedin: 'linkedin',
      'linkedin premium': 'linkedin', appletv: 'appletv', 'apple tv+': 'appletv',
    }
    const productId = PRODUCT_IDS[String(product).trim().toLowerCase()]
    let priceReviewRequired = false
    let expectedTotal: number | null = null
    if (productId) {
      expectedTotal = calcServerPrice(productId, duration, currency).expectedTotal
      if (referralCode) {
        const referral = await validateReferralCode(String(referralCode))
        if (referral.valid) expectedTotal = expectedTotal * (1 - referral.discount / 100)
      }
      priceReviewRequired = Number(total) < expectedTotal * 0.5
      if (priceReviewRequired) {
        console.warn('[order] total far below expected price, flagged for review', {
          product, duration, currency, submitted: total, expectedTotal,
        })
      }
    }

    // ── 1. Save to Firestore ────────────────────────────────
    stage = 'firestore'
    orderId = await createOrder({
      name, email, phone, product, duration, total, currency,
      referralCode: referralCode || '',
      ...(priceReviewRequired ? { priceReviewRequired, expectedTotal } : {}),
    })

    // ── 2. Notifications (non-fatal, fire-and-forget) ────────
    stage = 'notifications'
    const waLink = getWhatsAppAlertLink({ name, product, duration, total, currency, orderId })
    console.log('WA Alert:', waLink)

    Promise.allSettled([
      sendOrderConfirmation({ to: email, name, orderId, product, duration, total, currency }),
      sendNewOrderAlert({ orderId, name, email, phone, product, duration, total, currency }),
    ]).then(results => {
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          console.error(`[order/${orderId}] notification[${i}] failed:`, r.reason)
        }
      })
    })

    return NextResponse.json({ message: 'Order created', orderId, waLink }, { status: 201 })

  } catch (err: any) {
    const errMsg = err?.message || String(err)
    console.error(`[order] FAILED at stage="${stage}" orderId=${orderId}:`, errMsg, err)

    // Order was saved, don't block the customer
    if (orderId) {
      return NextResponse.json({ message: 'Order created', orderId }, { status: 201 })
    }

    // Surface a readable reason (not the raw stack) to help diagnose
    const reason = stage === 'parse'
      ? 'Could not read request body'
      : 'Could not create order. Please try again or contact support on WhatsApp.'

    return NextResponse.json({ message: reason }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const limited = rateLimit(req, 'order-get', 60, 60000)
  if (limited) return limited
  // requireAuth verifies the token (including revocation) and only
  // grants a team role when the email is verified.
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  try {
    const { searchParams } = new URL(req.url)
    const order = await getOrder(searchParams.get('id') || '')
    if (!order) return NextResponse.json({ message: 'Order not found' }, { status: 404 })
    // Only the customer who placed the order (same email) or verified
    // team members may read it.
    const isTeam = requireTeam(authResult.ctx) === null
    const allowed = isTeam
      || (!!authResult.ctx.email && !!order.email
        && authResult.ctx.email.toLowerCase() === String(order.email).toLowerCase())
    if (!allowed) return NextResponse.json({ message: 'Order not found' }, { status: 404 })
    return NextResponse.json(order)
  } catch (err) {
    console.error('[order] GET failed:', err)
    return NextResponse.json({ message: 'Could not fetch order' }, { status: 500 })
  }
}
