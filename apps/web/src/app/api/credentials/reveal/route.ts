import { NextRequest, NextResponse } from 'next/server'
import { getClient, updateClient } from '@/lib/backend/firestore'
import { requireAuth } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'
import {
  decryptStoredCredentials,
  isLegacyPlaintextCredentials,
  hasCustomerDataKey,
  CustomerDataConfigError,
  CustomerDataDecryptError,
} from '@/lib/backend/customerCrypto'
import { writeAuditLog } from '@/lib/backend/auditLog'

/**
 * Reveal delivered subscription credentials for one client record.
 *
 * The browser never receives credentials from Firestore directly: they
 * are stored encrypted, and this endpoint decrypts server-side only
 * for the account owner (verified email matching the client record)
 * or a founder/cofounder. Every reveal is audit logged. Legacy
 * plain-text records are re-encrypted on reveal when a key is set.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const ctx = authResult.ctx
  const limited = rateLimit(req, 'credentials-reveal', 20, 60_000, ctx.uid)
  if (limited) return limited

  const parsed = await readJsonBody(req)
  if (parsed.error) return parsed.error
  const clientId = String(parsed.body?.clientId || '').trim()
  if (!clientId || clientId.length > 128) {
    return NextResponse.json({ message: 'clientId required' }, { status: 400 })
  }

  try {
    const client: Record<string, any> | null = await getClient(clientId)
    if (!client) return NextResponse.json({ message: 'Not found' }, { status: 404 })

    const isFounder = ctx.role === 'founder' || ctx.role === 'cofounder'
    const isOwner = !!ctx.emailVerified && !!ctx.email
      && String(client.email || '').trim().toLowerCase() === ctx.email.trim().toLowerCase()
    if (!isFounder && !isOwner) {
      return NextResponse.json({ message: 'Not found' }, { status: 404 })
    }

    const credentials = decryptStoredCredentials(client.credentials)
    if (!credentials) {
      return NextResponse.json({ message: 'No credentials stored for this subscription' }, { status: 404 })
    }

    // Audit before returning secrets: if the log write fails, fail closed.
    await writeAuditLog(ctx, 'credentials.reveal', 'clients', clientId, {
      by: isFounder ? 'founder' : 'owner',
      legacyPlaintext: isLegacyPlaintextCredentials(client.credentials),
    })

    if (isLegacyPlaintextCredentials(client.credentials) && hasCustomerDataKey()) {
      // Opportunistic migration. updateClient encrypts on write.
      updateClient(clientId, { credentials }).catch(err =>
        console.error('[credentials-reveal] re-encrypt failed:', err),
      )
    }

    return NextResponse.json(
      { credentials },
      { headers: { 'Cache-Control': 'no-store, private' } },
    )
  } catch (err) {
    if (err instanceof CustomerDataConfigError) {
      console.error('[credentials-reveal] not configured:', err.message)
      return NextResponse.json(
        { message: 'Credential storage is not configured yet. Please contact support on WhatsApp.' },
        { status: 503 },
      )
    }
    if (err instanceof CustomerDataDecryptError) {
      console.error('[credentials-reveal] decrypt failed for', clientId)
      return NextResponse.json(
        { message: 'Could not read stored credentials. Please contact support on WhatsApp.' },
        { status: 500 },
      )
    }
    console.error('[credentials-reveal] error:', err)
    return NextResponse.json({ message: 'Failed to load credentials' }, { status: 500 })
  }
}
