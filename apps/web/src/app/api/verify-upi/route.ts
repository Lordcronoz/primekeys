import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { getOrder, updateOrder, utrExists } from '@/lib/backend/firestore'
import { getPaymentConfirmedLink } from '@/lib/backend/whatsapp'
import { upiSchema } from '@/lib/backend/validate'
import { sendPaymentSubmitted } from '@/lib/backend/resend'
import { readJsonBody } from '@/lib/backend/requestBody'

const MAX_ATTEMPTS = 5
// One generic failure for every rejection reason, so this route cannot
// be used to probe whether an order, email or UTR exists.
function genericFailure() {
  return NextResponse.json(
    { message: 'Could not submit UTR. Please check your details and try again.' },
    { status: 400 },
  )
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'verify-upi', 10, 60000)
  if (limited) return limited
  try {
    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const { error, value } = upiSchema.validate(parsed.body, { abortEarly: false })
    if (error) return genericFailure()

    const { orderId, email, utrNumber } = value

    const order = await getOrder(orderId)
    if (!order || String(order.email || '').toLowerCase() !== email.toLowerCase()) {
      return genericFailure()
    }

    const attempts = Number(order.upiAttempts) || 0
    if (attempts >= MAX_ATTEMPTS) return genericFailure()
    // Count every attempt against the cap before checking the UTR.
    await updateOrder(orderId, { upiAttempts: attempts + 1 })

    if (order.status !== 'pending') return genericFailure()
    if (await utrExists(utrNumber)) return genericFailure()

    await updateOrder(orderId, {
      utrNumber,
      status: 'utr_submitted',
      // Stamp the first submission only; retries keep the original time.
      ...(order.utrSubmittedAt
        ? {}
        : { utrSubmittedAt: new Date().toISOString() }),
    })
    if (order.email) {
      sendPaymentSubmitted({
        to: order.email, name: order.name, product: order.product, orderId,
      }).catch(err => console.error('[verify-upi] email failed:', err))
    }
    const waLink = getPaymentConfirmedLink({ phone: order.phone, name: order.name, product: order.product, orderId })
    console.log('Payment WA link:', waLink)
    void waLink
    return NextResponse.json({ message: 'UTR submitted successfully. Verifying payment.' })
  } catch (err) {
    console.error('verifyUPI error:', err)
    return NextResponse.json({ message: 'Failed to submit UTR' }, { status: 500 })
  }
}
