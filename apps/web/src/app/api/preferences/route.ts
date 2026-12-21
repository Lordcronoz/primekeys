import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/backend/auth'
import { db } from '@/lib/backend/firestore'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'

/**
 * Account preferences for the signed-in customer.
 * Currently one setting: renewal reminder emails. It is stored on the
 * user profile and mirrored onto every client record for the same
 * email, because the renewal cron reads client records. The cron also
 * checks the user profile, so an opt-out survives a new client record
 * being created by a later order. No stored value means reminders on,
 * which keeps existing clients receiving them until they opt out.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const { uid, email } = authResult.ctx
  if (!uid) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const limited = rateLimit(req, 'preferences', 20, 60_000, uid)
  if (limited) return limited

  try {
    const parsed = await readJsonBody(req, 4 * 1024)
    if (parsed.error) return parsed.error
    const value = parsed.body?.renewalReminderEmails
    if (typeof value !== 'boolean') {
      return NextResponse.json({ message: 'Invalid preference' }, { status: 400 })
    }

    await db.collection('users').doc(uid).set(
      { renewalReminderEmails: value },
      { merge: true },
    )

    let clientsUpdated = 0
    if (email) {
      const variants = Array.from(new Set([email, email.toLowerCase()]))
      for (const variant of variants) {
        const snap = await db.collection('clients').where('email', '==', variant).get()
        if (snap.empty) continue
        const batch = db.batch()
        snap.docs.forEach(doc => batch.update(doc.ref, { renewalReminderEmails: value }))
        await batch.commit()
        clientsUpdated += snap.size
      }
    }

    return NextResponse.json({ renewalReminderEmails: value, clientsUpdated })
  } catch (err) {
    console.error('preferences error:', err)
    return NextResponse.json({ message: 'Could not save preference' }, { status: 500 })
  }
}
