import { MetadataRoute } from 'next'
import { PRODUCTS } from '@primekeys/shared'
import { CATEGORY_CONTENT } from '@/lib/categoryContent'
import { GUIDES } from '@/lib/guides'

const POLICY_DATE = new Date('2026-03-01')

/**
 * Last day the storefront content (home, store, category and product
 * pages, about, contact) actually changed. Bump this by hand in the
 * same commit that changes that content. Using "now" here would tell
 * search engines every page changed on every deploy, which is not
 * true and trains them to ignore our dates.
 */
const CONTENT_DATE = new Date('2026-12-20')

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.primekeys.app'
  // The guides index changes when a guide is added or edited.
  const guidesIndexDate = new Date(
    GUIDES.map(g => g.updated).sort().at(-1) ?? CONTENT_DATE.toISOString().slice(0, 10),
  )

  return [
    { url: base, lastModified: CONTENT_DATE, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/store`, lastModified: CONTENT_DATE, changeFrequency: 'daily', priority: 0.9 },

    // Category landing pages
    ...Object.keys(CATEGORY_CONTENT).map(category => ({
      url: `${base}/store/category/${category}`,
      lastModified: CONTENT_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),

    // Product pages, these are the pages buyers search for by name.
    // Admin-added custom products are not known at build time; they are
    // still reachable and indexable via store internal links.
    ...PRODUCTS.map(p => ({
      url: `${base}/store/${p.id}`,
      lastModified: CONTENT_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),

    // Guides, with each guide's real updated date from the registry.
    { url: `${base}/guides`, lastModified: guidesIndexDate, changeFrequency: 'monthly', priority: 0.7 },
    ...GUIDES.map(g => ({
      url: `${base}/guides/${g.slug}`,
      lastModified: new Date(g.updated),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),

    // Brand / trust pages
    { url: `${base}/about`, lastModified: CONTENT_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`, lastModified: CONTENT_DATE, changeFrequency: 'monthly', priority: 0.7 },

    // Legal / policy pages
    { url: `${base}/privacy`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/refunds`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/shipping`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    // /auth, /portal and /checkout are intentionally excluded (private, noindex).
  ]
}
