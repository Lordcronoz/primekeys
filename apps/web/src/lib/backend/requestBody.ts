import { NextRequest, NextResponse } from 'next/server'

/**
 * Read a JSON request body with a hard size cap. Oversized bodies get
 * 413 and malformed JSON gets 400, instead of a generic 500 from an
 * uncaught req.json() throw. Default cap is 16KB, far above any legit
 * payload these routes accept.
 */
export async function readJsonBody(
  req: NextRequest,
  maxBytes = 16 * 1024,
): Promise<{ body?: any; error?: NextResponse }> {
  const declared = Number(req.headers.get('content-length') || 0)
  if (declared > maxBytes) {
    return { error: NextResponse.json({ message: 'Request too large' }, { status: 413 }) }
  }
  let raw: string
  try {
    raw = await req.text()
  } catch {
    return { error: NextResponse.json({ message: 'Invalid request body' }, { status: 400 }) }
  }
  if (new TextEncoder().encode(raw).length > maxBytes) {
    return { error: NextResponse.json({ message: 'Request too large' }, { status: 413 }) }
  }
  try {
    return { body: JSON.parse(raw) }
  } catch {
    return { error: NextResponse.json({ message: 'Invalid request body' }, { status: 400 }) }
  }
}
