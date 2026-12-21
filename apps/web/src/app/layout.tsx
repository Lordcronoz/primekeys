import type { Metadata, Viewport } from 'next'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { CurrencyProvider } from '@/context/CurrencyContext'
import { CartProvider } from '@/context/CartContext'
import { CartDrawer } from '@/components/CartDrawer'
import { MaintenanceGate } from '@/components/ui/MaintenanceGate'
import { ShellWrapper } from '@/components/ShellWrapper'
import Script from 'next/script'
import { LIVE_SISTER_SITES } from '@/lib/companies'
import { jsonLd } from '@/lib/jsonLd'
const BASE_URL = 'https://www.primekeys.app'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfaf7' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0b' },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  // ── Titles & descriptions ────────────────────────────────────────────────────
  title: {
    default: 'Cheap Netflix, Spotify & ChatGPT Plus Subscriptions | PRIMEKEYS',
    template: '%s | PRIMEKEYS',
  },
  description:
    'Buy discounted Netflix, Spotify Premium, YouTube Premium, ChatGPT Plus and more from ₹89/month. UPI in India, PayPal/Wise worldwide. Login delivered on WhatsApp, usually within 5 minutes.',

  // ── Keyword corpus ───────────────────────────────────────────────────────────
  keywords: [
    'PRIMEKEYS',
    'primekeys.app',
    'cheap Netflix subscription',
    'buy Netflix account',
    'Netflix 4K cheap',
    'Spotify premium cheap',
    'buy Spotify subscription',
    'ChatGPT Plus cheap',
    'buy ChatGPT Plus subscription',
    'YouTube Premium cheap',
    'Disney+ Hotstar cheap',
    'Canva Pro cheap',
    'premium subscriptions cheap',
    'cheap streaming subscriptions',
    'discount subscriptions',
    'digital subscriptions cheap',
    'subscription reseller',
    'WhatsApp subscription delivery',
    'instant account delivery',
    'cheap OTT subscriptions',
    'buy premium accounts',
    'affordable subscriptions worldwide',
  ].join(', '),

  // ── Canonical / alternates ───────────────────────────────────────────────────
  alternates: {
    canonical: BASE_URL,
    languages: { en: BASE_URL },
  },

  // ── Open Graph ───────────────────────────────────────────────────────────────
  openGraph: {
    title: 'Cheap Netflix, Spotify & ChatGPT Plus Subscriptions | PRIMEKEYS',
    description:
      'Discounted premium subscriptions from ₹89/month. UPI in India, PayPal/Wise worldwide, login on WhatsApp usually within 5 minutes.',
    url: BASE_URL,
    siteName: 'PRIMEKEYS',
    type: 'website',
    locale: 'en',
    images: [
      {
        url: `${BASE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'PRIMEKEYS, Discounted premium subscriptions delivered to your WhatsApp',
      },
    ],
  },

  // ── Twitter card ─────────────────────────────────────────────────────────────
  twitter: {
    card: 'summary_large_image',
    title: 'Cheap Premium Subscriptions | PRIMEKEYS',
    description:
      'Discounted Netflix, Spotify, ChatGPT Plus & more from ₹89/month. WhatsApp delivery, usually within 5 minutes.',
    images: [`${BASE_URL}/opengraph-image`],
  },

  // ── Robots ───────────────────────────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },

  // ── App / PWA ────────────────────────────────────────────────────────────────
  applicationName: 'PRIMEKEYS',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'PRIMEKEYS' },
  formatDetection: { telephone: false },

  // ── Icons ────────────────────────────────────────────────────────────────────
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-512.png',
  },

  // ── Category / classification ────────────────────────────────────────────────
  category: 'shopping',
}

// ── JSON-LD structured data (@graph on homepage) ──────────────────────────────
const homepageSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'OnlineStore',
      '@id': `${BASE_URL}/#business`,
      name: 'PRIMEKEYS',
      alternateName: 'S&M Holdings',
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/icon-512.png`,
        width: 512,
        height: 512,
      },
      description:
        'PRIMEKEYS is a digital subscription reseller based in Kerala, India, selling discounted Netflix, Spotify, YouTube Premium, ChatGPT Plus and more worldwide, delivered via WhatsApp usually within 5 minutes.',
      telephone: '+918111956481',
      email: 'admin@primekeys.app',
      address: {
        '@type': 'PostalAddress',
        addressRegion: 'Kerala',
        addressCountry: 'IN',
      },
      areaServed: [
        'Worldwide',
        'India',
        'Southeast Asia',
        'Middle East',
        'Africa',
        'Latin America',
        'Eastern Europe',
        'South Asia',
      ],
      contactPoint: [
        {
          '@type': 'ContactPoint',
          telephone: '+918111956481',
          contactType: 'customer service',
          areaServed: 'Worldwide',
          availableLanguage: ['English'],
          hoursAvailable: {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: [
              'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday',
            ],
            opens: '10:00',
            closes: '22:00',
          },
        },
      ],
      sameAs: [
        'https://www.instagram.com/primekeys.official',
        'https://www.tiktok.com/@primekeys.official',
        'https://wa.me/918111956481',
        'https://chat.whatsapp.com/JWqQlGcNrmU4uXehgACsEm',
        ...LIVE_SISTER_SITES.map(c => c.url),
      ],
      foundingDate: '2024',
      priceRange: '$$',
      currenciesAccepted: 'INR, USD, AED, GBP, EUR, AUD, SGD, CAD, MYR, QAR, SAR, KWD',
      paymentAccepted: 'UPI, PayPal, Wise',
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Digital Subscriptions',
        itemListElement: [
          { '@type': 'Offer', url: `${BASE_URL}/store/netflix`, itemOffered: { '@type': 'Service', name: 'Netflix Subscription' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/spotify`, itemOffered: { '@type': 'Service', name: 'Spotify Premium' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/youtube`, itemOffered: { '@type': 'Service', name: 'YouTube Premium' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/chatgpt`, itemOffered: { '@type': 'Service', name: 'ChatGPT Plus' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/disney`, itemOffered: { '@type': 'Service', name: 'Disney+ Hotstar' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/canva`, itemOffered: { '@type': 'Service', name: 'Canva Pro' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/amazon`, itemOffered: { '@type': 'Service', name: 'Amazon Prime' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/linkedin`, itemOffered: { '@type': 'Service', name: 'LinkedIn Premium' } },
          { '@type': 'Offer', url: `${BASE_URL}/store/appletv`, itemOffered: { '@type': 'Service', name: 'Apple TV+' } },
        ],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${BASE_URL}/#website`,
      name: 'PRIMEKEYS',
      url: BASE_URL,
      inLanguage: 'en',
      description:
        'Discounted Netflix, Spotify, ChatGPT Plus and more, delivered on WhatsApp usually within 5 minutes.',
      publisher: { '@id': `${BASE_URL}/#business` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${BASE_URL}/store?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to key origins for performance & Core Web Vitals */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pk-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`,
          }}
        />
        {/* Geographic / language signals */}
        <meta name="geo.region" content="IN-KL" />
        <meta name="geo.country" content="India" />
        <meta name="language" content="English" />
        <meta name="msapplication-TileColor" content="#171512" />
        {/* Structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(homepageSchema) }}
        />
      </head>
      <body>
        {/* Google Analytics 4 */}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-SRMSJ89W67" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-SRMSJ89W67');
          `}
        </Script>
        <AuthProvider>
          <CurrencyProvider>
            <CartProvider>
              <MaintenanceGate>
                <ShellWrapper>{children}</ShellWrapper>
                <CartDrawer />
              </MaintenanceGate>
            </CartProvider>
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  )
}