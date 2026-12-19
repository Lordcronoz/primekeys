import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { sendCartOrderConfirmation, sendCartAdminAlert } from '@/lib/backend/resend'

/**
 * Sends a combined thank-you email to the customer (all order IDs in one)
 * and a cart order alert to the admin. Called fire-and-forget from the client
 * after all orders are saved to Firestore.
 */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'cart-notify', 10, 60000)
  if (limited) return limited
  try {
    const body = await req.json()
    const { name, email, phone, currency, paymentMethod, items } = body

    if (!email || !name || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 })
    }
    // Bound payload size/shape — this route sends email, so it is a spam
    // vector if left unbounded. Rate limiting above is the first layer.
    const emailOk = typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254
    if (!emailOk || String(name).length > 100 || items.length > 20) {
      return NextResponse.json({ message: 'Invalid fields' }, { status: 400 })
    }

    // Fire both in parallel — non-blocking from the client's perspective
    Promise.allSettled([
      sendCartOrderConfirmation({ to: email, name, currency, paymentMethod: paymentMethod || 'manual', items }),
      sendCartAdminAlert({ name, email, phone: phone || '', currency, paymentMethod: paymentMethod || 'manual', items }),
    ]).then(results => {
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          console.error(`[cart-notify] email[${i}] failed:`, r.reason)
        }
      })
    })

    return NextResponse.json({ message: 'Notifications queued' }, { status: 200 })
  } catch (err) {
    console.error('[cart-notify] error:', err)
    return NextResponse.json({ message: 'Notify failed' }, { status: 500 })
  }
}
