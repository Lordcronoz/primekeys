import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { db, getClients, updateClient } from '@/lib/backend/firestore'
import { sendRenewalReminder } from '@/lib/backend/resend'

/**
 * Daily renewal reminders (Vercel Cron, free on Hobby: 1 run/day).
 * Protected by CRON_SECRET, Vercel sends it as a Bearer token.
 * Sends at most one reminder per client per expiry cycle by stamping
 * lastRenewalReminderFor with the expiry date it reminded about.
 * Resend free tier is 100 emails/day, so cap each run at 80 sends.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  // A short secret is as good as no secret; fail closed and generic.
  if (!secret || secret.length < 32) {
    console.error('[renewal-reminders] CRON_SECRET missing or shorter than 32 characters')
    return NextResponse.json({ message: 'Service unavailable' }, { status: 500 })
  }
  const provided = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(secret, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const now = Date.now()
    const clients = await getClients()
    // Explicit opt-outs from user profiles, so turning reminders off in
    // the portal still applies if a later order created a fresh client
    // record. Clients with no stored preference keep receiving
    // reminders (grandfathered) until they opt out.
    const optedOut = new Set<string>()
    try {
      const snap = await db.collection('users')
        .where('renewalReminderEmails', '==', false).get()
      snap.docs.forEach(doc => {
        const email = String(doc.data().email || '').trim().toLowerCase()
        if (email) optedOut.add(email)
      })
    } catch (err) {
      console.error('[renewal-reminders] opt-out lookup failed:', err)
    }
    let sent = 0
    let skipped = 0

    for (const client of clients as Record<string, any>[]) {
      if (sent >= 80) break
      if (
        !client.email || !client.expiryDate || client.status === 'suspended' ||
        client.renewalReminderEmails === false ||
        optedOut.has(String(client.email).trim().toLowerCase())
      ) {
        skipped++
        continue
      }
      const expiry = new Date(client.expiryDate)
      if (Number.isNaN(expiry.getTime())) { skipped++; continue }
      const daysLeft = Math.ceil((expiry.getTime() - now) / 86_400_000)
      if (daysLeft < 0 || daysLeft > 3) { skipped++; continue }
      if (client.lastRenewalReminderFor === client.expiryDate) { skipped++; continue }

      try {
        await sendRenewalReminder({
          to: client.email,
          name: client.name || 'there',
          service: client.service || 'subscription',
          expiryDate: expiry.toLocaleDateString('en-IN', {
            day: 'numeric', month: 'long', year: 'numeric',
          }),
          daysLeft,
        })
        await updateClient(client.id, { lastRenewalReminderFor: client.expiryDate })
        sent++
      } catch (err) {
        console.error('[renewal-reminders] send failed for client', client.id, err)
        skipped++
      }
    }

    return NextResponse.json({ sent, skipped })
  } catch (err) {
    console.error('[renewal-reminders] run failed:', err)
    return NextResponse.json({ message: 'Service unavailable' }, { status: 500 })
  }
}
