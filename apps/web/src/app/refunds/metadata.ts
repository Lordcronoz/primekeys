import type { Metadata } from 'next'

const BASE_URL = 'https://www.primekeys.app'

export const metadata: Metadata = {
  title: 'Refund Policy | PRIMEKEYS',
  description:
    'Read the PRIMEKEYS Refund Policy. Once a subscription is delivered, we do not offer refunds. If premium stops working early, we fix it and add back the days you lost.',
  alternates: { canonical: `${BASE_URL}/refunds` },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  openGraph: {
    title: 'Refund Policy | PRIMEKEYS',
    description:
      'Once a subscription is delivered, PRIMEKEYS does not offer refunds. If premium stops working early, we fix it and add back the days you lost.',
    url: `${BASE_URL}/refunds`,
    siteName: 'PRIMEKEYS',
    type: 'website',
    locale: 'en',
    images: [
      {
        url: `${BASE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'PRIMEKEYS Refund Policy',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Refund Policy | PRIMEKEYS',
    description: 'Once a subscription is delivered, PRIMEKEYS does not offer refunds. Early termination is fixed with remaining days added back.',
    images: [`${BASE_URL}/opengraph-image`],
  },
}
