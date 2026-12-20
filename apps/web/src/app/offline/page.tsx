import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'You are offline | PRIMEKEYS',
  robots: { index: false, follow: false },
}

// Plain static page. There is deliberately no service worker or
// offline cache: cached pages could show stale prices or stock.
// This page is only reachable when the network works again, or via
// a direct link; it makes no offline promise.
export default function OfflinePage() {
  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '96px 22px 120px' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(30px, 5vw, 40px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', margin: '0 0 16px' }}>
          You appear to be offline
        </h1>
        <p style={{ fontSize: 16, color: 'var(--pk-ink-2)', lineHeight: 1.7, margin: '0 0 36px' }}>
          Check your connection and try again. Prices and stock are always
          loaded fresh, so nothing here is out of date.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/store" style={{
            display: 'inline-flex', alignItems: 'center', minHeight: 52, padding: '0 28px',
            borderRadius: 980, background: 'var(--pk-ink)', color: 'var(--pk-on-primary)',
            fontWeight: 700, fontSize: 15, textDecoration: 'none',
          }}>
            Browse subscriptions
          </Link>
          <Link href="/track" style={{
            display: 'inline-flex', alignItems: 'center', minHeight: 52, padding: '0 28px',
            borderRadius: 980, background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)',
            color: 'var(--pk-ink)', fontWeight: 600, fontSize: 15, textDecoration: 'none',
          }}>
            Track an order
          </Link>
        </div>
      </div>
    </div>
  )
}
