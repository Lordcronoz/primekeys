import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, requireFounder } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'
import { createEncryptedBackup } from '@/lib/backend/dataProtection'
import { writeAuditLog } from '@/lib/backend/auditLog'
import { CustomerDataConfigError } from '@/lib/backend/customerCrypto'

/**
 * Founder-only encrypted backup download. The file is AES-256-GCM
 * encrypted; store it somewhere only Aaron controls. See DATA.md for
 * the weekly routine. There is no automatic cloud upload: no free
 * no-signup bucket is safe for customer data.
 */
export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const founderError = requireFounder(authResult.ctx)
  if (founderError) return founderError
  const limited = rateLimit(req, 'data-export', 5, 60_000, authResult.ctx.uid)
  if (limited) return limited

  try {
    const backup = await createEncryptedBackup()
    await writeAuditLog(authResult.ctx, 'data.export', 'backup', 'export', {
      clients: backup.counts.clients || 0,
      orders: backup.counts.orders || 0,
      droppedLegacyCredentials: backup.droppedLegacyCredentials,
    })
    const date = backup.createdAt.slice(0, 10)
    return new NextResponse(JSON.stringify(backup, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="primekeys-backup-${date}.json"`,
        'Cache-Control': 'no-store, private',
      },
    })
  } catch (err) {
    if (err instanceof CustomerDataConfigError) {
      return NextResponse.json(
        { message: 'Backup encryption key is not configured. Set CUSTOMER_DATA_ENCRYPTION_KEY in Vercel first. See DATA.md.' },
        { status: 503 },
      )
    }
    console.error('[data-export] error:', err)
    return NextResponse.json({ message: 'Backup export failed' }, { status: 500 })
  }
}
