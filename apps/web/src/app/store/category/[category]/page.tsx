import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PRODUCTS } from '@primekeys/shared'
import { StoreBrowser } from '@/components/StoreBrowser'
import { CATEGORY_CONTENT } from '@/lib/categoryContent'
import { jsonLd } from '@/lib/jsonLd'

const BASE_URL = 'https://www.primekeys.app'

export function generateStaticParams() {
  return Object.keys(CATEGORY_CONTENT).map(category => ({ category }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>
}): Promise<Metadata> {
  const { category } = await params
  const content = CATEGORY_CONTENT[category]
  if (!content) return {}
  const url = `${BASE_URL}/store/category/${category}`
  return {
    title: `${content.title} | PRIMEKEYS`,
    description: content.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${content.title} | PRIMEKEYS`,
      description: content.description,
      url,
      siteName: 'PRIMEKEYS',
      type: 'website',
      images: [{ url: `${BASE_URL}/opengraph-image`, width: 1200, height: 630, alt: `PRIMEKEYS ${content.label} subscriptions` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${content.title} | PRIMEKEYS`,
      description: content.description,
      images: [`${BASE_URL}/opengraph-image`],
    },
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  const content = CATEGORY_CONTENT[category]
  if (!content) notFound()

  const seedProducts = PRODUCTS.filter(p => p.category === category)
  const url = `${BASE_URL}/store/category/${category}`

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: `${content.title} | PRIMEKEYS`,
        description: content.description,
        isPartOf: { '@id': `${BASE_URL}/#website` },
        about: { '@id': `${BASE_URL}/#business` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Store', item: `${BASE_URL}/store` },
          { '@type': 'ListItem', position: 3, name: content.label, item: url },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${content.label} subscriptions at PRIMEKEYS`,
        itemListElement: seedProducts.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: `${BASE_URL}/store/${p.id}`,
        })),
      },
    ],
  }

  return (
    <div className="pk2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <div className="pk2-wrap pk2-store-head">
        <nav className="pk2-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden>/</span>{' '}
          <Link href="/store">Store</Link> <span aria-hidden>/</span>{' '}
          <span aria-current="page">{content.label}</span>
        </nav>
        <h1 className="pk2-h1" style={{ fontSize: 'clamp(34px, 4.6vw, 52px)', marginTop: 18 }}>
          {content.heading}
        </h1>
        <p className="pk2-lede" style={{ marginTop: 14, maxWidth: 740 }}>{content.intro}</p>
      </div>

      <StoreBrowser initialCategory={category} lockCategory />

      <section className="pk2-wrap" style={{ paddingTop: 'clamp(56px, 8vw, 88px)', paddingBottom: 'clamp(72px, 10vw, 120px)' }}>
        <h2 className="pk2-h2" style={{ fontSize: 26, marginBottom: 28 }}>
          Good to know before buying {content.label.toLowerCase()} plans
        </h2>
        <ul className="pk2-checklist" style={{ maxWidth: 780 }}>
          {content.notes.map(note => (
            <li key={note}>
              <span aria-hidden style={{ color: 'var(--pk-green)', fontWeight: 800 }}>✓</span>
              {note}
            </li>
          ))}
          <li>
            <span aria-hidden style={{ color: 'var(--pk-green)', fontWeight: 800 }}>✓</span>
            <span>
              Delivery is on WhatsApp, usually within 5 minutes of payment. Once delivered, we do not offer refunds. If premium stops working early, we fix it and add back lost days. See the{' '}
              <Link href="/refunds" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                refund policy
              </Link>.
            </span>
          </li>
        </ul>
      </section>
    </div>
  )
}
