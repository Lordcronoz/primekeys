import Link from 'next/link'

export default function ShippingPolicy() {
  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '96px 24px 120px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        <div style={{ marginBottom: 56 }}>
          <p style={{ fontSize: 12, color: '#8a6d14', letterSpacing: '0.22em', fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>Legal</p>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)', fontWeight: 700, color: '#171512', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 16 }}>Shipping Policy</h1>
          <p style={{ fontSize: 13.5, color: '#6f6a61' }}>Last updated: March 2026</p>
          <div style={{ height: 1, background: '#e7e1d3', marginTop: 32 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>

          <Section title="Digital Delivery — No Physical Shipping">
            PRIMEKEYS sells digital subscription access only. There are no physical products, no parcels, and no postal or courier services involved. All orders are delivered electronically via WhatsApp as login credentials or profile access links.
          </Section>

          <Section title="Delivery Method">
            Once your payment is confirmed, your subscription credentials are sent directly to the WhatsApp number you provided during checkout. Ensure your WhatsApp number is correct at the time of ordering. We are not responsible for non-delivery caused by an incorrect number being provided.
          </Section>

          <Section title="Delivery Timeframe">
            We aim to deliver all orders within 5 minutes of payment confirmation. In exceptional cases — such as high order volume or account availability constraints — delivery may take up to 24 hours. If your order has not been delivered within 24 hours, you are entitled to a full refund.
          </Section>

          <Section title="Order Confirmation">
            After placing your order, you will receive a confirmation message on WhatsApp acknowledging receipt of your payment. Please keep this message as your proof of purchase. Your credentials will follow in a separate message once they have been prepared.
          </Section>

          <Section title="Failed Delivery">
            If you have not received your credentials within the stated timeframe, please contact us immediately on WhatsApp at <a href="tel:+918111956481" style={{ color: '#8a6d14', fontWeight: 600, textUnderlineOffset: 3 }}>+91 81119 56481</a>. Do not share your WhatsApp number publicly or with unknown parties, as this may compromise delivery security.
          </Section>

          <Section title="International Orders">
            We accept international orders from all countries. International customers pay via PayPal. Delivery is via WhatsApp and is not affected by geography — credentials are sent digitally regardless of your location.
          </Section>

          <Section title="Contact Us">
            For any questions about your order status or delivery, contact us on WhatsApp at +91 8111956481 or email us at{' '}
            <a href="mailto:admin@primekeys.app" style={{ color: '#8a6d14', fontWeight: 600, textUnderlineOffset: 3 }}>admin@primekeys.app</a>.
            We are available 7 days a week from 10am to 10pm IST.
          </Section>

        </div>

        <BackToHome />
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 style={{ fontSize: 17, fontWeight: 700, color: '#171512', marginBottom: 10, letterSpacing: '-0.02em' }}>{title}</h2>
      <p style={{ fontSize: 15.5, color: '#4c4740', lineHeight: 1.75 }}>{children}</p>
    </div>
  )
}

function BackToHome() {
  return (
    <div style={{ marginTop: 64, paddingTop: 32, borderTop: '1px solid #e7e1d3' }}>
      <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 14, fontWeight: 600, color: '#8a6d14', textDecoration: 'none' }}>← Back to Home</Link>
    </div>
  )
}
