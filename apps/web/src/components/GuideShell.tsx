import Link from 'next/link'

const GUIDES = [
  { slug: 'shared-vs-private-subscriptions', title: 'Shared vs private subscriptions' },
  { slug: 'how-to-avoid-subscription-scams', title: 'How to avoid subscription scams' },
  { slug: 'buying-subscriptions-from-india', title: 'Buying subscriptions from India' },
]

export function GuideShell({
  title,
  intro,
  slug,
  children,
}: {
  title: string
  intro: string
  slug: string
  children: React.ReactNode
}) {
  const url = `https://www.primekeys.app/guides/${slug}`
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: title,
        description: intro,
        url,
        author: { '@id': 'https://www.primekeys.app/#business' },
        publisher: { '@id': 'https://www.primekeys.app/#business' },
        mainEntityOfPage: url,
        inLanguage: 'en',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.primekeys.app' },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://www.primekeys.app/guides' },
          { '@type': 'ListItem', position: 3, name: title, item: url },
        ],
      },
    ],
  }

  return (
    <div className="pk2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="pk2-wrap" style={{ paddingTop: 'clamp(56px, 8vw, 96px)', paddingBottom: 'clamp(72px, 10vw, 120px)' }}>
        <nav className="pk2-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden>/</span>{' '}
          <Link href="/guides">Guides</Link> <span aria-hidden>/</span>{' '}
          <span aria-current="page">{title}</span>
        </nav>
        <article className="pk2-article" style={{ marginTop: 32 }}>
          <h1 className="pk2-h1" style={{ fontSize: 'clamp(32px, 4.4vw, 48px)' }}>{title}</h1>
          <p className="pk2-lede" style={{ marginTop: 20 }}>{intro}</p>
          {children}
          <nav aria-label="More guides" style={{ marginTop: 56, borderTop: '1px solid var(--pk-line)', paddingTop: 28 }}>
            <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--pk-ink-3)', marginBottom: 12 }}>More guides</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {GUIDES.filter(g => g.slug !== slug).map(g => (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15.5, fontWeight: 600, color: 'var(--pk-ink)', textDecoration: 'underline', textUnderlineOffset: 4 }}>
                    {g.title} →
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="pk2-note" style={{ marginTop: 40 }}>
            <strong style={{ color: 'var(--pk-ink)' }}>Questions about a specific plan?</strong>{' '}
            Message{' '}
            <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer">
              WhatsApp +91 81119 56481
            </a>{' '}
            (10 AM–10 PM IST, every day), or{' '}
            <Link href="/store">browse the store</Link> to see current prices.
          </div>
        </article>
      </div>
    </div>
  )
}

export function guideMetadata(slug: string, title: string, description: string) {
  const url = `https://www.primekeys.app/guides/${slug}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | PRIMEKEYS`,
      description,
      url,
      siteName: 'PRIMEKEYS',
      type: 'article' as const,
      images: [{ url: 'https://www.primekeys.app/opengraph-image', width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: `${title} | PRIMEKEYS`,
      description,
      images: ['https://www.primekeys.app/opengraph-image'],
    },
  }
}
