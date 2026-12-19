import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'PRIMEKEYS — Netflix, Spotify and ChatGPT Plus for less than retail'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Plain warm-paper card, matching DESIGN.md. No gradients or glow.
export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: '#faf7f0',
          color: '#171512',
          padding: '72px 84px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 36 }}>
          <span style={{ color: '#8a6d14' }}>PRIME</span>
          <span>KEYS</span>
        </div>
        <div style={{ display: 'flex', fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.035em', maxWidth: 980 }}>
          Netflix, Spotify &amp; ChatGPT Plus — for less than retail.
        </div>
        <div style={{ display: 'flex', fontSize: 30, lineHeight: 1.45, color: '#4c4740', marginTop: 34, maxWidth: 920 }}>
          From ₹89/month. UPI in India, PayPal/Wise worldwide. Login delivered
          on WhatsApp, usually within 5 minutes.
        </div>
        <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: '#8a6d14', marginTop: 44 }}>
          www.primekeys.app
        </div>
      </div>
    ),
    { ...size },
  )
}
