import type { Metadata } from 'next'

const BASE_URL = 'https://www.primekeys.app'

export const metadata: Metadata = {
  title: 'Buy Cheap Subscriptions, Netflix, Spotify, ChatGPT Plus & More',
  description:
    'Discounted Netflix, Spotify Premium, ChatGPT Plus, YouTube Premium, JioHotstar, Canva Pro and more, with prices shown upfront. UPI in India, PayPal and Wise worldwide, delivered on WhatsApp usually within 5 minutes.',
  alternates: { canonical: `${BASE_URL}/store` },
  keywords: [
    'cheap Netflix subscription India',
    'buy Spotify Premium cheap',
    'ChatGPT Plus cheap India',
    'YouTube Premium cheap',
    'JioHotstar cheap India',
    'Disney+ Hotstar cheap',
    'Canva Pro cheap',
    'cheap premium subscriptions',
    'discounted digital subscriptions',
    'PRIMEKEYS store',
  ].join(', '),
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  openGraph: {
    title: 'Buy Cheap Subscriptions, Netflix, Spotify, ChatGPT & More | PRIMEKEYS',
    description:
      'Netflix, Spotify, ChatGPT Plus, YouTube Premium, JioHotstar, Canva Pro and more. Prices upfront, delivered on WhatsApp usually within 5 minutes.',
    url: `${BASE_URL}/store`,
    siteName: 'PRIMEKEYS',
    type: 'website',
    locale: 'en',
    images: [
      {
        url: `${BASE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'PRIMEKEYS Store, discounted premium subscriptions',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Buy Cheap Subscriptions, Netflix, Spotify, ChatGPT & More | PRIMEKEYS',
    description:
      'Netflix, Spotify, ChatGPT Plus, YouTube Premium, JioHotstar, Canva Pro and more. Delivered on WhatsApp usually within 5 minutes.',
    images: [`${BASE_URL}/opengraph-image`],
  },
}
