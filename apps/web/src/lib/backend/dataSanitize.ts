// Encryption helpers are injected by the caller (dataProtection.ts)
// so this module stays import-free and unit testable with plain Node.
export interface CredentialEncryptor {
  encrypt: (value: unknown) => unknown
  hasKey: () => boolean
  isLegacy: (value: unknown) => boolean
}

/**
 * Pure helpers for backups and retention, kept free of Firestore
 * imports so they can be unit tested directly. See DATA.md.
 */

const SECRET_KEY = /api[-_]?key|secret|password|passwd|token|private[-_]?key/i

/** Convert Firestore values (timestamps etc.) into JSON-safe values. */
export function serializeValue(value: any): any {
  if (value === null || value === undefined) return value ?? null
  if (value instanceof Date) return { __type: 'date', value: value.toISOString() }
  if (typeof value?.toDate === 'function') {
    return { __type: 'timestamp', value: value.toDate().toISOString() }
  }
  if (Array.isArray(value)) return value.map(serializeValue)
  if (typeof value === 'object') {
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(value)) out[k] = serializeValue(v)
    return out
  }
  return value
}

export function deserializeValue(value: any): any {
  if (Array.isArray(value)) return value.map(deserializeValue)
  if (value && typeof value === 'object') {
    if (value.__type === 'timestamp' || value.__type === 'date') {
      const d = new Date(value.value)
      return Number.isNaN(d.getTime()) ? null : d
    }
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(value)) out[k] = deserializeValue(v)
    return out
  }
  return value
}

/**
 * Remove secret-looking fields from a document before export, except
 * the encrypted credentials field on clients, which is ciphertext and
 * is needed for a useful restore. Legacy plain-text credentials are
 * encrypted into the export when a key exists, otherwise dropped and
 * counted, so a backup file never becomes a plain-text password list.
 */
export function sanitizeForExport(
  collection: string,
  doc: Record<string, any>,
  encryptor?: CredentialEncryptor,
): { doc: Record<string, any>; droppedCredentials: boolean } {
  const out: Record<string, any> = {}
  let droppedCredentials = false
  for (const [key, value] of Object.entries(doc)) {
    if (collection === 'clients' && key === 'credentials') {
      if (encryptor?.isLegacy(value)) {
        if (encryptor.hasKey()) {
          out.credentials = encryptor.encrypt(value)
          out.credentialsStored = true
        } else {
          droppedCredentials = true
        }
      } else if (value && typeof value === 'object' && typeof value.enc === 'string') {
        out.credentials = value
      } else if (value) {
        droppedCredentials = true
      }
      continue
    }
    if (SECRET_KEY.test(key)) continue
    out[key] = value
  }
  return { doc: out, droppedCredentials }
}


export const RETENTION_DAYS = {
  leads: 180,          // cold leads with no order after 6 months
  closedTickets: 365,  // closed support tickets after 1 year
  expiredOtps: 1,      // password reset codes expire in 10 minutes
  auditLogs: 730,      // keep 2 years of audit history
} as const

