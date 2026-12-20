import { NextRequest, NextResponse } from 'next/server'
import { getConfig, updateConfig } from '@/lib/backend/firestore'
import { requireAuth, requireTeam, requireFounder } from '@/lib/backend/auth'
import Joi from 'joi'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const teamError = requireTeam(authResult.ctx)
  if (teamError) return teamError
  const limited = rateLimit(req, 'config-get', 60, 60000, authResult.ctx.uid)
  if (limited) return limited

  try {
    const config = await getConfig()
    // The config document also holds the WhatsApp/AiSensy API key. Only
    // the founder needs it (the dashboard Settings section that displays
    // and edits it is founder-only), so never send secret-looking fields
    // to cofounder/team/marketing roles.
    if (authResult.ctx.role !== 'founder') {
      for (const key of Object.keys(config)) {
        if (/api[-_]?key|secret|password|token/i.test(key)) delete config[key]
      }
    }
    return NextResponse.json(config)
  } catch (err) {
    console.error('getConfig error:', err)
    return NextResponse.json({ message: 'Failed to fetch config' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const founderError = requireFounder(authResult.ctx)
  if (founderError) return founderError
  const limited = rateLimit(req, 'config-put', 30, 60000, authResult.ctx.uid)
  if (limited) return limited

  try {
    const parsed = await readJsonBody(req)
    if (parsed.error) return parsed.error
    const body = parsed.body
    const schema = Joi.object({
      upiId:          Joi.string().allow('').optional(),
      whatsappNumber: Joi.string().allow('').optional(),
      waApiKey:       Joi.string().allow('').optional(),
      wiseLink:       Joi.string().allow('').optional(),
    })
    const { error, value } = schema.validate(body)
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })
    await updateConfig(value)
    return NextResponse.json({ message: 'Config updated' })
  } catch (err) {
    console.error('updateConfig error:', err)
    return NextResponse.json({ message: 'Failed to update config' }, { status: 500 })
  }
}
