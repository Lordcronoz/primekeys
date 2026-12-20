import { NextRequest, NextResponse } from 'next/server'
import { getTemplates, updateTemplates } from '@/lib/backend/firestore'
import { requireAuth, requireTeam } from '@/lib/backend/auth'
import Joi from 'joi'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const teamError = requireTeam(authResult.ctx)
  if (teamError) return teamError
  const limited = rateLimit(req, 'templates-get', 60, 60000, authResult.ctx.uid)
  if (limited) return limited

  try {
    const templates = await getTemplates()
    return NextResponse.json(templates)
  } catch (err) {
    console.error('getTemplates error:', err)
    return NextResponse.json({ message: 'Failed to fetch templates' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const teamError = requireTeam(authResult.ctx)
  if (teamError) return teamError
  const limited = rateLimit(req, 'templates-put', 30, 60000, authResult.ctx.uid)
  if (limited) return limited

  try {
    // Template bodies can be long, so this route gets a 64KB cap
    // instead of the default 16KB.
    const parsed = await readJsonBody(req, 64 * 1024)
    if (parsed.error) return parsed.error
    const body = parsed.body
    const schema = Joi.object({
      automation: Joi.array().items(Joi.object({
        id:     Joi.string().required(),
        trigger: Joi.string().required(),
        color:  Joi.string().required(),
        body:   Joi.string().required(),
      })).optional(),
    })
    const { error, value } = schema.validate(body)
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })
    await updateTemplates(value)
    return NextResponse.json({ message: 'Templates updated' })
  } catch (err) {
    console.error('updateTemplates error:', err)
    return NextResponse.json({ message: 'Failed to update templates' }, { status: 500 })
  }
}
