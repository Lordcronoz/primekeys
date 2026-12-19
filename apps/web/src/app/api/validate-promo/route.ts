import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/backend/rateLimit'
import { validateReferralCode } from '@/lib/backend/firestore'

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'validate-promo', 20, 60000)
  if (limited) return limited
  try {
    const { code } = await req.json()
    if (typeof code !== 'string' || code.length < 3 || code.length > 20) return NextResponse.json({ valid: false, discount: 0 })
    const result = await validateReferralCode(code)
    // Never return the referrer's email to unauthenticated callers.
    return NextResponse.json({ valid: result.valid, discount: result.discount })
  } catch (err) {
    console.error('validatePromo error:', err)
    return NextResponse.json({ message: 'Failed to validate code' }, { status: 500 })
  }
}
