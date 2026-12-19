import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="pk2">
      <div className="pk2-wrap" style={{ paddingTop: 88, paddingBottom: 96, maxWidth: 760 }}>
        <p className="pk2-eyebrow">Error 404</p>
        <h1 className="pk2-h1" style={{ marginBottom: 18 }}>This page doesn’t exist.</h1>
        <p className="pk2-lede" style={{ marginBottom: 34 }}>
          The link may be old, or the page may have moved. The store, guides
          and support are all still here.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/store" className="pk2-btn pk2-btn-primary">Browse subscriptions</Link>
          <Link href="/" className="pk2-btn pk2-btn-ghost">Go home</Link>
          <Link href="/guides" className="pk2-btn pk2-btn-ghost">Read the guides</Link>
          <Link href="/contact" className="pk2-btn pk2-btn-ghost">Contact support</Link>
        </div>
      </div>
    </main>
  )
}
