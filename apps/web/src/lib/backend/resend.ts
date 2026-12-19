import { Resend } from 'resend'
import { escapeHtml } from './emailTemplates'
import {
  signInAlertEmail,
  paymentSubmittedEmail,
  renewalReminderEmail,
  ticketReceivedEmail,
} from './emailTemplates'


let _resend: Resend | null = null

function getResend() {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY not configured')
    _resend = new Resend(process.env.RESEND_API_KEY)
  }
  return _resend
}

const FROM        = 'PRIMEKEYS <noreply@primekeys.in>'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@primekeys.app'

function invoiceDate() {
  return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
}

function invoiceNumber(orderId: string) {
  return `INV-${escapeHtml(orderId.slice(-8).toUpperCase())}`
}

export async function sendOrderConfirmation(data: {
  to: string; name: string; orderId: string; product: string; duration: number
  total: number; currency: string; paymentMethod?: string; paypalOrderId?: string
}) {
  const isINR    = data.currency === 'INR'
  const isPayPal = data.paymentMethod === 'paypal'

  const paymentSection = isPayPal
    ? `<div style="background:#0a0a0a;border:1px solid rgba(38,194,129,0.25);border-radius:12px;padding:20px;margin-bottom:20px"><p style="font-size:13px;font-weight:700;color:#26C281;margin:0 0 10px">Payment Received via PayPal</p><p style="font-size:13px;color:#aaa;margin:0 0 6px">Amount: <strong style="color:#D4AF37">${escapeHtml(data.currency)} ${escapeHtml(data.total)}</strong></p>${data.paypalOrderId ? `<p style="font-size:11px;color:#555;margin:0">PayPal ID: <span style="font-family:monospace;color:#888">${escapeHtml(data.paypalOrderId)}</span></p>` : ''}</div><p style="font-size:12px;color:#555;margin:0 0 20px">Your credentials will be delivered to your WhatsApp within 5 minutes.</p><a href="https://wa.me/918111956481" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px;margin-bottom:8px">WhatsApp Support</a>`
    : isINR
    ? `<div style="background:#0a0a0a;border:1px solid rgba(212,175,55,0.25);border-radius:12px;padding:20px;margin-bottom:20px"><p style="font-size:13px;font-weight:700;color:#D4AF37;margin:0 0 12px">Pay via UPI</p><p style="font-size:13px;color:#aaa;margin:0 0 6px">Amount: <strong style="color:#fff;font-family:monospace">paytm.slfsmng@pty</strong></p><p style="font-size:13px;color:#aaa;margin:0 0 14px">Amount: <strong style="color:#D4AF37">&#8377;${escapeHtml(data.total)}</strong></p><p style="font-size:12px;color:#666;margin:0">After paying, send your UTR to our WhatsApp for instant verification.</p></div><a href="https://wa.me/918111956481" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px;margin-bottom:8px">Send UTR on WhatsApp</a>`
    : `<div style="background:#0a0a0a;border:1px solid rgba(212,175,55,0.25);border-radius:12px;padding:20px;margin-bottom:20px"><p style="font-size:13px;font-weight:700;color:#D4AF37;margin:0 0 12px">Pay via Wise (International)</p><p style="font-size:13px;color:#aaa;margin:0 0 6px">Amount: <strong style="color:#D4AF37">${escapeHtml(data.currency)} ${escapeHtml(data.total)}</strong></p><p style="font-size:12px;color:#666;margin:0 0 14px">Click Pay on Wise below and complete the transfer.</p><a href="https://wise.com/pay/business/aaronjoythomas?utm_source=invoice" style="display:inline-block;background:#D4AF37;color:#000;font-weight:700;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:13px">Pay on Wise</a></div><p style="font-size:12px;color:#555;margin:0 0 20px">After paying, send a screenshot to our WhatsApp.</p><a href="https://wa.me/918111956481" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px;margin-bottom:8px">WhatsApp Confirmation</a>`

  await getResend().emails.send({
    from: FROM, to: data.to,
    subject: `Invoice #${escapeHtml(invoiceNumber(data.orderId))} \u2014 ${escapeHtml(data.product)} | PRIMEKEYS`,
    html: `<div style="font-family:Inter,sans-serif;background:#050505;color:#f0f0f0;padding:0;max-width:560px;margin:0 auto"><div style="background:linear-gradient(135deg,#0d0d0d,#111);padding:32px 40px 28px;border-bottom:1px solid rgba(212,175,55,0.2)"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><span style="font-size:24px;font-weight:800;color:#D4AF37">PRIME</span><span style="font-size:24px;font-weight:800;color:#fff">KEYS</span><p style="font-size:11px;color:#555;margin:4px 0 0;letter-spacing:0.08em;text-transform:uppercase">Premium Subscriptions</p></div><div style="text-align:right"><p style="font-size:13px;font-weight:700;color:#D4AF37;margin:0">${escapeHtml(invoiceNumber(data.orderId))}</p><p style="font-size:11px;color:#555;margin:3px 0 0">INVOICE</p></div></div></div><div style="padding:32px 40px"><div style="display:flex;justify-content:space-between;margin-bottom:28px"><div><p style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;margin:0 0 6px">Bill To</p><p style="font-size:14px;font-weight:600;color:#f5f5f7;margin:0">${escapeHtml(data.name)}</p><p style="font-size:12px;color:#666;margin:3px 0 0">${escapeHtml(data.to)}</p></div><div style="text-align:right"><p style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;margin:0 0 6px">Date</p><p style="font-size:13px;color:#a1a1a6;margin:0">${invoiceDate()}</p><p style="font-size:10px;color:#555;margin:3px 0 0">Due on receipt</p></div></div><table style="width:100%;border-collapse:collapse;margin-bottom:20px"><thead><tr style="border-bottom:1px solid rgba(255,255,255,0.06)"><th style="text-align:left;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;padding-bottom:10px;font-weight:600">Description</th><th style="text-align:center;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;padding-bottom:10px;font-weight:600">Duration</th><th style="text-align:right;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;padding-bottom:10px;font-weight:600">Amount</th></tr></thead><tbody><tr><td style="padding:14px 0;border-bottom:1px solid rgba(255,255,255,0.04)"><p style="font-size:14px;font-weight:600;color:#f5f5f7;margin:0">${escapeHtml(data.product)}</p><p style="font-size:11px;color:#666;margin:3px 0 0">Shared Premium Subscription</p></td><td style="padding:14px 0;text-align:center;border-bottom:1px solid rgba(255,255,255,0.04)"><span style="font-size:13px;color:#a1a1a6">${escapeHtml(data.duration)} month${data.duration > 1 ? 's' : ''}</span></td><td style="padding:14px 0;text-align:right;border-bottom:1px solid rgba(255,255,255,0.04)"><span style="font-size:14px;font-weight:700;color:#f5f5f7">${escapeHtml(data.currency)} ${escapeHtml(data.total)}</span></td></tr><tr><td style="padding:8px 0" colspan="2"><span style="font-size:12px;color:#666">Delivery (Digital)</span></td><td style="padding:8px 0;text-align:right"><span style="font-size:12px;color:#2dcc6e;font-weight:600">Free</span></td></tr></tbody></table><div style="background:rgba(212,175,55,0.05);border:1px solid rgba(212,175,55,0.2);border-radius:12px;padding:16px 20px;margin-bottom:28px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:14px;color:#a1a1a6;font-weight:600">Total Due</span><span style="font-size:22px;font-weight:800;color:#D4AF37;letter-spacing:-0.02em">${escapeHtml(data.currency)} ${escapeHtml(data.total)}</span></div><p style="font-size:12px;font-weight:700;color:#555;letter-spacing:0.08em;text-transform:uppercase;margin:0 0 14px">Payment Instructions</p>${paymentSection}<div style="border-top:1px solid rgba(255,255,255,0.05);padding-top:20px;margin-top:28px"><p style="font-size:11px;color:#444;margin:0 0 4px">Credentials are delivered within 5 minutes of payment confirmation.</p><p style="font-size:11px;color:#444;margin:0">Need help? WhatsApp <a href="https://wa.me/918111956481" style="color:#D4AF37;text-decoration:none">+91 81119 56481</a></p></div></div><div style="background:#0d0d0d;padding:16px 40px;border-top:1px solid rgba(255,255,255,0.05);text-align:center"><p style="font-size:10px;color:#444;margin:0">PRIMEKEYS \u2014 An S&M Holdings Concern \u00b7 primekeys.in</p></div></div>`,
  })
}

export async function sendCredentials(data: { to: string; name: string; product: string; credentials: string }) {
  await getResend().emails.send({
    from: FROM, to: data.to,
    subject: `Your ${escapeHtml(data.product)} credentials are ready \u2014 PRIMEKEYS`,
    html: `<div style="font-family:Inter,sans-serif;background:#000;color:#f0f0f0;padding:40px;max-width:520px;margin:0 auto;border-radius:16px;border:1px solid rgba(212,175,55,0.2)"><div style="margin-bottom:32px"><span style="font-size:22px;font-weight:700;color:#D4AF37">PRIME</span><span style="font-size:22px;font-weight:700;color:#fff">KEYS</span></div><h2 style="font-size:20px;font-weight:600;margin-bottom:8px">Your subscription is ready</h2><p style="color:#999;margin-bottom:32px">Hi ${escapeHtml(data.name)}, here are your ${escapeHtml(data.product)} credentials.</p><div style="background:#111;border-radius:12px;padding:20px;margin-bottom:24px;border:1px solid #D4AF37;white-space:pre-wrap;font-family:monospace;font-size:14px;color:#D4AF37">${escapeHtml(data.credentials)}</div><p style="color:#999;font-size:14px">Need help setting it up? WhatsApp us anytime.</p><a href="https://wa.me/918111956481" style="display:inline-block;background:#D4AF37;color:#000;font-weight:700;padding:12px 24px;border-radius:999px;text-decoration:none;font-size:14px;margin-top:16px">WhatsApp Support</a><p style="color:#555;font-size:12px;margin-top:32px">Thank you for choosing PRIMEKEYS \u2014 An S&M Holdings Concern</p></div>`,
  })
}

export async function sendCredentialsAlert(data: { orderId: string; name: string; email: string; phone: string; product: string; credentials: string }) {
  await getResend().emails.send({
    from: FROM, to: ADMIN_EMAIL,
    subject: `[CREDENTIALS SENT] ${escapeHtml(data.product)} — ${escapeHtml(data.name)} — #${escapeHtml(data.orderId.slice(-8).toUpperCase())}`,
    html: `<div style="font-family:Inter,sans-serif;background:#050505;color:#f0f0f0;padding:0;max-width:560px;margin:0 auto"><div style="background:linear-gradient(135deg,#0d0d0d,#101010);padding:28px 36px 24px;border-bottom:1px solid rgba(212,175,55,0.18)"><div style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:20px;font-weight:800;color:#D4AF37">PRIME</span><span style="font-size:20px;font-weight:800;color:#fff">KEYS</span><p style="font-size:10px;color:#555;margin:3px 0 0;letter-spacing:0.1em;text-transform:uppercase">Credentials Dispatched</p></div><div style="display:inline-block;background:rgba(74,222,128,0.12);border:1px solid rgba(74,222,128,0.3);border-radius:8px;padding:6px 14px"><p style="font-size:12px;font-weight:700;color:#4ade80;margin:0">CREDENTIALS SENT ✓</p></div></div></div><div style="padding:28px 36px"><div style="background:rgba(212,175,55,0.05);border:1px solid rgba(212,175,55,0.2);border-radius:12px;padding:16px 20px;margin-bottom:20px"><p style="font-size:11px;font-weight:700;color:#D4AF37;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 14px">Order #${escapeHtml(data.orderId.slice(-8).toUpperCase())}</p>${[{ label: 'Customer', value: data.name }, { label: 'Email', value: data.email }, { label: 'Phone', value: data.phone || 'N/A' }, { label: 'Product', value: data.product }].map(r => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.04)"><span style="font-size:12px;color:#555">${escapeHtml(r.label)}</span><span style="font-size:12px;color:#f5f5f7;font-weight:600">${escapeHtml(r.value)}</span></div>`).join('')}</div><div style="background:rgba(248,113,113,0.05);border:1px solid rgba(248,113,113,0.2);border-radius:12px;padding:16px 20px;margin-bottom:20px"><p style="font-size:11px;font-weight:700;color:#f87171;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 10px">Credentials Dispatched</p><pre style="font-family:monospace;font-size:13px;color:#f87171;background:#0a0a0a;border-radius:8px;padding:14px;margin:0;white-space:pre-wrap;line-height:1.6">${escapeHtml(data.credentials)}</pre></div><div style="display:flex;gap:10px;flex-wrap:wrap">${data.phone ? `<a href="https://wa.me/${data.phone.replace(/\D/g, '')}" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">WhatsApp Customer</a>` : ''}<a href="https://primekeys.vercel.app/portal/admin" style="display:inline-block;background:rgba(212,175,55,0.15);border:1px solid rgba(212,175,55,0.35);color:#D4AF37;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">Open Admin Panel</a></div></div><div style="background:#0a0a0a;padding:14px 36px;border-top:1px solid rgba(255,255,255,0.05);text-align:center"><p style="font-size:10px;color:#333;margin:0">PRIMEKEYS \u00b7 admin@primekeys.app \u00b7 Automated admin alert</p></div></div>`,
  })
}

export async function sendNewOrderAlert(data: {
  orderId: string; name: string; email: string; phone: string; product: string
  duration: number; total: number; currency: string; paymentMethod?: string
}) {
  const isPayPal    = data.paymentMethod === 'paypal'
  const isINR       = data.currency === 'INR'
  const methodLabel = isPayPal ? 'PayPal' : isINR ? 'UPI' : 'Wise'
  const methodColor = isPayPal ? '#009cde' : isINR ? '#D4AF37' : '#6dbe47'
  const waHref = (data.phone || '').replace(/\D/g, '')

  await getResend().emails.send({
    from: FROM, to: ADMIN_EMAIL,
    subject: `New Order \u2014 ${escapeHtml(data.product)} \u2014 ${escapeHtml(data.currency)} ${escapeHtml(data.total)} [#${escapeHtml(data.orderId.slice(-8).toUpperCase())}]`,
    html: `<div style="font-family:Inter,sans-serif;background:#050505;color:#f0f0f0;padding:0;max-width:580px;margin:0 auto"><div style="background:linear-gradient(135deg,#0d0d0d,#101010);padding:28px 36px 24px;border-bottom:1px solid rgba(212,175,55,0.18)"><div style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:20px;font-weight:800;color:#D4AF37">PRIME</span><span style="font-size:20px;font-weight:800;color:#fff">KEYS</span><p style="font-size:10px;color:#555;margin:3px 0 0;letter-spacing:0.1em;text-transform:uppercase">Admin Alert</p></div><div style="text-align:right"><div style="display:inline-block;background:rgba(74,222,128,0.12);border:1px solid rgba(74,222,128,0.3);border-radius:8px;padding:6px 14px"><p style="font-size:12px;font-weight:700;color:#4ade80;margin:0">NEW ORDER RECEIVED</p></div><p style="font-size:10px;color:#444;margin:6px 0 0">${new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p></div></div></div><div style="padding:28px 36px"><div style="display:flex;gap:10px;margin-bottom:22px;flex-wrap:wrap"><div style="flex:1;min-width:100px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#555;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Order ID</p><p style="font-size:14px;font-weight:700;color:#D4AF37;font-family:monospace;margin:0">#${escapeHtml(data.orderId.slice(-8).toUpperCase())}</p></div><div style="background:rgba(255,255,255,0.03);border:1px solid ${methodColor}44;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#555;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Payment</p><p style="font-size:14px;font-weight:700;color:${methodColor};margin:0">${methodLabel}</p></div><div style="background:rgba(212,175,55,0.05);border:1px solid rgba(212,175,55,0.2);border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#555;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Total</p><p style="font-size:18px;font-weight:800;color:#D4AF37;letter-spacing:-0.02em;margin:0">${escapeHtml(data.currency)} ${escapeHtml(data.total)}</p></div></div><div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:20px"><div style="padding:12px 18px;border-bottom:1px solid rgba(255,255,255,0.05)"><p style="font-size:11px;font-weight:700;color:#f5f5f7;margin:0">Customer Details</p></div>${[{ label: 'Name', value: data.name }, { label: 'Email', value: data.email }, { label: 'Phone', value: data.phone || 'N/A' }, { label: 'Product', value: data.product }, { label: 'Duration', value: `${escapeHtml(data.duration)} month${data.duration > 1 ? 's' : ''}` }].map(r => `<div style="display:flex;justify-content:space-between;padding:10px 18px;border-bottom:1px solid rgba(255,255,255,0.04)"><span style="font-size:12px;color:#555">${escapeHtml(r.label)}</span><span style="font-size:12px;color:#f5f5f7;font-weight:600">${escapeHtml(r.value)}</span></div>`).join('')}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${waHref ? `<a href="https://wa.me/${waHref}" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">WhatsApp Customer</a>` : ''}<a href="https://primekeys.vercel.app/portal/admin" style="display:inline-block;background:rgba(212,175,55,0.15);border:1px solid rgba(212,175,55,0.35);color:#D4AF37;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">Open Admin Panel</a></div></div><div style="background:#0a0a0a;padding:14px 36px;border-top:1px solid rgba(255,255,255,0.05);text-align:center"><p style="font-size:10px;color:#333;margin:0">PRIMEKEYS \u00b7 admin@primekeys.app \u00b7 Automated admin alert</p></div></div>`,
  })
}

// ── Cart / multi-item notifications ────────────────────────────────────────────

export interface CartOrderItem {
  orderId: string; product: string; duration: number; total: number
}

/** One combined thank-you email to the customer listing all subscriptions + order IDs */
export async function sendCartOrderConfirmation(data: {
  to: string; name: string; currency: string; paymentMethod: string; items: CartOrderItem[]
}) {
  const isPayPal   = data.paymentMethod === 'paypal'
  const grandTotal = data.items.reduce((s, i) => s + i.total, 0)

  const itemRows = data.items.map(i => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.04)">
        <p style="font-size:14px;font-weight:600;color:#f5f5f7;margin:0">${escapeHtml(i.product)}</p>
        <p style="font-size:11px;color:#555;margin:3px 0 0">${escapeHtml(i.duration)} month${i.duration > 1 ? 's' : ''}</p>
      </td>
      <td style="padding:12px 0;text-align:center;border-bottom:1px solid rgba(255,255,255,0.04)">
        <span style="font-family:monospace;font-size:11px;color:#D4AF37">#${escapeHtml(i.orderId.slice(-8).toUpperCase())}</span>
      </td>
      <td style="padding:12px 0;text-align:right;border-bottom:1px solid rgba(255,255,255,0.04)">
        <span style="font-size:13px;font-weight:700;color:#f5f5f7">${escapeHtml(data.currency)} ${escapeHtml(i.total.toFixed(2))}</span>
      </td>
    </tr>`).join('')

  const paymentNote = isPayPal
    ? `<div style="background:rgba(0,156,222,0.08);border:1px solid rgba(0,156,222,0.25);border-radius:12px;padding:16px 20px;margin-bottom:20px"><p style="font-size:13px;font-weight:700;color:#009cde;margin:0 0 6px">&#x2705; Payment received via PayPal</p><p style="font-size:12px;color:#888;margin:0">Your subscriptions are confirmed. Credentials arrive on WhatsApp within 5 minutes.</p></div>`
    : `<div style="background:rgba(212,175,55,0.06);border:1px solid rgba(212,175,55,0.2);border-radius:12px;padding:16px 20px;margin-bottom:20px"><p style="font-size:13px;font-weight:700;color:#D4AF37;margin:0 0 6px">Payment Pending</p><p style="font-size:12px;color:#888;margin:0">Complete payment and send confirmation on WhatsApp to receive credentials.</p></div>`

  await getResend().emails.send({
    from: FROM, to: data.to,
    subject: `Thank you for your order, ${escapeHtml(data.name.split(' ')[0])}! \u2014 PRIMEKEYS`,
    html: `<div style="font-family:Inter,sans-serif;background:#050505;color:#f0f0f0;padding:0;max-width:560px;margin:0 auto"><div style="background:linear-gradient(135deg,#0d0d0d,#111);padding:32px 40px 28px;border-bottom:1px solid rgba(212,175,55,0.2)"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><span style="font-size:24px;font-weight:800;color:#D4AF37">PRIME</span><span style="font-size:24px;font-weight:800;color:#fff">KEYS</span><p style="font-size:11px;color:#555;margin:4px 0 0;letter-spacing:0.08em;text-transform:uppercase">Premium Subscriptions</p></div><div style="text-align:right"><p style="font-size:13px;font-weight:700;color:#D4AF37;margin:0">${escapeHtml(data.items.length)} Subscription${data.items.length > 1 ? 's' : ''}</p><p style="font-size:11px;color:#555;margin:3px 0 0">ORDER CONFIRMED</p></div></div></div><div style="padding:32px 40px"><div style="margin-bottom:28px"><p style="font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;margin:0 0 6px">Bill To</p><p style="font-size:14px;font-weight:600;color:#f5f5f7;margin:0">${escapeHtml(data.name)}</p><p style="font-size:12px;color:#666;margin:3px 0 0">${escapeHtml(data.to)}</p></div>${paymentNote}<table style="width:100%;border-collapse:collapse;margin-bottom:20px"><thead><tr style="border-bottom:1px solid rgba(255,255,255,0.06)"><th style="text-align:left;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;padding-bottom:10px;font-weight:600">Subscription</th><th style="text-align:center;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;padding-bottom:10px;font-weight:600">Order ID</th><th style="text-align:right;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#555;padding-bottom:10px;font-weight:600">Amount</th></tr></thead><tbody>${itemRows}</tbody></table><div style="background:rgba(212,175,55,0.05);border:1px solid rgba(212,175,55,0.2);border-radius:12px;padding:16px 20px;margin-bottom:28px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:14px;color:#a1a1a6;font-weight:600">Grand Total</span><span style="font-size:22px;font-weight:800;color:#D4AF37;letter-spacing:-0.02em">${escapeHtml(data.currency)} ${escapeHtml(grandTotal.toFixed(2))}</span></div><div style="background:rgba(37,211,102,0.06);border:1px solid rgba(37,211,102,0.2);border-radius:12px;padding:16px 20px;margin-bottom:24px;text-align:center"><p style="font-size:13px;color:#25D366;font-weight:700;margin:0 0 8px">&#x1F4F2; Credentials via WhatsApp</p><p style="font-size:12px;color:#888;margin:0 0 14px">Credentials arrive on WhatsApp within 5 minutes of payment confirmation.</p><a href="https://wa.me/918111956481" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:10px 22px;border-radius:999px;text-decoration:none;font-size:13px">Chat on WhatsApp</a></div><div style="border-top:1px solid rgba(255,255,255,0.05);padding-top:20px"><p style="font-size:11px;color:#444;margin:0">Questions? WhatsApp <a href="https://wa.me/918111956481" style="color:#D4AF37;text-decoration:none">+91 81119 56481</a></p></div></div><div style="background:#0d0d0d;padding:16px 40px;border-top:1px solid rgba(255,255,255,0.05);text-align:center"><p style="font-size:10px;color:#444;margin:0">PRIMEKEYS \u2014 An S&amp;M Holdings Concern \u00b7 primekeys.in</p></div></div>`,
  })
}

/** Admin alert email for a cart order — all items + customer details in one shot */
export async function sendCartAdminAlert(data: {
  name: string; email: string; phone: string; currency: string
  paymentMethod: string; items: CartOrderItem[]
}) {
  const isPayPal   = data.paymentMethod === 'paypal'
  const methodLabel = isPayPal ? 'PayPal \u2705' : data.currency === 'INR' ? 'UPI (pending)' : 'Wise (pending)'
  const methodColor = isPayPal ? '#009cde' : '#D4AF37'
  const grandTotal  = data.items.reduce((s, i) => s + i.total, 0)
  const waHref      = (data.phone || '').replace(/\D/g, '')

  const itemList = data.items.map(i =>
    `<div style="display:flex;justify-content:space-between;padding:10px 18px;border-bottom:1px solid rgba(255,255,255,0.04)"><div><span style="font-size:12px;color:#f5f5f7;font-weight:600">${escapeHtml(i.product)}</span><span style="font-size:11px;color:#555;margin-left:8px">${escapeHtml(i.duration)}mo</span></div><div style="text-align:right"><span style="font-family:monospace;font-size:11px;color:#D4AF37">#${escapeHtml(i.orderId.slice(-8).toUpperCase())}</span><span style="font-size:12px;color:#a1a1a6;margin-left:12px">${escapeHtml(data.currency)} ${escapeHtml(i.total.toFixed(2))}</span></div></div>`
  ).join('')

  await getResend().emails.send({
    from: FROM, to: ADMIN_EMAIL,
    subject: `\uD83D\uDED2 Cart Order \u2014 ${escapeHtml(data.items.length)} items \u2014 ${escapeHtml(data.currency)} ${escapeHtml(grandTotal.toFixed(2))} \u2014 ${escapeHtml(data.name)}`,
    html: `<div style="font-family:Inter,sans-serif;background:#050505;color:#f0f0f0;padding:0;max-width:580px;margin:0 auto"><div style="background:linear-gradient(135deg,#0d0d0d,#101010);padding:28px 36px 24px;border-bottom:1px solid rgba(212,175,55,0.18)"><div style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:20px;font-weight:800;color:#D4AF37">PRIME</span><span style="font-size:20px;font-weight:800;color:#fff">KEYS</span><p style="font-size:10px;color:#555;margin:3px 0 0;letter-spacing:0.1em;text-transform:uppercase">Cart Order Alert</p></div><div style="display:inline-block;background:rgba(74,222,128,0.12);border:1px solid rgba(74,222,128,0.3);border-radius:8px;padding:6px 14px"><p style="font-size:12px;font-weight:700;color:#4ade80;margin:0">${escapeHtml(data.items.length)} NEW ORDERS</p></div></div></div><div style="padding:28px 36px"><div style="display:flex;gap:10px;margin-bottom:22px;flex-wrap:wrap"><div style="flex:1;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#555;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Customer</p><p style="font-size:14px;font-weight:700;color:#f5f5f7;margin:0">${escapeHtml(data.name)}</p></div><div style="background:rgba(255,255,255,0.03);border:1px solid ${methodColor}44;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#555;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Payment</p><p style="font-size:13px;font-weight:700;color:${methodColor};margin:0">${methodLabel}</p></div><div style="background:rgba(212,175,55,0.05);border:1px solid rgba(212,175,55,0.2);border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#555;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Grand Total</p><p style="font-size:18px;font-weight:800;color:#D4AF37;letter-spacing:-0.02em;margin:0">${escapeHtml(data.currency)} ${escapeHtml(grandTotal.toFixed(2))}</p></div></div><div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:16px"><div style="padding:12px 18px;border-bottom:1px solid rgba(255,255,255,0.05)"><p style="font-size:11px;font-weight:700;color:#f5f5f7;margin:0">Subscriptions Ordered</p></div>${itemList}</div><div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden;margin-bottom:20px"><div style="padding:12px 18px;border-bottom:1px solid rgba(255,255,255,0.05)"><p style="font-size:11px;font-weight:700;color:#f5f5f7;margin:0">Customer Details</p></div>${[{ label: 'Email', value: data.email }, { label: 'Phone', value: data.phone || 'N/A' }].map(r => `<div style="display:flex;justify-content:space-between;padding:10px 18px;border-bottom:1px solid rgba(255,255,255,0.04)"><span style="font-size:12px;color:#555">${escapeHtml(r.label)}</span><span style="font-size:12px;color:#f5f5f7;font-weight:600">${escapeHtml(r.value)}</span></div>`).join('')}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${waHref ? `<a href="https://wa.me/${waHref}" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">WhatsApp Customer</a>` : ''}<a href="https://primekeys.vercel.app/portal/admin" style="display:inline-block;background:rgba(212,175,55,0.15);border:1px solid rgba(212,175,55,0.35);color:#D4AF37;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">Open Admin Panel</a></div></div><div style="background:#0a0a0a;padding:14px 36px;border-top:1px solid rgba(255,255,255,0.05);text-align:center"><p style="font-size:10px;color:#333;margin:0">PRIMEKEYS \u00b7 Cart Order Alert \u00b7 Automated</p></div></div>`,
  })
}

// ── Transactional emails (templates in emailTemplates.ts) ─────────────────
// Free-tier note: Resend's free plan allows 3,000 emails/month and
// 100/day. Keep sends event-driven (sign-in, payment, ticket, renewal),
// never bulk marketing from this code path.

const FROM_NEW = process.env.RESEND_FROM || 'PrimeKeys <noreply@primekeys.app>'

export async function sendSignInAlert(data: {
  to: string; name?: string; device: string; location?: string; ip?: string; timeIst: string
}) {
  const { subject, html } = signInAlertEmail({ ...data, email: data.to })
  await getResend().emails.send({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendPaymentSubmitted(data: {
  to: string; name: string; product: string; orderId: string
}) {
  const { subject, html } = paymentSubmittedEmail(data)
  await getResend().emails.send({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendRenewalReminder(data: {
  to: string; name: string; service: string; expiryDate: string; daysLeft: number
}) {
  const { subject, html } = renewalReminderEmail(data)
  await getResend().emails.send({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendTicketReceived(data: {
  to: string; name: string; ticketId: string
}) {
  const { subject, html } = ticketReceivedEmail(data)
  await getResend().emails.send({ from: FROM_NEW, to: data.to, subject, html })
}
