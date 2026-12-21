'use client'
import { useState, useEffect } from 'react'
import { Plus, TrendingUp, DollarSign, Calendar, Package } from 'lucide-react'
import { db } from '@/lib/firebase'
import { collection, addDoc, onSnapshot, serverTimestamp, query, orderBy } from 'firebase/firestore'
import { PRODUCTS } from '@primekeys/shared'

const DEV_BYPASS = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'

export interface Payment {
  id: string
  clientName: string
  amount: number
  utr: string
  service: string
  date: string
  notes?: string
  createdAt: number
}

const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export function ProfitSection() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ clientName: '', amount: '', utr: '', service: 'netflix', date: new Date().toISOString().split('T')[0], notes: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Live payments from payments collection (written when orders are activated)
    const pq = query(collection(db, 'payments'), orderBy('createdAt', 'desc'))
    const unsubPayments = onSnapshot(pq, snap => {
      const paymentData = snap.docs.map(d => ({ id: d.id, ...d.data() } as Payment))
      setPayments(paymentData)
    })

    // Also watch activated orders as source of truth
    const oq = query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
    const unsubOrders = onSnapshot(oq, snap => {
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })

    return () => { unsubPayments(); unsubOrders() }
  }, [])

  const now = new Date()
  const activatedOrders = orders.filter(o => o.status === 'activated')

  // Revenue from activated orders (INR only for local currency display)
  const total     = activatedOrders.filter(o => o.currency === 'INR').reduce((s, o) => s + (Number(o.total) || 0), 0)
  const thisMonth = activatedOrders.filter(o => {
    const d = o.activatedAt?.seconds ? new Date(o.activatedAt.seconds * 1000) : new Date(o.activatedAt)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const thisWeek  = activatedOrders.filter(o => {
    const d = o.activatedAt?.seconds ? new Date(o.activatedAt.seconds * 1000) : new Date(o.activatedAt)
    return (Date.now() - d.getTime()) < 7 * 86400000
  })
  const today     = activatedOrders.filter(o => {
    const d = o.activatedAt?.seconds ? new Date(o.activatedAt.seconds * 1000) : new Date(o.activatedAt)
    return d.toDateString() === now.toDateString()
  })
  const monthTotal = thisMonth.reduce((s, o) => s + (Number(o.total) || 0), 0)

  // Bar chart: last 6 months from activated orders
  const months6 = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    const monthOrders = activatedOrders.filter(o => {
      const od = o.activatedAt?.seconds ? new Date(o.activatedAt.seconds * 1000) : new Date(o.activatedAt || 0)
      return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear()
    })
    return { label: MONTHS_SHORT[d.getMonth()], total: monthOrders.reduce((s, o) => s + (Number(o.total) || 0), 0) }
  })
  const maxBar = Math.max(...months6.map(m => m.total), 1)

  const handleAdd = async () => {
    if (!form.clientName || !form.amount || !form.utr) return
    setSaving(true)
    const newP: Omit<Payment, 'id'> = { ...form, amount: parseFloat(form.amount), createdAt: Date.now() }
    if (DEV_BYPASS) setPayments(prev => [{ id: `p${Date.now()}`, ...newP }, ...prev])
    else await addDoc(collection(db, 'payments'), { ...newP, createdAt: serverTimestamp() })
    setShowForm(false)
    setForm({ clientName: '', amount: '', utr: '', service: 'netflix', date: new Date().toISOString().split('T')[0], notes: '' })
    setSaving(false)
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em' }}>Profit tracker</h2>
          <p style={{ fontSize: 12, color: 'var(--pk-gold-dark)', marginTop: 2 }}>Founder access only</p>
        </div>
        <button onClick={() => setShowForm(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 40, padding: '0 16px', borderRadius: 9, background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-gold-dark)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={14} />Log Payment
        </button>
      </div>

      {/* Quick stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: "Today",      value: `₹${today.reduce((s,p) => s + p.amount, 0).toLocaleString('en-IN')}`,    icon: Calendar,    color: 'var(--pk-blue)' },
          { label: "This Week",  value: `₹${thisWeek.reduce((s,p) => s + p.amount, 0).toLocaleString('en-IN')}`,  icon: TrendingUp,  color: 'var(--pk-green)' },
          { label: "This Month", value: `₹${monthTotal.toLocaleString('en-IN')}`,                                   icon: DollarSign,  color: 'var(--pk-gold-dark)' },
          { label: "All Time",   value: `₹${total.toLocaleString('en-IN')}`,                                        icon: Package,     color: 'var(--pk-purple)' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 14, padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 10, color: 'var(--pk-ink-3)', fontWeight: 600, letterSpacing: '0.08em' }}>{label.toUpperCase()}</span>
              <div style={{ padding: 6, borderRadius: 8, background: `${color}18` }}><Icon size={14} style={{ color }} /></div>
            </div>
            <p style={{ fontSize: 20, fontWeight: 800, color: 'var(--pk-ink)', letterSpacing: '-0.02em' }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Quick log form */}
      {showForm && (
        <div style={{ overflow: 'hidden', marginBottom: 20 }}>
          <div style={{ background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line-strong)', borderRadius: 14, padding: 18, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <input value={form.clientName} onChange={e => setForm(p => ({ ...p, clientName: e.target.value }))} placeholder="Client name *" aria-label="Client name" style={{ height: 40, padding: '0 10px', background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 8, color: 'var(--pk-ink)', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
            <input value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="Amount ₹ *" aria-label="Amount ₹" type="number" style={{ height: 40, padding: '0 10px', background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 8, color: 'var(--pk-ink)', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
            <input value={form.utr} onChange={e => setForm(p => ({ ...p, utr: e.target.value }))} placeholder="UTR / Ref *" aria-label="UTR / Ref" style={{ height: 40, padding: '0 10px', background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 8, color: 'var(--pk-ink)', fontSize: 12, outline: 'none', fontFamily: 'monospace' }} />
            <select aria-label="Service" value={form.service} onChange={e => setForm(p => ({ ...p, service: e.target.value }))} style={{ height: 40, padding: '0 10px', background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 8, color: 'var(--pk-ink)', fontSize: 12, outline: 'none', fontFamily: 'inherit' }}>
              {PRODUCTS.map(pr => <option key={pr.id} value={pr.id} style={{ background: 'var(--pk-card)' }}>{pr.name}</option>)}
            </select>
            <input type="date" aria-label="Payment date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} style={{ height: 40, padding: '0 10px', background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 8, color: 'var(--pk-ink)', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={handleAdd} disabled={saving} style={{ flex: 1, height: 40, background: 'var(--pk-ink)', border: '1px solid var(--pk-ink)', color: 'var(--pk-on-primary)', fontFamily: 'inherit', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{saving ? '…' : 'Log'}</button>
              <button onClick={() => setShowForm(false)} style={{ height: 40, padding: '0 14px', background: 'transparent', border: '1px solid var(--pk-line)', color: 'var(--pk-ink-2)', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Revenue bars */}
      <div style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 16, padding: '20px 24px', marginBottom: 20 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 16 }}>Monthly revenue</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 90 }}>
          {months6.map((m, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 9, color: 'var(--pk-ink-3)' }}>₹{(m.total / 1000).toFixed(1)}k</span>
              <div style={{ width: '100%', height: `${Math.max(4, (m.total / maxBar) * 70)}px`, background: i === 5 ? 'var(--pk-gold-dark)' : 'var(--pk-paper-2)', borderRadius: '4px 4px 0 0', transition: 'height 0.5s ease' }} />
              <span style={{ fontSize: 9, color: 'var(--pk-ink-3)' }}>{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Payment log, shows activated orders + manually logged payments */}
      <div style={{ background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--pk-line)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>Revenue log</span>
          <span style={{ fontSize: 12, color: 'var(--pk-ink-3)' }}>{activatedOrders.length} completed order{activatedOrders.length !== 1 ? 's' : ''}</span>
        </div>
        {activatedOrders.length === 0 ? (
          <div style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--pk-ink-2)', fontSize: 13 }}>
            No completed orders yet. Orders appear here when you activate them from the Orders tab.
          </div>
        ) : (
          activatedOrders.map((order, i) => {
            const prod = PRODUCTS.find(pr => pr.id === order.product)
            const date = order.activatedAt?.seconds
              ? new Date(order.activatedAt.seconds * 1000)
              : new Date(order.activatedAt || Date.now())
            return (
              <div key={order.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderBottom: i < activatedOrders.length - 1 ? '1px solid var(--pk-paper-2)' : 'none' }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: `${prod?.color || 'var(--pk-gold-dark)'}22`, border: `1px solid ${prod?.color || 'var(--pk-gold-dark)'}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: prod?.color || 'var(--pk-gold-dark)', flexShrink: 0 }}>
                  {prod?.name.charAt(0) || '?'}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)' }}>{order.name}</p>
                  <p style={{ fontSize: 10, color: 'var(--pk-ink-3)', fontFamily: 'monospace' }}>#{order.id.slice(-8).toUpperCase()}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--pk-gold-dark)' }}>{order.currency} {(Number(order.total) || 0).toLocaleString('en-IN')}</p>
                  <p style={{ fontSize: 10, color: 'var(--pk-ink-3)' }}>{date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
