'use client'
import { useState, useEffect } from 'react'
import {
  Copy, Check, MessageCircle, Bell,
  Gift, Clock, AlertOctagon, Sparkles, Star, Wrench,
} from 'lucide-react'
import { TEAM_ROLES } from '@primekeys/shared'
import { getAuth } from 'firebase/auth'
import { getTemplates, updateTemplates } from '@/lib/api'

// ─── Regional Festival Calendar ───────────────────────────────────────────────
export const FESTIVAL_CALENDAR: { name: string; regions: string[]; month: number; day: number; desc: string }[] = [
  { name: 'New Year',          regions: ['ALL'],             month: 1,  day: 1,  desc: 'Happy New Year {{name}}! Wishing you a prosperous year ahead.' },
  { name: 'Pongal',           regions: ['IN'],              month: 1,  day: 14, desc: 'Wishing you a joyful Pongal {{name}}!' },
  { name: 'Eid al-Fitr',      regions: ['AE','SA','QA','KW'], month: 3, day: 31, desc: 'Eid Mubarak {{name}}! May this Eid bring you joy and blessings.' },
  { name: 'Holi',             regions: ['IN'],              month: 3,  day: 14, desc: 'Happy Holi {{name}}! Colours of joy to you and your family!' },
  { name: 'Good Friday',      regions: ['GB','AU','CA'],    month: 4,  day: 18, desc: 'Wishing you a blessed Good Friday {{name}}.' },
  { name: 'Vishu',            regions: ['IN'],              month: 4,  day: 14, desc: 'Happy Vishu {{name}}! Wishing you a prosperous year ahead.' },
  { name: 'Eid al-Adha',      regions: ['AE','SA','QA','KW'], month: 6, day: 6,  desc: 'Eid al-Adha Mubarak {{name}}! May your sacrifices be rewarded.' },
  { name: 'Onam',             regions: ['IN'],              month: 9,  day: 5,  desc: 'Happy Onam {{name}}! May your harvest be plentiful.' },
  { name: 'Navratri',         regions: ['IN'],              month: 10, day: 2,  desc: 'Wishing you a spiritually fulfilling Navratri {{name}}!' },
  { name: 'Diwali',           regions: ['IN'],              month: 10, day: 20, desc: 'Happy Diwali {{name}}! May your life be filled with light and joy.' },
  { name: 'Christmas',        regions: ['ALL'],             month: 12, day: 25, desc: 'Merry Christmas {{name}}! Wishing you a season full of warmth.' },
  { name: 'UAE National Day', regions: ['AE'],              month: 12, day: 2,  desc: 'Happy UAE National Day {{name}}! We are proud to serve you.' },
]

// ─── Message Templates ────────────────────────────────────────────────────────
type Template = { id: string; trigger: string; color: string; body: string }

const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'birthday',
    trigger: 'Birthday',
    color: 'var(--pk-red)',
    body: `Hey {{name}}! The whole PRIMEKEYS team wishes you a very Happy Birthday! We hope your day is as amazing as you are. As a little gift from us, use code *{{ref_code}}* for 10% off an order at checkout.\n\n,  Team PRIMEKEYS`,
  },
  {
    id: 'renewal_7d',
    trigger: '7-Day Renewal Reminder',
    color: 'var(--pk-gold-dark)',
    body: `Hi {{name}},\n\nYour *{{service}}* subscription is expiring in *7 days* ({{expiry_date}}).\n\nRenew now to keep enjoying uninterrupted access! Drop us a message here or visit primekeys.in\n\n,  Team PRIMEKEYS`,
  },
  {
    id: 'renewal_1d',
    trigger: '1-Day Renewal Reminder',
    color: 'var(--pk-red)',
    body: `Hi {{name}},\n\nLast reminder, your *{{service}}* subscription expires *tomorrow*.\n\nReply here or visit primekeys.in to renew instantly. Don't lose access!\n\n,  Team PRIMEKEYS`,
  },
  {
    id: 'welcome',
    trigger: 'Welcome Message',
    color: 'var(--pk-green)',
    body: `Welcome to PRIMEKEYS {{name}}!\n\nYour *{{service}}* subscription is now active and ready to use.\n\nYour referral code is *{{ref_code}}*. Share it with friends and they get 10% off their order at checkout.\n\nNeed help? Just message us here anytime.\n\n,  Team PRIMEKEYS`,
  },
  {
    id: 'festival',
    trigger: 'Festival Greeting',
    color: 'var(--pk-gold-dark)',
    body: `{{festival_message}}\n\nFrom all of us at PRIMEKEYS, thank you for being part of our family {{name}}!\n\n,  Team PRIMEKEYS`,
  },
  {
    id: 'maintenance',
    trigger: 'Maintenance Notice',
    color: 'var(--pk-blue)',
    body: `Hi {{name}},\n\nWe're scheduling a brief maintenance window on *{{maintenance_date}}* from *{{start_time}}* to *{{end_time}}*.\n\nDuring this time, some services may be briefly unavailable. We apologise for the inconvenience and will be back better than ever!\n\n,  Team PRIMEKEYS`,
  },
]

// Lucide icon map, no emojis on the UI
const TEMPLATE_ICONS: Record<string, React.ElementType> = {
  birthday:    Gift,
  renewal_7d:  Clock,
  renewal_1d:  AlertOctagon,
  welcome:     Sparkles,
  festival:    Star,
  maintenance: Wrench,
}

// ─── Quick WA Templates ───────────────────────────────────────────────────────
const QUICK_TEMPLATES = [
  { label: 'Credentials Delivered', body: `Hi! Your {{service}} credentials have been delivered to this chat. Enjoy!, PRIMEKEYS` },
  { label: 'Payment Received',      body: `Hi! We've received your payment for {{service}}. Your subscription is now active., PRIMEKEYS` },
  { label: 'Custom Order Ready',    body: `Hi! Your custom order is ready. Please check your email or reply here for details., PRIMEKEYS` },
  { label: 'Referral Code',         body: `Hi! Share your referral code with friends and they get 10% off their order at checkout on primekeys.app., PRIMEKEYS` },
]

export function MessagingSection() {
  const [templates, setTemplates]     = useState<Template[]>(DEFAULT_TEMPLATES)
  const [editId, setEditId]         = useState<string | null>(null)
  const [editBody, setEditBody]     = useState('')
  const [copied, setCopied]         = useState<string | null>(null)
  const [activeTab, setActiveTab]   = useState<'automation' | 'quick' | 'log' | 'festivals'>('automation')
  const [saving, setSaving]         = useState(false)

  useEffect(() => {
    getAuth().currentUser?.getIdToken().then(token => {
      getTemplates(token).then(data => {
        if (data?.automation?.length) {
          setTemplates(data.automation)
        }
      }).catch(() => {})
    }).catch(() => {})
  }, [])

  const saveEdit = async () => {
    if (!editId) return
    setSaving(true)
    try {
      const token = await getAuth().currentUser?.getIdToken()
      if (!token) return
      const updated = templates.map((t: Template) => t.id === editId ? { ...t, body: editBody } : t)
      setTemplates(updated)
      await updateTemplates({ automation: updated }, token)
      setEditId(null)
    } catch {
      // silent fail
    } finally {
      setSaving(false)
    }
  }

  const messageLogs = [
    { id: 'ml1', type: 'Birthday',       client: 'Riya Sharma',       sentAt: new Date(Date.now() - 86400000 * 2).toISOString(), preview: 'Hey Riya! The whole PRIMEKEYS team...' },
    { id: 'ml2', type: '7-Day Reminder', client: 'Karan Nair',        sentAt: new Date(Date.now() - 86400000 * 4).toISOString(), preview: 'Hi Karan, Your YouTube Premium...' },
    { id: 'ml3', type: 'Welcome',        client: 'Fatima Al-Hassan',  sentAt: new Date(Date.now() - 86400000 * 7).toISOString(), preview: 'Welcome to PRIMEKEYS Fatima...' },
  ]

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  const TABS = [
    { key: 'automation' as const, label: 'Automation templates' },
    { key: 'quick'      as const, label: 'Quick copy' },
    { key: 'log'        as const, label: 'Message log' },
    { key: 'festivals'  as const, label: 'Festival calendar' },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em' }}>Messaging &amp; automation</h2>
        <p style={{ fontSize: 12, color: 'var(--pk-ink-3)', marginTop: 3 }}>WhatsApp templates that send when their trigger condition is met.</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 980, padding: 4, width: 'fit-content', flexWrap: 'wrap' }}>
        {TABS.map(tab => (
          <button type="button" aria-pressed={activeTab === tab.key} key={tab.key} onClick={() => setActiveTab(tab.key)}
            style={{ height: 40, padding: '0 16px', borderRadius: 980, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', background: activeTab === tab.key ? 'var(--pk-ink)' : 'transparent', color: activeTab === tab.key ? 'var(--pk-on-primary)' : 'var(--pk-ink-3)', transition: 'all 0.15s' }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Automation Templates ─────────────────────────────────────────────── */}
      {activeTab === 'automation' && (
        <div>
          <div style={{ background: 'var(--pk-blue-bg)', border: '1px solid var(--pk-blue-bg)', borderRadius: 12, padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={14} style={{ color: 'var(--pk-blue)', flexShrink: 0 }} />
            <p style={{ fontSize: 12, color: 'var(--pk-blue)', lineHeight: 1.6 }}>
              These templates fire automatically via a daily Firebase Cloud Function. Variables like{' '}
              <code style={{ background: 'var(--pk-paper-2)', padding: '0 4px', borderRadius: 3, fontSize: 11 }}>{'{{name}}'}</code>{' '}
              are replaced with real client data. Connect your WhatsApp API key in Settings to activate.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {templates.map(t => {
              const IconComp = TEMPLATE_ICONS[t.id] || Bell
              return (
                <div key={t.id} style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 14, overflow: 'hidden' }}>
                  {/* Card header */}
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--pk-line)', display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: `${t.color}18`, border: `1px solid ${t.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IconComp size={13} style={{ color: t.color }} />
                      </div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>{t.trigger}</p>
                      <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 4, background: 'var(--pk-green-bg)', border: '1px solid var(--pk-green-line)', color: 'var(--pk-green)', fontWeight: 700 }}>ACTIVE</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => { if (editId === t.id) { setEditId(null) } else { setEditId(t.id); setEditBody(t.body) } }}
                        style={{ fontSize: 11, color: 'var(--pk-gold-dark)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                        {editId === t.id ? 'Cancel' : 'Edit'}
                      </button>
                      <button onClick={() => copy(t.body, t.id)}
                        style={{ fontSize: 11, color: copied === t.id ? 'var(--pk-green)' : 'var(--pk-ink-3)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                        {copied === t.id ? <Check size={11} /> : <Copy size={11} />}
                        {copied === t.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  {/* Card body */}
                  <div style={{ padding: '12px 16px' }}>
                    {editId === t.id ? (
                      <div>
                        <textarea aria-label={`Edit ${t.trigger} template`}
                          value={editBody}
                          onChange={e => setEditBody(e.target.value)}
                          rows={6}
                          style={{ width: '100%', padding: '10px 12px', background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)', borderRadius: 9, color: 'var(--pk-ink)', fontSize: 13, lineHeight: 1.7, outline: 'none', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }}
                        />
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <button onClick={saveEdit} disabled={saving}
                            style={{ height: 40, padding: '0 18px', background: 'var(--pk-ink)', border: '1px solid var(--pk-ink)', color: 'var(--pk-on-primary)', borderRadius: 980, fontSize: 12, fontWeight: 700, fontFamily: 'inherit', cursor: saving ? 'not-allowed' : 'pointer' }}>
                            {saving ? 'Saving…' : 'Save template'}
                          </button>
                          <button onClick={() => setEditId(null)}
                            style={{ height: 40, padding: '0 14px', background: 'transparent', fontFamily: 'inherit', border: '1px solid var(--pk-line)', color: 'var(--pk-ink-2)', borderRadius: 7, fontSize: 11, cursor: 'pointer' }}>
                            Discard
                          </button>
                        </div>
                      </div>
                    ) : (
                      <pre style={{ fontFamily: 'inherit', fontSize: 12, color: 'var(--pk-ink-2)', whiteSpace: 'pre-wrap', lineHeight: 1.7, margin: 0 }}>{t.body}</pre>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Quick Copy ───────────────────────────────────────────────────────── */}
      {activeTab === 'quick' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
          {QUICK_TEMPLATES.map((t, i) => (
            <div key={i} style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 14, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>{t.label}</p>
                <button
                  onClick={() => copy(t.body, `q${i}`)}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, height: 36, padding: '0 12px', borderRadius: 980, fontFamily: 'inherit', background: copied === `q${i}` ? 'var(--pk-green-bg)' : 'var(--pk-paper-2)', border: `1px solid ${copied === `q${i}` ? 'var(--pk-green-bg)' : 'var(--pk-paper-2)'}`, color: copied === `q${i}` ? 'var(--pk-green)' : 'var(--pk-ink-3)', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                  {copied === `q${i}` ? <Check size={11} /> : <Copy size={11} />}
                  {copied === `q${i}` ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p style={{ fontSize: 12, color: 'var(--pk-ink-2)', lineHeight: 1.6 }}>{t.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Message Log ──────────────────────────────────────────────────────── */}
      {activeTab === 'log' && (
        <div style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--pk-line)' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>Sent messages</p>
          </div>
          {messageLogs.map((log, i) => (
            <div key={log.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: i < messageLogs.length - 1 ? '1px solid var(--pk-paper-2)' : 'none' }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--pk-green-bg)', border: '1px solid var(--pk-green-line)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MessageCircle size={14} style={{ color: 'var(--pk-green)' }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)' }}>{log.client}</p>
                  <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 4, background: 'var(--pk-blue-bg)', color: 'var(--pk-blue)', fontWeight: 700 }}>{log.type.toUpperCase()}</span>
                </div>
                <p style={{ fontSize: 11, color: 'var(--pk-ink-3)' }}>{log.preview}</p>
              </div>
              <p style={{ fontSize: 10, color: 'var(--pk-ink-2)' }}>{new Date(log.sentAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Festival Calendar ─────────────────────────────────────────────────── */}
      {activeTab === 'festivals' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {FESTIVAL_CALENDAR.map((f, i) => (
            <div key={i} style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>{f.name}</p>
                <span style={{ fontSize: 10, color: 'var(--pk-gold-dark)', fontWeight: 600, whiteSpace: 'nowrap', marginLeft: 6 }}>
                  {new Date(2026, f.month - 1, f.day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
                {f.regions.map(r => (
                  <span key={r} style={{ fontSize: 9, padding: '1px 6px', borderRadius: 4, background: r === 'ALL' ? 'var(--pk-paper-2)' : 'var(--pk-paper-2)', color: r === 'ALL' ? 'var(--pk-gold-dark)' : 'var(--pk-ink-3)', fontWeight: 700 }}>{r}</span>
                ))}
              </div>
              <p style={{ fontSize: 11, color: 'var(--pk-ink-3)', lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
