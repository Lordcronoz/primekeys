import Link from 'next/link'

const TEAM = [
  {
    name: 'Aaron Joy Thomas',
    title: 'Founder & CEO',
    motivation: '"I got tired of seeing students pay full price for tools that should be accessible to everyone. PrimeKeys is my way of leveling the playing field."',
  },
  {
    name: 'Nicholson Samuel Varghese',
    title: 'Co-Founder & Managing Director',
    motivation: '"Building systems that just work — fast delivery, no drama, real accounts. That\'s the standard I hold us to every single day."',
  },
  {
    name: 'Devika Prasannan',
    title: 'Head of Client Relations',
    motivation: '"Every customer is someone trusting us with their money. I make sure that trust is never broken — and that every experience feels personal."',
  },
  {
    name: 'Shayanika Bhattacharjee',
    title: 'Head of Social Media & Marketing',
    motivation: '"Great products deserve great stories. I tell ours — loud, real, and in a way that actually reaches the people who need us most."',
  },
]

const stats = [
  { value: '2024', label: 'Founded' },
  { value: '50+', label: 'Subscription plans' },
  { value: '5 min', label: 'Avg. delivery time' },
  { value: '70–80%', label: 'Average savings' },
]

const values = [
  {
    title: 'Accessibility',
    body: 'Premium software shouldn\'t be a luxury. We built PRIMEKEYS so every student, freelancer, and creator can afford the tools they actually need.',
  },
  {
    title: 'Trust',
    body: 'Every order is backed by real delivery via WhatsApp, usually within 5 minutes. No bots, no waiting, no guessing — just credentials that work.',
  },
  {
    title: 'Simplicity',
    body: 'Browse, pick, pay, done. No complicated sign-ups, no hidden fees.',
  },
  {
    title: 'Community',
    body: 'Started by two college students who got tired of paying full price, PRIMEKEYS is built by young people, for everyone.',
  },
]

const eyebrow: React.CSSProperties = {
  fontSize: 12, fontWeight: 700, color: '#8a6d14',
  letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: 20,
}

export default function AboutPage() {
  return (
    <div className="pk2" style={{ minHeight: '100vh' }}>
      <div className="pk2-wrap">

        {/* Hero — one headline, one line, one button */}
        <section style={{ padding: 'clamp(72px, 12vw, 128px) 0 clamp(72px, 10vw, 112px)', textAlign: 'center' }}>
          <p style={eyebrow}>Our Story</p>
          <h1 style={{
            fontSize: 'clamp(40px, 6.4vw, 72px)', fontWeight: 700, color: '#171512',
            letterSpacing: '-0.04em', lineHeight: 1.06, marginBottom: 28,
          }}>
            Built by students.
            <span style={{ display: 'block', color: '#6f6a61' }}>For everyone.</span>
          </h1>
          <p
            className="speakable"
            style={{ fontSize: 18, color: '#4c4740', lineHeight: 1.65, maxWidth: 600, margin: '0 auto 44px' }}
          >
            PRIMEKEYS is a digital subscription reseller based in Kerala, India. We sell Netflix, Spotify, ChatGPT Plus and other subscriptions worldwide for less than retail, delivered to your WhatsApp usually within 5 minutes.
          </p>
          <Link href="/store" className="pk2-btn pk2-btn-primary pk3-btn">
            Explore the store
          </Link>
        </section>

        {/* Stats — quiet divider row, no boxes */}
        <section
          aria-label="PrimeKeys at a glance"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
            gap: '40px 32px',
            borderTop: '1px solid #e7e1d3',
            padding: 'clamp(56px, 8vw, 80px) 0',
          }}
        >
          {stats.map(({ value, label }) => (
            <div key={label}>
              <p style={{ fontSize: 36, fontWeight: 700, color: '#171512', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 6 }}>{value}</p>
              <p style={{ fontSize: 14, color: '#4c4740' }}>{label}</p>
            </div>
          ))}
        </section>

        {/* Origin */}
        <section style={{ borderTop: '1px solid #e7e1d3', padding: 'clamp(72px, 10vw, 112px) 0' }}>
          <div style={{ maxWidth: 680 }}>
            <p style={eyebrow}>The Origin</p>
            <p style={{ fontSize: 18, color: '#4c4740', lineHeight: 1.75, marginBottom: 24 }}>
              We were students. Between assignments, side projects, and trying to keep up with the latest tools,
              we kept hitting the same wall — subscription costs that added up to more than our monthly budgets.
            </p>
            <p style={{ fontSize: 18, color: '#4c4740', lineHeight: 1.75, marginBottom: 24 }}>
              Netflix, Spotify, Canva, ChatGPT — every tool we needed came with a price tag designed for
              someone earning a full salary. So we asked: what if we could change that?
            </p>
            <p style={{ fontSize: 18, color: '#171512', lineHeight: 1.75, fontWeight: 500 }}>
              In 2024, we launched <strong>PRIMEKEYS</strong> — a platform
              that makes premium subscriptions genuinely accessible, delivered usually within 5 minutes, at 70–80% off
              what you&apos;d pay anywhere else.
            </p>
          </div>
        </section>

        {/* Values */}
        <section style={{ borderTop: '1px solid #e7e1d3', padding: 'clamp(72px, 10vw, 112px) 0' }}>
          <p style={eyebrow}>What We Stand For</p>
          <h2 className="pk3-h2" style={{ marginBottom: 56 }}>Our values</h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: '48px 64px',
          }}>
            {values.map(({ title, body }) => (
              <div key={title} style={{ borderTop: '1px solid #e7e1d3', paddingTop: 28 }}>
                <h3 style={{ fontSize: 19, fontWeight: 700, color: '#171512', marginBottom: 10, letterSpacing: '-0.02em' }}>{title}</h3>
                <p style={{ fontSize: 15.5, color: '#4c4740', lineHeight: 1.7 }}>{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Team */}
        <section style={{ borderTop: '1px solid #e7e1d3', padding: 'clamp(72px, 10vw, 112px) 0' }}>
          <p style={eyebrow}>The People</p>
          <h2 className="pk3-h2" style={{ marginBottom: 56 }}>Meet the team</h2>
          <div>
            {TEAM.map(member => (
              <div
                key={member.name}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                  gap: '12px 64px',
                  borderTop: '1px solid #e7e1d3',
                  padding: '36px 0',
                }}
              >
                <div>
                  <h3 style={{ fontSize: 20, fontWeight: 700, color: '#171512', letterSpacing: '-0.02em', marginBottom: 6 }}>{member.name}</h3>
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#8a6d14', letterSpacing: '0.14em', textTransform: 'uppercase' }}>{member.title}</p>
                </div>
                <p style={{ fontSize: 16, color: '#4c4740', lineHeight: 1.7 }}>{member.motivation}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA — space, not a box */}
        <section style={{
          borderTop: '1px solid #e7e1d3',
          padding: 'clamp(96px, 14vw, 160px) 0',
          textAlign: 'center',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28,
        }}>
          <h2 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 700, color: '#171512', letterSpacing: '-0.035em', lineHeight: 1.1 }}>
            Ready to save?
          </h2>
          <p style={{ fontSize: 17, color: '#4c4740', lineHeight: 1.65, maxWidth: 520 }}>
            See current prices in the store, or ask us on WhatsApp before you pay.
          </p>
          <Link href="/store" className="pk2-btn pk2-btn-primary pk3-btn">
            Browse the Store
          </Link>
          <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" className="pk3-text-link">
            WhatsApp us →
          </a>
        </section>

      </div>
    </div>
  )
}
