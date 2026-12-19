import crypto from 'crypto'
import * as admin from 'firebase-admin'
import { adminAuth, getDb } from './firestore'
import { sendPasswordChanged, sendPasswordResetOtp } from './resend'

/**
 * OTP password reset, fully on PrimeKeys (no Firebase-hosted pages or
 * Firebase-branded email).
 *
 * Security properties:
 * - 6-digit code from crypto.randomInt, 10-minute expiry.
 * - Only an HMAC-SHA256 of the code is stored (keyed with a server
 *   secret, bound to uid + email), never the code itself.
 * - One active code per account: a new request replaces the old code.
 * - Max 5 verification attempts, then the code is destroyed.
 * - 60-second resend cooldown and max 5 sends per account per hour,
 *   enforced in Firestore so they hold across serverless instances.
 * - Enumeration-safe: the request endpoint answers identically whether
 *   or not an account exists, and only ever emails the account address.
 * - Code is consumed in a transaction before the password is changed,
 *   so it cannot be replayed. Refresh tokens are revoked on reset.
 * - Codes and passwords are never logged.
 *
 * Required server env (Vercel): FIREBASE_SERVICE_ACCOUNT, RESEND_API_KEY,
 * RESEND_FROM (verified domain), PASSWORD_RESET_OTP_SECRET (long random
 * string; falls back to ADMIN_SECRET if unset).
 */

const OTP_TTL_MS = 10 * 60_000
const RESEND_COOLDOWN_MS = 60_000
const MAX_SENDS_PER_HOUR = 5
const MAX_ATTEMPTS = 5
const COLLECTION = 'passwordResetOtps'

export class OtpConfigError extends Error {}
export class OtpInvalidError extends Error {}

function otpSecret(): string {
  const secret = process.env.PASSWORD_RESET_OTP_SECRET || process.env.ADMIN_SECRET
  if (!secret || secret.length < 16) {
    throw new OtpConfigError('Password reset is not configured')
  }
  return secret
}

export function assertOtpConfigured(): void {
  otpSecret()
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    throw new OtpConfigError('Password reset is not configured')
  }
  if (!process.env.RESEND_API_KEY) {
    throw new OtpConfigError('Password reset is not configured')
  }
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const email = raw.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

function docIdFor(email: string): string {
  return crypto.createHash('sha256').update(email).digest('hex')
}

function hashOtp(uid: string, email: string, otp: string): string {
  return crypto
    .createHmac('sha256', otpSecret())
    .update(`${uid}:${email}:${otp}`)
    .digest('hex')
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8')
  const bb = Buffer.from(b, 'utf8')
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}

interface OtpDoc {
  uid: string
  email: string
  otpHash: string
  expiresAt: admin.firestore.Timestamp
  attempts: number
  lastSentAt: admin.firestore.Timestamp
  sendCount: number
  sendWindowStart: admin.firestore.Timestamp
}

/**
 * Request a reset code. Always resolves the same way whether or not the
 * account exists; throws OtpConfigError only when the server itself is
 * not configured (which reveals nothing about the account).
 */
export async function requestPasswordResetOtp(email: string): Promise<void> {
  assertOtpConfigured()

  let user: admin.auth.UserRecord | null = null
  try {
    user = await adminAuth.getUserByEmail(email)
  } catch (err) {
    const code = (err as { code?: string })?.code
    if (code !== 'auth/user-not-found') throw err
  }

  if (!user || user.disabled || !user.email) {
    // Do comparable work so timing does not reveal account existence.
    hashOtp('none', email, '000000')
    await new Promise(r => setTimeout(r, 250))
    return
  }

  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
  const now = Date.now()
  const ref = getDb().collection(COLLECTION).doc(docIdFor(email))

  const shouldSend = await getDb().runTransaction(async tx => {
    const snap = await tx.get(ref)
    const existing = snap.exists ? (snap.data() as OtpDoc) : null

    let sendCount = 1
    let sendWindowStart = now
    if (existing) {
      const lastSent = existing.lastSentAt.toMillis()
      if (now - lastSent < RESEND_COOLDOWN_MS) return false
      const windowStart = existing.sendWindowStart.toMillis()
      if (now - windowStart < 60 * 60_000) {
        if (existing.sendCount >= MAX_SENDS_PER_HOUR) return false
        sendCount = existing.sendCount + 1
        sendWindowStart = windowStart
      }
    }

    tx.set(ref, {
      uid: user!.uid,
      email,
      otpHash: hashOtp(user!.uid, email, otp),
      expiresAt: admin.firestore.Timestamp.fromMillis(now + OTP_TTL_MS),
      attempts: 0,
      lastSentAt: admin.firestore.Timestamp.fromMillis(now),
      sendCount,
      sendWindowStart: admin.firestore.Timestamp.fromMillis(sendWindowStart),
    } satisfies OtpDoc)
    return true
  })

  if (!shouldSend) return

  try {
    await sendPasswordResetOtp({
      to: user.email,
      name: user.displayName || undefined,
      otp,
    })
  } catch (err) {
    // Do not leave a live code the user never received.
    await ref.delete().catch(() => {})
    throw err
  }
}

/**
 * Verify a code and set the new password. Throws OtpInvalidError for a
 * wrong, expired, exhausted, or missing code (one generic message).
 */
export async function verifyPasswordResetOtp(
  email: string,
  otp: string,
  newPassword: string,
): Promise<void> {
  assertOtpConfigured()

  const ref = getDb().collection(COLLECTION).doc(docIdFor(email))
  const now = Date.now()

  const uid = await getDb().runTransaction(async tx => {
    const snap = await tx.get(ref)
    if (!snap.exists) throw new OtpInvalidError('invalid')
    const data = snap.data() as OtpDoc

    if (data.email !== email || data.expiresAt.toMillis() <= now || data.attempts >= MAX_ATTEMPTS) {
      tx.delete(ref)
      throw new OtpInvalidError('invalid')
    }

    const candidate = hashOtp(data.uid, email, otp)
    if (!timingSafeEqualHex(candidate, data.otpHash)) {
      const attempts = data.attempts + 1
      if (attempts >= MAX_ATTEMPTS) tx.delete(ref)
      else tx.update(ref, { attempts })
      throw new OtpInvalidError('invalid')
    }

    // Consume before changing the password so the code cannot replay.
    tx.delete(ref)
    return data.uid
  })

  await adminAuth.updateUser(uid, { password: newPassword })
  // Sign out every existing session; the user signs in with the new
  // password. Best effort: the password change already succeeded.
  await adminAuth.revokeRefreshTokens(uid).catch(() => {})

  // Notify the account owner. Best effort, never blocks the reset.
  try {
    const user = await adminAuth.getUser(uid)
    if (user.email) {
      const timeIst = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric', month: 'short', year: 'numeric',
        hour: 'numeric', minute: '2-digit', hour12: true,
      })
      await sendPasswordChanged({ to: user.email, name: user.displayName || undefined, timeIst })
    }
  } catch {
    // Notification failure must not fail a completed reset.
  }
}

export function validateNewPassword(password: unknown): string | null {
  if (typeof password !== 'string') return 'Please enter a new password.'
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (password.length > 128) return 'Password must be 128 characters or fewer.'
  return null
}
