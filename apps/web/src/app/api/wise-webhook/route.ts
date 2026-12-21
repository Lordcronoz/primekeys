import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { verifyWiseSignature } from '@/lib/backend/wiseWebhook'

const MAX_BODY_BYTES = 64 * 1024
const DEDUPE_TTL_MS = 24 * 60 * 60 * 1000
const MAX_DELIVERIES = 10_000
// Best-effort in-memory dedupe of Wise delivery IDs, per instance.
const seenDeliveries = new Map<string, number>()

function generic(status: number) {
  return NextResponse.json({ message: 'Webhook rejected' }, { status })
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'wise-webhook', 60, 60000)
  if (limited) return limited
  try {
    const declared = Number(req.headers.get('content-length') || 0)
    if (declared > MAX_BODY_BYTES) return generic(413)
    const rawBody = await req.text()
    if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) return generic(413)

    // Wise signs webhooks with RSA-SHA256: X-Signature-SHA256 is a
    // base64 signature over the raw body. Verification uses Wise's
    // published production public key, embedded in
    // lib/backend/wiseWebhook.ts, so no env var is required
    // (WISE_WEBHOOK_PUBLIC_KEY is an optional override, e.g. for
    // sandbox). Verify before parsing, fail closed on any bad or
    // missing signature, in every environment.
    const verified = verifyWiseSignature(rawBody, req.headers.get('x-signature-sha256'))
    if (!verified) return generic(401)

    // Dedupe only after verification, so forged deliveries cannot
    // poison the ID set and block real ones.
    const deliveryId = req.headers.get('x-delivery-id')
    if (deliveryId) {
      const now = Date.now()
      if ((seenDeliveries.get(deliveryId) || 0) > now) {
        return NextResponse.json({ message: 'Webhook received' })
      }
      if (seenDeliveries.size >= MAX_DELIVERIES) {
        for (const [id, expiry] of seenDeliveries) {
          if (expiry <= now) seenDeliveries.delete(id)
        }
      }
      seenDeliveries.set(deliveryId, now + DEDUPE_TTL_MS)
    }

    let body: any
    try {
      body = JSON.parse(rawBody)
    } catch {
      return generic(400)
    }
    const { data } = body || {}
    if (!data?.resource?.id) return generic(400)

    // Log-only for now: no order state changes from Wise webhooks yet.
    console.log('Wise webhook received for resource:', data.resource.id)
    return NextResponse.json({ message: 'Webhook received' })
  } catch (err) {
    console.error('wiseWebhook error:', err)
    return generic(500)
  }
}
