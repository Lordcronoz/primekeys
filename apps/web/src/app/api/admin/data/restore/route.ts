import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, requireFounder } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'
import { readJsonBody } from '@/lib/backend/requestBody'
import { parseEncryptedBackup, restoreBackup } from '@/lib/backend/dataProtection'
import { writeAuditLog } from '@/lib/backend/auditLog'

/**
 * Founder-only restore. Dry run by default: validates and decrypts the
 * backup and reports counts without writing. A real restore requires
 * { backup, dryRun: false, confirm: 'RESTORE' }.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const founderError = requireFounder(authResult.ctx)
  if (founderError) return founderError
  const limited = rateLimit(req, 'data-restore', 5, 60_000, authResult.ctx.uid)
  if (limited) return limited

  // Backups can be a few MB of ciphertext; cap well above that.
  const parsed = await readJsonBody(req, 10 * 1024 * 1024)
  if (parsed.error) return parsed.error

  try {
    const backup = parseEncryptedBackup(parsed.body?.backup)
    const dryRun = parsed.body?.dryRun !== false
    if (dryRun) {
      return NextResponse.json({ dryRun: true, counts: backup.counts })
    }
    if (parsed.body?.confirm !== 'RESTORE') {
      return NextResponse.json(
        { message: 'Send confirm: "RESTORE" with dryRun: false to restore' },
        { status: 400 },
      )
    }
    const restored = await restoreBackup(backup)
    await writeAuditLog(authResult.ctx, 'data.restore', 'backup', 'restore', {
      clients: restored.clients || 0,
      orders: restored.orders || 0,
    })
    return NextResponse.json({ dryRun: false, restored })
  } catch (err) {
    console.error('[data-restore] error:', err)
    return NextResponse.json(
      { message: 'Could not read that backup file. Check it is a PrimeKeys encrypted backup and the key has not changed.' },
      { status: 400 },
    )
  }
}
