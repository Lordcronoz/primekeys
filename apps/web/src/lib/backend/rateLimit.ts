import { NextRequest, NextResponse } from 'next/server'

/**
 * Best-effort in-memory rate limiting for public API routes.
 *
 * On serverless hosting each instance has its own memory, so this slows
 * abuse and credential/code guessing but is NOT a substitute for edge
 * rate limiting (Cloudflare / Vercel Firewall rules). Limits are per IP
 * per route bucket.
 */
const buckets = new Map<string, { count: number; resetAt: number }>()

const MAX_BUCKETS = 10_000

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}

export function rateLimit(
  req: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number,
  extraKey?: string,
): NextResponse | null {
  const now = Date.now()
  const key = extraKey
    ? `${bucket}:${extraKey}`
    : `${bucket}:${clientIp(req)}`
  const entry = buckets.get(key)

  if (!entry || entry.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      // Drop expired entries to bound memory under IP-spoofing floods.
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k)
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return null
  }

  entry.count += 1
  if (entry.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    return NextResponse.json(
      { message: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    )
  }
  return null
}
