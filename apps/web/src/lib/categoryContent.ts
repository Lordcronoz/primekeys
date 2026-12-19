export interface CategoryContent {
  id: string
  label: string
  title: string
  description: string
  heading: string
  intro: string
  notes: string[]
}

export const CATEGORY_CONTENT: Record<string, CategoryContent> = {
  streaming: {
    id: 'streaming',
    label: 'Streaming',
    title: 'Cheap Streaming Subscriptions — Netflix, Hotstar, Prime & More',
    description:
      'Discounted Netflix, YouTube Premium, Disney+ Hotstar, Amazon Prime and Apple TV+ plans from PrimeKeys. Prices shown upfront, UPI in India, PayPal/Wise worldwide, login delivered on WhatsApp.',
    heading: 'Streaming subscriptions for less',
    intro:
      'Netflix, YouTube Premium, Disney+ Hotstar, Amazon Prime and Apple TV+ without paying full retail. Most streaming plans here are a shared profile on a premium account — each product page says exactly what you get before you pay.',
    notes: [
      'Shared profile means your own profile and watchlist on a premium account; do not change the account password or email.',
      'Check the plan quality on the product page (for example 4K vs HD) before choosing a duration.',
      'Start with 1 month if you are trying us for the first time; longer plans are cheaper per month.',
    ],
  },
  music: {
    id: 'music',
    label: 'Music',
    title: 'Cheap Spotify Premium Subscription',
    description:
      'Spotify Premium at a discounted monthly price from PrimeKeys. Ad-free music, offline downloads and high-quality audio. Pay by UPI in India or PayPal/Wise worldwide; delivery on WhatsApp.',
    heading: 'Music subscriptions for less',
    intro:
      'Spotify Premium without the full monthly bill: ad-free listening, offline downloads and high-quality audio. The product page explains the access type and duration options before you pay.',
    notes: [
      'Your playlists and library stay yours — ask us on WhatsApp how activation works for your existing account.',
      'If the login ever stops working mid-plan, message us and we replace it or refund the remaining days under the policy.',
    ],
  },
  ai: {
    id: 'ai',
    label: 'AI Tools',
    title: 'Cheap ChatGPT Plus Subscription',
    description:
      'ChatGPT Plus at a discounted price from PrimeKeys, with access to the latest models and priority usage. Pay by UPI in India or PayPal/Wise worldwide; credentials delivered on WhatsApp.',
    heading: 'AI tools for less',
    intro:
      'ChatGPT Plus is the most expensive subscription most people pay for — and the one where the saving matters most. Check the product page for the access type, then pick 1, 3, 6 or 12 months.',
    notes: [
      'Ask on WhatsApp whether the plan suits your usage before buying a long duration.',
      'Do not change the password or email on shared access; that voids replacement under the refund policy.',
    ],
  },
  productivity: {
    id: 'productivity',
    label: 'Productivity',
    title: 'Cheap Canva Pro & LinkedIn Premium Subscriptions',
    description:
      'Discounted Canva Pro and LinkedIn Premium plans from PrimeKeys. Premium templates, brand tools, InMail and profile insights for less. UPI in India, PayPal/Wise worldwide, WhatsApp delivery.',
    heading: 'Productivity subscriptions for less',
    intro:
      'Canva Pro for design work and LinkedIn Premium for job hunting and outreach — both are tools people pay for monthly, so a lower price compounds. Each product page lists what is included.',
    notes: [
      'For LinkedIn Premium, confirm the plan type on the product page matches what you need (Career vs Business features differ).',
      'For Canva Pro, ask us how your existing designs carry over before you switch.',
    ],
  },
}
