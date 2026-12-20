import Link from 'next/link'
import { StoreBrowser } from '@/components/StoreBrowser'
import { CATEGORY_CONTENT } from '@/lib/categoryContent'
import { jsonLd } from '@/lib/jsonLd'

const BASE_URL = 'https://www.primekeys.app'
const storeSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${BASE_URL}/store#webpage`,
      url: `${BASE_URL}/store`,
      name: 'Buy Cheap Subscriptions, Netflix, Spotify, ChatGPT Plus & More | PRIMEKEYS',
      isPartOf: { '@id': `${BASE_URL}/#website` },
      about: { '@id': `${BASE_URL}/#business` },
      inLanguage: 'en',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
        { '@type': 'ListItem', position: 2, name: 'Subscription Store', item: `${BASE_URL}/store` },
      ],
    },
  ],
}

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string }>
}) {
  const { q, cat } = await searchParams
  const initialCategory = cat && CATEGORY_CONTENT[cat] ? cat : 'all'

  return (
    <div className="pk2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(storeSchema) }} />
      <div className="pk2-wrap pk2-store-head">
        <nav className="pk2-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden>/</span> <span aria-current="page">Store</span>
        </nav>
        <h1 className="pk2-h1" style={{ fontSize: 'clamp(36px, 5vw, 56px)', marginTop: 22 }}>
          Subscriptions, for less.
        </h1>
        <p className="pk2-lede" style={{ marginTop: 18, maxWidth: 560 }}>
          Every price upfront. Access type stated on each product page.
          Delivered to your WhatsApp in minutes.
        </p>
      </div>
      <StoreBrowser initialCategory={initialCategory} initialQuery={q || ''} />
    </div>
  )
}
