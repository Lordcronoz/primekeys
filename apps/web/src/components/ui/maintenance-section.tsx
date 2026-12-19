'use client'

import { useState, useEffect } from 'react'
import { MessageCircle, AlertTriangle, Plus, X, Check, Copy } from 'lucide-react'
import { db } from '@/lib/firebase'
import { collection, addDoc, onSnapshot, serverTimestamp, query, orderBy, doc, setDoc, getDoc } from 'firebase/firestore'
import { TEAM_ROLES } from '@primekeys/shared'

const DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'

// ── Phone numbers ─────────────────────────────────────────
// Each person can have multiple numbers — all will appear in the notify list
// Aaron has 2: company WA (customer-facing) + personal (internal)
// Format: 91 + 10 digit number, no spaces
const TEAM_PHONES: Record<string, Array<{ phone: string; label: string }>> = {
  'aaronjthomas.cj@gmail.com': [
    { phone: '918111956481',   label: 'Company WA'  },
    { phone: '919207516621', label: 'Personal'    }, // ← replace with your personal number
  ],
  'nicholsonvargheese81939@gmail.com': [
    { phone: '919847916693',       label: 'Personal'    }, // ← replace
  ],
  'devikaprasannan089@gmail.com': [
    { phone: '919037665893',      label: 'Personal'    }, // ← replace
  ],
  'shayanika7@gmail.com': [
    { phone: '917086233306',   label: 'Personal'    }, // ← replace
  ],
}
// ─────────────────────────────────────────────────────────

const SENDER       = 'Aaron Joy Thomas\nFounder & CEO\nS&M Holdings'
const SENDER_SHORT = 'Aaron Joy Thomas | Founder & CEO | S&M Holdings'

export interface MaintenanceWindow {
  id: string; title: string; desc: string
  scheduledFor: string; startTime: string; endTime: string
  status: 'scheduled' | 'active' | 'completed' | 'cancelled'
  notifiedAt?: string; createdAt: number
}

const MOCK_MAINTENANCE: MaintenanceWindow[] = [
  { id: 'm1', title: 'Backend v2 Deploy', desc: 'Deploy new authenticated API endpoints.', scheduledFor: '2026-04-01', startTime: '02:00', endTime: '04:00', status: 'scheduled', createdAt: Date.now() - 86400000 },
  { id: 'm2', title: 'Database migration', desc: 'Migrating client records to new Firestore schema.', scheduledFor: '2026-02-20', startTime: '01:00', endTime: '03:00', status: 'completed', createdAt: Date.now() - 2592000000 },
]

function buildTeamMsg(name: string, title: string, date: string, start: string, end: string) {
  return `Hey ${name.split(' ')[0]}!\n\nPlanned Maintenance Notice from PRIMEKEYS:\n\n*${title}*\nDate: ${date}\nTime: ${start} – ${end} IST\n\nPlease be aware during this window. Thanks!\n\n— ${SENDER_SHORT}`
}

function buildClientMsg(title: string, date: string, start: string, end: string) {
  return `Hi!\n\nWe're scheduling a brief maintenance window:\n\n*${title}*\n${date} · ${start} – ${end} IST\n\nSome services may be briefly unavailable. We apologise for any inconvenience and will be back soon!\n\nThank you for your patience!\n\n— ${SENDER}`
}

const STATUS_STYLE: Record<MaintenanceWindow['status'], { color: string; bg: string }> = {
  scheduled: { color: '#1a56db', bg: '#e8effc'  },
  active:    { color: '#8a6d14', bg: '#faf3e0'  },
  completed: { color: '#137333', bg: '#e6f4ea'  },
  cancelled: { color: '#b3261e', bg: '#fdecea' },
}

const inputStyle: React.CSSProperties = {
  height: 40, padding: '0 12px', background: '#ffffff',
  border: '1px solid #e7e1d3', borderRadius: 9,
  color: '#171512', fontSize: 13, outline: 'none', fontFamily: 'inherit',
  width: '100%', boxSizing: 'border-box',
}

function isReal(p: string) {
  return p && !p.toUpperCase().includes('YOUR') && !p.toUpperCase().includes('NICKS') &&
    !p.toUpperCase().includes('DEVIKA') && !p.toUpperCase().includes('SHAYANIKA') &&
    p.replace(/\D/g, '').length >= 10
}

export function MaintenanceSection() {
  const [windows, setWindows] = useState<MaintenanceWindow[]>(DEV_BYPASS ? MOCK_MAINTENANCE : [])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', desc: '', scheduledFor: '', startTime: '01:00', endTime: '03:00' })
  const [bannerOn, setBannerOn] = useState(false)
  const [bannerSaving, setBannerSaving] = useState(false)
  const [showNotify, setShowNotify] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    if (DEV_BYPASS) return
    const q = query(collection(db, 'maintenance'), orderBy('createdAt', 'desc'))
    return onSnapshot(q, snap => setWindows(snap.docs.map(d => ({ id: d.id, ...d.data() } as MaintenanceWindow))))
  }, [])

  useEffect(() => {
    if (DEV_BYPASS) return
    getDoc(doc(db, 'maintenance', '_banner')).then(snap => {
      if (snap.exists()) setBannerOn(snap.data().active ?? false)
    }).catch(() => {})
  }, [])

  const toggleBanner = async () => {
    const next = !bannerOn
    setBannerOn(next)
    setBannerSaving(true)
    try {
      await setDoc(doc(db, 'maintenance', '_banner'), { active: next, updatedAt: serverTimestamp() })
    } catch (e) { console.error(e) }
    finally { setBannerSaving(false) }
  }

  const handleAdd = async () => {
    if (!form.title.trim() || !form.scheduledFor) return
    setAdding(true)
    try {
      const newW = { ...form, status: 'scheduled' as const, createdAt: Date.now() }
      if (DEV_BYPASS) setWindows(prev => [{ id: `m${Date.now()}`, ...newW }, ...prev])
      else await addDoc(collection(db, 'maintenance'), { ...newW, createdAt: serverTimestamp() })
      setShowForm(false)
      setForm({ title: '', desc: '', scheduledFor: '', startTime: '01:00', endTime: '03:00' })
    } catch (e) { console.error(e) }
    finally { setAdding(false) }
  }

  const selected = windows.find(w => w.id === showNotify)

  // Build flat notify list — each number = one row
  const notifyList = Object.entries(TEAM_ROLES).flatMap(([email, info]) =>
    (TEAM_PHONES[email] || [])
      .filter(e => isReal(e.phone))
      .map(e => ({ ...e, name: info.name, title: info.title }))
  )

  const pendingList = Object.entries(TEAM_ROLES).flatMap(([email, info]) =>
    (TEAM_PHONES[email] || [])
      .filter(e => !isReal(e.phone))
      .map(e => ({ ...e, name: info.name }))
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#171512', letterSpacing: '-0.02em' }}>Maintenance</h2>
          <p style={{ fontSize: 12, color: '#6f6a61', marginTop: 3 }}>Schedule downtime windows and notify the team.</p>
        </div>
        <button onClick={() => setShowForm(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 40, padding: '0 16px', borderRadius: 10, background: '#171512', border: 'none', color: '#fbfaf7', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          <Plus size={14} />New window
        </button>
      </div>

      {/* Numbers missing warning */}
      {pendingList.length > 0 && (
        <div style={{ padding: '10px 14px', background: '#faf3e0', border: '1px solid #e3d3a8', borderRadius: 10, marginBottom: 16, fontSize: 12, color: '#8a6d14' }}>
          Phone numbers missing for: {pendingList.map(p => p.name.split(' ')[0]).join(', ')} — update TEAM_PHONES in maintenance-section.tsx
        </div>
      )}

      {/* Banner toggle */}
      <div style={{ background: bannerOn ? '#faf3e0' : '#ffffff', border: `1px solid ${bannerOn ? '#e3d3a8' : '#f4f1ea'}`, borderRadius: 14, padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, transition: 'all 0.25s' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <AlertTriangle size={18} style={{ color: bannerOn ? '#8a6d14' : '#6f6a61', flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: bannerOn ? '#8a6d14' : '#171512' }}>Site-wide maintenance banner</p>
            <p style={{ fontSize: 11, color: '#6f6a61', marginTop: 2 }}>
              {bannerOn ? 'On — visitors see the maintenance page now.' : 'Off — visitors see the site normally.'}
            </p>
          </div>
        </div>
        <button type="button" role="switch" aria-checked={bannerOn} aria-label="Site-wide maintenance banner" onClick={toggleBanner} disabled={bannerSaving} style={{ width: 52, height: 32, borderRadius: 980, border: '1px solid #c9c0ab', cursor: 'pointer', background: bannerOn ? '#171512' : '#ffffff', flexShrink: 0, position: 'relative', transition: 'background 0.25s', opacity: bannerSaving ? 0.6 : 1 }}>
          <div style={{ position: 'absolute', top: 3, left: bannerOn ? 23 : 3, width: 24, height: 24, borderRadius: '50%', background: bannerOn ? '#ffffff' : '#c9c0ab', transition: 'left 0.25s' }} />
        </button>
      </div>

      {/* Add form */}
        {showForm && (
          <div style={{ overflow: 'hidden', marginBottom: 20 }}>
            <div style={{ background: '#f4f1ea', border: '1px solid #e3d3a8', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Maintenance title *" aria-label="Maintenance title" style={inputStyle} />
              <textarea value={form.desc} onChange={e => setForm(p => ({ ...p, desc: e.target.value }))} placeholder="What's changing? Brief description." aria-label="What's changing? Brief description." rows={2} style={{ ...inputStyle, height: 'auto', padding: '8px 12px', resize: 'none' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <input type="date" aria-label="Maintenance date" value={form.scheduledFor} onChange={e => setForm(p => ({ ...p, scheduledFor: e.target.value }))} style={{ ...inputStyle, colorScheme: 'light' }} />
                <input type="time" aria-label="Start time" value={form.startTime} onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))} style={{ ...inputStyle, colorScheme: 'light' }} />
                <input type="time" aria-label="End time" value={form.endTime} onChange={e => setForm(p => ({ ...p, endTime: e.target.value }))} style={{ ...inputStyle, colorScheme: 'light' }} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={handleAdd} disabled={adding || !form.title.trim() || !form.scheduledFor}
                  style={{ height: 40, padding: '0 18px', background: '#171512', border: 'none', color: '#fbfaf7', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {adding ? <div style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#ffffff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> : <><Check size={13} />Schedule</>}
                </button>
                <button onClick={() => setShowForm(false)} style={{ height: 40, padding: '0 14px', background: 'transparent', border: '1px solid #e7e1d3', color: '#4c4740', borderRadius: 9, fontSize: 12, cursor: 'pointer' }}>Cancel</button>
              </div>
            </div>
          </div>
        )}

      {/* Windows list */}
      {windows.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#4c4740' }}>
          <AlertTriangle size={28} style={{ marginBottom: 12, opacity: 0.3 }} />
          <p style={{ fontSize: 14 }}>No maintenance windows yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {windows.map(w => {
            const s = STATUS_STYLE[w.status]
            return (
              <div key={w.id} style={{ background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 14, padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6, flexWrap: 'wrap' }}>
                      <p style={{ fontSize: 14, fontWeight: 700, color: '#171512' }}>{w.title}</p>
                      <span style={{ fontSize: 9, padding: '1px 7px', borderRadius: 4, background: s.bg, color: s.color, fontWeight: 700, letterSpacing: '0.06em' }}>{w.status.toUpperCase()}</span>
                    </div>
                    {w.desc && <p style={{ fontSize: 12, color: '#4c4740', lineHeight: 1.5, marginBottom: 8 }}>{w.desc}</p>}
                    <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#6f6a61', flexWrap: 'wrap' }}>
                      <span>{new Date(w.scheduledFor + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span>{w.startTime} – {w.endTime} IST</span>
                    </div>
                  </div>
                  {w.status === 'scheduled' && (
                    <button onClick={() => setShowNotify(w.id)} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 40, padding: '0 14px', borderRadius: 8, background: '#e6f4ea', border: '1px solid #bfe0cc', color: '#137333', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      <MessageCircle size={12} />Notify team
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Notify modal */}
        {showNotify && selected && (
          <div
            style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,18,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
            onClick={() => setShowNotify(null)}>
            <div
              onClick={e => e.stopPropagation()}
              style={{ background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 20, padding: 24, maxWidth: 500, width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <p style={{ fontSize: 15, fontWeight: 700, color: '#171512' }}>Notify team</p>
                <button type="button" aria-label="Close" onClick={() => setShowNotify(null)} style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4c4740', background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
              </div>
              <p style={{ fontSize: 12, color: '#8a6d14', fontWeight: 600, marginBottom: 4 }}>{selected.title}</p>
              <p style={{ fontSize: 11, color: '#6f6a61', marginBottom: 16 }}>Messages are pre-filled. Tap WhatsApp to send directly.</p>

              {/* Team WA rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                {notifyList.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#6f6a61', fontStyle: 'italic' }}>No valid phone numbers set yet.</p>
                ) : notifyList.map((entry, i) => {
                  const waLink = `https://wa.me/${entry.phone}?text=${encodeURIComponent(buildTeamMsg(entry.name, selected.title, selected.scheduledFor, selected.startTime, selected.endTime))}`
                  const isCompany = entry.label === 'Company WA'
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: '#ffffff', borderRadius: 10, border: '1px solid #e7e1d3' }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: isCompany ? '#f4f1ea' : '#e8effc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: isCompany ? '#8a6d14' : '#1a56db', flexShrink: 0 }}>
                        {entry.name.charAt(0)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <p style={{ fontSize: 12, fontWeight: 700, color: '#171512' }}>{entry.name}</p>
                          <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 4, background: isCompany ? '#f4f1ea' : '#e8effc', color: isCompany ? '#8a6d14' : '#1a56db', fontWeight: 700 }}>
                            {entry.label}
                          </span>
                        </div>
                        <p style={{ fontSize: 10, color: '#6f6a61' }}>{entry.title}</p>
                      </div>
                      <a href={waLink} target="_blank" rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 36, padding: '0 12px', borderRadius: 7, textDecoration: 'none', background: '#e6f4ea', border: '1px solid #bfe0cc', color: '#137333', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>
                        <MessageCircle size={11} />WhatsApp
                      </a>
                    </div>
                  )
                })}
              </div>

              {/* Client broadcast */}
              <div style={{ borderTop: '1px solid #e7e1d3', paddingTop: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#4c4740', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Client broadcast message</p>
                  <button onClick={() => {
                    navigator.clipboard.writeText(buildClientMsg(selected.title, selected.scheduledFor, selected.startTime, selected.endTime)).catch(() => {})
                    setCopied(true); setTimeout(() => setCopied(false), 2000)
                  }} style={{ display: 'flex', alignItems: 'center', gap: 5, height: 36, padding: '0 12px', borderRadius: 7, background: copied ? '#e6f4ea' : '#f4f1ea', border: `1px solid ${copied ? '#bfe0cc' : '#f4f1ea'}`, color: copied ? '#137333' : '#4c4740', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                    {copied ? <><Check size={11} />Copied</> : <><Copy size={11} />Copy</>}
                  </button>
                </div>
                <pre style={{ fontFamily: 'inherit', fontSize: 11, color: '#4c4740', background: '#ffffff', borderRadius: 9, padding: '12px 14px', whiteSpace: 'pre-wrap', lineHeight: 1.7, border: '1px solid #e7e1d3', margin: 0 }}>
                  {buildClientMsg(selected.title, selected.scheduledFor, selected.startTime, selected.endTime)}
                </pre>
              </div>
            </div>
          </div>
        )}
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}