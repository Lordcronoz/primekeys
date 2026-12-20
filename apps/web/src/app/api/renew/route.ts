import { NextRequest, NextResponse } from 'next/server'
import { updateClient } from '@/lib/backend/firestore'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import { renewSchema } from '@/lib/backend/validate'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'
import { writeAuditLogBestEffort } from '@/lib/backend/auditLog'

export async function POST(req: NextRequest) {
  try {
    const authResult = await requireAuth(req)
    if (authResult.error) return authResult.error
    const teamError = requireTeam(authResult.ctx)
    if (teamError) return teamError
    const limited = rateLimit(req, 'renew', 30, 60000, authResult.ctx.uid)
    if (limited) return limited

    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const { error, value } = renewSchema.validate(parsed.body, { abortEarly: false })
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })

    const { clientId, newExpiry, charge } = value
    await updateClient(clientId, { expiryDate: newExpiry, charge, status: 'active' })
    await writeAuditLogBestEffort(authResult.ctx, 'client.renew', 'clients', clientId)
    return NextResponse.json({ message: 'Subscription renewed' })
  } catch (err) {
    console.error('renew error:', err)
    return NextResponse.json({ message: 'Failed to renew' }, { status: 500 })
  }
}
