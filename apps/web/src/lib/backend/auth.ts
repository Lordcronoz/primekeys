import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { adminAuth } from './firestore'

const TEAM_ROLES: Record<string, string> = {
  'aaronjthomas.cj@gmail.com':          'founder',
  'nicholsonvargheese81939@gmail.com':  'cofounder',
  'devikaprasannan089@gmail.com':        'team',
  'shayanika7@gmail.com':                'marketing',
}

export function isTeamEmail(email?: string | null): boolean {
  return !!email && email in TEAM_ROLES
}

export interface AuthContext {
  uid?:   string
  email?: string
  role?:  string
  emailVerified?: boolean
}

export async function requireAuth(req: NextRequest): Promise<{ ctx: AuthContext; error?: NextResponse }> {
  const header = req.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) {
    return { ctx: {}, error: NextResponse.json({ message: 'Unauthorized' }, { status: 401 }) }
  }
  const token = header.split(' ')[1]
  try {
    const decoded = await adminAuth.verifyIdToken(token, true)
    return {
      ctx: {
        uid:   decoded.uid,
        email: decoded.email,
        // Team role requires a verified email, otherwise anyone could
        // pre-register a team address with a password and inherit access.
        emailVerified: !!decoded.email_verified,
        role:  decoded.email_verified ? (TEAM_ROLES[decoded.email || ''] || 'client') : 'client',
      },
    }
  } catch {
    return { ctx: {}, error: NextResponse.json({ message: 'Invalid token' }, { status: 401 }) }
  }
}

export function requireTeam(ctx: AuthContext) {
  if (!ctx.role || !['founder', 'cofounder', 'team', 'marketing'].includes(ctx.role)) {
    return NextResponse.json({ message: 'Team access required' }, { status: 403 })
  }
  return null
}

export function requireFounder(ctx: AuthContext) {
  if (ctx.role !== 'founder' && ctx.role !== 'cofounder') {
    return NextResponse.json({ message: 'Founder access required' }, { status: 403 })
  }
  return null
}

export function requireAdmin(req: NextRequest) {
  const secret = req.headers.get('x-admin-secret') || ''
  const expected = process.env.ADMIN_SECRET
  if (!expected) {
    return NextResponse.json({ message: 'Server not configured' }, { status: 500 })
  }
  const a = Buffer.from(secret, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ message: 'Admin access required' }, { status: 403 })
  }
  return null
}
