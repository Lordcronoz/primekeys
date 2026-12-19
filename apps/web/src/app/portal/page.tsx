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

const DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'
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
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 400, background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 20, padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#171512' }}>Edit profile</h3>
          <button type="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: '#4c4740', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <button type="button" aria-label="Change profile photo" style={{ position: 'relative', cursor: 'pointer', background: 'none', border: 'none', padding: 0, fontFamily: 'inherit' }} onClick={() => fileRef.current?.click()}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: photoURL ? 'transparent' : '#f4f1ea', border: '1px solid #e7e1d3', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {photoURL
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photoURL} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <span style={{ fontSize: 28, fontWeight: 800, color: '#8a6d14' }}>{name.charAt(0).toUpperCase() || '?'}</span>
              }
            </div>
            <div style={{ position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: '50%', background: '#171512', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Camera size={13} color="#ffffff" />
            </div>
            <input ref={fileRef} type="file" accept="image/*" aria-label="Profile photo" onChange={handleFileChange} style={{ display: 'none' }} />
          </button>
        </div>
        <p style={{ textAlign: 'center', fontSize: 11, color: '#6f6a61', marginBottom: 20 }}>Tap to change photo · Max 2MB</p>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="pk-display-name" style={{ fontSize: 13, fontWeight: 600, color: '#171512', display: 'block', marginBottom: 7 }}>Display name</label>
          <input id="pk-display-name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
            style={{ width: '100%', height: 44, padding: '0 14px', background: '#f4f1ea', border: '1px solid #e7e1d3', borderRadius: 11, color: '#171512', fontSize: 14, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
            onFocus={e => (e.currentTarget.style.borderColor = '#8a6d14')}
            onBlur={e => (e.currentTarget.style.borderColor = '#c9c0ab')} />
        </div>
        {error && <p role="alert" style={{ fontSize: 13, color: '#b3261e', marginBottom: 12 }}>{error}</p>}
        <button onClick={handleSave} disabled={saving || uploading}
          style={{ width: '100%', height: 48, background: saving ? '#6f6a61' : '#171512', color: '#ffffff', border: 'none', borderRadius: 980, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
          {saving ? <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#ffffff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> : <><Check size={15} />Save changes</>}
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
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 380, background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 20, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#171512' }}>Renew {p?.name || sub.service}</h3>
          <button type="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', color: '#4c4740', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        <p style={{ fontSize: 12, color: '#6f6a61', marginBottom: 16 }}>
          Current expiry: <span style={{ color: '#4c4740' }}>{new Date(sub.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
          {durations.map(dur => {
            const sel = selectedMonths === dur.months
            return (
              <button type="button" aria-pressed={sel} key={dur.months} onClick={() => setSelectedMonths(dur.months)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, padding: '12px 14px', borderRadius: 12, border: `1px solid ${sel ? '#171512' : '#e7e1d3'}`, background: sel ? '#f4f1ea' : '#ffffff', cursor: 'pointer', width: '100%', fontFamily: 'inherit' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${sel ? '#171512' : '#c9c0ab'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {sel && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#171512' }} />}
                  </div>
                  <span style={{ fontSize: 13, color: sel ? '#171512' : '#4c4740', fontWeight: sel ? 700 : 400 }}>{dur.label}</span>
                  {dur.save && <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#e6f4ea', color: '#137333', fontWeight: 700 }}>{dur.save}</span>}
                </div>
              </button>
            )
          })}
        </div>
        <button onClick={handleRenew}
          style={{ width: '100%', height: 48, borderRadius: 980, background: '#171512', border: 'none', color: '#ffffff', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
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
  const link = `https://primekeys.vercel.app?ref=${refCode}`

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'PRIMEKEYS — Premium Subscriptions',
          text: `Discounted Netflix, Spotify, ChatGPT Plus & more from PrimeKeys. Use my code ${refCode} for 10% off your first renewal.`,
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
    <button onClick={handleShare}
      style={{ width: '100%', height: 44, borderRadius: 980, fontFamily: 'inherit', background: copied ? '#e6f4ea' : 'transparent', border: `1px solid ${copied ? '#bfe0cc' : '#c9c0ab'}`, color: copied ? '#137333' : '#171512', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, transition: 'all 0.2s' }}>
      {copied ? (
        <><Check size={14} /> Link copied</>
      ) : (
        <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
          Share invite link
        </>
      )}
    </button>
  )
}

// ── Sub card ──────────────────────────────────────────────
function SubCard({ sub, isMobile }: { sub: typeof MOCK_SUBS[0]; isMobile: boolean }) {
  const [showCreds, setShowCreds] = useState(false)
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
        style={{ background: 'transparent', borderTop: '1px solid #e7e1d3', opacity: isExpired ? 0.65 : 1 }}>

        {/* Expiring soon banner */}
        {isExpiringSoon && (
          <div style={{ padding: '8px 0 0', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#8a6d14', fontWeight: 600 }}>Expires in {daysLeft} day{daysLeft !== 1 ? 's' : ''}</span>
            <button onClick={() => setShowRenew(true)}
              style={{ minHeight: 44, fontSize: 13, color: '#8a6d14', background: 'transparent', border: 'none', padding: '0 4px', cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>
              Renew now
            </button>
          </div>
        )}

        <div style={{ padding: isMobile ? '20px 0' : '24px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: p?.color || '#171512', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontWeight: 900, fontSize: 18, flexShrink: 0 }}>
                {p?.name.charAt(0) || sub.service[0].toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 700, fontSize: 16, color: '#171512', marginBottom: 4, letterSpacing: '-0.01em' }}>{p?.name || sub.service}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 980, background: isExpired ? '#fdecea' : '#e6f4ea', border: `1px solid ${isExpired ? '#f0c4c0' : '#e6f4ea'}`, fontSize: 10, fontWeight: 700, color: isExpired ? '#b3261e' : '#137333', letterSpacing: '0.06em' }}>
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: isExpired ? '#b3261e' : '#137333' }} />
                    {isExpired ? 'EXPIRED' : 'ACTIVE'}
                  </span>
                  <span style={{ fontSize: 12, color: '#4c4740' }}>
                    {isExpired ? 'Expired' : `${daysLeft}d left`} · {new Date(sub.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7, flexShrink: 0 }}>
              <button onClick={handleSupport}
                style={{ height: 44, padding: '0 16px', borderRadius: 980, background: 'transparent', border: '1px solid #c9c0ab', color: '#171512', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                Support
              </button>
              <button onClick={() => setShowRenew(true)}
                style={{ height: 44, padding: '0 18px', borderRadius: 980, background: '#171512', border: 'none', color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                {isExpired ? 'Reactivate' : 'Renew'}
              </button>
            </div>
          </div>

          {/* Credentials */}
          {sub.credentials && !isExpired && (
            <div style={{ marginTop: 12 }}>
              <button type="button" aria-expanded={showCreds} onClick={() => setShowCreds(v => !v)}
                style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: '#4c4740', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: 0, minHeight: 44, fontFamily: 'inherit' }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  style={{ transform: showCreds ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }}>
                  <path d="M6 9l6 6 6-6"/>
                </svg>
                {showCreds ? 'Hide' : 'Show'} credentials
              </button>
                {showCreds && (
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ marginTop: 10, padding: '16px', borderRadius: 12, background: '#ffffff', border: '1px solid #e7e1d3' }}>
                      {(['email', 'password'] as const).map(f => (
                        <div key={f} style={{ marginBottom: f === 'email' ? 10 : 0 }}>
                          <p style={{ fontSize: 10, color: '#6f6a61', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>{f}</p>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ fontSize: 12, color: '#4c4740', fontFamily: 'monospace', wordBreak: 'break-all', flex: 1 }}>{sub.credentials![f]}</span>
                            <button onClick={() => copy(sub.credentials![f], f)}
                              style={{ flexShrink: 0, minHeight: 44, padding: '0 14px', borderRadius: 980, fontFamily: 'inherit', background: copied === f ? '#e6f4ea' : '#f4f1ea', border: `1px solid ${copied === f ? '#bfe0cc' : '#f4f1ea'}`, color: copied === f ? '#137333' : '#8a6d14', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.15s' }}>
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
      {[1, 2, 3].map(i => <div key={i} style={{ height: 76, borderRadius: 12, background: '#f4f1ea', border: '1px solid #e7e1d3' }} />)}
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
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fbfaf7' }}>
        <div style={{ width: 40, height: 40, border: '2px solid #e3d3a8', borderTopColor: '#8a6d14', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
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
  const refCode = userData?.refCode || cardName.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '') + '10'

  return (
    <div style={{ background: '#fbfaf7', minHeight: '100vh' }}>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1120, margin: '0 auto', padding: isMobile ? '40px 22px 64px' : '64px 28px 96px' }}>

        {/* ── Header ── */}
        <div
          style={{ marginBottom: isMobile ? 28 : 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{ width: isMobile ? 52 : 64, height: isMobile ? 52 : 64, borderRadius: '50%', background: photoURL ? 'transparent' : '#f4f1ea', border: '1px solid #e7e1d3', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {photoURL
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={photoURL} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <span style={{ fontSize: isMobile ? 18 : 22, fontWeight: 800, color: '#8a6d14' }}>{cardName.charAt(0).toUpperCase()}</span>
                }
              </div>
              <button type="button" aria-label="Edit profile" onClick={() => setShowEditProfile(true)}
                style={{ position: 'absolute', bottom: -4, right: -4, width: 32, height: 32, borderRadius: '50%', background: '#171512', border: '2px solid #fbfaf7', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Edit3 size={13} color="#ffffff" />
              </button>
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: '#8a6d14', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 3 }}>My Account</p>
              <h1 style={{ fontSize: isMobile ? 20 : 'clamp(22px, 4vw, 36px)', fontWeight: 800, color: '#171512', letterSpacing: '-0.04em', lineHeight: 1.15 }}>
                Welcome back, {cardName.split(' ')[0]}
              </h1>
              <p style={{ fontSize: 13, color: '#4c4740', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeSubs.length} active · {email}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
            {userData?.role !== 'client' && (
              <Link href="/portal/admin" style={{ height: 44, padding: '0 18px', borderRadius: 980, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#fdecea', border: '1px solid #f0c4c0', color: '#b3261e', fontSize: 13, fontWeight: 600, flex: isMobile ? 1 : 'none' }}>
                Admin Panel
              </Link>
            )}
            <button onClick={() => setShowEditProfile(true)}
              style={{ height: 44, padding: '0 18px', borderRadius: 980, background: '#ffffff', border: '1px solid #c9c0ab', color: '#171512', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: isMobile ? 1 : 'none' }}>
              <Edit3 size={13} />Edit Profile
            </button>
            <button onClick={async () => { await signOut(); router.push('/') }}
              style={{ height: 44, padding: '0 18px', borderRadius: 980, background: 'transparent', border: '1px solid #e7e1d3', color: '#4c4740', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', flex: isMobile ? 1 : 'none' }}>
              Sign Out
            </button>
          </div>
        </div>

        <hr style={{ border: 'none', height: 1, background: '#e7e1d3', marginBottom: isMobile ? 28 : 40 }} />

        {/* ── Main grid ── */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 320px', gap: isMobile ? 40 : 56, alignItems: 'start' }}>

          {/* Mobile: card + stats first */}
          {isMobile && (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#8a6d14', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10 }}>Your PrimeKeys card</p>
                <IdentityCard name={cardName} title={cardTitle} tier={cardTier} refCount={refCount} accentColor={accentColor} />
                {isClient && <TierProgressBar refCount={refCount} />}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[{ label: 'Active plans', value: activeSubs.length, color: '#137333' }, { label: 'Friends referred', value: refCount, color: '#8a6d14' }].map(s => (
                  <div key={s.label} style={{ padding: '16px 0 0', borderTop: '1px solid #e7e1d3' }}>
                    <p style={{ fontSize: 24, fontWeight: 800, color: s.color, letterSpacing: '-0.04em' }}>{s.value}</p>
                    <p style={{ fontSize: 12, color: '#4c4740', marginTop: 4 }}>{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Subscriptions */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#171512', letterSpacing: '-0.02em' }}>
                My Subscriptions
                {!isLoadingSubs && <span style={{ marginLeft: 7, fontSize: 12, color: '#6f6a61', fontWeight: 400 }}>{subs.length} total</span>}
              </h2>
              <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 16px', borderRadius: 980, textDecoration: 'none', background: '#ffffff', border: '1px solid #c9c0ab', color: '#171512', fontSize: 13, fontWeight: 600 }}>
                Add a plan
              </Link>
            </div>

            {isLoadingSubs ? <Skeleton /> : subs.length === 0 ? (
              <div style={{ padding: '48px 0', borderTop: '1px solid #e7e1d3' }}>
                <p style={{ fontSize: 17, fontWeight: 700, color: '#171512', marginBottom: 6 }}>No subscriptions yet</p>
                <p style={{ fontSize: 14, color: '#4c4740', marginBottom: 24, lineHeight: 1.65 }}>Browse the store — delivery is usually within 5 minutes of payment.</p>
                <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: 48, padding: '0 24px', borderRadius: 980, textDecoration: 'none', background: '#171512', color: '#ffffff', fontWeight: 700, fontSize: 14 }}>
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
                <p style={{ fontSize: 11, fontWeight: 700, color: '#8a6d14', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10 }}>Your PrimeKeys card</p>
                <IdentityCard name={cardName} title={cardTitle} tier={cardTier} refCount={refCount} accentColor={accentColor} />
                {isClient && <TierProgressBar refCount={refCount} />}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[{ label: 'Active plans', value: activeSubs.length, color: '#137333' }, { label: 'Friends referred', value: refCount, color: '#8a6d14' }].map(s => (
                  <div key={s.label} style={{ padding: '16px 0 0', borderTop: '1px solid #e7e1d3' }}>
                    <p style={{ fontSize: 26, fontWeight: 800, color: s.color, letterSpacing: '-0.04em' }}>{s.value}</p>
                    <p style={{ fontSize: 12, color: '#4c4740', marginTop: 4 }}>{s.label}</p>
                  </div>
                ))}
              </div>
              <div style={{ padding: '24px 0 0', borderTop: '1px solid #e7e1d3' }}>
                <p style={{ fontSize: 16, fontWeight: 700, color: '#171512', marginBottom: 6 }}>Refer a friend</p>
                <p style={{ fontSize: 13.5, color: '#4c4740', lineHeight: 1.65, marginBottom: 6 }}>
                  Invite friends — get <strong style={{ color: '#171512' }}>10% off</strong> each renewal.
                </p>
                <p style={{ fontSize: 11, color: '#6f6a61', marginBottom: 14 }}>
                  Your code: <code style={{ color: '#8a6d14', fontFamily: 'monospace', fontWeight: 700 }}>{refCode}</code>
                </p>
                <ReferralButton refCode={refCode} />
              </div>
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', textDecoration: 'none', borderTop: '1px solid #e7e1d3', minHeight: 44 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#137333"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#171512' }}>WhatsApp support</p>
                  <p style={{ fontSize: 12, color: '#4c4740' }}>10 AM–10 PM IST, every day</p>
                </div>
              </a>
            </div>
          )}

          {/* Mobile bottom — refer + WA */}
          {isMobile && (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: '24px 0 0', borderTop: '1px solid #e7e1d3' }}>
                <p style={{ fontSize: 16, fontWeight: 700, color: '#171512', marginBottom: 6 }}>Refer a friend</p>
                <p style={{ fontSize: 13.5, color: '#4c4740', lineHeight: 1.65, marginBottom: 6 }}>
                  Invite friends — get <strong style={{ color: '#171512' }}>10% off</strong> each renewal.
                </p>
                <p style={{ fontSize: 11, color: '#6f6a61', marginBottom: 12 }}>
                  Your code: <code style={{ color: '#8a6d14', fontFamily: 'monospace', fontWeight: 700 }}>{refCode}</code>
                </p>
                <ReferralButton refCode={refCode} />
              </div>
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', textDecoration: 'none', borderTop: '1px solid #e7e1d3', minHeight: 44 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#137333"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#171512' }}>WhatsApp support</p>
                  <p style={{ fontSize: 12, color: '#4c4740' }}>10 AM–10 PM IST, every day</p>
                </div>
              </a>
            </div>
          )}
        </div>
      </div>

        {showEditProfile && (
          <EditProfileModal user={user} onClose={() => setShowEditProfile(false)} onSaved={(name, photo) => { setDisplayName(name); setPhotoURL(photo) }} />
        )}
    </div>
  )
}