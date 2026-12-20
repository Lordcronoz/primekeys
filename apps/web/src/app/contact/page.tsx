import Link from 'next/link'
import { MessageCircle, Mail, Clock } from 'lucide-react'

const rowStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 20,
  padding: '28px 4px',
  borderTop: '1px solid var(--pk-line)',
  minHeight: 44,
}

const tileStyle: React.CSSProperties = {
  width: 48, height: 48, borderRadius: 14, flexShrink: 0,
  background: 'var(--pk-paper-2)',
  border: '1px solid var(--pk-line)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

export default function ContactPage() {
  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '96px 24px 120px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 64 }}>
          <p style={{ fontSize: 12, color: 'var(--pk-gold-dark)', letterSpacing: '0.22em', fontWeight: 700, textTransform: 'uppercase', marginBottom: 16 }}>Support</p>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 16 }}>Contact Us</h1>
          <p style={{ fontSize: 16.5, color: 'var(--pk-ink-2)', lineHeight: 1.7, maxWidth: 560 }}>
            We&apos;re here to help. Reach us via WhatsApp for the fastest response, or drop us an email and we&apos;ll get back to you within a few hours.
          </p>
        </div>

        {/* Contact rows */}
        <div style={{ marginBottom: 72, borderBottom: '1px solid var(--pk-line)' }}>

          {/* WhatsApp */}
          <a
            href="https://wa.me/918111956481?text=Hi%20PRIMEKEYS%2C%20I%20want%20to%20buy%20a%20subscription"
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with PRIMEKEYS on WhatsApp"
            style={{ ...rowStyle, textDecoration: 'none' }}
          >
            <div style={tileStyle}>
              <MessageCircle size={22} color="var(--pk-green)" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 4 }}>WhatsApp</p>
              <p style={{ fontSize: 14.5, color: 'var(--pk-ink-2)', lineHeight: 1.6 }}>
                +91 81119 56481, Fastest response, usually within minutes
              </p>
            </div>
            <span aria-hidden style={{ fontSize: 18, color: 'var(--pk-ink-3)' }}>↗</span>
          </a>

          {/* Email */}
          <a
            href="mailto:admin@primekeys.app"
            style={{ ...rowStyle, textDecoration: 'none' }}
          >
            <div style={tileStyle}>
              <Mail size={22} color="var(--pk-gold-dark)" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 4 }}>Email</p>
              <p style={{ fontSize: 14.5, color: 'var(--pk-ink-2)', lineHeight: 1.6 }}>admin@primekeys.app, We reply within a few hours</p>
            </div>
            <span aria-hidden style={{ fontSize: 18, color: 'var(--pk-ink-3)' }}>↗</span>
          </a>

          {/* Hours */}
          <div style={rowStyle}>
            <div style={tileStyle}>
              <Clock size={22} color="var(--pk-ink-3)" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 4 }}>Support Hours</p>
              <p style={{ fontSize: 14.5, color: 'var(--pk-ink-2)', lineHeight: 1.6 }}>7 days a week · 10:00 AM – 10:00 PM IST</p>
            </div>
          </div>
        </div>

        {/* FAQ quick links */}
        <div style={{ marginBottom: 72 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: 8 }}>Quick links</p>
          <div>
            {[
              { label: 'Track your order', href: '/track' },
              { label: 'Refund Policy', href: '/refunds' },
              { label: 'Privacy Policy', href: '/privacy' },
              { label: 'Terms of Use', href: '/terms' },
              { label: 'Shipping Policy', href: '/shipping' },
            ].map(({ label, href }) => (
              <Link key={href} href={href} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '18px 4px', minHeight: 44,
                borderTop: '1px solid var(--pk-line)',
                textDecoration: 'none',
                fontSize: 15.5, color: 'var(--pk-ink)',
                fontWeight: 600,
              }}>
                {label}
                <span aria-hidden style={{ color: 'var(--pk-ink-3)' }}>→</span>
              </Link>
            ))}
          </div>
        </div>

        <div style={{ paddingTop: 8 }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 14, fontWeight: 600, color: 'var(--pk-gold-dark)', textDecoration: 'none' }}>← Back to Home</Link>
        </div>

      </div>
    </div>
  )
}
