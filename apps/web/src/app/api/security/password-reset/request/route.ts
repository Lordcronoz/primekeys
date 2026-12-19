import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import {
  normalizeEmail,
  requestPasswordResetOtp,
  OtpConfigError,
} from '@/lib/backend/passwordResetOtp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const GENERIC_MESSAGE =
  'If an account exists for this email, a 6-digit reset code is on its way. Check your inbox and spam folder.'

/**
 * Request a password reset OTP by email, sent from PrimeKeys itself.
 * Enumeration-safe: the response is identical whether or not an account
 * exists for the email.
 */
export async function POST(req: NextRequest) {
  const ipLimited = rateLimit(req, 'pw-reset-request-ip', 10, 60 * 60_000)
  if (ipLimited) return ipLimited

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 })
  }

  const email = normalizeEmail((body as { email?: unknown })?.email)
  if (!email) {
    return NextResponse.json(
      { message: 'Please enter a valid email address.' },
      { status: 400 },
    )
  }

  const emailLimited = rateLimit(req, 'pw-reset-request-email', 5, 60 * 60_000, email)
  if (emailLimited) return emailLimited

  try {
    await requestPasswordResetOtp(email)
  } catch (err) {
    if (err instanceof OtpConfigError) {
      return NextResponse.json(
        { message: 'Password reset is temporarily unavailable. Please message us on WhatsApp and we will help you back in.' },
        { status: 503 },
      )
    }
    console.error('[password-reset/request] failed:', err)
    return NextResponse.json(
      { message: 'We could not send a reset code right now. Please try again in a few minutes, or message us on WhatsApp.' },
      { status: 503 },
    )
  }

  return NextResponse.json({ message: GENERIC_MESSAGE })
}
