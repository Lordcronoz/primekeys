import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/backend/firestore'
import { requireAuth, requireFounder } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'

/** Founder-only view of the latest audit log entries (no PII stored). */
export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const founderError = requireFounder(authResult.ctx)
  if (founderError) return founderError
  const limited = rateLimit(req, 'audit-log', 30, 60_000, authResult.ctx.uid)
  if (limited) return limited

  try {
    const snap = await db.collection('auditLogs')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()
    const entries = snap.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        actorUid: data.actorUid,
        actorRole: data.actorRole,
        action: data.action,
        targetType: data.targetType,
        targetId: data.targetId,
        meta: data.meta || {},
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      }
    })
    return NextResponse.json({ entries }, { headers: { 'Cache-Control': 'no-store, private' } })
  } catch (err) {
    console.error('[audit-log] error:', err)
    return NextResponse.json({ message: 'Failed to load audit log' }, { status: 500 })
  }
}
