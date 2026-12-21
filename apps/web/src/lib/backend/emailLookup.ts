import crypto from 'crypto'

/**
 * Pure shaping helpers for the admin email lookup. Kept free of
 * Firebase imports so they can be unit tested with plain Node.
 *
 * Only an allowlist of fields ever leaves the server. Credentials,
 * passwords, phone numbers, payment references and every other stored
 * field are dropped here, whatever the documents contain.
 */

export interface LookupClient {
  id: string
  product: string | null
  plan: string | null
  status: string | null
  expiryDate: string | null
}

export interface LookupOrder {
  id: string
  product: string | null
  amount: number | null
  currency: string | null
  status: string | null
  createdAt: string | null
}

/** Audit logs never store PII, so the looked-up email is hashed. */
export function hashEmailForAudit(email: string): string {
  return crypto.createHash('sha256').update(email).digest('hex').slice(0, 32)
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/** Firestore Timestamp, Date, epoch millis or ISO string to ISO. */
export function toIso(value: unknown): string | null {
  if (!value) return null
  if (typeof value === 'string') {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  if (typeof value === 'number') {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  const ts = value as { toDate?: unknown; seconds?: unknown }
  if (typeof ts.toDate === 'function') {
    const d = (ts.toDate as () => Date)()
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d.toISOString() : null
  }
  if (typeof ts.seconds === 'number') {
    return new Date(ts.seconds * 1000).toISOString()
  }
  return null
}

export function shapeClient(id: string, data: Record<string, unknown>): LookupClient {
  const services = Array.isArray(data.services)
    ? data.services.filter((s): s is string => typeof s === 'string' && !!s.trim())
    : []
  return {
    id,
    product: str(data.service) || str(data.productId) || (services.length ? services.join(', ') : null),
    plan: str(data.plan) || (typeof data.duration === 'number' ? `${data.duration} Months` : null),
    status: str(data.status),
    expiryDate: toIso(data.expiryDate) || toIso(data.expiry),
  }
}

export function shapeOrder(id: string, data: Record<string, unknown>): LookupOrder {
  const total = typeof data.total === 'number' ? data.total : Number(data.total)
  return {
    id,
    product: str(data.product),
    amount: Number.isFinite(total) ? total : null,
    currency: str(data.currency),
    status: str(data.status),
    createdAt: toIso(data.createdAt),
  }
}

const OPEN_TICKET_STATUSES = new Set(['open', 'pending', 'in-progress', 'in_progress', 'new'])

export function isOpenTicket(data: Record<string, unknown>): boolean {
  const status = str(data.status)?.toLowerCase()
  // Tickets are created with status 'open'; a missing status is an
  // old record that was never closed, so it still counts as open.
  if (!status) return true
  return OPEN_TICKET_STATUSES.has(status)
}

/** Newest first, records without a date last. */
export function sortOrdersRecent(orders: LookupOrder[]): LookupOrder[] {
  return [...orders].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
}
