import { NextRequest, NextResponse } from 'next/server'
import { getConfig, updateConfig, db } from '@/lib/backend/firestore'
import * as admin from 'firebase-admin'
import { writeAuditLogBestEffort } from '@/lib/backend/auditLog'
import { getWhatsAppApiKey } from '@/lib/backend/whatsapp'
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
    // Secrets never leave the server, for any role. The WhatsApp key
    // lives in the WA_API_KEY env var now; the config document is read
    // by the storefront browser, so nothing secret may sit in it.
    const legacyWaKeyPresent = !!config.waApiKey
    for (const key of Object.keys(config)) {
      if (/api[-_]?key|secret|password|token/i.test(key)) delete config[key]
    }
    config.waApiKeyConfigured = !!getWhatsAppApiKey()
    config.waApiKeyLegacyInFirestore = legacyWaKeyPresent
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
      wiseLink:       Joi.string().allow('').optional(),
      // Accepted only so old dashboard builds do not error; dropped below.
      waApiKey:       Joi.string().allow('').optional(),
    })
    const { error, value } = schema.validate(body)
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })
    // A waApiKey sent by an old dashboard build is dropped, and any
    // legacy copy in Firestore is deleted, never stored again.
    const { waApiKey: _dropped, ...safeValue } = value as Record<string, any>
    await updateConfig(safeValue)
    await db.collection('catalogue').doc('config')
      .update({ waApiKey: admin.firestore.FieldValue.delete() })
      .catch(() => {})
    await writeAuditLogBestEffort(authResult.ctx, 'config.update', 'catalogue', 'config', {
      fields: Object.keys(safeValue).join(',').slice(0, 120),
    })
    return NextResponse.json({ message: 'Config updated' })
  } catch (err) {
    console.error('updateConfig error:', err)
    return NextResponse.json({ message: 'Failed to update config' }, { status: 500 })
  }
}
