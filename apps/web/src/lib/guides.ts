/**
 * Single registry for every buying guide. The guides list page, the
 * GuideShell "more guides" nav, homepage guide links, footer help links
 * and the sitemap all read from here, so a new guide only needs one
 * entry in this file plus its page under app/guides/<slug>/.
 *
 * Dates are real: published is the day the guide first went live and
 * updated is the last day its content actually changed. Bump updated
 * only when the words change, not on every deploy.
 */
export interface Guide {
  slug: string
  /** H1 on the guide page, and the card title on /guides. */
  title: string
  /** Short label for "more guides" lists. */
  shortTitle: string
  /** Homepage "Before you buy" list label. */
  homeLabel: string
  /** Footer help links only carry a couple of guides; set to include. */
  footerLabel?: string
  category: string
  readMinutes: number
  /** Card body on /guides. */
  description: string
  metaTitle: string
  metaDescription: string
  /** Opening paragraph under the H1, also the Article schema description. */
  intro: string
  /** ISO dates, yyyy-mm-dd. */
  published: string
  updated: string
}

export const GUIDES: Guide[] = [
  {
    slug: 'shared-vs-private-subscriptions',
    title: 'Shared vs private subscriptions: what you are actually buying',
    shortTitle: 'Shared vs private subscriptions',
    homeLabel: 'Shared profile or private account, what is the difference?',
    footerLabel: 'Shared vs private access',
    category: 'Start here',
    readMinutes: 4,
    description:
      'Why discounted plans cost less, what a shared profile can and cannot do, and the questions to ask any seller before paying.',
    metaTitle: 'Shared vs Private Subscriptions: What You Are Actually Buying',
    metaDescription:
      'Why discounted Netflix, Spotify and ChatGPT Plus plans cost less: shared profile vs private account explained, what each can do, and questions to ask before paying.',
    intro:
      'Almost every discounted subscription is cheaper for one of two reasons: you are sharing an account with other people, or the plan comes from a cheaper region or bundle. Neither is automatically bad, but you should know which one you are paying for.',
    published: '2026-12-19',
    updated: '2026-12-19',
  },
  {
    slug: 'how-to-avoid-subscription-scams',
    title: 'How to avoid subscription scams',
    shortTitle: 'How to avoid subscription scams',
    homeLabel: 'How to avoid subscription scams',
    footerLabel: 'Avoiding subscription scams',
    category: 'Safety',
    readMinutes: 4,
    description:
      'The red flags that separate a real reseller from someone who will disappear after your UPI payment, and how to test a seller with a 1-month plan.',
    metaTitle: 'How to Avoid Subscription Scams',
    metaDescription:
      'Red flags when buying cheap Netflix, Spotify or ChatGPT Plus subscriptions: no prices shown, pressure to pay for a year, no refund policy, and how to test a seller safely.',
    intro:
      'Cheap subscription sellers range from real small businesses to accounts that vanish after your UPI payment. The difference is usually visible before you pay, if you know what to look for.',
    published: '2026-12-19',
    updated: '2026-12-19',
  },
  {
    slug: 'buying-subscriptions-from-india',
    title: 'Buying subscriptions from India (and from abroad)',
    shortTitle: 'Buying subscriptions from India',
    homeLabel: 'Buying discounted subscriptions from India (and abroad)',
    category: 'Payment and delivery',
    readMinutes: 3,
    description:
      'How UPI, PayPal and Wise payment works at PrimeKeys, how WhatsApp delivery works, and what to do if a login stops working.',
    metaTitle: 'Buying Subscriptions from India (and from Abroad)',
    metaDescription:
      'How payment and delivery work at PrimeKeys: UPI in India, PayPal or Wise worldwide, credentials on WhatsApp usually within 5 minutes, and what happens if access stops working.',
    intro:
      'PrimeKeys is based in Kerala, India, and sells worldwide. This page explains exactly how payment, delivery and support work, so there are no surprises after you pay.',
    published: '2026-12-19',
    updated: '2026-12-19',
  },
  {
    slug: 'paying-safely-with-upi',
    title: 'Paying safely with UPI when buying subscriptions online',
    shortTitle: 'Paying safely with UPI',
    homeLabel: 'Paying safely with UPI: check the name, keep the UTR',
    category: 'Payment safety',
    readMinutes: 4,
    description:
      'Check the name on the UPI ID before you pay, keep the screenshot and UTR, never share an OTP or PIN, and what to do if money is debited but the order is still pending.',
    metaTitle: 'Paying Safely with UPI When Buying Subscriptions Online',
    metaDescription:
      'How to pay by UPI safely for a subscription: verify the name on the UPI ID, keep the UTR, never share your OTP or PIN, and what to do if payment is debited but the order stays pending.',
    intro:
      'UPI is fast, which is exactly why it deserves ten slow seconds before you tap pay. This guide covers the checks that protect you with any seller, and how payment verification works at PrimeKeys.',
    published: '2026-12-20',
    updated: '2026-12-20',
  },
  {
    slug: 'shared-subscription-etiquette',
    title: 'Shared subscription etiquette: keeping a shared profile working',
    shortTitle: 'Shared subscription etiquette',
    homeLabel: 'Shared subscription etiquette, and what not to touch',
    category: 'Shared plans',
    readMinutes: 4,
    description:
      'How shared profiles work day to day, why the password, PIN and profile name are not yours to change, and what happens if premium stops early.',
    metaTitle: 'Shared Subscription Etiquette: Keeping a Shared Profile Working',
    metaDescription:
      'How shared subscription profiles work, why you should not change the password, PIN or profile name, what happens if premium stops early, and how to choose between shared and private access.',
    intro:
      'A shared profile works well when everyone on the account leaves the account itself alone. Most problems we see are not technical. They come from someone changing a setting that was never theirs to change.',
    published: '2026-12-20',
    updated: '2026-12-20',
  },
]

export function guideBySlug(slug: string): Guide {
  const guide = GUIDES.find(g => g.slug === slug)
  if (!guide) throw new Error(`Unknown guide slug: ${slug}`)
  return guide
}

export function guideHref(guide: Guide): string {
  return `/guides/${guide.slug}`
}

/** "2026-12-19" to "19 Dec 2026", without timezone surprises. */
export function formatGuideDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${day} ${months[month - 1]} ${year}`
}
