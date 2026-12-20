import { Resend } from 'resend'
import { emailShell, escapeHtml } from './emailTemplates'
import {
  signInAlertEmail,
  paymentSubmittedEmail,
  renewalReminderEmail,
  ticketReceivedEmail,
  passwordResetOtpEmail,
  passwordChangedEmail,
} from './emailTemplates'


let _resend: Resend | null = null

function getResend() {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY not configured')
    _resend = new Resend(process.env.RESEND_API_KEY)
  }
  return _resend
}

// Admin alerts keep their existing sender; customer mail uses FROM_NEW.
const FROM        = 'PRIMEKEYS <noreply@primekeys.in>'
const FROM_NEW    = process.env.RESEND_FROM || 'PrimeKeys <noreply@primekeys.app>'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@primekeys.app'

/** Send and throw on Resend API errors (the SDK returns them, not throws). */
async function sendChecked(payload: { from: string; to: string; subject: string; html: string }) {
  const { error } = await getResend().emails.send(payload)
  if (error) throw new Error(`Email send failed: ${error.name || 'unknown error'}`)
}

function trackUrl(orderId: string) {
  return `https://www.primekeys.app/track?orderId=${encodeURIComponent(orderId)}`
}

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
  const amount   = isINR ? `\u20B9${data.total}` : `${data.currency} ${data.total}`

  const paymentHtml = isPayPal
    ? `<div style="background:#e6f4ea;border:1px solid #bfe0cc;border-radius:12px;padding:16px 20px;margin:20px 0"><p style="font-size:14px;font-weight:700;color:#137333;margin:0 0 6px">Payment received via PayPal</p><p style="font-size:13px;line-height:1.6;color:#4c4740;margin:0">Amount: <strong>${escapeHtml(amount)}</strong>. Your login details arrive on WhatsApp, usually within 5 minutes of confirmation.</p></div>`
    : isINR
    ? `<div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:12px;padding:16px 20px;margin:20px 0"><p style="font-size:14px;font-weight:700;color:#171512;margin:0 0 8px">Pay via UPI</p><p style="font-size:13px;line-height:1.7;color:#4c4740;margin:0">UPI ID: <strong style="font-family:monospace;color:#171512">paytm.slfsmng@pty</strong><br/>Amount: <strong>${escapeHtml(amount)}</strong><br/>After paying, send your UTR to our WhatsApp for verification.</p></div>`
    : `<div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:12px;padding:16px 20px;margin:20px 0"><p style="font-size:14px;font-weight:700;color:#171512;margin:0 0 8px">Pay via Wise</p><p style="font-size:13px;line-height:1.7;color:#4c4740;margin:0 0 12px">Amount: <strong>${escapeHtml(amount)}</strong></p><p style="margin:0"><a href="https://wise.com/pay/business/aaronjoythomas?utm_source=invoice" style="display:inline-block;background:#171512;color:#ffffff;font-weight:700;padding:10px 22px;border-radius:980px;text-decoration:none;font-size:13px">Pay on Wise</a></p><p style="font-size:13px;line-height:1.6;color:#4c4740;margin:12px 0 0">After paying, send a screenshot to our WhatsApp.</p></div>`

  await sendChecked({
    from: FROM_NEW,
    to: data.to,
    subject: `Your PrimeKeys order for ${data.product} | Order ${data.orderId.slice(-8).toUpperCase()}`,
    html: emailShell({
      heading: isPayPal ? 'Payment received' : 'Order received',
      intro: `Thanks ${data.name.split(' ')[0]}, your order is with us. ${isPayPal ? 'We are preparing your login details now.' : 'Complete the payment below and we will deliver your login details on WhatsApp, usually within 5 minutes of confirmation.'}`,
      rows: [
        { label: 'Product', value: data.product },
        { label: 'Duration', value: `${data.duration} month${data.duration > 1 ? 's' : ''}` },
        { label: 'Total', value: amount },
        { label: 'Order ID', value: data.orderId },
        { label: 'Invoice', value: invoiceNumber(data.orderId) },
        { label: 'Date', value: invoiceDate() },
        ...(data.paypalOrderId ? [{ label: 'PayPal ID', value: data.paypalOrderId }] : []),
      ],
      bodyHtml: paymentHtml,
      actionLabel: 'Track your order',
      actionUrl: trackUrl(data.orderId),
      footerNote: 'Keep this email. The full order ID above, with this email address, shows your order status any time.',
    }),
  })
}

export async function sendCredentials(data: { to: string; name: string; product: string; credentials: string }) {
  await sendChecked({
    from: FROM_NEW,
    to: data.to,
    subject: `Your ${data.product} credentials are ready | PrimeKeys`,
    html: emailShell({
      heading: 'Your subscription is ready',
      intro: `Hi ${data.name.split(' ')[0]}, here are your ${data.product} login details. Keep them private and do not change the password or email on shared access.`,
      bodyHtml: `<div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:12px;padding:18px 20px;margin:20px 0;white-space:pre-wrap;font-family:monospace;font-size:14px;line-height:1.65;color:#171512">${escapeHtml(data.credentials)}</div>`,
      actionLabel: 'WhatsApp support',
      actionUrl: 'https://wa.me/918111956481',
      footerNote: 'Need help setting it up? Message us on WhatsApp, 10 AM to 10 PM IST, every day.',
    }),
  })
}

export async function sendCredentialsAlert(data: { orderId: string; name: string; email: string; phone: string; product: string; credentials: string }) {
  await getResend().emails.send({
    from: FROM, to: ADMIN_EMAIL,
    subject: `[CREDENTIALS SENT] ${escapeHtml(data.product)}, ${escapeHtml(data.name)}, #${escapeHtml(data.orderId.slice(-8).toUpperCase())}`,
    html: `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#fbfaf7;color:#171512;padding:0;max-width:560px;margin:0 auto"><div style="background:#ffffff;padding:28px 36px 24px;border-bottom:1px solid #e7e1d3"><div style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:20px;font-weight:800;color:#8a6d14">PRIME</span><span style="font-size:20px;font-weight:800;color:#171512">KEYS</span><p style="font-size:10px;color:#6f6a61;margin:3px 0 0;letter-spacing:0.1em;text-transform:uppercase">Credentials Dispatched</p></div><div style="display:inline-block;background:#e6f4ea;border:1px solid #bfe0cc;border-radius:8px;padding:6px 14px"><p style="font-size:12px;font-weight:700;color:#137333;margin:0">CREDENTIALS SENT</p></div></div></div><div style="padding:28px 36px"><div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:12px;padding:16px 20px;margin-bottom:20px"><p style="font-size:11px;font-weight:700;color:#8a6d14;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 14px">Order #${escapeHtml(data.orderId.slice(-8).toUpperCase())}</p>${[{ label: 'Customer', value: data.name }, { label: 'Email', value: data.email }, { label: 'Phone', value: data.phone || 'N/A' }, { label: 'Product', value: data.product }].map(r => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e7e1d3"><span style="font-size:12px;color:#6f6a61">${escapeHtml(r.label)}</span><span style="font-size:12px;color:#171512;font-weight:600">${escapeHtml(r.value)}</span></div>`).join('')}</div><div style="background:#fdecea;border:1px solid #f0c4c0;border-radius:12px;padding:16px 20px;margin-bottom:20px"><p style="font-size:11px;font-weight:700;color:#b3261e;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 10px">Credentials Dispatched</p><pre style="font-family:monospace;font-size:13px;color:#b3261e;background:#ffffff;border-radius:8px;padding:14px;margin:0;white-space:pre-wrap;line-height:1.6">${escapeHtml(data.credentials)}</pre></div><div style="display:flex;gap:10px;flex-wrap:wrap">${data.phone ? `<a href="https://wa.me/${data.phone.replace(/\D/g, '')}" style="display:inline-block;background:#171512;color:#ffffff;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">WhatsApp Customer</a>` : ''}<a href="https://www.primekeys.app/portal/admin" style="display:inline-block;background:#ffffff;border:1px solid #c9c0ab;color:#171512;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">Open Admin Panel</a></div></div><div style="background:#ffffff;padding:14px 36px;border-top:1px solid #e7e1d3;text-align:center"><p style="font-size:10px;color:#6f6a61;margin:0">PRIMEKEYS \u00b7 admin@primekeys.app \u00b7 Automated admin alert</p></div></div>`,
  })
}

export async function sendNewOrderAlert(data: {
  orderId: string; name: string; email: string; phone: string; product: string
  duration: number; total: number; currency: string; paymentMethod?: string
}) {
  const isPayPal    = data.paymentMethod === 'paypal'
  const isINR       = data.currency === 'INR'
  const methodLabel = isPayPal ? 'PayPal' : isINR ? 'UPI' : 'Wise'
  const methodColor = isPayPal ? '#005ea6' : isINR ? '#8a6d14' : '#137333'
  const waHref = (data.phone || '').replace(/\D/g, '')

  await getResend().emails.send({
    from: FROM, to: ADMIN_EMAIL,
    subject: `New Order \u2014 ${escapeHtml(data.product)} \u2014 ${escapeHtml(data.currency)} ${escapeHtml(data.total)} [#${escapeHtml(data.orderId.slice(-8).toUpperCase())}]`,
    html: `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#fbfaf7;color:#171512;padding:0;max-width:580px;margin:0 auto"><div style="background:#ffffff;padding:28px 36px 24px;border-bottom:1px solid #e7e1d3"><div style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:20px;font-weight:800;color:#8a6d14">PRIME</span><span style="font-size:20px;font-weight:800;color:#171512">KEYS</span><p style="font-size:10px;color:#6f6a61;margin:3px 0 0;letter-spacing:0.1em;text-transform:uppercase">Admin Alert</p></div><div style="text-align:right"><div style="display:inline-block;background:#e6f4ea;border:1px solid #bfe0cc;border-radius:8px;padding:6px 14px"><p style="font-size:12px;font-weight:700;color:#137333;margin:0">NEW ORDER RECEIVED</p></div><p style="font-size:10px;color:#6f6a61;margin:6px 0 0">${new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p></div></div></div><div style="padding:28px 36px"><div style="display:flex;gap:10px;margin-bottom:22px;flex-wrap:wrap"><div style="flex:1;min-width:100px;background:#ffffff;border:1px solid #e7e1d3;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#6f6a61;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Order ID</p><p style="font-size:14px;font-weight:700;color:#8a6d14;font-family:monospace;margin:0">#${escapeHtml(data.orderId.slice(-8).toUpperCase())}</p></div><div style="background:#ffffff;border:1px solid ${methodColor}44;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#6f6a61;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Payment</p><p style="font-size:14px;font-weight:700;color:${methodColor};margin:0">${methodLabel}</p></div><div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#6f6a61;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Total</p><p style="font-size:18px;font-weight:800;color:#8a6d14;letter-spacing:-0.02em;margin:0">${escapeHtml(data.currency)} ${escapeHtml(data.total)}</p></div></div><div style="background:#ffffff;border:1px solid #e7e1d3;border-radius:12px;overflow:hidden;margin-bottom:20px"><div style="padding:12px 18px;border-bottom:1px solid #e7e1d3"><p style="font-size:11px;font-weight:700;color:#171512;margin:0">Customer Details</p></div>${[{ label: 'Name', value: data.name }, { label: 'Email', value: data.email }, { label: 'Phone', value: data.phone || 'N/A' }, { label: 'Product', value: data.product }, { label: 'Duration', value: `${escapeHtml(data.duration)} month${data.duration > 1 ? 's' : ''}` }].map(r => `<div style="display:flex;justify-content:space-between;padding:10px 18px;border-bottom:1px solid #e7e1d3"><span style="font-size:12px;color:#6f6a61">${escapeHtml(r.label)}</span><span style="font-size:12px;color:#171512;font-weight:600">${escapeHtml(r.value)}</span></div>`).join('')}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${waHref ? `<a href="https://wa.me/${waHref}" style="display:inline-block;background:#171512;color:#ffffff;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">WhatsApp Customer</a>` : ''}<a href="https://www.primekeys.app/portal/admin" style="display:inline-block;background:#ffffff;border:1px solid #c9c0ab;color:#171512;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">Open Admin Panel</a></div></div><div style="background:#ffffff;padding:14px 36px;border-top:1px solid #e7e1d3;text-align:center"><p style="font-size:10px;color:#6f6a61;margin:0">PRIMEKEYS \u00b7 admin@primekeys.app \u00b7 Automated admin alert</p></div></div>`,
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
  const grandTotal = data.items.reduce((sum, i) => sum + i.total, 0)
  const money = (value: number) =>
    data.currency === 'INR' ? `\u20B9${Math.round(value)}` : `${data.currency} ${value.toFixed(2)}`

  const trackLinks = data.items.map(i =>
    `<p style="font-size:13px;line-height:1.6;color:#4c4740;margin:0 0 8px">${escapeHtml(i.product)}: <a href="${escapeHtml(trackUrl(i.orderId))}" style="color:#8a6d14;font-weight:600">track this order</a> <span style="color:#6f6a61">(ID ${escapeHtml(i.orderId)})</span></p>`,
  ).join('')

  const paymentHtml = isPayPal
    ? `<div style="background:#e6f4ea;border:1px solid #bfe0cc;border-radius:12px;padding:16px 20px;margin:20px 0"><p style="font-size:14px;font-weight:700;color:#137333;margin:0 0 6px">Payment received via PayPal</p><p style="font-size:13px;line-height:1.6;color:#4c4740;margin:0">Your subscriptions are confirmed. Login details arrive on WhatsApp, usually within 5 minutes.</p></div>`
    : `<div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:12px;padding:16px 20px;margin:20px 0"><p style="font-size:14px;font-weight:700;color:#171512;margin:0 0 6px">Payment pending</p><p style="font-size:13px;line-height:1.6;color:#4c4740;margin:0">Complete payment and send confirmation on WhatsApp to receive your login details.</p></div>`

  await sendChecked({
    from: FROM_NEW,
    to: data.to,
    subject: `Your PrimeKeys order is confirmed | ${data.items.length} subscription${data.items.length > 1 ? 's' : ''}`,
    html: emailShell({
      heading: 'Order confirmed',
      intro: `Thanks ${data.name.split(' ')[0]}, your order is with us. Login details arrive on WhatsApp, usually within 5 minutes of payment confirmation.`,
      rows: [
        ...data.items.map(i => ({
          label: i.product,
          value: `${i.duration} month${i.duration > 1 ? 's' : ''} · ${money(i.total)}`,
        })),
        { label: 'Grand total', value: money(grandTotal) },
      ],
      bodyHtml: `${paymentHtml}<div style="margin:20px 0">${trackLinks}</div>`,
      actionLabel: 'Track an order',
      actionUrl: 'https://www.primekeys.app/track',
      footerNote: 'Keep this email. Each full order ID above, with this email address, shows that order status any time.',
    }),
  })
}

/** Admin alert email for a cart order, all items + customer details in one shot */
export async function sendCartAdminAlert(data: {
  name: string; email: string; phone: string; currency: string
  paymentMethod: string; items: CartOrderItem[]
}) {
  const isPayPal   = data.paymentMethod === 'paypal'
  const methodLabel = isPayPal ? 'PayPal \u2705' : data.currency === 'INR' ? 'UPI (pending)' : 'Wise (pending)'
  const methodColor = isPayPal ? '#005ea6' : '#8a6d14'
  const grandTotal  = data.items.reduce((s, i) => s + i.total, 0)
  const waHref      = (data.phone || '').replace(/\D/g, '')

  const itemList = data.items.map(i =>
    `<div style="display:flex;justify-content:space-between;padding:10px 18px;border-bottom:1px solid #e7e1d3"><div><span style="font-size:12px;color:#171512;font-weight:600">${escapeHtml(i.product)}</span><span style="font-size:11px;color:#6f6a61;margin-left:8px">${escapeHtml(i.duration)}mo</span></div><div style="text-align:right"><span style="font-family:monospace;font-size:11px;color:#8a6d14">#${escapeHtml(i.orderId.slice(-8).toUpperCase())}</span><span style="font-size:12px;color:#4c4740;margin-left:12px">${escapeHtml(data.currency)} ${escapeHtml(i.total.toFixed(2))}</span></div></div>`
  ).join('')

  await getResend().emails.send({
    from: FROM, to: ADMIN_EMAIL,
    subject: `\uD83D\uDED2 Cart Order \u2014 ${escapeHtml(data.items.length)} items \u2014 ${escapeHtml(data.currency)} ${escapeHtml(grandTotal.toFixed(2))} \u2014 ${escapeHtml(data.name)}`,
    html: `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#fbfaf7;color:#171512;padding:0;max-width:580px;margin:0 auto"><div style="background:#ffffff;padding:28px 36px 24px;border-bottom:1px solid #e7e1d3"><div style="display:flex;justify-content:space-between;align-items:center"><div><span style="font-size:20px;font-weight:800;color:#8a6d14">PRIME</span><span style="font-size:20px;font-weight:800;color:#171512">KEYS</span><p style="font-size:10px;color:#6f6a61;margin:3px 0 0;letter-spacing:0.1em;text-transform:uppercase">Cart Order Alert</p></div><div style="display:inline-block;background:#e6f4ea;border:1px solid #bfe0cc;border-radius:8px;padding:6px 14px"><p style="font-size:12px;font-weight:700;color:#137333;margin:0">${escapeHtml(data.items.length)} NEW ORDERS</p></div></div></div><div style="padding:28px 36px"><div style="display:flex;gap:10px;margin-bottom:22px;flex-wrap:wrap"><div style="flex:1;background:#ffffff;border:1px solid #e7e1d3;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#6f6a61;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Customer</p><p style="font-size:14px;font-weight:700;color:#171512;margin:0">${escapeHtml(data.name)}</p></div><div style="background:#ffffff;border:1px solid ${methodColor}44;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#6f6a61;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Payment</p><p style="font-size:13px;font-weight:700;color:${methodColor};margin:0">${methodLabel}</p></div><div style="background:#f4f1ea;border:1px solid #e7e1d3;border-radius:10px;padding:12px 16px"><p style="font-size:9px;color:#6f6a61;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 4px">Grand Total</p><p style="font-size:18px;font-weight:800;color:#8a6d14;letter-spacing:-0.02em;margin:0">${escapeHtml(data.currency)} ${escapeHtml(grandTotal.toFixed(2))}</p></div></div><div style="background:#ffffff;border:1px solid #e7e1d3;border-radius:12px;overflow:hidden;margin-bottom:16px"><div style="padding:12px 18px;border-bottom:1px solid #e7e1d3"><p style="font-size:11px;font-weight:700;color:#171512;margin:0">Subscriptions Ordered</p></div>${itemList}</div><div style="background:#ffffff;border:1px solid #e7e1d3;border-radius:12px;overflow:hidden;margin-bottom:20px"><div style="padding:12px 18px;border-bottom:1px solid #e7e1d3"><p style="font-size:11px;font-weight:700;color:#171512;margin:0">Customer Details</p></div>${[{ label: 'Email', value: data.email }, { label: 'Phone', value: data.phone || 'N/A' }].map(r => `<div style="display:flex;justify-content:space-between;padding:10px 18px;border-bottom:1px solid #e7e1d3"><span style="font-size:12px;color:#6f6a61">${escapeHtml(r.label)}</span><span style="font-size:12px;color:#171512;font-weight:600">${escapeHtml(r.value)}</span></div>`).join('')}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${waHref ? `<a href="https://wa.me/${waHref}" style="display:inline-block;background:#171512;color:#ffffff;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">WhatsApp Customer</a>` : ''}<a href="https://www.primekeys.app/portal/admin" style="display:inline-block;background:#ffffff;border:1px solid #c9c0ab;color:#171512;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13px">Open Admin Panel</a></div></div><div style="background:#ffffff;padding:14px 36px;border-top:1px solid #e7e1d3;text-align:center"><p style="font-size:10px;color:#6f6a61;margin:0">PRIMEKEYS \u00b7 Cart Order Alert \u00b7 Automated</p></div></div>`,
  })
}

// ── Transactional emails (templates in emailTemplates.ts) ─────────────────
// Free-tier note: Resend's free plan allows 3,000 emails/month and
// 100/day. Keep sends event-driven (sign-in, payment, ticket, renewal),
// never bulk marketing from this code path.

export async function sendSignInAlert(data: {
  to: string; name?: string; device: string; location?: string; ip?: string; timeIst: string
}) {
  const { subject, html } = signInAlertEmail({ ...data, email: data.to })
  await sendChecked({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendPaymentSubmitted(data: {
  to: string; name: string; product: string; orderId: string
}) {
  const { subject, html } = paymentSubmittedEmail(data)
  await sendChecked({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendRenewalReminder(data: {
  to: string; name: string; service: string; expiryDate: string; daysLeft: number
}) {
  const { subject, html } = renewalReminderEmail(data)
  await sendChecked({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendTicketReceived(data: {
  to: string; name: string; ticketId: string
}) {
  const { subject, html } = ticketReceivedEmail(data)
  await sendChecked({ from: FROM_NEW, to: data.to, subject, html })
}


export async function sendPasswordResetOtp(data: {
  to: string; name?: string; otp: string
}) {
  const { subject, html } = passwordResetOtpEmail(data)
  await sendChecked({ from: FROM_NEW, to: data.to, subject, html })
}

export async function sendPasswordChanged(data: {
  to: string; name?: string; timeIst: string
}) {
  const { subject, html } = passwordChangedEmail(data)
  await sendChecked({ from: FROM_NEW, to: data.to, subject, html })
}
