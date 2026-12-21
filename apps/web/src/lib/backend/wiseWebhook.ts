import crypto from 'crypto'

/**
 * Wise webhook signature verification.
 *
 * Wise signs webhook deliveries with RSA-SHA256: the
 * X-Signature-SHA256 header is a base64 signature over the raw
 * request body. The matching production public key is published by
 * Wise itself in its developer documentation, so it is embedded
 * here as the default. It is a public key, not a secret, and needs
 * no Vercel variable and no step from Aaron:
 * https://docs.wise.com/guides/developer/webhooks/event-handling
 * (verified 2026-12-21).
 *
 * WISE_WEBHOOK_PUBLIC_KEY remains as an optional override only,
 * for example to use the Wise sandbox key in a test environment or
 * if Wise rotates its production key before this file is updated.
 * PayPal is the main payment method; Wise is the backup option, so
 * this route stays verified and fail-closed either way.
 */
export const WISE_PRODUCTION_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvO8vXV+JksBzZAY6GhSO
XdoTCfhXaaiZ+qAbtaDBiu2AGkGVpmEygFmWP4Li9m5+Ni85BhVvZOodM9epgW3F
bA5Q1SexvAF1PPjX4JpMstak/QhAgl1qMSqEevL8cmUeTgcMuVWCJmlge9h7B1CS
D4rtlimGZozG39rUBDg6Qt2K+P4wBfLblL0k4C4YUdLnpGYEDIth+i8XsRpFlogx
CAFyH9+knYsDbR43UJ9shtc42Ybd40Afihj8KnYKXzchyQ42aC8aZ/h5hyZ28yVy
Oj3Vos0VdBIs/gAyJ/4yyQFCXYte64I7ssrlbGRaco4nKF3HmaNhxwyKyJafz19e
HwIDAQAB
-----END PUBLIC KEY-----`

/**
 * Resolve the verification key: the optional env override when set
 * (literal \n escapes normalised, so a one-line Vercel value works),
 * otherwise Wise's published production key.
 */
export function resolveWisePublicKey(
  envValue: string | undefined = process.env.WISE_WEBHOOK_PUBLIC_KEY,
): string {
  const override = (envValue || '').replace(/\\n/g, '\n').trim()
  return override || WISE_PRODUCTION_PUBLIC_KEY
}

/**
 * Verify a Wise delivery against the raw body. Returns false for a
 * missing, malformed, or non-matching signature, and for an
 * unusable key. Never throws: callers fail closed on false.
 */
export function verifyWiseSignature(
  rawBody: string,
  signature: string | null | undefined,
  publicKey: string = resolveWisePublicKey(),
): boolean {
  if (!signature) return false
  try {
    return crypto
      .createVerify('RSA-SHA256')
      .update(rawBody)
      .verify(publicKey, signature, 'base64')
  } catch {
    return false
  }
}
