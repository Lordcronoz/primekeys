'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import OrderStatus, { type TrackedOrder } from '@/components/OrderStatus'

const labelStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)', display: 'block', marginBottom: 8,
}
const fieldStyle: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', height: 48, padding: '0 16px',
  background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 12,
  color: 'var(--pk-ink)', fontSize: 15, fontFamily: 'inherit',
}

function TrackForm() {
  const searchParams = useSearchParams()
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '')
  const [email, setEmail] = useState('')
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setOrder(null)
    try {
      const res = await fetch('/api/track-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderId.trim(), email: email.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.order) {
        setError(data.message || 'We could not find an order with those details. Check the order ID and email from your confirmation email, then try again.')
        return
      }
      setOrder(data.order)
    } catch {
      setError('Order tracking is unavailable right now. Please try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pk2" style={{ minHeight: '100vh', padding: '72px 22px 96px' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <p style={{ fontSize: 12, color: 'var(--pk-gold-dark)', letterSpacing: '0.22em', fontWeight: 700, textTransform: 'uppercase', margin: '0 0 14px' }}>
          Orders
        </p>
        <h1 style={{ fontSize: 'clamp(30px, 5vw, 40px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', lineHeight: 1.1, margin: '0 0 14px' }}>
          Track your order
        </h1>
        <p style={{ fontSize: 15.5, color: 'var(--pk-ink-2)', lineHeight: 1.65, margin: '0 0 40px' }}>
          Enter the order ID from your confirmation email and the email you used at checkout.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label htmlFor="track-order-id" style={labelStyle}>Order ID</label>
            <input
              id="track-order-id"
              value={orderId}
              onChange={e => setOrderId(e.target.value)}
              placeholder="Full order ID from your email"
              autoComplete="off"
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'track-error' : undefined}
              style={fieldStyle}
            />
          </div>
          <div>
            <label htmlFor="track-email" style={labelStyle}>Email</label>
            <input
              id="track-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'track-error' : undefined}
              style={fieldStyle}
            />
          </div>
          {error && (
            <p id="track-error" role="alert" style={{ margin: 0, padding: '12px 16px', background: 'var(--pk-red-bg)', border: '1px solid var(--pk-red-line)', borderRadius: 12, fontSize: 14, lineHeight: 1.55, color: 'var(--pk-red)' }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            style={{
              minHeight: 52, borderRadius: 980, border: '1px solid var(--pk-ink)',
              background: loading ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
              color: 'var(--pk-on-primary)', fontSize: 15, fontWeight: 700,
              fontFamily: 'inherit', cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Checking...' : 'Check status'}
          </button>
        </form>

        {order && (
          <div aria-live="polite" style={{ marginTop: 48 }}>
            <OrderStatus order={order} />
          </div>
        )}

        <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', lineHeight: 1.65, marginTop: 48 }}>
          Cannot find your order ID? <Link href="/contact" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>Contact us</Link> and we will look it up.
        </p>
      </div>
    </div>
  )
}

export default function TrackPage() {
  return (
    <Suspense fallback={null}>
      <TrackForm />
    </Suspense>
  )
}
