/**
 * The S&M Holdings family of sites, in one place.
 *
 * Aaron: when a sister site goes live, paste its full URL here and it
 * becomes a real link in the footer and on the About page automatically.
 * Leave `url` as null while a site is not live yet; it then shows as
 * "Coming soon" with no dead link. Copy this file to the other sites so
 * every site advertises the others from the same list.
 */
export interface Company {
  name: string
  /** One plain line about what it does. Keep it factual. */
  blurb: string
  /** Full live URL, or null if not live yet. Never guess a URL. */
  url: string | null
  /** True for the site rendering this list. */
  current?: boolean
}

export const COMPANIES: Company[] = [
  {
    name: 'PrimeKeys',
    blurb: 'Discounted premium subscriptions, delivered on WhatsApp.',
    url: 'https://www.primekeys.app',
    current: true,
  },
  {
    name: 'KAIDEX',
    blurb: 'Client portal and CRM for every industry.',
    url: 'https://kaidex.tech',
  },
  {
    name: 'TBD Studio',
    blurb: 'Coming soon.',
    url: null,
  },
  {
    name: 'S&M Holdings',
    blurb: 'The parent company behind PrimeKeys.',
    url: null,
  },
]

/** Verified live sister sites, for structured data. Empty until URLs land. */
export const LIVE_SISTER_SITES = COMPANIES.filter(
  (c): c is Company & { url: string } => !c.current && typeof c.url === 'string',
)
