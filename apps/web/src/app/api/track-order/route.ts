import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'
import { getOrder } from '@/lib/backend/firestore'

/**
 * Public order tracking. The order ID plus the email used at checkout
 * act as the credential, checked server-side with the Admin SDK.
 * Only sanitized status fields are returned: never credentials, name,
 * phone, email, or the UTR. Every mismatch gets the same generic
 * response so the route cannot probe whether an order exists.
 */

const KNOWN_STATUSES = new Set([
  'pending', 'utr_submitted', 'activated', 'rejected', 'cancelled', 'refunded',
])

function genericFailure() {
  return NextResponse.json(
    { message: 'We could not find an order with those details. Check the order ID and email from your confirmation email, then try again.' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
  )
}

function toIso(value: unknown): string | null {
  if (!value) return null
  let date: Date | null = null
  if (value instanceof Date) date = value
  else if (typeof value === 'object') {
    const v = value as { toDate?: () => Date; seconds?: number; _seconds?: number }
    if (typeof v.toDate === 'function') date = v.toDate()
    else if (typeof (v.seconds ?? v._seconds) === 'number') {
      date = new Date((v.seconds ?? v._seconds)! * 1000)
    }
  } else if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value)
  }
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'track-order', 10, 60_000)
  if (limited) return limited
  try {
    const parsed = await readJsonBody(req, 4 * 1024)
    if (parsed.error) return genericFailure()
    const orderId = typeof parsed.body?.orderId === 'string' ? parsed.body.orderId.trim() : ''
    const email = typeof parsed.body?.email === 'string' ? parsed.body.email.trim().toLowerCase() : ''
    if (
      orderId.length < 8 || orderId.length > 64 || /[\s/]/.test(orderId) ||
      email.length < 3 || email.length > 254 || !email.includes('@')
    ) {
      return genericFailure()
    }

    const order = await getOrder(orderId)
    if (!order || String(order.email || '').trim().toLowerCase() !== email) {
      return genericFailure()
    }

    const rawStatus = String(order.status || '').toLowerCase()
    const status = rawStatus === 'canceled' ? 'cancelled'
      : KNOWN_STATUSES.has(rawStatus) ? rawStatus
      : 'unknown'

    return NextResponse.json(
      {
        order: {
          id: order.id,
          product: String(order.product || ''),
          duration: typeof order.duration === 'number' ? order.duration : undefined,
          total: typeof order.total === 'number' ? order.total : undefined,
          currency: typeof order.currency === 'string' ? order.currency : undefined,
          paymentMethod: ['paypal', 'upi', 'wise'].includes(String(order.paymentMethod))
            ? String(order.paymentMethod)
            : undefined,
          status,
          createdAt: toIso(order.createdAt),
          utrSubmittedAt: toIso(order.utrSubmittedAt),
          activatedAt: toIso(order.activatedAt),
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (err) {
    console.error('trackOrder error:', err)
    return NextResponse.json(
      { message: 'Order tracking is unavailable right now. Please try again in a few minutes.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
