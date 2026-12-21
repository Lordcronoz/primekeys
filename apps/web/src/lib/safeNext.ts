/** Only same-site paths are honoured, so ?next= can never bounce a
 *  freshly signed-in user to an external site (open redirect). */
export function safeNext(raw: string | null): string {
  if (!raw) return '/portal'
  // Reject encoded slashes/backslashes and control characters too:
  // /%2f%2fevil.com and /%5cevil.com can be normalised into a
  // protocol-relative URL by some browsers and proxies.
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return '/portal'
  if (/%(2f|5c|00|0[0-9a-f]|1[0-9a-f]|7f)/i.test(raw)) return '/portal'
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/portal'
  if (raw === '/auth' || raw.startsWith('/auth?') || raw.startsWith('/auth/')) return '/portal'
  return raw
}
