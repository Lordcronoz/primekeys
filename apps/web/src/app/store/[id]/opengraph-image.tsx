import { ImageResponse } from 'next/og'
import { PRODUCTS } from '@primekeys/shared'

export const runtime = 'edge'
export const alt = 'PrimeKeys subscription plan'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Per-product share card in the same plain paper style as the site
// card. Seed products show their real from-price; admin-added or
// unknown products get the generic card, never an invented price.
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = PRODUCTS.find(p => p.id === id)

  const heading = product ? product.name : 'Discounted subscriptions'
  const detail = product
    ? `From ₹${product.baseINR}/month. ${product.description}`
    : 'Netflix, Spotify, ChatGPT Plus and more, for less than retail.'

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: '#fbfaf7',
          color: '#171512',
          padding: '72px 84px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 36 }}>
          <span style={{ color: '#8a6d14' }}>PRIME</span>
          <span>KEYS</span>
        </div>
        <div style={{ display: 'flex', fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.035em', maxWidth: 1000 }}>
          {heading}
        </div>
        <div style={{ display: 'flex', fontSize: 30, lineHeight: 1.45, color: '#4c4740', marginTop: 32, maxWidth: 940 }}>
          {detail}
        </div>
        <div style={{ display: 'flex', fontSize: 26, lineHeight: 1.45, color: '#4c4740', marginTop: 18, maxWidth: 940 }}>
          UPI in India, PayPal/Wise worldwide. Login delivered on WhatsApp,
          usually within 5 minutes.
        </div>
        <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: '#8a6d14', marginTop: 44 }}>
          www.primekeys.app
        </div>
      </div>
    ),
    { ...size },
  )
}
