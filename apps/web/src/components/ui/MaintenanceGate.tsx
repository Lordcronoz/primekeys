'use client'

import { useState, useEffect } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { MessageCircle, ArrowRight, Wrench } from 'lucide-react'

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState(false)
  const [checked, setChecked] = useState(false)
  const [bypass, setBypass] = useState(false)

  useEffect(() => {
    return onSnapshot(doc(db, 'maintenance', '_banner'), snap => {
      setActive(snap.exists() ? (snap.data().active ?? false) : false)
      setChecked(true)
    }, () => setChecked(true))
  }, [])

  // Render the page immediately. Returning null until Firestore responds
  // blanked the server-rendered HTML (no H1, links or product content for
  // crawlers) and hurt Core Web Vitals. If maintenance is active, the
  // overlay below replaces the page as soon as the check completes.
  if (!checked) return <>{children}</>
  if (!active || bypass) return <>{children}</>

  const waLink = `https://wa.me/918111956481?text=${encodeURIComponent('Hi, please let me know when PrimeKeys is back online.')}`

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--pk-paper)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '72px 24px',
    }}>
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 560, width: '100%', textAlign: 'center' }}>

        {/* Logo */}
        <div style={{ marginBottom: 56 }}>
          <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.04em' }}>
            <span style={{ color: 'var(--pk-gold-dark)' }}>PRIME</span>
            <span style={{ color: 'var(--pk-ink)' }}>KEYS</span>
          </span>
        </div>

        {/* Icon */}
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 32px' }}>
          <Wrench size={24} color="var(--pk-gold-dark)" />
        </div>

        {/* Heading */}
        <h1 style={{ fontSize: 'clamp(32px, 6vw, 48px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 20 }}>
          We'll be right back
        </h1>

        <p style={{ fontSize: 16, color: 'var(--pk-ink-2)', lineHeight: 1.7, maxWidth: 440, margin: '0 auto 48px' }}>
          PrimeKeys is down for scheduled maintenance. Orders already paid for are safe, message us on WhatsApp (10 AM–10 PM IST) if you need anything.
        </p>

        {/* Status indicator */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 18px', background: 'var(--pk-amber-bg)', border: '1px solid var(--pk-line-strong)', borderRadius: 980, marginBottom: 40 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--pk-gold-dark)' }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-gold-dark)', letterSpacing: '0.08em' }}>MAINTENANCE IN PROGRESS</span>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', marginBottom: 48 }}>
          <a href={waLink} target="_blank" rel="noreferrer" style={{
            display: 'inline-flex', alignItems: 'center', gap: 10,
            height: 54, padding: '0 32px', borderRadius: 980,
            background: 'var(--pk-ink)',
            color: 'var(--pk-on-primary)', textDecoration: 'none',
            fontSize: 15, fontWeight: 700,
            width: '100%', maxWidth: 340, justifyContent: 'center',
          }}
 >
            <MessageCircle size={19} />
            Notify me when back
          </a>

          <button onClick={() => setBypass(true)} style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            height: 48, padding: '0 28px', borderRadius: 980,
            background: 'var(--pk-card)',
            border: '1px solid var(--pk-line-strong)',
            color: 'var(--pk-ink)', fontSize: 14, fontWeight: 600, fontFamily: 'inherit',
            cursor: 'pointer',
            width: '100%', maxWidth: 340, justifyContent: 'center',
          }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLButtonElement; el.style.color='var(--pk-ink)'; el.style.borderColor='var(--pk-line)' }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLButtonElement; el.style.color='var(--pk-ink)'; el.style.borderColor='var(--pk-line-strong)' }}>
            Continue to site anyway
            <ArrowRight size={15} />
          </button>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid var(--pk-line)', paddingTop: 24 }}>
          <p style={{ fontSize: 12, color: 'var(--pk-ink-2)', marginBottom: 8 }}>Follow us for updates</p>
          <a href="https://www.instagram.com/primekeys.official" target="_blank" rel="noreferrer"
            style={{ fontSize: 13, color: 'var(--pk-gold-dark)', textDecoration: 'none', fontWeight: 600 }}>
            @primekeys.official
          </a>
          <p style={{ fontSize: 12, color: 'var(--pk-ink-3)', marginTop: 20 }}>
            © {new Date().getFullYear()} PrimeKeys · An S&amp;M Holdings concern
          </p>
        </div>
      </div>

    </div>
  )
}