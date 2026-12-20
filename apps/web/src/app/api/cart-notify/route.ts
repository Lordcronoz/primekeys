import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { sendCartOrderConfirmation, sendCartAdminAlert } from '@/lib/backend/resend'
import { getOrder, claimOrderNotification } from '@/lib/backend/firestore'
import { readJsonBody } from '@/lib/backend/requestBody'

const PRODUCT_NAMES: Record<string, string> = {
  netflix: 'Netflix', spotify: 'Spotify', chatgpt: 'ChatGPT Plus',
  youtube: 'YouTube Premium', disney: 'Disney+', canva: 'Canva Pro',
  amazon: 'Amazon Prime', linkedin: 'LinkedIn Premium', appletv: 'Apple TV+',
}

/**
 * Sends a combined thank-you email to the customer (all order IDs in one)
 * and a cart order alert to the admin. The client only supplies order IDs
 * and the checkout email: every order is loaded server-side, its email
 * must match, and the email content is built from the stored orders, so
 * this route cannot be used as a spam relay with invented content.
 * Each order is stamped cartNotifiedAt exactly once.
 */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'cart-notify', 10, 60000)
  if (limited) return limited
  try {
    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const { email, orderIds } = parsed.body || {}

    const emailOk = typeof email === 'string' && email.length <= 254
      && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    const idsOk = Array.isArray(orderIds) && orderIds.length >= 1 && orderIds.length <= 20
      && orderIds.every(id => typeof id === 'string' && id.length >= 1 && id.length <= 128)
      && new Set(orderIds).size === orderIds.length
    if (!emailOk || !idsOk) {
      return NextResponse.json({ message: 'Invalid fields' }, { status: 400 })
    }

    const perEmail = rateLimit(req, 'cart-notify-email', 5, 60 * 60000, email.toLowerCase())
    if (perEmail) return perEmail

    const orders = await Promise.all(orderIds.map(id => getOrder(id)))
    const allMatch = orders.every(o => o
      && String(o.email || '').toLowerCase() === email.toLowerCase())
    if (!allMatch) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 })
    }
    const stored = orders as NonNullable<(typeof orders)[number]>[]
    const currency = stored[0].currency
    if (stored.some(o => o.currency !== currency)) {
      return NextResponse.json({ message: 'Invalid fields' }, { status: 400 })
    }

    // Claim each order once; only newly claimed orders go in the email,
    // so a repeat call sends nothing.
    const claimed = []
    for (const order of stored) {
      if (await claimOrderNotification(order.id, 'cartNotifiedAt')) claimed.push(order)
    }
    if (claimed.length === 0) {
      return NextResponse.json({ message: 'Already notified' }, { status: 200 })
    }

    const first = claimed[0]
    const paymentMethod = claimed.every(o => o.paymentMethod === 'paypal')
      ? 'paypal'
      : currency === 'INR' ? 'upi' : 'wise'
    const items = claimed.map(o => ({
      orderId:  o.id,
      product:  PRODUCT_NAMES[String(o.product).trim().toLowerCase()] || String(o.product),
      duration: Number(o.duration) || 1,
      total:    Number(o.total) || 0,
    }))

    const results = await Promise.allSettled([
      sendCartOrderConfirmation({ to: first.email, name: first.name, currency, paymentMethod, items }),
      sendCartAdminAlert({ name: first.name, email: first.email, phone: first.phone || '', currency, paymentMethod, items }),
    ])
    results.forEach((r, i) => {
      if (r.status === 'rejected') console.error(`[cart-notify] email[${i}] failed:`, r.reason)
    })

    return NextResponse.json({ message: 'Notifications queued' }, { status: 200 })
  } catch (err) {
    console.error('[cart-notify] error:', err)
    return NextResponse.json({ message: 'Notify failed' }, { status: 500 })
  }
}
