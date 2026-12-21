import { NextRequest, NextResponse } from 'next/server'
import { createLead } from '@/lib/backend/firestore'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import { leadSchema } from '@/lib/backend/validate'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'

export async function POST(req: NextRequest) {
  try {
    const authResult = await requireAuth(req)
    if (authResult.error) return authResult.error
    const teamError = requireTeam(authResult.ctx)
    if (teamError) return teamError
    const limited = rateLimit(req, 'lead', 30, 60000, authResult.ctx.uid)
    if (limited) return limited

    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    // stripUnknown so stray fields from older clients are dropped
    // instead of stored, only the validated value is saved.
    const { error, value } = leadSchema.validate(parsed.body, { abortEarly: false, stripUnknown: true })
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })

    const leadId = await createLead(value)
    return NextResponse.json({ message: 'Lead added', leadId }, { status: 201 })
  } catch (err) {
    console.error('createLead error:', err)
    return NextResponse.json({ message: 'Failed to add lead' }, { status: 500 })
  }
}
