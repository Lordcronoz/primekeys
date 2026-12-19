import { MetadataRoute } from 'next'
import { PRODUCTS } from '@primekeys/shared'
import { CATEGORY_CONTENT } from '@/lib/categoryContent'

const POLICY_DATE = new Date('2026-03-01')

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.primekeys.app'
  const now = new Date()

  return [
    { url: base, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/store`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },

    // Category landing pages
    ...Object.keys(CATEGORY_CONTENT).map(category => ({
      url: `${base}/store/category/${category}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),

    // Product pages — these are the pages buyers search for by name.
    // Admin-added custom products are not known at build time; they are
    // still reachable and indexable via store internal links.
    ...PRODUCTS.map(p => ({
      url: `${base}/store/${p.id}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),

    // Guides
    { url: `${base}/guides`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/guides/shared-vs-private-subscriptions`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/guides/how-to-avoid-subscription-scams`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/guides/buying-subscriptions-from-india`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },

    // Brand / trust pages
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },

    // Legal / policy pages
    { url: `${base}/privacy`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/refunds`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/shipping`, lastModified: POLICY_DATE, changeFrequency: 'yearly', priority: 0.3 },
    // /auth, /portal and /checkout are intentionally excluded (private, noindex).
  ]
}
