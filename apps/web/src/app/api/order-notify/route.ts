import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { sendOrderConfirmation, sendNewOrderAlert } from '@/lib/backend/resend'
import { getWhatsAppAlertLink } from '@/lib/backend/whatsapp'
import { getOrder, claimOrderNotification } from '@/lib/backend/firestore'
import { readJsonBody } from '@/lib/backend/requestBody'

/**
 * Lightweight notification route, called AFTER the order is already saved
 * to Firestore via the client SDK. The client only supplies the order ID
 * and checkout email; all email content comes from the stored order and
 * the order is stamped notifiedAt exactly once, so repeat calls cannot
 * resend. Never fails the customer-facing flow.
 */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'order-notify', 10, 60000)
  if (limited) return limited
  try {
    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const { orderId, email } = parsed.body || {}

    if (typeof orderId !== 'string' || !orderId || orderId.length > 128
      || typeof email !== 'string' || !email || email.length > 254) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 })
    }

    const perEmail = rateLimit(req, 'order-notify-email', 10, 60 * 60000, email.toLowerCase())
    if (perEmail) return perEmail

    // Only notify for a real order, to the email on that order. Without
    // this, anyone could use this route to spam arbitrary inboxes with
    // PrimeKeys-branded mail.
    const order = await getOrder(orderId)
    if (!order || String(order.email || '').toLowerCase() !== email.toLowerCase()) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 })
    }

    if (!(await claimOrderNotification(order.id, 'notifiedAt'))) {
      return NextResponse.json({ message: 'Already notified' }, { status: 200 })
    }

    const { name, phone, product, duration, total, currency } = order
    const waLink = getWhatsAppAlertLink({ name, product, duration, total, currency, orderId: order.id })
    console.log(`[notify] Order ${order.id} | WA: ${waLink}`)

    const results = await Promise.allSettled([
      sendOrderConfirmation({ to: order.email, name, orderId: order.id, product, duration, total, currency }),
      sendNewOrderAlert({ orderId: order.id, name, email: order.email, phone: phone || '', product, duration, total, currency }),
    ])
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        console.error(`[notify] email[${i}] failed for ${order.id}:`, r.reason)
      }
    })

    return NextResponse.json({ message: 'Notified', waLink }, { status: 200 })
  } catch (err) {
    console.error('[order-notify] error:', err)
    return NextResponse.json({ message: 'Notify failed' }, { status: 500 })
  }
}
