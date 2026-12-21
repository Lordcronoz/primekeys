import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/backend/firestore'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import { clientSchema } from '@/lib/backend/validate'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'

export async function POST(req: NextRequest) {
  try {
    const authResult = await requireAuth(req)
    if (authResult.error) return authResult.error
    const teamError = requireTeam(authResult.ctx)
    if (teamError) return teamError
    const limited = rateLimit(req, 'client', 30, 60000, authResult.ctx.uid)
    if (limited) return limited

    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const { error, value } = clientSchema.validate(parsed.body, { abortEarly: false })
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })

    const clientId = await createClient(value)
    return NextResponse.json({ message: 'Client added', clientId }, { status: 201 })
  } catch (err) {
    console.error('createClient error:', err)
    return NextResponse.json({ message: 'Failed to add client' }, { status: 500 })
  }
}
