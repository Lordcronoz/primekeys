import Link from 'next/link'
import { StoreBrowser } from '@/components/StoreBrowser'
import { CATEGORY_CONTENT } from '@/lib/categoryContent'

const BASE_URL = 'https://www.primekeys.app'
const storeSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${BASE_URL}/store#webpage`,
      url: `${BASE_URL}/store`,
      name: 'Buy Cheap Subscriptions — Netflix, Spotify, ChatGPT Plus & More | PRIMEKEYS',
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(storeSchema) }} />
      <div className="pk2-wrap pk2-store-head">
        <nav className="pk2-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden>/</span> <span aria-current="page">Store</span>
        </nav>
        <h1 className="pk2-h1" style={{ fontSize: 'clamp(34px, 4.6vw, 52px)', marginTop: 18 }}>
          Cheap premium subscriptions, prices upfront.
        </h1>
        <p className="pk2-lede" style={{ marginTop: 14, maxWidth: 720 }}>
          Netflix, Spotify, ChatGPT Plus and more — discounted plans with the access
          type stated on every product page. Pay by UPI in India or PayPal/Wise
          worldwide; your login arrives on WhatsApp, usually within 5 minutes.
        </p>
      </div>
      <StoreBrowser initialCategory={initialCategory} initialQuery={q || ''} />
    </div>
  )
}
