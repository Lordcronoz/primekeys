import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { sendOrderConfirmation, sendNewOrderAlert } from '@/lib/backend/resend'
import { getWhatsAppAlertLink } from '@/lib/backend/whatsapp'
import { getOrder } from '@/lib/backend/firestore'

/**
 * Lightweight notification route — called AFTER the order is already saved
 * to Firestore via the client SDK. Just sends emails + logs WA link.
 * Never fails the customer-facing flow.
 */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'order-notify', 10, 60000)
  if (limited) return limited
  try {
    const body = await req.json()
    const { orderId, name, email, phone, product, duration, total, currency } = body

    if (!orderId || !name || !email || !product) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 })
    }

    // Only notify for a real order, to the email on that order. Without
    // this, anyone could use this route to spam arbitrary inboxes with
    // PrimeKeys-branded mail.
    const order = await getOrder(String(orderId))
    if (!order || String(order.email || '').toLowerCase() !== String(email).toLowerCase()) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 })
    }

    const waLink = getWhatsAppAlertLink({ name, product, duration, total, currency, orderId })
    console.log(`[notify] Order ${orderId} | WA: ${waLink}`)

    // Fire emails asynchronously — don't block response
    Promise.allSettled([
      sendOrderConfirmation({ to: email, name, orderId, product, duration, total, currency }),
      sendNewOrderAlert({ orderId, name, email, phone: phone || '', product, duration, total, currency }),
    ]).then(results => {
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          console.error(`[notify] email[${i}] failed for ${orderId}:`, r.reason)
        }
      })
    })

    return NextResponse.json({ message: 'Notified', waLink }, { status: 200 })
  } catch (err) {
    console.error('[order-notify] error:', err)
    return NextResponse.json({ message: 'Notify failed' }, { status: 500 })
  }
}
