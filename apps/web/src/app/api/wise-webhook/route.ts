import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { rateLimit } from '@/lib/backend/rateLimit'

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
    // base64 signature over the raw body, verified with Wise's public
    // key (WISE_WEBHOOK_PUBLIC_KEY, PEM; literal \n escapes are
    // normalised). Verify before parsing, and fail closed in production
    // when the key is missing or unusable.
    const publicKey = (process.env.WISE_WEBHOOK_PUBLIC_KEY || '').replace(/\\n/g, '\n')
    if (!publicKey) {
      if (process.env.NODE_ENV === 'production') {
        console.error('WISE_WEBHOOK_PUBLIC_KEY not configured, rejecting webhook')
        return generic(500)
      }
      console.warn('Wise webhook: no public key configured, skipping signature verification')
    } else {
      const signature = req.headers.get('x-signature-sha256') || ''
      let verified = false
      try {
        verified = !!signature && crypto
          .createVerify('RSA-SHA256')
          .update(rawBody)
          .verify(publicKey, signature, 'base64')
      } catch (err) {
        console.error('Wise webhook signature verification error:', err)
        verified = false
      }
      if (!verified) return generic(401)
    }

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
