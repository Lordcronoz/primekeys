import Link from 'next/link'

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
          <div className="pk2-note" style={{ marginTop: 56 }}>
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
