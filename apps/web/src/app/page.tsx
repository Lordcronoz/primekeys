'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { CATEGORIES } from '@primekeys/shared'
import { useCatalogue } from '@/hooks/useCatalogue'
import { ProductCard } from '@/components/ProductCard'

const WA_LINK = 'https://wa.me/918111956481'

const FAQS = [
  {
    q: 'How does PRIMEKEYS deliver subscriptions?',
    a: 'After payment is confirmed, we send your login credentials or profile-access details to your WhatsApp number. Most orders arrive in under 5 minutes; in exceptional cases delivery can take up to 24 hours.',
  },
  {
    q: 'What exactly am I buying — a private account or shared access?',
    a: 'It depends on the product, and each product page says which. Some plans are a shared profile on a premium account, others are full account access. Read the description on the product page before you pay, and ask us on WhatsApp if anything is unclear.',
  },
  {
    q: 'How much can I save with PRIMEKEYS?',
    a: 'Prices start from ₹89/month and many plans cost up to 80% less than official retail. Where we show a saving on a product card, it is calculated against the official monthly price set for that product — check the card for the exact numbers.',
  },
  {
    q: 'What subscriptions does PRIMEKEYS offer?',
    a: 'Netflix, Spotify Premium, YouTube Premium, ChatGPT Plus, Disney+ Hotstar, Canva Pro, Amazon Prime, LinkedIn Premium and Apple TV+ are in the store now, with more added through the catalogue. If you want something that is not listed, ask on WhatsApp and we will tell you honestly whether we can get it.',
  },
  {
    q: 'What payment methods does PRIMEKEYS accept?',
    a: 'UPI if you are in India. Outside India you can pay by PayPal or Wise. Prices on the site switch to your currency using the picker in the top bar.',
  },
  {
    q: 'Is PRIMEKEYS available outside India?',
    a: 'Yes. Delivery is digital, so we sell worldwide. International customers pay via PayPal or Wise and receive their credentials on WhatsApp.',
  },
  {
    q: 'What is the PRIMEKEYS refund policy?',
    a: 'If we cannot deliver within 24 hours of payment confirmation, you get a full refund. If credentials stop working and we cannot replace or restore them, the refund policy covers a replacement first, then a pro-rated refund for the remaining days. The full terms and exclusions are on the refund policy page.',
  },
  {
    q: 'How do I contact PRIMEKEYS support?',
    a: 'WhatsApp +91 81119 56481 or email admin@primekeys.app. Support hours are 10 AM to 10 PM IST, 7 days a week.',
  },
]

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': 'https://www.primekeys.app/#faq',
  mainEntity: FAQS.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

const GUIDES = [
  { href: '/guides/shared-vs-private-subscriptions', label: 'Shared profile or private account — what is the difference?' },
  { href: '/guides/how-to-avoid-subscription-scams', label: 'How to avoid subscription scams' },
  { href: '/guides/buying-subscriptions-from-india', label: 'Buying discounted subscriptions from India (and abroad)' },
]

export default function HomePage() {
  const products = useCatalogue()

  const inStock = products.filter(p => !p.stockOut)
  const featuredFlagged = inStock.filter(p => p.featured)
  const featured = (featuredFlagged.length > 0
    ? featuredFlagged
    : [...inStock].sort((a, b) => {
        const badgeScore = (p: typeof a) => (p.badge ? 0 : 1)
        return badgeScore(a) - badgeScore(b)
      })
  ).slice(0, 6)

  const categories = CATEGORIES.filter(c => c.id !== 'all')
    .filter(c => products.some(p => p.category === c.id))

  return (
    <div className="pk2">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* ── Hero: one headline, one line, one button ── */}
      <section className="pk3-hero">
        <div className="pk2-wrap pk3-hero-inner">
          <p className="pk3-eyebrow">PrimeKeys</p>
          <h1 className="pk3-h1">
            Netflix, Spotify &amp; ChatGPT Plus.
            <span className="pk3-h1-quiet"> For less.</span>
          </h1>
          <p className="pk3-lede">
            Discounted premium subscriptions, delivered to your WhatsApp in minutes.
          </p>
          <div className="pk3-hero-cta">
            <Link href="/store" className="pk2-btn pk2-btn-primary pk3-btn">
              Browse subscriptions
            </Link>
            <a href={WA_LINK} target="_blank" rel="noreferrer" className="pk3-text-link">
              Ask on WhatsApp <ArrowRight size={15} aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {/* ── Products ── */}
      <section className="pk2-wrap pk3-section" aria-labelledby="popular-heading">
        <div className="pk3-section-head">
          <h2 id="popular-heading" className="pk3-h2">Popular</h2>
          <Link href="/store" className="pk3-text-link">
            View all {products.length} <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
        <nav className="pk3-cat-nav" aria-label="Subscription categories">
          {categories.map(c => (
            <Link key={c.id} href={`/store/category/${c.id}`}>{c.label}</Link>
          ))}
        </nav>
        <div className="pk2-grid">
          {featured.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
        <p className="pk3-note">
          Longer plans cost less per month. Every product page states whether you
          get a shared profile or full access — before you pay.
        </p>
      </section>

      {/* ── How it works ── */}
      <section className="pk2-wrap pk3-section" aria-labelledby="how-heading">
        <h2 id="how-heading" className="pk3-h2">How it works</h2>
        <div className="pk3-steps">
          <div className="pk3-step">
            <p className="pk3-step-num">01</p>
            <h3>Pick a plan</h3>
            <p>Choose 1, 3, 6 or 12 months. The price you see is the price you pay.</p>
          </div>
          <div className="pk3-step">
            <p className="pk3-step-num">02</p>
            <h3>Pay</h3>
            <p>UPI in India. PayPal or Wise anywhere else.</p>
          </div>
          <div className="pk3-step">
            <p className="pk3-step-num">03</p>
            <h3>Watch, listen, work</h3>
            <p>Your login arrives on WhatsApp, usually within 5 minutes.</p>
          </div>
        </div>
      </section>

      {/* ── The quiet facts ── */}
      <section className="pk2-wrap pk3-section" aria-labelledby="facts-heading">
        <div className="pk3-facts">
          <div>
            <h2 id="facts-heading" className="pk3-h2">A small store,<br />run from Kerala.</h2>
            <p className="pk3-facts-lede">
              No call centre, no fancy office. Support is the WhatsApp number below,
              every day. If a plan is out of stock, the card says so. If we cannot
              deliver, you get your money back. That is the whole pitch.
            </p>
            <Link href="/about" className="pk3-text-link">
              More about PrimeKeys <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <dl className="pk3-fact-list">
            <div>
              <dt>Delivery</dt>
              <dd>On WhatsApp, usually within 5 minutes. Up to 24 hours at most. <Link href="/shipping">How delivery works</Link></dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>UPI in India; PayPal or Wise worldwide. Prices in your currency.</dd>
            </div>
            <div>
              <dt>If it stops working</dt>
              <dd>We replace it, or refund you. <Link href="/refunds">Refund policy</Link></dd>
            </div>
            <div>
              <dt>Support</dt>
              <dd>10 AM–10 PM IST, every day. <a href={WA_LINK} target="_blank" rel="noreferrer">WhatsApp +91 81119 56481</a> · admin@primekeys.app</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ── Guides ── */}
      <section className="pk2-wrap pk3-section" aria-labelledby="guides-heading">
        <div className="pk3-section-head">
          <h2 id="guides-heading" className="pk3-h2">Before you buy</h2>
          <Link href="/guides" className="pk3-text-link">
            All guides <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
        <p className="pk3-guides-lede">
          Whoever you buy from: ask if it is a shared profile or your own account,
          ask what happens if the login stops working, and start with one month if
          you are unsure. We wrote it all down.
        </p>
        <ul className="pk3-guide-list">
          {GUIDES.map(g => (
            <li key={g.href}>
              <Link href={g.href}>
                <span>{g.label}</span>
                <ArrowRight size={16} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── FAQ (matches FAQPage schema above) ── */}
      <section className="pk2-wrap pk3-section pk3-faq-section" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="pk3-h2">Questions</h2>
        <div className="pk2-faq">
          {FAQS.map(f => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <div className="pk2-faq-body"><p>{f.a}</p></div>
            </details>
          ))}
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="pk3-final">
        <div className="pk2-wrap pk3-final-inner">
          <h2 className="pk3-final-h">See the prices first.<br />Decide after.</h2>
          <Link href="/store" className="pk2-btn pk2-btn-primary pk3-btn">
            Browse subscriptions
          </Link>
          <a href={WA_LINK} target="_blank" rel="noreferrer" className="pk3-text-link">
            Or ask on WhatsApp <ArrowRight size={15} aria-hidden />
          </a>
        </div>
      </section>
    </div>
  )
}
