import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { runRetention } from '@/lib/backend/dataProtection'
import { writeAuditLogBestEffort } from '@/lib/backend/auditLog'

/**
 * Weekly retention sweep (Vercel Cron, free on Hobby).
 * Dry run by default: it only counts and logs what would be deleted.
 * Deletion starts only when DATA_RETENTION_DELETE=true is set in
 * Vercel, after Aaron has seen the dry-run counts. See DATA.md.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || secret.length < 32) {
    console.error('[data-retention] CRON_SECRET missing or shorter than 32 characters')
    return NextResponse.json({ message: 'Service unavailable' }, { status: 500 })
  }
  const provided = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(secret, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const report = await runRetention()
    console.log('[data-retention]', JSON.stringify(report))
    await writeAuditLogBestEffort(
      { uid: 'cron', role: 'system' },
      'retention.run',
      'retention',
      report.dryRun ? 'dry-run' : 'delete',
      {
        leads: report.candidates.leads || 0,
        closedTickets: report.candidates.closedTickets || 0,
        expiredOtps: report.candidates.expiredOtps || 0,
      },
    )
    return NextResponse.json(report)
  } catch (err) {
    console.error('[data-retention] run failed:', err)
    return NextResponse.json({ message: 'Service unavailable' }, { status: 500 })
  }
}
