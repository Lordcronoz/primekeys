import * as admin from 'firebase-admin'
import { db } from './firestore'
import type { AuthContext } from './auth'

/**
 * Append-only audit log for team actions that touch customer data.
 *
 * One document per action in `auditLogs`: who (uid + role, never email
 * or other PII), what action, which record id, and when. Values,
 * credentials, and secrets are never written here. Firestore rules must
 * deny client reads/writes on this collection (see DATA.md); only the
 * Admin SDK writes it, and only founders can read it via the API.
 */
export type AuditAction =
  | 'clients.list'
  | 'customer.lookup'
  | 'credentials.reveal'
  | 'credentials.migrate'
  | 'config.update'
  | 'order.activate'
  | 'order.status'
  | 'client.renew'
  | 'data.export'
  | 'data.restore'
  | 'retention.run'

export async function writeAuditLog(
  ctx: AuthContext,
  action: AuditAction,
  targetType: string,
  targetId: string,
  meta: Record<string, string | number | boolean> = {},
): Promise<void> {
  await db.collection('auditLogs').add({
    actorUid: ctx.uid || 'system',
    actorRole: ctx.role || 'system',
    action,
    targetType,
    targetId: String(targetId).slice(0, 128),
    meta,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })
}

/** Audit without letting a logging failure break a read-only action. */
export async function writeAuditLogBestEffort(
  ctx: AuthContext,
  action: AuditAction,
  targetType: string,
  targetId: string,
  meta: Record<string, string | number | boolean> = {},
): Promise<void> {
  try {
    await writeAuditLog(ctx, action, targetType, targetId, meta)
  } catch (err) {
    console.error('[audit] write failed:', action, err)
  }
}
