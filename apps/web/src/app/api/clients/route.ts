import { NextRequest, NextResponse } from 'next/server'
import { getClients } from '@/lib/backend/firestore'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'
import { writeAuditLogBestEffort } from '@/lib/backend/auditLog'

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const teamError = requireTeam(authResult.ctx)
  if (teamError) return teamError
  const limited = rateLimit(req, 'clients', 60, 60000, authResult.ctx.uid)
  if (limited) return limited

  try {
    const clients = await getClients()
    // Client records can carry stored subscription credentials
    // (credentials: { email, password }). No admin UI consumer reads
    // them (the client table shows name, services, expiry, tier, notes),
    // so strip credential/secret fields for every role instead of
    // sending every client's password to any team login.
    const sanitized = clients.map(client => {
      const safe: Record<string, any> = { ...client }
      for (const key of Object.keys(safe)) {
        if (/credentials|password|passwd|secret|api[-_]?key|accessToken|refreshToken/i.test(key)) {
          delete safe[key]
        }
      }
      return safe
    })
    await writeAuditLogBestEffort(authResult.ctx, 'clients.list', 'clients', 'all', { count: sanitized.length })
    return NextResponse.json(sanitized)
  } catch (err) {
    console.error('getClients error:', err)
    return NextResponse.json({ message: 'Failed to fetch clients' }, { status: 500 })
  }
}
