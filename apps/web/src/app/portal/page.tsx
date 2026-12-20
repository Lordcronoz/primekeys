'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { updateProfile } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { PRODUCTS, TEAM_ROLES } from '@primekeys/shared'
import Link from 'next/link'
import { Camera, Check, X, Edit3 } from 'lucide-react'
import {
  IdentityCard,
  TierProgressBar,
  getClientTier,
  type CardTier
} from '@/components/ui/identity-card'

const DEV_BYPASS = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'
const FOUNDER_EMAIL   = 'aaronjthomas.cj@gmail.com'
const COFOUNDER_EMAIL = 'nicholsonvargheese81939@gmail.com'
const TEAM_COLORS: Record<string, string> = {
  'devikaprasannan089@gmail.com': '#06b6d4',
  'shayanika7@gmail.com':         '#ec4899',
}
const MOCK_SUBS = [
  { id: 'mock-1', service: 'netflix',  status: 'active',  expiryDate: '2025-08-15T00:00:00.000Z', plan: '3 Months', credentials: { email: 'demo@netflix.com', password: 'NetflixPass2025!' } },
  { id: 'mock-2', service: 'chatgpt',  status: 'active',  expiryDate: '2025-07-01T00:00:00.000Z', plan: '1 Month',  credentials: { email: 'demo@openai.com',   password: 'GPTPass2025!'     } },
  { id: 'mock-3', service: 'spotify',  status: 'expired', expiryDate: '2025-02-28T00:00:00.000Z', plan: '1 Month',  credentials: null },
]

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return isMobile
}

function resolveCardTier(email: string | null | undefined, role: string | null, refCount: number): CardTier {
  if (!email) return 'bronze'
  if (email === FOUNDER_EMAIL) return 'legendary'
  if (email === COFOUNDER_EMAIL) return 'founder'
  if (TEAM_COLORS[email] || (role && role !== 'client')) return 'team'
  return getClientTier(refCount)
}

// ── Edit Profile Modal ────────────────────────────────────
function EditProfileModal({ user, onClose, onSaved }: { user: any; onClose: () => void; onSaved: (name: string, photoURL: string) => void }) {
  const [name, setName] = useState(user?.displayName || '')
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { setError('Image must be under 2MB'); return }
    setUploading(true); setError(null)
    const reader = new FileReader()
    reader.onload = () => { setPhotoURL(reader.result as string); setUploading(false) }
    reader.onerror = () => { setError('Failed to read image'); setUploading(false) }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!name.trim()) { setError('Name cannot be empty'); return }
    setSaving(true); setError(null)
    try {
      if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name.trim(), photoURL: photoURL || null })
      onSaved(name.trim(), photoURL); onClose()
    } catch { setError('Failed to save. Please try again.') }
    finally { setSaving(false) }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(23,21,18,0.45)' }} onClick={onClose} />
      <div
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 400, background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 20, padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--pk-ink)' }}>Edit profile</h3>
          <button type="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--pk-ink-2)', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <button type="button" aria-label="Change profile photo" style={{ position: 'relative', cursor: 'pointer', background: 'none', border: 'none', padding: 0, fontFamily: 'inherit' }} onClick={() => fileRef.current?.click()}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: photoURL ? 'transparent' : 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {photoURL
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photoURL} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <span style={{ fontSize: 28, fontWeight: 800, color: 'var(--pk-gold-dark)' }}>{name.charAt(0).toUpperCase() || '?'}</span>
              }
            </div>
            <div style={{ position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: '50%', background: 'var(--pk-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Camera size={13} color="#ffffff" />
            </div>
            <input ref={fileRef} type="file" accept="image/*" aria-label="Profile photo" onChange={handleFileChange} style={{ display: 'none' }} />
          </button>
        </div>
        <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--pk-ink-3)', marginBottom: 20 }}>Tap to change photo · Max 2MB</p>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="pk-display-name" style={{ fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)', display: 'block', marginBottom: 7 }}>Display name</label>
          <input id="pk-display-name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
            style={{ width: '100%', height: 44, padding: '0 14px', background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', borderRadius: 11, color: 'var(--pk-ink)', fontSize: 14, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
            onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
            onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line-strong)')} />
        </div>
        {error && <p role="alert" style={{ fontSize: 13, color: 'var(--pk-red)', marginBottom: 12 }}>{error}</p>}
        <button onClick={handleSave} disabled={saving || uploading}
          style={{ width: '100%', height: 48, background: saving ? 'var(--pk-ink-3)' : 'var(--pk-ink)', color: 'var(--pk-on-primary)', border: 'none', borderRadius: 980, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
          {saving ? <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: 'var(--pk-card)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> : <><Check size={15} />Save changes</>}
        </button>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

// ── Renewal Modal ─────────────────────────────────────────
function RenewalModal({ sub, onClose }: { sub: any; onClose: () => void }) {
  const [selectedMonths, setSelectedMonths] = useState(1)
  const p = PRODUCTS.find(pr => pr.id === sub.service)
  const durations = [
    { months: 1,  label: '1 Month'  },
    { months: 3,  label: '3 Months', save: 'Save 10%' },
    { months: 6,  label: '6 Months', save: 'Save 13%' },
    { months: 12, label: '1 Year',   save: 'Save 21%' },
  ]

  const handleRenew = () => {
    const dur = durations.find(d => d.months === selectedMonths)
    const msg = encodeURIComponent(
      `Hi! I'd like to renew my *${p?.name || sub.service}* subscription.\n\n` +
      `Plan: ${dur?.label}\n` +
      `Current expiry: ${new Date(sub.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}\n\n` +
      `Please confirm and send payment details.`
    )
    window.open(`https://wa.me/918111956481?text=${msg}`, '_blank')
    onClose()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1001, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(23,21,18,0.45)' }} onClick={onClose} />
      <div
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 380, background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 20, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)' }}>Renew {p?.name || sub.service}</h3>
          <button type="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: 'var(--pk-ink-2)', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <p style={{ fontSize: 12, color: 'var(--pk-ink-3)', marginBottom: 16 }}>
          Current expiry: <span style={{ color: 'var(--pk-ink-2)' }}>{new Date(sub.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
          {durations.map(dur => {
            const sel = selectedMonths === dur.months
            return (
              <button type="button" aria-pressed={sel} key={dur.months} onClick={() => setSelectedMonths(dur.months)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, padding: '12px 14px', borderRadius: 12, border: `1px solid ${sel ? 'var(--pk-ink)' : 'var(--pk-line)'}`, background: sel ? 'var(--pk-paper-2)' : 'var(--pk-card)', cursor: 'pointer', width: '100%', fontFamily: 'inherit' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${sel ? 'var(--pk-ink)' : 'var(--pk-line-strong)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {sel && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--pk-ink)' }} />}
                  </div>
                  <span style={{ fontSize: 13, color: sel ? 'var(--pk-ink)' : 'var(--pk-ink-2)', fontWeight: sel ? 700 : 400 }}>{dur.label}</span>
                  {dur.save && <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'var(--pk-green-bg)', color: 'var(--pk-green)', fontWeight: 700 }}>{dur.save}</span>}
                </div>
              </button>
            )
          })}
        </div>
        <button onClick={handleRenew}
          style={{ width: '100%', height: 48, borderRadius: 980, background: 'var(--pk-ink)', border: 'none', color: 'var(--pk-on-primary)', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          Renew via WhatsApp
        </button>
      </div>
    </div>
  )
}

// ── Referral Button ───────────────────────────────────────
function ReferralButton({ refCode }: { refCode: string }) {
  const [copied, setCopied] = useState(false)
  const link = `https://www.primekeys.app/?ref=${encodeURIComponent(refCode)}`

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'PrimeKeys, discounted subscriptions',
          text: `Discounted Netflix, Spotify, ChatGPT Plus & more from PrimeKeys. Use my code ${refCode} for 10% off your order at checkout.`,
          url: link,
        })
      } catch {}
    } else {
      navigator.clipboard.writeText(link).catch(() => {})
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <button type="button" onClick={handleShare} aria-live="polite"
      style={{ width: '100%', height: 44, borderRadius: 980, fontFamily: 'inherit', background: copied ? 'var(--pk-green-bg)' : 'transparent', border: `1px solid ${copied ? 'var(--pk-green-line)' : 'var(--pk-line-strong)'}`, color: copied ? 'var(--pk-green)' : 'var(--pk-ink)', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, transition: 'all 0.2s' }}>
      {copied ? (
        <><Check size={14} aria-hidden /> Link copied</>
      ) : (
        <>
          <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
          Share invite link
        </>
      )}
    </button>
  )
}

// ── Referral block ────────────────────────────────────────
// Copy matches what the code does: the friend gets 10% off their
// order at checkout. There is no automatic referrer reward, so none
// is promised. Without a real stored code we say so plainly instead
// of inventing one from the customer's name.
function ReferralBlock({ refCode }: { refCode: string }) {
  return (
    <div style={{ padding: '24px 0 0', borderTop: '1px solid var(--pk-line)' }}>
      <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 6 }}>Refer a friend</p>
      {refCode ? (
        <>
          <p style={{ fontSize: 13.5, color: 'var(--pk-ink-2)', lineHeight: 1.65, marginBottom: 6 }}>
            Friends who use your code get <strong style={{ color: 'var(--pk-ink)' }}>10% off</strong> their order at checkout.
          </p>
          <p style={{ fontSize: 11, color: 'var(--pk-ink-3)', marginBottom: 14 }}>
            Your code: <code style={{ color: 'var(--pk-gold-dark)', fontFamily: 'monospace', fontWeight: 700 }}>{refCode}</code>
          </p>
          <ReferralButton refCode={refCode} />
        </>
      ) : (
        <p style={{ fontSize: 13.5, color: 'var(--pk-ink-2)', lineHeight: 1.65, marginBottom: 6 }}>
          No referral code on your account yet. Message us on WhatsApp
          and we will set one up for you, so friends can get 10% off
          their order at checkout.
        </p>
      )}
    </div>
  )
}

// ── Renewal reminder preference ───────────────────────────
// Default is on, including for existing clients with nothing stored.
// Turning it off is saved through /api/preferences, which the renewal
// cron checks before sending.
function RenewalPreference({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => { setEnabled(initial) }, [initial])

  const toggle = async () => {
    const next = !enabled
    setEnabled(next)
    setSaving(true)
    setNote('')
    try {
      if (DEV_BYPASS) {
        setNote('Saved.')
        return
      }
      const token = await auth.currentUser?.getIdToken()
      if (!token) throw new Error('not signed in')
      const res = await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ renewalReminderEmails: next }),
      })
      if (!res.ok) throw new Error('save failed')
      setNote('Saved.')
    } catch {
      setEnabled(!next)
      setNote('Could not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section id="preferences" aria-labelledby="preferences-heading"
      style={{ marginTop: 56, paddingTop: 28, borderTop: '1px solid var(--pk-line)', scrollMarginTop: 96 }}>
      <h2 id="preferences-heading" style={{ fontSize: 20, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em', margin: '0 0 20px' }}>
        Preferences
      </h2>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: '1 1 280px' }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--pk-ink)', margin: '0 0 4px' }}>
            Email me before a plan expires
          </p>
          <p style={{ fontSize: 13.5, color: 'var(--pk-ink-2)', lineHeight: 1.6, margin: 0 }}>
            One short email a few days before expiry, so access does not lapse by surprise.
            <span role="status" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600 }}>{note ? ` ${note}` : ''}</span>
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Email me before a plan expires"
          disabled={saving}
          onClick={toggle}
          style={{
            // 44px tall hit area; the visible track inside stays 32px.
            width: 56, minHeight: 44, flexShrink: 0,
            border: 'none', background: 'transparent',
            cursor: saving ? 'not-allowed' : 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <span aria-hidden style={{
            width: 52, height: 32, borderRadius: 980, boxSizing: 'border-box',
            border: `1px solid ${enabled ? 'var(--pk-ink)' : 'var(--pk-line-strong)'}`,
            background: enabled ? 'var(--pk-ink)' : 'var(--pk-card)',
            padding: 3, display: 'flex', alignItems: 'center',
            justifyContent: enabled ? 'flex-end' : 'flex-start',
            transition: 'background 0.15s',
          }}>
            <span style={{
              width: 24, height: 24, borderRadius: '50%',
              background: enabled ? 'var(--pk-on-primary)' : 'var(--pk-ink-3)',
            }} />
          </span>
        </button>
      </div>
    </section>
  )
}

// ── Sub card ──────────────────────────────────────────────
function SubCard({ sub, isMobile }: { sub: any; isMobile: boolean }) {
  const [showCreds, setShowCreds] = useState(false)
  const [revealed, setRevealed] = useState<any>(null)
  const [credError, setCredError] = useState('')
  const [credLoading, setCredLoading] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [showRenew, setShowRenew] = useState(false)
  const p = PRODUCTS.find(pr => pr.id === sub.service)
  const isExpired = sub.status === 'expired'
  const daysLeft = Math.max(0, Math.ceil((new Date(sub.expiryDate).getTime() - Date.now()) / 86400000))
  const isExpiringSoon = !isExpired && daysLeft <= 7

  const copy = (val: string, field: string) => {
    navigator.clipboard.writeText(val).catch(() => {})
    setCopied(field)
    setTimeout(() => setCopied(null), 2000)
  }

  const handleSupport = () => {
    const msg = encodeURIComponent(
      `Hi! I need help with my *${p?.name || sub.service}* subscription.\n\n` +
      `Expiry: ${new Date(sub.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}\n` +
      `Status: ${sub.status}\n\n` +
      `Issue: `
    )
    window.open(`https://wa.me/918111956481?text=${msg}`, '_blank')
  }

  return (
    <>
      <div
        style={{ background: 'transparent', borderTop: '1px solid var(--pk-line)', opacity: isExpired ? 0.65 : 1 }}>

        {/* Expiring soon banner */}
        {isExpiringSoon && (
          <div style={{ padding: '8px 0 0', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--pk-gold-dark)', fontWeight: 600 }}>Expires in {daysLeft} day{daysLeft !== 1 ? 's' : ''}</span>
            <button onClick={() => setShowRenew(true)}
              style={{ minHeight: 44, fontSize: 13, color: 'var(--pk-gold-dark)', background: 'transparent', border: 'none', padding: '0 4px', cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>
              Renew now
            </button>
          </div>
        )}

        <div style={{ padding: isMobile ? '20px 0' : '24px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: p?.color || 'var(--pk-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pk-on-primary)', fontWeight: 900, fontSize: 18, flexShrink: 0 }}>
                {p?.name.charAt(0) || sub.service[0].toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 700, fontSize: 16, color: 'var(--pk-ink)', marginBottom: 4, letterSpacing: '-0.01em' }}>{p?.name || sub.service}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 980, background: isExpired ? 'var(--pk-red-bg)' : 'var(--pk-green-bg)', border: `1px solid ${isExpired ? 'var(--pk-red-line)' : 'var(--pk-green-bg)'}`, fontSize: 10, fontWeight: 700, color: isExpired ? 'var(--pk-red)' : 'var(--pk-green)', letterSpacing: '0.06em' }}>
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: isExpired ? 'var(--pk-red)' : 'var(--pk-green)' }} />
                    {isExpired ? 'EXPIRED' : 'ACTIVE'}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--pk-ink-2)' }}>
                    {isExpired ? 'Expired' : `${daysLeft}d left`} · {new Date(sub.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7, flexShrink: 0 }}>
              <button onClick={handleSupport}
                style={{ height: 44, padding: '0 16px', borderRadius: 980, background: 'transparent', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                Support
              </button>
              <button onClick={() => setShowRenew(true)}
                style={{ height: 44, padding: '0 18px', borderRadius: 980, background: 'var(--pk-ink)', border: 'none', color: 'var(--pk-on-primary)', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                {isExpired ? 'Reactivate' : 'Renew'}
              </button>
            </div>
          </div>

          {/* Credentials */}
          {(sub.credentialsStored || sub.credentials) && !isExpired && (
            <div style={{ marginTop: 12 }}>
              <button type="button" aria-expanded={showCreds} disabled={credLoading} onClick={async () => {
                if (showCreds) { setShowCreds(false); return }
                // Credentials are stored encrypted and never sent to the
                // browser by Firestore. Reveal goes through the server,
                // which checks ownership and audit logs the access.
                if (sub.credentials?.email) { setRevealed(sub.credentials); setShowCreds(true); return }
                setCredLoading(true); setCredError('')
                try {
                  const token = await auth.currentUser?.getIdToken()
                  const res = await fetch('/api/credentials/reveal', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ clientId: sub.id }),
                  })
                  const data = await res.json()
                  if (!res.ok) throw new Error(data.message || 'Could not load credentials')
                  setRevealed(data.credentials)
                  setShowCreds(true)
                } catch (e: any) {
                  setCredError(e.message || 'Could not load credentials')
                } finally { setCredLoading(false) }
              }}
                style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pk-ink-2)', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: 0, minHeight: 44, fontFamily: 'inherit' }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  style={{ transform: showCreds ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }}>
                  <path d="M6 9l6 6 6-6"/>
                </svg>
                {credLoading ? 'Loading' : showCreds ? 'Hide' : 'Show'} credentials
              </button>
                {credError && <p role="alert" style={{ fontSize: 13, color: 'var(--pk-red)', marginTop: 8 }}>{credError}</p>}
                {showCreds && revealed && (
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ marginTop: 10, padding: '16px', borderRadius: 12, background: 'var(--pk-card)', border: '1px solid var(--pk-line)' }}>
                      {revealed.text ? (
                        <span style={{ fontSize: 12, color: 'var(--pk-ink-2)', fontFamily: 'monospace', wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>{revealed.text}</span>
                      ) : (['email', 'password'] as const).map(f => (
                        <div key={f} style={{ marginBottom: f === 'email' ? 10 : 0 }}>
                          <p style={{ fontSize: 10, color: 'var(--pk-ink-3)', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>{f}</p>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ fontSize: 12, color: 'var(--pk-ink-2)', fontFamily: 'monospace', wordBreak: 'break-all', flex: 1 }}>{revealed[f]}</span>
                            <button onClick={() => copy(revealed[f], f)}
                              style={{ flexShrink: 0, minHeight: 44, padding: '0 14px', borderRadius: 980, fontFamily: 'inherit', background: copied === f ? 'var(--pk-green-bg)' : 'var(--pk-paper-2)', border: `1px solid ${copied === f ? 'var(--pk-green-line)' : 'var(--pk-paper-2)'}`, color: copied === f ? 'var(--pk-green)' : 'var(--pk-gold-dark)', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.15s' }}>
                              {copied === f ? '✓ Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

        {showRenew && <RenewalModal sub={sub} onClose={() => setShowRenew(false)} />}
    </>
  )
}

function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {[1, 2, 3].map(i => <div key={i} style={{ height: 76, borderRadius: 12, background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)' }} />)}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────
export default function ClientPortal() {
  const { user, userData, role, loading, signOut } = useAuth()
  const router = useRouter()
  const isMobile = useIsMobile()
  const [subs, setSubs] = useState<any[]>([])
  const [isLoadingSubs, setIsLoadingSubs] = useState(true)
  const [showEditProfile, setShowEditProfile] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [photoURL, setPhotoURL] = useState('')

  useEffect(() => { if (!loading && !user) router.push('/auth') }, [user, loading, router])
  useEffect(() => {
    if (loading || !user) return
    const tab = new URLSearchParams(window.location.search).get('tab')
    if (tab !== 'preferences' && tab !== 'settings') return
    const timer = setTimeout(() => {
      document.getElementById('preferences')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 350)
    return () => clearTimeout(timer)
  }, [loading, user])
  useEffect(() => { if (user) { setDisplayName(user.displayName || userData?.name || 'User'); setPhotoURL(user.photoURL || '') } }, [user, userData])
  useEffect(() => {
    if (DEV_BYPASS) { setTimeout(() => { setSubs(MOCK_SUBS); setIsLoadingSubs(false) }, 700); return }
    if (!user) return
    const q = query(collection(db, 'clients'), where('email', '==', user.email))
    const unsub = onSnapshot(q, snap => {
      setSubs(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setIsLoadingSubs(false)
    }, err => { console.error(err); setIsLoadingSubs(false) })
    return () => unsub()
  }, [user])

  if (loading || (!user && !loading)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pk-paper)' }}>
        <div style={{ width: 40, height: 40, border: '2px solid var(--pk-line-strong)', borderTopColor: 'var(--pk-gold-dark)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) }}`}</style>
      </div>
    )
  }

  const email = user?.email
  const refCount = userData?.refCount ?? 0
  const cardTier = resolveCardTier(email, role, refCount)
  const teamEntry = email ? TEAM_ROLES[email as keyof typeof TEAM_ROLES] : null
  const cardTitle = teamEntry?.title || userData?.role || 'Member'
  const cardName  = displayName || userData?.name || user?.displayName || 'User'
  const accentColor = email ? TEAM_COLORS[email] : undefined
  const isClient = ['bronze','silver','gold','elite-gold'].includes(cardTier)
  const activeSubs  = subs.filter(s => s.status === 'active')
  const expiredSubs = subs.filter(s => s.status !== 'active')
  const refCode = String(
    userData?.refCode ||
    subs.find((sub: any) => sub.referralCode || sub.refCode)?.referralCode ||
    subs.find((sub: any) => sub.refCode)?.refCode ||
    ''
  ).trim()

  return (
    <div style={{ background: 'var(--pk-paper)', minHeight: '100vh' }}>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1120, margin: '0 auto', padding: isMobile ? '40px 22px 64px' : '64px 28px 96px' }}>

        {/* ── Header ── */}
        <div
          style={{ marginBottom: isMobile ? 28 : 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{ width: isMobile ? 52 : 64, height: isMobile ? 52 : 64, borderRadius: '50%', background: photoURL ? 'transparent' : 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {photoURL
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={photoURL} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <span style={{ fontSize: isMobile ? 18 : 22, fontWeight: 800, color: 'var(--pk-gold-dark)' }}>{cardName.charAt(0).toUpperCase()}</span>
                }
              </div>
              <button type="button" aria-label="Edit profile" onClick={() => setShowEditProfile(true)}
                style={{ position: 'absolute', bottom: -4, right: -4, width: 32, height: 32, borderRadius: '50%', background: 'var(--pk-ink)', border: '2px solid var(--pk-paper)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Edit3 size={13} color="#ffffff" />
              </button>
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 3 }}>My Account</p>
              <h1 style={{ fontSize: isMobile ? 20 : 'clamp(22px, 4vw, 36px)', fontWeight: 800, color: 'var(--pk-ink)', letterSpacing: '-0.04em', lineHeight: 1.15 }}>
                Welcome back, {cardName.split(' ')[0]}
              </h1>
              <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeSubs.length} active · {email}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
            {userData?.role !== 'client' && (
              <Link href="/portal/admin" style={{ height: 44, padding: '0 18px', borderRadius: 980, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pk-red-bg)', border: '1px solid var(--pk-red-line)', color: 'var(--pk-red)', fontSize: 13, fontWeight: 600, flex: isMobile ? 1 : 'none' }}>
                Admin Panel
              </Link>
            )}
            <Link href="/track" style={{ height: 44, padding: '0 18px', borderRadius: 980, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', fontSize: 13, fontWeight: 600, flex: isMobile ? 1 : 'none' }}>
              Track an order
            </Link>
            <button onClick={() => setShowEditProfile(true)}
              style={{ height: 44, padding: '0 18px', borderRadius: 980, background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: isMobile ? 1 : 'none' }}>
              <Edit3 size={13} />Edit Profile
            </button>
            <button onClick={async () => { await signOut(); router.push('/') }}
              style={{ height: 44, padding: '0 18px', borderRadius: 980, background: 'transparent', border: '1px solid var(--pk-line)', color: 'var(--pk-ink-2)', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', flex: isMobile ? 1 : 'none' }}>
              Sign Out
            </button>
          </div>
        </div>

        <hr style={{ border: 'none', height: 1, background: 'var(--pk-line)', marginBottom: isMobile ? 28 : 40 }} />

        {/* ── Main grid ── */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 320px', gap: isMobile ? 40 : 56, alignItems: 'start' }}>

          {/* Mobile: card + stats first */}
          {isMobile && (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10 }}>Your PrimeKeys card</p>
                <IdentityCard name={cardName} title={cardTitle} tier={cardTier} refCount={refCount} accentColor={accentColor} />
                {isClient && <TierProgressBar refCount={refCount} />}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[{ label: 'Active plans', value: activeSubs.length, color: 'var(--pk-green)' }, { label: 'Friends referred', value: refCount, color: 'var(--pk-gold-dark)' }].map(s => (
                  <div key={s.label} style={{ padding: '16px 0 0', borderTop: '1px solid var(--pk-line)' }}>
                    <p style={{ fontSize: 24, fontWeight: 800, color: s.color, letterSpacing: '-0.04em' }}>{s.value}</p>
                    <p style={{ fontSize: 12, color: 'var(--pk-ink-2)', marginTop: 4 }}>{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Subscriptions */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em' }}>
                My Subscriptions
                {!isLoadingSubs && <span style={{ marginLeft: 7, fontSize: 12, color: 'var(--pk-ink-3)', fontWeight: 400 }}>{subs.length} total</span>}
              </h2>
              <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 16px', borderRadius: 980, textDecoration: 'none', background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', fontSize: 13, fontWeight: 600 }}>
                Add a plan
              </Link>
            </div>

            {isLoadingSubs ? <Skeleton /> : subs.length === 0 ? (
              <div style={{ padding: '48px 0', borderTop: '1px solid var(--pk-line)' }}>
                <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 6 }}>No subscriptions yet</p>
                <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', marginBottom: 24, lineHeight: 1.65 }}>Browse the store, delivery is usually within 5 minutes of payment.</p>
                <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: 48, padding: '0 24px', borderRadius: 980, textDecoration: 'none', background: 'var(--pk-ink)', color: 'var(--pk-on-primary)', fontWeight: 700, fontSize: 14 }}>
                  Browse the store
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[...activeSubs, ...expiredSubs].map((sub) => (
                  <div key={sub.id}>
                    <SubCard sub={sub} isMobile={isMobile} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Desktop sidebar */}
          {!isMobile && (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10 }}>Your PrimeKeys card</p>
                <IdentityCard name={cardName} title={cardTitle} tier={cardTier} refCount={refCount} accentColor={accentColor} />
                {isClient && <TierProgressBar refCount={refCount} />}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[{ label: 'Active plans', value: activeSubs.length, color: 'var(--pk-green)' }, { label: 'Friends referred', value: refCount, color: 'var(--pk-gold-dark)' }].map(s => (
                  <div key={s.label} style={{ padding: '16px 0 0', borderTop: '1px solid var(--pk-line)' }}>
                    <p style={{ fontSize: 26, fontWeight: 800, color: s.color, letterSpacing: '-0.04em' }}>{s.value}</p>
                    <p style={{ fontSize: 12, color: 'var(--pk-ink-2)', marginTop: 4 }}>{s.label}</p>
                  </div>
                ))}
              </div>
              <ReferralBlock refCode={refCode} />
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', textDecoration: 'none', borderTop: '1px solid var(--pk-line)', minHeight: 44 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--pk-green)"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--pk-ink)' }}>WhatsApp support</p>
                  <p style={{ fontSize: 12, color: 'var(--pk-ink-2)' }}>10 AM–10 PM IST, every day</p>
                </div>
              </a>
            </div>
          )}

          {/* Mobile bottom, refer + WA */}
          {isMobile && (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <ReferralBlock refCode={refCode} />
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', textDecoration: 'none', borderTop: '1px solid var(--pk-line)', minHeight: 44 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--pk-green)"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--pk-ink)' }}>WhatsApp support</p>
                  <p style={{ fontSize: 12, color: 'var(--pk-ink-2)' }}>10 AM–10 PM IST, every day</p>
                </div>
              </a>
            </div>
          )}
        </div>

        <RenewalPreference
          initial={
            typeof userData?.renewalReminderEmails === 'boolean'
              ? userData.renewalReminderEmails
              : !subs.some((sub: any) => sub.renewalReminderEmails === false)
          }
        />
      </div>

        {showEditProfile && (
          <EditProfileModal user={user} onClose={() => setShowEditProfile(false)} onSaved={(name, photo) => { setDisplayName(name); setPhotoURL(photo) }} />
        )}
    </div>
  )
}