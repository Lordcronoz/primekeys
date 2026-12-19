'use client'

import Link from 'next/link'
import { ArrowRight, Check, MessageCircle } from 'lucide-react'
import { CATEGORIES } from '@primekeys/shared'
import { useCatalogue } from '@/hooks/useCatalogue'
import { useCurrency } from '@/context/CurrencyContext'
import { ProductCard } from '@/components/ProductCard'
import { BrandLogo } from '@/components/BrandLogo'
import { getProductPricing } from '@/lib/productPrice'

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

export default function HomePage() {
  const products = useCatalogue()
  const { currencyCode } = useCurrency()

  const inStock = products.filter(p => !p.stockOut)
  const featuredFlagged = inStock.filter(p => p.featured)
  const featured = (featuredFlagged.length > 0
    ? featuredFlagged
    : [...inStock].sort((a, b) => {
        const badgeScore = (p: typeof a) => (p.badge ? 0 : 1)
        return badgeScore(a) - badgeScore(b)
      })
  ).slice(0, 8)

  const heroList = featured.slice(0, 5)
  const categoryCounts = CATEGORIES.filter(c => c.id !== 'all').map(c => ({
    ...c,
    count: products.filter(p => p.category === c.id).length,
  })).filter(c => c.count > 0)

  return (
    <div className="pk2">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* ── Hero: the offer and real prices, nothing else ── */}
      <section className="pk2-hero">
        <div className="pk2-wrap pk2-hero-grid">
          <div>
            <p className="pk2-eyebrow">PrimeKeys · Kerala, India · selling worldwide</p>
            <h1 className="pk2-h1">
              Netflix, Spotify &amp; ChatGPT Plus — for less than retail.
            </h1>
            <p className="pk2-lede" style={{ marginTop: 20, maxWidth: 560 }}>
              We sell discounted premium subscriptions and send the login details to
              your WhatsApp, usually within 5 minutes of payment. Prices are on the
              cards — no &ldquo;DM for price&rdquo;, no checkout surprises.
            </p>
            <div className="pk2-hero-ctas" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 30 }}>
              <Link href="/store" className="pk2-btn pk2-btn-primary">
                Browse subscriptions <ArrowRight size={17} aria-hidden />
              </Link>
              <a href={WA_LINK} target="_blank" rel="noreferrer" className="pk2-btn pk2-btn-ghost">
                <MessageCircle size={17} aria-hidden /> Ask on WhatsApp
              </a>
            </div>
            <ul className="pk2-hero-points">
              <li><Check size={17} aria-hidden /> Pay by UPI in India, PayPal or Wise elsewhere</li>
              <li><Check size={17} aria-hidden /> Shared profile or full access — each product page says which</li>
              <li><Check size={17} aria-hidden /> Not delivered in 24 hours? Full refund, per our <Link href="/refunds" style={{ fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>refund policy</Link></li>
            </ul>
          </div>

          <div className="pk2-price-panel" aria-label="Current subscription prices">
            <div className="pk2-price-panel-head">
              <strong style={{ fontSize: 15 }}>Prices right now</strong>
              <span className="pk2-small">per month, 1-month plan</span>
            </div>
            {heroList.map(p => {
              const pricing = getProductPricing(p, currencyCode)
              return (
                <Link key={p.id} href={`/store/${p.id}`} className="pk2-price-row">
                  <BrandLogo id={p.id} name={p.name} customLogo={p.customLogo} />
                  <span>
                    <span className="pk2-price-name">{p.name}</span>
                    <span className="pk2-price-sub" style={{ display: 'block' }}>
                      {p.description && p.description !== p.name ? p.description : 'See plans and durations'}
                    </span>
                  </span>
                  <span className="pk2-price-amt">
                    <strong>{pricing.displayPrice}</strong>
                    <span>{pricing.savingsPct ? `save ${pricing.savingsPct}% vs official` : 'per month'}</span>
                  </span>
                </Link>
              )
            })}
            <Link href="/store" className="pk2-price-row" style={{ justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>
              See all {products.length} subscriptions <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Plain facts strip ── */}
      <section className="pk2-trust" aria-label="Delivery, payment and support facts">
        <div className="pk2-wrap pk2-trust-grid">
          <div className="pk2-trust-item">
            <strong>Delivery on WhatsApp</strong>
            <span>Credentials usually within 5 minutes of payment confirmation, up to 24 hours at most. <Link href="/shipping">How delivery works</Link></span>
          </div>
          <div className="pk2-trust-item">
            <strong>UPI, PayPal &amp; Wise</strong>
            <span>UPI inside India; PayPal or Wise anywhere else. Prices shown in your currency.</span>
          </div>
          <div className="pk2-trust-item">
            <strong>Replacement, then refund</strong>
            <span>If access stops working and we can&apos;t restore it, you&apos;re covered. <Link href="/refunds">Read the policy</Link></span>
          </div>
          <div className="pk2-trust-item">
            <strong>Support 10 AM–10 PM IST</strong>
            <span>Every day on <a href={WA_LINK} target="_blank" rel="noreferrer">WhatsApp +91 81119 56481</a> or admin@primekeys.app.</span>
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="pk2-wrap" style={{ paddingTop: 56 }}>
        <h2 className="pk2-h2" style={{ fontSize: 26, marginBottom: 18 }}>What are you looking for?</h2>
        <div className="pk2-cat-row">
          {categoryCounts.map(c => (
            <Link key={c.id} href={`/store/category/${c.id}`} className="pk2-cat-link">
              {c.label} <small>{c.count} {c.count === 1 ? 'plan' : 'plans'}</small>
            </Link>
          ))}
          <Link href="/store" className="pk2-cat-link">
            Everything <small>{products.length} plans</small>
          </Link>
        </div>
      </section>

      {/* ── Featured / popular ── */}
      <section className="pk2-wrap pk2-section" aria-labelledby="popular-heading">
        <div className="pk2-section-head">
          <div>
            <h2 id="popular-heading" className="pk2-h2">Popular right now</h2>
            <p className="pk2-small" style={{ marginTop: 8 }}>
              Longer plans cost less per month — 3, 6 and 12-month options are on each product page.
            </p>
          </div>
          <Link href="/store" className="pk2-btn pk2-btn-ghost">
            Full store <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <div className="pk2-grid">
          {featured.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="pk2-wrap pk2-section" style={{ paddingTop: 8 }} aria-labelledby="how-heading">
        <h2 id="how-heading" className="pk2-h2" style={{ marginBottom: 14 }}>How buying works</h2>
        <p className="pk2-lede" style={{ maxWidth: 680, marginBottom: 36 }}>
          No account needed to browse. You only need a WhatsApp number for delivery.
        </p>
        <div className="pk2-steps">
          <div className="pk2-step">
            <p className="pk2-step-num">STEP 1</p>
            <h3>Pick a plan and duration</h3>
            <p>
              Choose 1, 3, 6 or 12 months. The product page states whether you get a
              shared profile or full account access, and what is included.
            </p>
          </div>
          <div className="pk2-step">
            <p className="pk2-step-num">STEP 2</p>
            <h3>Pay the way that suits you</h3>
            <p>
              UPI in India. PayPal or Wise outside India. If you would rather confirm
              stock first, message us on WhatsApp before paying — that is normal here.
            </p>
          </div>
          <div className="pk2-step">
            <p className="pk2-step-num">STEP 3</p>
            <h3>Get your login on WhatsApp</h3>
            <p>
              Credentials or profile-access details arrive on WhatsApp, usually within
              5 minutes. If anything does not work, message the same number and we
              replace it or refund you under the policy.
            </p>
          </div>
        </div>
      </section>

      {/* ── Honest buying notes + guides ── */}
      <section className="pk2-wrap pk2-section" style={{ paddingTop: 8 }}>
        <div className="pk2-two-col">
          <div>
            <h2 className="pk2-h2" style={{ marginBottom: 16 }}>Before you buy a discounted subscription anywhere</h2>
            <ul className="pk2-checklist">
              <li><Check size={17} aria-hidden /> Ask whether it is a shared profile or your own account — the price difference usually comes from this.</li>
              <li><Check size={17} aria-hidden /> Ask what happens if the login stops working mid-plan, and get the answer in writing.</li>
              <li><Check size={17} aria-hidden /> Never change the password or email on a shared account; that is the fastest way to lose access.</li>
              <li><Check size={17} aria-hidden /> Start with 1 month if you are unsure. A seller who is real will not pressure you into a year.</li>
            </ul>
            <p style={{ marginTop: 22 }}>
              <Link href="/guides" className="pk2-btn pk2-btn-ghost">
                Read our buying guides <ArrowRight size={16} aria-hidden />
              </Link>
            </p>
          </div>
          <div className="pk2-note">
            <strong style={{ color: 'var(--pk-ink)' }}>A straight note from us.</strong>{' '}
            PrimeKeys is a small store run from Kerala, India. We do not have a call
            centre or a fancy office — support is the WhatsApp number on this page,
            10 AM to 10 PM IST. If a plan is out of stock, the card says so. If we
            cannot deliver, you get your money back. That is the whole pitch.
            <span style={{ display: 'block', marginTop: 14 }}>
              <Link href="/about" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                More about PrimeKeys
              </Link>
            </span>
          </div>
        </div>
      </section>

      {/* ── FAQ (matches FAQPage schema above) ── */}
      <section className="pk2-wrap pk2-section" style={{ paddingTop: 8 }} aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="pk2-h2" style={{ marginBottom: 30 }}>Questions people ask us</h2>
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
      <section className="pk2-wrap" style={{ paddingBottom: 80 }}>
        <div style={{
          background: 'var(--pk-ink)', color: '#fff', borderRadius: 20,
          padding: 'clamp(28px, 5vw, 52px)',
          display: 'flex', flexWrap: 'wrap', gap: 24,
          alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ maxWidth: 560 }}>
            <h2 style={{ fontSize: 'clamp(24px, 3vw, 34px)', letterSpacing: '-.03em', lineHeight: 1.15 }}>
              See the prices first. Decide after.
            </h2>
            <p style={{ color: 'rgba(255,255,255,.75)', marginTop: 10, lineHeight: 1.65, fontSize: 15.5 }}>
              Every plan, duration and price is in the store. Still unsure about
              anything? Ask on WhatsApp before you pay.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link href="/store" className="pk2-btn" style={{ background: '#fff', color: 'var(--pk-ink)', borderColor: '#fff' }}>
              Browse the store
            </Link>
            <a href={WA_LINK} target="_blank" rel="noreferrer" className="pk2-btn pk2-btn-wa">
              <MessageCircle size={17} aria-hidden /> WhatsApp us
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
