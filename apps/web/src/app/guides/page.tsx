import type { Metadata } from 'next'
import Link from 'next/link'
import { GUIDES, guideHref } from '@/lib/guides'

const BASE_URL = 'https://www.primekeys.app'

export const metadata: Metadata = {
  title: 'Buying Guides, Discounted Subscriptions Explained',
  description:
    'Plain-language guides to buying discounted Netflix, Spotify, ChatGPT Plus and other subscriptions: shared vs private access, avoiding scams, paying safely with UPI, shared profile etiquette, and paying from India or abroad.',
  alternates: { canonical: `${BASE_URL}/guides` },
  openGraph: {
    title: 'Buying Guides, Discounted Subscriptions Explained | PRIMEKEYS',
    description:
      'Shared vs private access, avoiding subscription scams, paying safely with UPI, and how payment and WhatsApp delivery work at PrimeKeys.',
    url: `${BASE_URL}/guides`,
    siteName: 'PRIMEKEYS',
    type: 'website',
    images: [{ url: `${BASE_URL}/opengraph-image`, width: 1200, height: 630, alt: 'PRIMEKEYS buying guides' }],
  },
}

export default function GuidesPage() {
  return (
    <div className="pk2">
      <div className="pk2-wrap" style={{ paddingTop: 'clamp(56px, 8vw, 96px)', paddingBottom: 'clamp(72px, 10vw, 120px)' }}>
        <nav className="pk2-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden>/</span> <span aria-current="page">Guides</span>
        </nav>
        <h1 className="pk2-h1" style={{ fontSize: 'clamp(34px, 4.6vw, 52px)', marginTop: 24 }}>
          Before you buy, read this.
        </h1>
        <p className="pk2-lede" style={{ marginTop: 20, maxWidth: 720 }}>
          Discounted subscriptions are a real market with real scams in it. These
          short guides explain how it works, including the parts sellers usually
          leave out.
        </p>

        <div className="pk2-grid" style={{ marginTop: 56, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
          {GUIDES.map(g => (
            <Link key={g.slug} href={guideHref(g)} className="pk2-guide-card">
              <p className="pk2-guide-meta">{g.category} · {g.readMinutes} min read</p>
              <h2>{g.title}</h2>
              <p>{g.description}</p>
            </Link>
          ))}
        </div>

        <div className="pk2-note" style={{ marginTop: 56 }}>
          Ready to look at prices?{' '}
          <Link href="/store" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
            Browse the store
          </Link>
          . Every plan states its access type and price upfront. Still unsure?{' '}
          <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
            Ask on WhatsApp
          </a>{' '}
          before paying.
        </div>
      </div>
    </div>
  )
}
