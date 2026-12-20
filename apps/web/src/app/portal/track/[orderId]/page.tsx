'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { db } from '@/lib/firebase'
import { doc, getDoc } from 'firebase/firestore'
import OrderStatus, { toDate, type TrackedOrder } from '@/components/OrderStatus'

export default function TrackOrderPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!orderId) return
    const fetchOrder = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'orders', orderId))
        if (docSnap.exists()) {
          const data = docSnap.data()
          // Only the fields the status view needs; credentials and the
          // UTR never reach this component.
          setOrder({
            id: docSnap.id,
            product: String(data.product || ''),
            duration: typeof data.duration === 'number' ? data.duration : undefined,
            total: typeof data.total === 'number' ? data.total : undefined,
            currency: typeof data.currency === 'string' ? data.currency : undefined,
            paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : undefined,
            status: String(data.status || 'unknown').toLowerCase() === 'canceled'
              ? 'cancelled'
              : String(data.status || 'unknown').toLowerCase(),
            createdAt: toDate(data.createdAt)?.toISOString() ?? null,
            utrSubmittedAt: toDate(data.utrSubmittedAt)?.toISOString() ?? null,
            activatedAt: toDate(data.activatedAt)?.toISOString() ?? null,
          })
        } else {
          setNotFound(true)
        }
      } catch (err) {
        console.error(err)
        setNotFound(true)
      } finally {
        setLoading(false)
      }
    }
    fetchOrder()
  }, [orderId])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--pk-paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={32} role="status" aria-label="Loading order" style={{ color: 'var(--pk-gold-dark)', animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) }}`}</style>
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--pk-paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
        <AlertCircle size={48} style={{ color: 'var(--pk-ink-3)', marginBottom: 16 }} />
        <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em', marginBottom: 8 }}>Order not found</h1>
        <p style={{ fontSize: 14, color: 'var(--pk-ink-3)', marginBottom: 32 }}>Check your order ID and try again, or contact WhatsApp support.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" onClick={() => router.push('/track')} style={{ minHeight: 48, padding: '12px 22px', borderRadius: 980, background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', cursor: 'pointer', fontSize: 14, fontWeight: 600, fontFamily: 'inherit' }}>Track an order</button>
          <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '12px 22px', borderRadius: 980, background: 'var(--pk-ink)', color: 'var(--pk-on-primary)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>WhatsApp support</a>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pk-paper)' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '64px 22px 96px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
          <button type="button" onClick={() => router.push('/portal')} style={{ minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pk-ink-2)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontFamily: 'inherit', padding: 0 }}>
            <ArrowLeft size={14} /> Back
          </button>
          <span style={{ color: 'var(--pk-ink-2)', fontSize: 13 }}>·</span>
          <span style={{ color: 'var(--pk-ink-3)', fontSize: 13 }}>Order #{order.id.slice(-8).toUpperCase()}</span>
        </div>
        <OrderStatus order={order} />
      </div>
    </div>
  )
}
