/**
 * WhatsApp/AiSensy API key, server-side only.
 *
 * The key used to live in the catalogue/config Firestore document,
 * which the storefront reads from the browser, so it was effectively
 * public. It now comes from the WA_API_KEY environment variable in
 * Vercel. Rotate the old key in AiSensy: treat the stored one as
 * exposed. See DATA.md. Nothing in the current code sends via the
 * AiSensy API yet; this helper is the only sanctioned way to read it.
 */
export function getWhatsAppApiKey(): string | null {
  return process.env.WA_API_KEY || null
}

export function getWhatsAppAlertLink(data: { name: string; product: string; duration: number; total: number; currency: string; orderId: string }) {
  const message = encodeURIComponent(`🔔 *New PRIMEKEYS Order*\n\n*Order ID:* #${data.orderId.slice(-8).toUpperCase()}\n*Customer:* ${data.name}\n*Product:* ${data.product}\n*Duration:* ${data.duration} month${data.duration > 1 ? 's' : ''}\n*Total:* ${data.currency} ${data.total}\n\nAwaiting payment confirmation.`)
  return `https://wa.me/918111956481?text=${message}`
}

export function getCredentialsDeliveryLink(data: { phone: string; name: string; product: string; credentials: string }) {
  const message = encodeURIComponent(`Hi ${data.name}! 👋\n\nYour *${data.product}* subscription is ready.\n\n*Credentials:*\n${data.credentials}\n\nNeed help? Just reply here.\n\n,  PRIMEKEYS Team`)
  return `https://wa.me/${data.phone.replace(/\D/g, '')}?text=${message}`
}

export function getPaymentConfirmedLink(data: { phone: string; name: string; product: string; orderId: string }) {
  const message = encodeURIComponent(`Hi ${data.name}! ✅\n\nPayment confirmed for your *${data.product}* subscription.\n*Order:* #${data.orderId.slice(-8).toUpperCase()}\n\nYour credentials will be delivered within 5 minutes.\n\n,  PRIMEKEYS Team`)
  return `https://wa.me/${data.phone.replace(/\D/g, '')}?text=${message}`
}
