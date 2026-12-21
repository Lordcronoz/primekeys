'use client'

import React, { useState } from 'react'
import { getAuth } from 'firebase/auth'
import { Search } from 'lucide-react'

const DEV_BYPASS = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'

interface LookupResult {
  email: string
  exists: boolean
  account: {
    exists: boolean
    displayName: string | null
    emailVerified: boolean | null
    createdAt: string | null
    disabled: boolean | null
  }
  clients: { id: string; product: string | null; plan: string | null; status: string | null; expiryDate: string | null }[]
  orders: { id: string; product: string | null; amount: number | null; currency: string | null; status: string | null; createdAt: string | null }[]
  openTickets: number
  totalOrders: number
}

const MOCK_RESULT: LookupResult = {
  email: 'riya.sharma@gmail.com',
  exists: true,
  account: {
    exists: true,
    displayName: 'Riya Sharma',
    emailVerified: true,
    createdAt: '2024-09-01T00:00:00.000Z',
    disabled: false,
  },
  clients: [
    { id: 'c1', product: 'Netflix', plan: '12 Months', status: 'active', expiryDate: '2027-08-15T00:00:00.000Z' },
    { id: 'c1b', product: 'Spotify', plan: '6 Months', status: 'active', expiryDate: '2027-02-15T00:00:00.000Z' },
  ],
  orders: [
    { id: 'ord_demo_1', product: 'netflix', amount: 1199, currency: 'INR', status: 'activated', createdAt: '2026-08-15T00:00:00.000Z' },
    { id: 'ord_demo_2', product: 'spotify', amount: 594, currency: 'INR', status: 'activated', createdAt: '2026-08-15T00:00:00.000Z' },
  ],
  openTickets: 1,
  totalOrders: 2,
}

function fmtDate(iso: string | null): string {
  if (!iso) return 'Unknown'
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const card: React.CSSProperties = {
  background: 'var(--pk-card)', border: '1px solid var(--pk-line)',
  borderRadius: 16, padding: 24, marginBottom: 20,
}
const label: React.CSSProperties = { fontSize: 11, color: 'var(--pk-ink-3)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }
const value: React.CSSProperties = { fontSize: 13, color: 'var(--pk-ink)', marginTop: 3 }
const row: React.CSSProperties = {
  display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
  padding: '9px 0', borderTop: '1px solid var(--pk-line)', fontSize: 13,
}

/**
 * Private answer to "is this person in our database?" so the public
 * password-reset page never has to reveal it. Team only on the
 * server, audit logged, and never shows credentials.
 */
export function EmailLookupSection() {
  const [email, setEmail] = useState(DEV_BYPASS ? MOCK_RESULT.email : '')
  const [result, setResult] = useState<LookupResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function search() {
    const query = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query)) {
      setError('Enter a valid email address.')
      setResult(null)
      return
    }
    setBusy(true)
    setError('')
    try {
      if (DEV_BYPASS) {
        setResult(query === MOCK_RESULT.email ? MOCK_RESULT : {
          email: query, exists: false,
          account: { exists: false, displayName: null, emailVerified: null, createdAt: null, disabled: null },
          clients: [], orders: [], openTickets: 0, totalOrders: 0,
        })
        return
      }
      const token = await getAuth().currentUser?.getIdToken()
      if (!token) throw new Error('Sign in again to use lookup.')
      const res = await fetch('/api/admin/email-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: query }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Lookup failed. Please try again.')
      setResult(data as LookupResult)
    } catch (e: any) {
      setError(e.message || 'Lookup failed. Please try again.')
      setResult(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label="Customer email lookup" style={card}>
      <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', marginBottom: 6 }}>Email lookup</h3>
      <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', lineHeight: 1.6, marginBottom: 16 }}>
        Check whether a customer exists in our database. This stays private to the team, so the public reset page never reveals it.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <label htmlFor="email-lookup-input" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
          Customer email
        </label>
        <input
          id="email-lookup-input"
          type="email"
          autoComplete="off"
          inputMode="email"
          placeholder="customer@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') search() }}
          aria-invalid={!!error}
          style={{
            flex: '1 1 260px', minHeight: 44, padding: '0 14px', borderRadius: 980,
            background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line-strong)',
            color: 'var(--pk-ink)', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
          }}
        />
        <button
          type="button"
          onClick={search}
          disabled={busy}
          style={{
            minHeight: 44, padding: '0 20px', borderRadius: 980, border: 'none',
            background: 'var(--pk-ink)', color: 'var(--pk-on-primary)',
            fontSize: 13, fontWeight: 700, fontFamily: 'inherit',
            cursor: busy ? 'not-allowed' : 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 7,
          }}
        >
          <Search size={14} />{busy ? 'Searching...' : 'Search'}
        </button>
      </div>

      <div aria-live="polite">
        {error && (
          <p role="alert" style={{ fontSize: 13, color: 'var(--pk-red)', marginTop: 14 }}>{error}</p>
        )}

        {result && !result.exists && (
          <p style={{ fontSize: 14, color: 'var(--pk-ink)', marginTop: 18 }}>
            <strong>Not in our database.</strong>{' '}
            <span style={{ color: 'var(--pk-ink-2)' }}>No account, client record or order for {result.email}.</span>
          </p>
        )}

        {result && result.exists && (
          <div style={{ marginTop: 18 }}>
            <p style={{ fontSize: 14, color: 'var(--pk-ink)', marginBottom: 14 }}>
              <strong style={{ color: 'var(--pk-green)' }}>Yes, in our database.</strong>{' '}
              <span style={{ color: 'var(--pk-ink-2)' }}>{result.email}</span>
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16, marginBottom: 8 }}>
              <div>
                <p style={label}>Account</p>
                <p style={value}>{result.account.exists ? 'Registered' : 'No login account'}</p>
              </div>
              <div>
                <p style={label}>Name</p>
                <p style={value}>{result.account.displayName || 'Unknown'}</p>
              </div>
              <div>
                <p style={label}>Email verified</p>
                <p style={value}>{result.account.exists ? (result.account.emailVerified ? 'Yes' : 'No') : 'Not applicable'}</p>
              </div>
              <div>
                <p style={label}>Account created</p>
                <p style={value}>{fmtDate(result.account.createdAt)}</p>
              </div>
              <div>
                <p style={label}>Open tickets</p>
                <p style={value}>{result.openTickets}</p>
              </div>
            </div>
            {result.account.disabled && (
              <p style={{ fontSize: 13, color: 'var(--pk-red)', marginBottom: 8 }}>This account is disabled.</p>
            )}

            {result.clients.length > 0 && (
              <>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)', margin: '14px 0 2px' }}>Subscriptions</h4>
                {result.clients.map(client => (
                  <div key={client.id} style={row}>
                    <span style={{ color: 'var(--pk-ink)', fontWeight: 600 }}>
                      {client.product || 'Subscription'}{client.plan ? ` · ${client.plan}` : ''}
                    </span>
                    <span style={{ color: 'var(--pk-ink-2)' }}>
                      {client.status || 'Unknown status'} · expires {fmtDate(client.expiryDate)}
                    </span>
                  </div>
                ))}
              </>
            )}

            {result.orders.length > 0 && (
              <>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)', margin: '14px 0 2px' }}>
                  Recent orders{result.totalOrders > result.orders.length ? ` (${result.totalOrders} total)` : ''}
                </h4>
                {result.orders.map(order => (
                  <div key={order.id} style={row}>
                    <span style={{ color: 'var(--pk-ink)' }}>
                      {order.product || 'Order'} · <span style={{ color: 'var(--pk-ink-3)' }}>#{order.id.slice(-8).toUpperCase()}</span>
                    </span>
                    <span style={{ color: 'var(--pk-ink-2)' }}>
                      {order.currency || ''} {order.amount ?? ''} · {order.status || 'Unknown'} · {fmtDate(order.createdAt)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
