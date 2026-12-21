/**
 * Pure validation helpers for the OTP password reset flow. Kept free of
 * Firebase and email imports so they can be unit tested with plain Node.
 * passwordResetOtp.ts re-exports these, so callers do not change.
 */

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const email = raw.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

export function validateNewPassword(password: unknown): string | null {
  if (typeof password !== 'string') return 'Please enter a new password.'
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (password.length > 128) return 'Password must be 128 characters or fewer.'
  return null
}
