import { db } from './firestore'
import {
  backupKey,
  decryptWithKey,
  encryptWithKey,
  encryptCredentialsForStorage,
  hasCustomerDataKey,
  isLegacyPlaintextCredentials,
} from './customerCrypto'

const encryptor = {
  encrypt: encryptCredentialsForStorage,
  hasKey: hasCustomerDataKey,
  isLegacy: isLegacyPlaintextCredentials,
}
import {
  sanitizeForExport,
  serializeValue,
  deserializeValue,
  RETENTION_DAYS,
} from './dataSanitize'

export { sanitizeForExport, serializeValue, deserializeValue, RETENTION_DAYS }

/**
 * Encrypted backups and retention for customer data.
 *
 * There is no free, no-signup cloud bucket we can safely write customer
 * data to from Vercel without Aaron creating an account, so the backup
 * design is: a founder-only download endpoint produces one encrypted
 * file, and Aaron stores it somewhere he controls (password manager
 * attachment, encrypted drive folder) on a weekly routine. See DATA.md.
 * Backups are never committed to git and never emailed in plain text.
 */

export const BACKUP_COLLECTIONS = ['clients', 'orders', 'payments', 'tickets', 'users', 'leads'] as const
export type BackupCollection = typeof BACKUP_COLLECTIONS[number]

export interface BackupFile {
  format: 'primekeys-encrypted-backup'
  version: 1
  createdAt: string
  counts: Record<string, number>
  droppedLegacyCredentials: number
  payload: string
}

export async function createEncryptedBackup(): Promise<BackupFile> {
  const collections: Record<string, Array<Record<string, any>>> = {}
  const counts: Record<string, number> = {}
  let droppedLegacyCredentials = 0

  for (const name of BACKUP_COLLECTIONS) {
    const snap = await db.collection(name).get()
    collections[name] = snap.docs.map(doc => {
      const { doc: safe, droppedCredentials } = sanitizeForExport(name, doc.data(), encryptor)
      if (droppedCredentials) droppedLegacyCredentials++
      return { id: doc.id, data: serializeValue(safe) }
    })
    counts[name] = collections[name].length
  }

  const plaintext = JSON.stringify({
    format: 'primekeys-backup-payload',
    version: 1,
    createdAt: new Date().toISOString(),
    collections,
  })

  return {
    format: 'primekeys-encrypted-backup',
    version: 1,
    createdAt: new Date().toISOString(),
    counts,
    droppedLegacyCredentials,
    payload: encryptWithKey(plaintext, backupKey()),
  }
}

export interface ParsedBackup {
  counts: Record<string, number>
  collections: Record<string, Array<{ id: string; data: Record<string, any> }>>
}

export function parseEncryptedBackup(file: any): ParsedBackup {
  if (!file || file.format !== 'primekeys-encrypted-backup' || file.version !== 1
    || typeof file.payload !== 'string') {
    throw new Error('Not a PrimeKeys encrypted backup file')
  }
  const payload = JSON.parse(decryptWithKey(file.payload, backupKey()))
  if (payload.format !== 'primekeys-backup-payload' || !payload.collections) {
    throw new Error('Backup payload is not recognised')
  }
  const collections: ParsedBackup['collections'] = {}
  const counts: Record<string, number> = {}
  for (const name of BACKUP_COLLECTIONS) {
    const docs = Array.isArray(payload.collections[name]) ? payload.collections[name] : []
    collections[name] = docs.filter(
      (d: any) => d && typeof d.id === 'string' && d.data && typeof d.data === 'object',
    )
    counts[name] = collections[name].length
  }
  return { counts, collections }
}

/**
 * Restore by merging documents back by id. Existing documents with the
 * same id are overwritten with the backup version; documents created
 * after the backup are left alone. Catalogue/config and secrets are
 * never part of a backup, so restore cannot resurrect an old API key.
 */
export async function restoreBackup(parsed: ParsedBackup): Promise<Record<string, number>> {
  const restored: Record<string, number> = {}
  for (const name of BACKUP_COLLECTIONS) {
    const docs = parsed.collections[name]
    let done = 0
    for (let i = 0; i < docs.length; i += 400) {
      const batch = db.batch()
      for (const doc of docs.slice(i, i + 400)) {
        const { doc: safe } = sanitizeForExport(name, deserializeValue(doc.data), encryptor)
        batch.set(db.collection(name).doc(doc.id), safe, { merge: true })
      }
      await batch.commit()
      done += Math.min(400, docs.length - i)
    }
    restored[name] = done
  }
  return restored
}

// Retention periods live in dataSanitize.ts. Deletion only happens
// when DATA_RETENTION_DELETE=true; otherwise counts only. See DATA.md.
function toMillis(value: any): number | null {
  if (!value) return null
  if (typeof value.toMillis === 'function') return value.toMillis()
  if (value instanceof Date) return value.getTime()
  const t = new Date(value).getTime()
  return Number.isNaN(t) ? null : t
}

export interface RetentionReport {
  dryRun: boolean
  candidates: Record<string, number>
  deleted: Record<string, number>
}

export async function runRetention(now = Date.now()): Promise<RetentionReport> {
  const deleteEnabled = process.env.DATA_RETENTION_DELETE === 'true'
  const candidates: Record<string, number> = {}
  const deleted: Record<string, number> = {}

  async function sweep(
    label: string,
    collection: string,
    isCandidate: (data: Record<string, any>) => boolean,
  ) {
    const snap = await db.collection(collection).get()
    const hits = snap.docs.filter(doc => isCandidate(doc.data()))
    candidates[label] = hits.length
    deleted[label] = 0
    if (!deleteEnabled) return
    for (let i = 0; i < hits.length; i += 400) {
      const batch = db.batch()
      hits.slice(i, i + 400).forEach(doc => batch.delete(doc.ref))
      await batch.commit()
      deleted[label] += Math.min(400, hits.length - i)
    }
  }

  const day = 86_400_000
  await sweep('leads', 'leads', data => {
    const created = toMillis(data.createdAt)
    return created !== null && now - created > RETENTION_DAYS.leads * day
      && !data.convertedOrderId
  })
  await sweep('closedTickets', 'tickets', data => {
    const closed = toMillis(data.closedAt) ?? toMillis(data.updatedAt) ?? toMillis(data.createdAt)
    return String(data.status || '').toLowerCase() === 'closed'
      && closed !== null && now - closed > RETENTION_DAYS.closedTickets * day
  })
  await sweep('expiredOtps', 'passwordResetOtps', data => {
    const expires = toMillis(data.expiresAt)
    return expires !== null && now - expires > RETENTION_DAYS.expiredOtps * day
  })
  await sweep('auditLogs', 'auditLogs', data => {
    const created = toMillis(data.createdAt)
    return created !== null && now - created > RETENTION_DAYS.auditLogs * day
  })

  return { dryRun: !deleteEnabled, candidates, deleted }
}
