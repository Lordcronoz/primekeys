import Link from 'next/link'

const SHOP_LINKS = [
  { label: 'All subscriptions', href: '/store' },
  { label: 'Streaming', href: '/store/category/streaming' },
  { label: 'Music', href: '/store/category/music' },
  { label: 'AI Tools', href: '/store/category/ai' },
  { label: 'Productivity', href: '/store/category/productivity' },
]

const HELP_LINKS = [
  { label: 'Buying guides', href: '/guides' },
  { label: 'Shared vs private access', href: '/guides/shared-vs-private-subscriptions' },
  { label: 'Avoiding subscription scams', href: '/guides/how-to-avoid-subscription-scams' },
  { label: 'Delivery policy', href: '/shipping' },
  { label: 'Refund policy', href: '/refunds' },
  { label: 'Contact us', href: '/contact' },
]

const COMPANY_LINKS = [
  { label: 'About PrimeKeys', href: '/about' },
  { label: 'My account', href: '/portal' },
  { label: 'Privacy policy', href: '/privacy' },
  { label: 'Terms of use', href: '/terms' },
]

const linkStyle: React.CSSProperties = {
  fontSize: 14,
  color: 'rgba(255,255,255,0.82)',
  textDecoration: 'none',
  lineHeight: 1.5,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 40,
}
const headingStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'rgba(255,255,255,0.62)',
  marginBottom: 16,
}

function LinkColumn({ heading, links }: { heading: string; links: typeof SHOP_LINKS }) {
  return (
    <nav aria-label={heading}>
      <p style={headingStyle}>{heading}</p>
      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2, margin: 0, padding: 0 }}>
        {links.map(link => (
          <li key={link.href}>
            <Link href={link.href} style={linkStyle} className="pk2-footer-link">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function Footer() {
  return (
    <footer style={{ background: '#171512', color: '#ffffff', padding: '80px 28px 36px' }}>
      <div style={{ maxWidth: 1160, margin: '0 auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 48,
          marginBottom: 64,
        }}>
          <div>
            <p style={{ fontSize: 17, fontWeight: 800, letterSpacing: '0.04em', marginBottom: 16 }}>
              <span style={{ color: '#D4AF37' }}>PRIME</span>KEYS
            </p>
            <p style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.78)', lineHeight: 1.7, maxWidth: 300 }}>
              Discounted premium subscriptions, sold from Kerala, India and delivered
              on WhatsApp — usually within 5 minutes of payment.
            </p>
            <p style={{ fontSize: 14, lineHeight: 2, marginTop: 20 }}>
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ color: '#fff', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                WhatsApp +91 81119 56481
              </a>
              <br />
              <a href="mailto:admin@primekeys.app" style={{ color: 'rgba(255,255,255,0.78)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                admin@primekeys.app
              </a>
              <br />
              <span style={{ color: 'rgba(255,255,255,0.6)' }}>Support: 10 AM–10 PM IST, every day</span>
            </p>
            <p style={{ display: 'flex', gap: 24, marginTop: 12, fontSize: 14 }}>
              <a href="https://www.instagram.com/primekeys.official" target="_blank" rel="noreferrer" style={linkStyle} className="pk2-footer-link">
                Instagram
              </a>
              <a href="https://www.tiktok.com/@primekeys.official" target="_blank" rel="noreferrer" style={linkStyle} className="pk2-footer-link">
                TikTok
              </a>
            </p>
          </div>

          <LinkColumn heading="Shop" links={SHOP_LINKS} />
          <LinkColumn heading="Help" links={HELP_LINKS} />
          <LinkColumn heading="Company" links={COMPANY_LINKS} />
        </div>

        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.14)',
          paddingTop: 28,
          display: 'flex', flexWrap: 'wrap', gap: 12,
          alignItems: 'center', justifyContent: 'space-between',
        }}>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.68)' }}>
            © {new Date().getFullYear()} PrimeKeys, an S&amp;M Holdings concern. Kerala, India.
          </p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.68)' }}>
            We accept UPI (India), PayPal and Wise (worldwide).
          </p>
        </div>
      </div>
    </footer>
  )
}
