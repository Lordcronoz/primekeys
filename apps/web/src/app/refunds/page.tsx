import Link from 'next/link'

export default function RefundPolicy() {
  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '96px 24px 120px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        <div style={{ marginBottom: 56 }}>
          <p style={{ fontSize: 12, color: 'var(--pk-gold-dark)', letterSpacing: '0.22em', fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>Legal</p>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 16 }}>Refund Policy</h1>
          <p style={{ fontSize: 13.5, color: 'var(--pk-ink-3)' }}>Last updated: December 2026</p>
          <div style={{ height: 1, background: 'var(--pk-line)', marginTop: 32 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>

          <Section title="No Refunds After Delivery">
            Once your subscription is delivered, we do not offer refunds, in any case. Please check the product, duration, and access type (shared profile or full access) on the product page before you pay. If you are unsure, ask us on WhatsApp first and we will tell you honestly whether it suits you.
          </Section>

          <Section title="If Your Premium Stops Working Early">
            If your premium terminates early or stops working during your paid period, message us on WhatsApp with your order ID. We will fix it and add back the days you lost, so you still get the full period you paid for.
          </Section>

          <Section title="When Cover Does Not Apply">
            We cannot fix or extend access if you changed the account password or email after receiving credentials, shared the credentials with others against our terms, or the issue is caused by your own device or internet connection. Please do not change account settings on shared access.
          </Section>

          <Section title="How to Get Help">
            Contact us on WhatsApp at <a href="tel:+918111956481" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>+91 81119 56481</a> with your order ID and a brief description of the issue. Support hours are 10 AM to 10 PM IST, every day.
          </Section>

          <Section title="Contact Us">
            If you have any questions about our refund policy or need help with your subscription, reach us on WhatsApp at <a href="tel:+918111956481" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>+91 81119 56481</a> or email us at <a href="mailto:admin@primekeys.app" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>admin@primekeys.app</a>. We are available 7 days a week from 10 AM to 10 PM IST.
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
      <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 10, letterSpacing: '-0.02em' }}>{title}</h2>
      <p style={{ fontSize: 15.5, color: 'var(--pk-ink-2)', lineHeight: 1.75 }}>{children}</p>
    </div>
  )
}

function BackToHome() {
  return (
    <div style={{ marginTop: 64, paddingTop: 32, borderTop: '1px solid var(--pk-line)' }}>
      <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 14, fontWeight: 600, color: 'var(--pk-gold-dark)', textDecoration: 'none' }}>← Back to Home</Link>
    </div>
  )
}