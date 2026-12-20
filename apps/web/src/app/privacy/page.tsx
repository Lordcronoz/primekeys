import Link from 'next/link'

export default function PrivacyPolicy() {
  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '96px 24px 120px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 56 }}>
          <p style={{ fontSize: 12, color: 'var(--pk-gold-dark)', letterSpacing: '0.22em', fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>Legal</p>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 16 }}>Privacy Policy</h1>
          <p style={{ fontSize: 13.5, color: 'var(--pk-ink-3)' }}>Last updated: December 2026</p>
          <div style={{ height: 1, background: 'var(--pk-line)', marginTop: 32 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>

          <Section title="1. Who We Are">
            PRIMEKEYS is a digital subscription reselling service operated under S&M Holdings, based in India. We sell access to premium digital platforms including Netflix, Spotify, YouTube Premium, ChatGPT Plus, and others at discounted prices. You can reach us at <a href="https://wa.me/918111956481" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>+91 8111956481</a> or <a href="mailto:admin@primekeys.app" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>admin@primekeys.app</a>.
          </Section>

          <Section title="2. Information We Collect">
            When you place an order or create an account with us, we collect the following information: your full name, email address, WhatsApp number, and payment reference details such as UPI transaction IDs. We do not collect or store your payment card details, all payments are processed directly via UPI or Wise. We also collect basic usage data such as pages visited and browser type to improve our service.
          </Section>

          <Section title="3. How We Use Your Information">
            We use your information solely to process and deliver your order, send you your subscription credentials via WhatsApp, communicate important updates about your subscription such as renewal reminders, respond to your support requests, and improve our website and services. We do not use your data for advertising purposes and we do not sell your data to third parties under any circumstances.
          </Section>

          <Section title="4. How We Store Your Data">
            Your data is stored using Google Firebase. Delivered subscription credentials are encrypted before storage, access to customer records is restricted to our team and logged, and encrypted backups are kept so data can be restored after an accident. Order and account details are retained while your account is active or as required to resolve disputes. Old leads and closed support tickets are deleted on a retention schedule. You may request deletion of your data at any time by contacting us on WhatsApp or email.
          </Section>

          <Section title="5. WhatsApp Communication">
            By placing an order, you consent to receiving your subscription credentials and order updates via WhatsApp. We will only message you for order-related purposes. We will not add you to broadcast lists or send promotional messages without your explicit consent.
          </Section>

          <Section title="6. Cookies">
            Our website uses minimal cookies to maintain your session and remember your currency preference. We do not use third-party advertising cookies. You can disable cookies in your browser settings, though some features of the site may not function correctly as a result.
          </Section>

          <Section title="7. Third-Party Services">
            We use the following third-party services to operate our platform: Google Firebase for authentication and data storage, Resend for transactional emails, Vercel for hosting, and UPI, PayPal and Wise for payment processing. Each of these services has their own privacy policies which govern how they handle data.
          </Section>

          <Section title="8. Your Rights">
            You have the right to access the personal data we hold about you, request correction of inaccurate data, request deletion of your data, and withdraw consent for communications at any time. To exercise any of these rights, contact us via WhatsApp at +91 8111956481 or email us at admin@primekeys.app.
          </Section>

          <Section title="9. Children's Privacy">
            Our services are not directed at children under the age of 13. We do not knowingly collect personal information from children. If you believe a child has provided us with personal information, please contact us immediately.
          </Section>

          <Section title="10. Changes to This Policy">
            We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated date. Continued use of our service after changes constitutes acceptance of the updated policy.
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