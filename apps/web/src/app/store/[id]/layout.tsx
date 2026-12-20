import type { Metadata } from 'next'
import Link from 'next/link'
import { PRODUCTS, DURATIONS } from '@primekeys/shared'
import { CATEGORY_CONTENT } from '@/lib/categoryContent'
import { jsonLd } from '@/lib/jsonLd'

const BASE_URL = 'https://www.primekeys.app'

export function generateStaticParams() {
  return PRODUCTS.map(p => ({ id: p.id }))
}

function seedProduct(id: string) {
  return PRODUCTS.find(p => p.id === id)
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const product = seedProduct(id)
  const url = `${BASE_URL}/store/${id}`

  if (!product) {
    // Admin-added catalogue products are not known at build time; still give
    // the URL its own canonical instead of inheriting the store page's.
    return {
      title: 'Subscription Plan | PRIMEKEYS',
      description:
        'Discounted premium subscription from PrimeKeys. Pay by UPI in India or PayPal/Wise worldwide; login delivered on WhatsApp.',
      alternates: { canonical: url },
      openGraph: {
        title: 'Subscription Plan | PRIMEKEYS',
        description:
          'Discounted premium subscription from PrimeKeys. Pay by UPI in India or PayPal/Wise worldwide; login delivered on WhatsApp.',
        url,
        siteName: 'PRIMEKEYS',
        type: 'website',
        images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630, alt: 'PrimeKeys subscription plan' }],
      },
      twitter: {
        card: 'summary_large_image',
        title: 'Subscription Plan | PRIMEKEYS',
        description:
          'Discounted premium subscription from PrimeKeys. Pay by UPI in India or PayPal/Wise worldwide; login delivered on WhatsApp.',
        images: [`${url}/opengraph-image`],
      },
    }
  }

  const title = `Buy ${product.name} Cheap, from ₹${product.baseINR}/month`
  const description = `${product.description}. Get ${product.name} from ₹${product.baseINR}/month at PrimeKeys instead of full retail. 1, 3, 6 and 12-month plans, UPI in India, PayPal/Wise worldwide, login delivered on WhatsApp usually within 5 minutes.`

  return {
    title: `${title} | PRIMEKEYS`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | PRIMEKEYS`,
      description,
      url,
      siteName: 'PRIMEKEYS',
      type: 'website',
      images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630, alt: `${product.name} subscription at PRIMEKEYS` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | PRIMEKEYS`,
      description,
      images: [`${url}/opengraph-image`],
    },
  }
}

export default async function ProductLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = seedProduct(id)

  if (!product) return <>{children}</>

  const url = `${BASE_URL}/store/${product.id}`
  const category = CATEGORY_CONTENT[product.category]
  const related = PRODUCTS.filter(p => p.category === product.category && p.id !== product.id)

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${url}#product`,
        name: `${product.name} subscription`,
        description: product.description,
        category: category?.label || product.category,
        url,
        brand: { '@type': 'Brand', name: product.name },
        offers: {
          '@type': 'Offer',
          url,
          priceCurrency: 'INR',
          price: product.baseINR,
          // Review when base prices change; keeps structured data honest.
          priceValidUntil: '2027-06-30',
          seller: { '@id': `${BASE_URL}/#business` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Store', item: `${BASE_URL}/store` },
          ...(category
            ? [{ '@type': 'ListItem', position: 3, name: category.label, item: `${BASE_URL}/store/category/${category.id}` }]
            : []),
          {
            '@type': 'ListItem',
            position: category ? 4 : 3,
            name: product.name,
            item: url,
          },
        ],
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      {children}

      {/* Crawlable, plain-language buying information. The interactive buy
          panel above is client-rendered; this section makes the price table,
          access type and policies readable to search engines and to anyone
          who scrolls past the order card. */}
      <section className="pk2" aria-labelledby="buying-info-heading">
        <div className="pk2-wrap" style={{ paddingTop: 64, paddingBottom: 80 }}>
          <div className="pk2-article">
            <h2 id="buying-info-heading" style={{ marginTop: 0 }}>
              Buying {product.name} from PrimeKeys
            </h2>
            <p>
              {product.description}. Plans start at ₹{product.baseINR} for one month;
              longer durations cost less per month. The order panel above shows the
              live price in your currency, including any current discount.
            </p>

            <h3>{product.name} price by duration (INR)</h3>
            <table className="pk2-table">
              <thead>
                <tr>
                  <th scope="col">Duration</th>
                  <th scope="col">Total</th>
                  <th scope="col">Per month</th>
                  <th scope="col">Saving</th>
                </tr>
              </thead>
              <tbody>
                {DURATIONS.map(d => {
                  const total = Math.round(product.baseINR * d.mult)
                  return (
                    <tr key={d.months}>
                      <td>{d.label}</td>
                      <td>₹{total.toLocaleString('en-IN')}</td>
                      <td>₹{Math.round(total / d.months).toLocaleString('en-IN')}/month</td>
                      <td>{d.saveLabel ? `${d.saveLabel} vs 1 month` : ', '}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="pk2-small" style={{ marginTop: 10 }}>
              Base INR prices before any catalogue discount. Switch currency in the
              top bar to see PayPal/Wise pricing for your country.
            </p>

            {product.features.length > 0 && (
              <>
                <h3>What is included</h3>
                <ul>
                  {product.features.map(f => <li key={f}>{f}</li>)}
                </ul>
              </>
            )}

            <h3>How delivery and refunds work</h3>
            <p>
              Pay by UPI in India, or PayPal/Wise outside India. After payment is
              confirmed we send your login credentials or profile-access details to
              your WhatsApp number, usually within 5 minutes, and within 24 hours at
              the latest. Once your subscription is delivered, we do not offer refunds. If access stops working during your plan, message us. We will fix it and add back the days you lost, as set out in the <Link href="/refunds">refund policy</Link>. Please do not change the
              password or email on shared access, as that voids replacement.
            </p>
            <p>
              Questions before paying are welcome, message{' '}
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer">
                WhatsApp +91 81119 56481
              </a>{' '}
              between 10 AM and 10 PM IST, any day. New to shared subscriptions?{' '}
              <Link href="/guides/shared-vs-private-subscriptions">
                Read how shared vs private access works
              </Link>.
            </p>
          </div>

          {related.length > 0 && (
            <div style={{ marginTop: 48 }}>
              <h2 className="pk2-h2" style={{ fontSize: 24, marginBottom: 16 }}>
                More {category?.label.toLowerCase() || ''} subscriptions
              </h2>
              <div className="pk2-cat-row">
                {related.map(p => (
                  <Link key={p.id} href={`/store/${p.id}`} className="pk2-cat-link">
                    {p.name} <small>from ₹{p.baseINR}/mo</small>
                  </Link>
                ))}
                {category && (
                  <Link href={`/store/category/${category.id}`} className="pk2-cat-link">
                    All {category.label} <small>plans</small>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
