import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-signature-sha256')
    const secret    = process.env.WISE_WEBHOOK_SECRET
    // Verify against the RAW body — re-serialising parsed JSON changes
    // whitespace/key order and breaks (or weakens) signature checks.
    const rawBody = await req.text()
    const body = JSON.parse(rawBody)

    if (!secret) {
      if (process.env.NODE_ENV === 'production') {
        console.error('WISE_WEBHOOK_SECRET not configured — rejecting webhook')
        return NextResponse.json({ message: 'Webhook secret not configured' }, { status: 500 })
      }
      console.warn('Wise webhook: no secret configured, skipping signature verification')
      return NextResponse.json({ message: 'Webhook received (no verification)' })
    }

    const digest = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
    const sigBuf = Buffer.from(signature || '', 'utf8')
    const digBuf = Buffer.from(digest, 'utf8')
    if (sigBuf.length !== digBuf.length || !crypto.timingSafeEqual(sigBuf, digBuf)) {
      return NextResponse.json({ message: 'Invalid signature' }, { status: 401 })
    }

    const { data } = body
    if (!data?.resource?.id) return NextResponse.json({ message: 'Invalid webhook payload' }, { status: 400 })

    console.log('Wise webhook received for resource:', data.resource.id)
    return NextResponse.json({ message: 'Webhook received' })
  } catch (err) {
    console.error('wiseWebhook error:', err)
    return NextResponse.json({ message: 'Webhook processing failed' }, { status: 500 })
  }
}
