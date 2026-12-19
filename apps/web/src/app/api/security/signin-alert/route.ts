import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/backend/auth'
import { rateLimit } from '@/lib/backend/rateLimit'
import { sendSignInAlert } from '@/lib/backend/resend'

/**
 * Sends a "new sign-in" security email to the signed-in user's own
 * address. The recipient always comes from the verified ID token, never
 * from the request body, so this cannot be used to spam other people.
 */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'signin-alert', 5, 60 * 60_000)
  if (limited) return limited

  const authResult = await requireAuth(req)
  if (authResult.error) return authResult.error
  const email = authResult.ctx.email
  if (!email) return NextResponse.json({ message: 'No email on account' }, { status: 400 })

  const ua = req.headers.get('user-agent') || ''
  const device = /iPhone/.test(ua)
    ? 'iPhone'
    : /Android/.test(ua)
      ? 'Android phone'
      : /Macintosh/.test(ua)
        ? 'Mac'
        : /Windows/.test(ua)
          ? 'Windows PC'
          : /Linux/.test(ua)
            ? 'Linux computer'
            : 'Unknown device'
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Safari\//.test(ua)
        ? 'Safari'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : ''
  const city = req.headers.get('x-vercel-ip-city')
  const country = req.headers.get('x-vercel-ip-country')
  const location = [city ? decodeURIComponent(city) : '', country || '']
    .filter(Boolean)
    .join(', ') || undefined
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || undefined
  const timeIst = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  })

  try {
    await sendSignInAlert({
      to: email,
      device: browser ? `${device} · ${browser}` : device,
      location,
      ip,
      timeIst,
    })
  } catch (err) {
    // Never block sign-in because an alert email failed.
    console.error('[signin-alert] send failed:', err)
  }
  return NextResponse.json({ message: 'Alert queued' })
}
