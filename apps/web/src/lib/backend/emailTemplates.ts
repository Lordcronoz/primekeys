/**
 * Plain, human email templates for PrimeKeys transactional mail.
 * Light background, real sentences, one clear action, closer to a
 * Vercel/Stripe receipt than a marketing blast. All user-supplied
 * values must pass through escapeHtml before interpolation.
 */

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const WA = 'https://wa.me/918111956481'

export function emailShell({
  heading,
  intro,
  rows,
  code,
  actionLabel,
  actionUrl,
  footerNote,
  bodyHtml,
  footerHtml,
}: {
  heading: string
  intro: string
  rows?: { label: string; value: string }[]
  code?: string
  actionLabel?: string
  actionUrl?: string
  footerNote?: string
  // Trusted internal markup only. Callers must escapeHtml every
  // user-supplied value interpolated into bodyHtml/footerHtml.
  bodyHtml?: string
  footerHtml?: string
}): string {
  const codeHtml = code
    ? `<p style="margin:26px 0 6px;text-align:center"><span style="display:inline-block;background:#f4f1ea;border:1px solid #e7e1d3;border-radius:14px;padding:16px 30px;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#171512">${escapeHtml(code)}</span></p>`
    : ''
  const rowsHtml = rows?.length
    ? `<table style="width:100%;border-collapse:collapse;margin:20px 0">${rows
        .map(
          r =>
            `<tr><td style="padding:9px 0;border-bottom:1px solid #e7e1d3;font-size:13px;color:#6f6a61;width:38%">${escapeHtml(r.label)}</td><td style="padding:9px 0;border-bottom:1px solid #e7e1d3;font-size:14px;color:#171512;font-weight:600">${escapeHtml(r.value)}</td></tr>`,
        )
        .join('')}</table>`
    : ''
  const actionHtml = actionLabel && actionUrl
    ? `<p style="margin:24px 0 8px"><a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#171512;color:#ffffff;font-weight:700;font-size:14px;padding:14px 28px;border-radius:980px;text-decoration:none">${escapeHtml(actionLabel)}</a></p>`
    : ''

  return `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#fbfaf7;padding:40px 16px">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e7e1d3;border-radius:20px;padding:40px 36px 32px">
    <p style="margin:0 0 26px;font-size:17px;font-weight:800;letter-spacing:-0.02em;color:#171512"><span style="color:#8a6d14">PRIME</span>KEYS</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;letter-spacing:-0.02em;color:#171512">${escapeHtml(heading)}</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4c4740">${escapeHtml(intro)}</p>
    ${codeHtml}
    ${rowsHtml}
    ${bodyHtml || ''}
    ${actionHtml}
    <p style="margin:26px 0 0;padding-top:18px;border-top:1px solid #e7e1d3;font-size:13px;line-height:1.6;color:#6f6a61">
      ${footerHtml ? `${footerHtml}<br/>` : footerNote ? `${escapeHtml(footerNote)}<br/>` : ''}
      Questions? WhatsApp <a href="${WA}" style="color:#8a6d14;font-weight:600">+91 81119 56481</a>
      (10 AM–10 PM IST, every day) or reply to admin@primekeys.app.
    </p>
  </div>
  <p style="max-width:560px;margin:16px auto 0;text-align:center;font-size:12px;color:#6f6a61">
    PrimeKeys · Kerala, India · primekeys.app
  </p>
</div>`
}

export function signInAlertEmail(data: {
  name?: string
  email: string
  device: string
  location?: string
  ip?: string
  timeIst: string
}) {
  return {
    subject: 'New sign-in to your PrimeKeys account',
    html: emailShell({
      heading: 'New sign-in detected',
      intro: `Hi${data.name ? ` ${data.name.split(' ')[0]}` : ''}, your PrimeKeys account was just signed in to. If this was you, no action is needed. If it wasn't, change your password and message us on WhatsApp right away.`,
      rows: [
        { label: 'Account', value: data.email },
        { label: 'Device', value: data.device },
        ...(data.location ? [{ label: 'Approximate location', value: data.location }] : []),
        ...(data.ip ? [{ label: 'IP address', value: data.ip }] : []),
        { label: 'Time', value: `${data.timeIst} IST` },
      ],
      actionLabel: 'Review my account',
      actionUrl: 'https://www.primekeys.app/portal',
      footerNote: 'We send this alert for account security. PrimeKeys will never ask for your password by email or WhatsApp.',
    }),
  }
}

export function paymentSubmittedEmail(data: {
  name: string
  product: string
  orderId: string
}) {
  return {
    subject: `Payment details received, ${data.product} | PrimeKeys`,
    html: emailShell({
      heading: 'We received your payment details',
      intro: `Thanks ${data.name.split(' ')[0]}, we have your UTR for ${data.product} and are verifying it against our bank records. Once confirmed, your login details arrive on WhatsApp, usually within 5 minutes.`,
      rows: [
        { label: 'Product', value: data.product },
        { label: 'Order ID', value: data.orderId },
        { label: 'Status', value: 'Verifying payment' },
      ],
      actionLabel: 'Track your order',
      actionUrl: `https://www.primekeys.app/track?orderId=${encodeURIComponent(data.orderId)}`,
      footerNote: 'You will need the full order ID from your confirmation email and this email address to view the status.',
    }),
  }
}

export function renewalReminderEmail(data: {
  name: string
  service: string
  expiryDate: string
  daysLeft: number
}) {
  const when = data.daysLeft <= 0
    ? 'expires today'
    : data.daysLeft === 1
      ? 'expires tomorrow'
      : `expires in ${data.daysLeft} days`
  return {
    subject: `Your ${data.service} ${when}, renew with PrimeKeys`,
    html: emailShell({
      heading: `Your ${data.service} ${when}`,
      intro: `Hi ${data.name.split(' ')[0]}, your ${data.service} plan with PrimeKeys ${when} (${data.expiryDate}). Renew now and we will keep your access running without a break, same WhatsApp delivery as last time.`,
      rows: [
        { label: 'Plan', value: data.service },
        { label: 'Expiry date', value: data.expiryDate },
      ],
      actionLabel: 'Renew on WhatsApp',
      actionUrl: `${WA}?text=${encodeURIComponent(`Hi! I'd like to renew my ${data.service}.`)}`,
      footerHtml: 'Already renewed? Ignore this email, and thank you.<br/>Do not want expiry emails? <a href="https://www.primekeys.app/portal?tab=preferences" style="color:#8a6d14;font-weight:600">Turn them off in your account</a>.',
    }),
  }
}

export function passwordResetOtpEmail(data: {
  name?: string
  otp: string
}) {
  return {
    subject: `${data.otp} is your PrimeKeys password reset code`,
    html: emailShell({
      heading: 'Reset your password',
      intro: `Hi${data.name ? ` ${data.name.split(' ')[0]}` : ''}, use this code on the PrimeKeys website to set a new password. It expires in 10 minutes and can be used once.`,
      code: data.otp,
      footerNote: 'Did not ask for this? Ignore this email, your password stays unchanged. PrimeKeys will never ask you to share this code by email or WhatsApp.',
    }),
  }
}

export function passwordChangedEmail(data: {
  name?: string
  timeIst: string
}) {
  return {
    subject: 'Your PrimeKeys password was changed',
    html: emailShell({
      heading: 'Password changed',
      intro: `Hi${data.name ? ` ${data.name.split(' ')[0]}` : ''}, the password for your PrimeKeys account was changed on ${data.timeIst} IST. All other sessions have been signed out. If this was you, no action is needed. If it was not, reset your password right away and message us on WhatsApp.`,
      actionLabel: 'Review my account',
      actionUrl: 'https://www.primekeys.app/portal',
      footerNote: 'We send this alert for account security. PrimeKeys will never ask for your password by email or WhatsApp.',
    }),
  }
}

export function ticketReceivedEmail(data: {
  name: string
  ticketId: string
}) {
  return {
    subject: 'We received your support message | PrimeKeys',
    html: emailShell({
      heading: 'Support message received',
      intro: `Thanks ${data.name.split(' ')[0]}, your message is with us. We reply during support hours, 10 AM to 10 PM IST, every day. For anything urgent about a live order, WhatsApp is faster.`,
      rows: [{ label: 'Ticket', value: data.ticketId.slice(-8).toUpperCase() }],
      actionLabel: 'Chat on WhatsApp',
      actionUrl: WA,
    }),
  }
}
