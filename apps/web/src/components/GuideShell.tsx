import Link from 'next/link'
import { jsonLd } from '@/lib/jsonLd'
import { GUIDES, formatGuideDate, guideBySlug, guideHref } from '@/lib/guides'

export function GuideShell({
  slug,
  children,
}: {
  slug: string
  children: React.ReactNode
}) {
  const guide = guideBySlug(slug)
  const { title, intro } = guide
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
        datePublished: guide.published,
        dateModified: guide.updated,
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <div className="pk2-wrap" style={{ paddingTop: 'clamp(56px, 8vw, 96px)', paddingBottom: 'clamp(72px, 10vw, 120px)' }}>
        <nav className="pk2-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden>/</span>{' '}
          <Link href="/guides">Guides</Link> <span aria-hidden>/</span>{' '}
          <span aria-current="page">{title}</span>
        </nav>
        <article className="pk2-article" style={{ marginTop: 32 }}>
          <h1 className="pk2-h1" style={{ fontSize: 'clamp(32px, 4.4vw, 48px)' }}>{title}</h1>
          <p className="pk2-lede" style={{ marginTop: 20 }}>{intro}</p>
          <p style={{ fontSize: 13.5, color: 'var(--pk-ink-2)', marginTop: 16 }}>
            {guide.readMinutes} min read · Published{' '}
            <time dateTime={guide.published}>{formatGuideDate(guide.published)}</time>
            {guide.updated !== guide.published && (
              <>
                {' '}· Updated <time dateTime={guide.updated}>{formatGuideDate(guide.updated)}</time>
              </>
            )}
          </p>
          {children}
          <nav aria-label="More guides" style={{ marginTop: 56, borderTop: '1px solid var(--pk-line)', paddingTop: 28 }}>
            <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--pk-ink-3)', marginBottom: 12 }}>More guides</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {GUIDES.filter(g => g.slug !== slug).map(g => (
                <li key={g.slug}>
                  <Link href={guideHref(g)} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15.5, fontWeight: 600, color: 'var(--pk-ink)', textDecoration: 'underline', textUnderlineOffset: 4 }}>
                    {g.shortTitle} →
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

export function guideMetadata(slug: string) {
  const guide = guideBySlug(slug)
  const url = `https://www.primekeys.app/guides/${slug}`
  return {
    title: guide.metaTitle,
    description: guide.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      title: `${guide.metaTitle} | PRIMEKEYS`,
      description: guide.metaDescription,
      url,
      siteName: 'PRIMEKEYS',
      type: 'article' as const,
      publishedTime: guide.published,
      modifiedTime: guide.updated,
      images: [{ url: 'https://www.primekeys.app/opengraph-image', width: 1200, height: 630, alt: guide.metaTitle }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: `${guide.metaTitle} | PRIMEKEYS`,
      description: guide.metaDescription,
      images: ['https://www.primekeys.app/opengraph-image'],
    },
  }
}
