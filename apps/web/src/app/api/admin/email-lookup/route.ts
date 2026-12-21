import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, db } from '@/lib/backend/firestore'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'
import { writeAuditLog } from '@/lib/backend/auditLog'
import { normalizeEmail } from '@/lib/backend/otpValidation'
import {
  hashEmailForAudit,
  isOpenTicket,
  shapeClient,
  shapeOrder,
  sortOrdersRecent,
} from '@/lib/backend/emailLookup'

/**
 * Admin email lookup: does this person exist in our database, and
 * what is their history with us?
 *
 * This exists so the public password-reset page can stay
 * enumeration-safe ("if an account exists...") while the team can
 * still answer the question privately. Verified team only, rate
 * limited, audit logged with the email hashed, and the response is
 * an allowlist: credentials, passwords, phone numbers and payment
 * references are never included.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const teamError = requireTeam(authResult.ctx)
  if (teamError) return teamError
  const limited = rateLimit(req, 'admin-email-lookup', 30, 60_000, authResult.ctx.uid)
  if (limited) return limited

  const parsed = await readJsonBody(req, 4 * 1024)
  if (parsed.error) return parsed.error
  const email = normalizeEmail(parsed.body?.email)
  if (!email) {
    return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 })
  }

  try {
    // Firebase Auth account, if any. Not-found is a normal answer.
    let account: {
      exists: boolean
      displayName: string | null
      emailVerified: boolean | null
      createdAt: string | null
      disabled: boolean | null
    } = { exists: false, displayName: null, emailVerified: null, createdAt: null, disabled: null }
    let canonicalEmail = email
    try {
      const user = await adminAuth.getUserByEmail(email)
      canonicalEmail = user.email?.toLowerCase() || email
      account = {
        exists: true,
        displayName: user.displayName || null,
        emailVerified: !!user.emailVerified,
        createdAt: user.metadata.creationTime
          ? new Date(user.metadata.creationTime).toISOString()
          : null,
        disabled: !!user.disabled,
      }
    } catch (err) {
      const code = (err as { code?: string })?.code
      if (code !== 'auth/user-not-found') throw err
    }

    // Stored emails may differ in case, so query both spellings and
    // dedupe by document id.
    const variants = Array.from(new Set([email, canonicalEmail]))
    const [clientDocs, orderDocs, ticketDocs] = await Promise.all([
      queryByEmail('clients', variants, 50),
      queryByEmail('orders', variants, 50),
      queryByEmail('tickets', variants, 100),
    ])

    const clients = clientDocs.map(doc => shapeClient(doc.id, doc.data))
    const orders = sortOrdersRecent(orderDocs.map(doc => shapeOrder(doc.id, doc.data))).slice(0, 10)
    const openTickets = ticketDocs.filter(doc => isOpenTicket(doc.data)).length
    const exists = account.exists || clients.length > 0 || orderDocs.length > 0

    // Audit before returning customer data, email hashed so the log
    // itself holds no PII. If the audit write fails, fail closed.
    await writeAuditLog(authResult.ctx, 'customer.lookup', 'customer', hashEmailForAudit(email), {
      exists,
      clients: clients.length,
      orders: orderDocs.length,
      openTickets,
    })

    return NextResponse.json(
      { email, exists, account, clients, orders, openTickets, totalOrders: orderDocs.length },
      { headers: { 'Cache-Control': 'no-store, private' } },
    )
  } catch (err) {
    console.error('[admin-email-lookup] error:', err)
    return NextResponse.json({ message: 'Lookup failed. Please try again.' }, { status: 500 })
  }
}

async function queryByEmail(
  collection: string,
  variants: string[],
  limit: number,
): Promise<{ id: string; data: Record<string, unknown> }[]> {
  const byId = new Map<string, Record<string, unknown>>()
  for (const variant of variants) {
    const snap = await db.collection(collection).where('email', '==', variant).limit(limit).get()
    snap.docs.forEach(doc => byId.set(doc.id, doc.data() as Record<string, unknown>))
  }
  return Array.from(byId.entries()).map(([id, data]) => ({ id, data }))
}
