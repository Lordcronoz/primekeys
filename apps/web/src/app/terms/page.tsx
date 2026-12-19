import Link from 'next/link'

export default function TermsOfUse() {
  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '96px 24px 120px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        <div style={{ marginBottom: 56 }}>
          <p style={{ fontSize: 12, color: '#8a6d14', letterSpacing: '0.22em', fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>Legal</p>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)', fontWeight: 700, color: '#171512', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 16 }}>Terms of Use</h1>
          <p style={{ fontSize: 13.5, color: '#6f6a61' }}>Last updated: March 2026</p>
          <div style={{ height: 1, background: '#e7e1d3', marginTop: 32 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>

          <Section title="1. Acceptance of Terms">
            By accessing or using the PRIMEKEYS website and placing an order, you agree to be bound by these Terms of Use. If you do not agree to these terms, please do not use our service. These terms apply to all users of the site including browsers, customers, and any other users.
          </Section>

          <Section title="2. Nature of Service">
            PRIMEKEYS resells access to digital subscription platforms at discounted prices. We operate by purchasing and reselling shared or family plan slots on platforms such as Netflix, Spotify, YouTube Premium, ChatGPT Plus, Disney+ Hotstar, Canva Pro, Amazon Prime, LinkedIn Premium, and Apple TV+. We are not affiliated with, endorsed by, or officially partnered with any of these platforms.
          </Section>

          <Section title="3. Account Usage">
            Credentials delivered to you are for your personal use only. You agree not to share, resell, or redistribute the credentials provided to you. You agree not to change the account password, email, or any account settings. Violation of these terms will result in immediate termination of your subscription without a refund.
          </Section>

          <Section title="4. Delivery">
            We aim to deliver your subscription credentials via WhatsApp within 5 minutes of payment confirmation. In rare cases, delivery may take up to 24 hours due to account availability. If delivery takes longer than 24 hours, you are entitled to a full refund.
          </Section>

          <Section title="5. Payments">
            All payments are final at the time of order placement. We accept UPI payments for customers in India and Wise transfers for international customers. By completing a payment, you confirm that you are authorised to use the payment method provided.
          </Section>

          <Section title="6. Service Interruptions">
            Subscription platforms may occasionally update their systems, change their terms, or restrict shared access. In such cases, we will make every reasonable effort to restore your access or provide a replacement. If we are unable to restore service, a pro-rated refund will be issued for the remaining subscription period.
          </Section>

          <Section title="7. Prohibited Use">
            You agree not to use our service for any unlawful purpose, to attempt to gain unauthorised access to any part of our systems, to engage in any conduct that restricts or inhibits anyone's use or enjoyment of the service, or to use automated tools to access or scrape our website.
          </Section>

          <Section title="8. Intellectual Property">
            All content on the PRIMEKEYS website including text, graphics, logos, and design is the property of S&M Holdings and may not be reproduced, distributed, or used without express written permission.
          </Section>

          <Section title="9. Limitation of Liability">
            PRIMEKEYS and S&M Holdings shall not be liable for any indirect, incidental, or consequential damages arising from the use of our service. Our maximum liability in any case shall not exceed the amount paid by you for the relevant order.
          </Section>

          <Section title="10. Modifications">
            We reserve the right to modify these Terms of Use at any time. Changes will be effective immediately upon posting to the website. Your continued use of the service after changes constitutes acceptance of the updated terms.
          </Section>

          <Section title="11. Governing Law">
            These terms are governed by and construed in accordance with the laws of India. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts of India.
          </Section>

          <Section title="12. Contact">
            For any questions about these Terms of Use, contact us via WhatsApp at +91 8111956481 or email admin@primekeys.app.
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