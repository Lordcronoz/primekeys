import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import {
  normalizeEmail,
  validateNewPassword,
  verifyPasswordResetOtp,
  OtpConfigError,
  OtpInvalidError,
} from '@/lib/backend/passwordResetOtp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Verify a password reset OTP and set the new password, entirely on
 * PrimeKeys. Wrong, expired, exhausted, and missing codes all return
 * the same generic error.
 */
export async function POST(req: NextRequest) {
  const ipLimited = rateLimit(req, 'pw-reset-verify-ip', 20, 60 * 60_000)
  if (ipLimited) return ipLimited

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 })
  }

  const data = body as { email?: unknown; otp?: unknown; newPassword?: unknown }
  const email = normalizeEmail(data?.email)
  if (!email) {
    return NextResponse.json(
      { message: 'Please enter a valid email address.' },
      { status: 400 },
    )
  }

  const otp = typeof data.otp === 'string' ? data.otp.trim() : ''
  if (!/^\d{6}$/.test(otp)) {
    return NextResponse.json(
      { message: 'Enter the 6-digit code from your email.' },
      { status: 400 },
    )
  }

  const passwordProblem = validateNewPassword(data.newPassword)
  if (passwordProblem) {
    return NextResponse.json({ message: passwordProblem }, { status: 400 })
  }

  const emailLimited = rateLimit(req, 'pw-reset-verify-email', 10, 60 * 60_000, email)
  if (emailLimited) return emailLimited

  try {
    await verifyPasswordResetOtp(email, otp, data.newPassword as string)
  } catch (err) {
    if (err instanceof OtpInvalidError) {
      return NextResponse.json(
        { message: 'That code is incorrect or has expired. Check the code, or request a new one.' },
        { status: 400 },
      )
    }
    if (err instanceof OtpConfigError) {
      return NextResponse.json(
        { message: 'Password reset is temporarily unavailable. Please message us on WhatsApp and we will help you back in.' },
        { status: 503 },
      )
    }
    console.error('[password-reset/verify] failed:', err)
    return NextResponse.json(
      { message: 'We could not reset your password right now. Please try again in a few minutes, or message us on WhatsApp.' },
      { status: 503 },
    )
  }

  return NextResponse.json({
    message: 'Your password has been changed. Sign in with your new password.',
  })
}
