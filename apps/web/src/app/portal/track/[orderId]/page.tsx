'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { CheckCircle2, Clock, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { db } from '@/lib/firebase'
import { doc, getDoc } from 'firebase/firestore'
import { PRODUCTS } from '@primekeys/shared'
import { formatPrice } from '@primekeys/shared'

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType; desc: string }> = {
  pending:       { label: 'Awaiting Payment',  color: 'var(--pk-gold-dark)', icon: Clock,       desc: 'Your order is waiting for payment confirmation.' },
  utr_submitted: { label: 'Verifying Payment', color: 'var(--pk-blue)', icon: Loader2,     desc: 'We received your UTR and are manually verifying it.' },
  activated:     { label: 'Delivered',          color: 'var(--pk-green)', icon: CheckCircle2, desc: 'Your credentials are on the way to your WhatsApp.' },
}

function OrderCard({ order }: { order: any }) {
  const router = useRouter()
  const p = PRODUCTS.find(pr => pr.id === order.product)
  const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
  const StatusIcon = status.icon

  const steps = [
    { key: 'pending',        label: 'Order Placed',  done: true },
    { key: 'utr_submitted',  label: 'Payment Verified', done: order.status !== 'pending' },
    { key: 'activated',      label: 'Credentials Sent', done: order.status === 'activated' },
  ]

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
        <button type="button" onClick={() => router.push('/store')} style={{ minHeight: 44, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pk-ink-2)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontFamily: 'inherit', padding: 0 }}>
          <ArrowLeft size={14} /> Back
        </button>
        <span style={{ color: 'var(--pk-ink-2)', fontSize: 13 }}>·</span>
        <span style={{ color: 'var(--pk-ink-3)', fontSize: 13 }}>Order #{order.id?.slice(-8).toUpperCase()}</span>
      </div>

      {/* Status hero */}
      <div
       
       
        style={{
          padding: '8px 0 36px',
          textAlign: 'center',
        }}
      >
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'var(--pk-paper-2)',
          border: '1px solid var(--pk-line)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px',
        }}>
          <StatusIcon size={24} style={{ color: status.color }} />
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.025em', marginBottom: 8 }}>{status.label}</h1>
        <p style={{ fontSize: 15, color: 'var(--pk-ink-2)', lineHeight: 1.65 }}>{status.desc}</p>
      </div>

      {/* Progress steps */}
      <div style={{ borderTop: '1px solid var(--pk-line)', padding: '28px 0 8px' }}>
        {steps.map((step, i) => {
          const cfg = STATUS_CONFIG[step.key]
          const StepIcon = cfg.icon
          return (
            <div key={step.key} style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: i < steps.length - 1 ? 16 : 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: step.done ? 'var(--pk-green-bg)' : 'var(--pk-card)',
                  border: `1.5px solid ${step.done ? 'var(--pk-green)' : 'var(--pk-line-strong)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {step.done ? (
                    <CheckCircle2 size={16} style={{ color: 'var(--pk-green)' }} />
                  ) : (
                    <StepIcon size={14} style={{ color: 'var(--pk-ink-3)' }} />
                  )}
                </div>
                {i < steps.length - 1 && (
                  <div style={{ width: 1.5, height: 24, background: step.done ? 'var(--pk-green)' : 'var(--pk-line)', marginTop: 4 }} />
                )}
              </div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, color: step.done ? 'var(--pk-ink)' : 'var(--pk-ink-3)' }}>{step.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Order details */}
      <div style={{ borderTop: '1px solid var(--pk-line)', padding: '28px 0 8px', marginTop: 20 }}>
        <h2 style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 12 }}>Order details</h2>
        {[
          { label: 'Service', value: p?.name || order.product },
          { label: 'Duration', value: `${order.duration} month${order.duration > 1 ? 's' : ''}` },
          { label: 'Total Paid', value: formatPrice(order.total, order.currency) },
          { label: 'Payment', value: order.paymentMethod === 'paypal' ? 'PayPal' : order.currency === 'INR' ? 'UPI' : 'Wise' },
          { label: 'UTR', value: order.utrNumber || ', ' },
          { label: 'Date', value: order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ', ' },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--pk-line)' }}>
            <span style={{ fontSize: 13, color: 'var(--pk-ink-2)' }}>{label}</span>
            <span style={{ fontSize: 13, color: 'var(--pk-ink)', fontWeight: 600 }}>{value}</span>
          </div>
        ))}
      </div>

      {/* Help */}
      {order.status !== 'activated' && (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', marginBottom: 16 }}>Need help? Message us on WhatsApp (10 AM–10 PM IST).</p>
          <a
            href="https://wa.me/918111956481"
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              minHeight: 48, padding: '12px 24px', borderRadius: 980,
              background: 'var(--pk-ink)', color: 'var(--pk-on-primary)',
              fontWeight: 700, fontSize: 14, textDecoration: 'none',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Contact support
          </a>
        </div>
      )}
    </div>
  )
}

export default function TrackOrderPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.orderId as string
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!orderId) return
    const fetchOrder = async () => {
      try {
        const docRef = doc(db, 'orders', orderId)
        const docSnap = await getDoc(docRef)
        if (docSnap.exists()) {
          setOrder({ id: docSnap.id, ...docSnap.data() })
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
        <div style={{ display: 'flex', gap: 12 }}>
          <button type="button" onClick={() => router.push('/store')} style={{ minHeight: 48, padding: '12px 22px', borderRadius: 980, background: 'var(--pk-card)', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', cursor: 'pointer', fontSize: 14, fontWeight: 600, fontFamily: 'inherit' }}>Back to store</button>
          <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '12px 22px', borderRadius: 980, background: 'var(--pk-ink)', color: 'var(--pk-on-primary)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>WhatsApp support</a>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pk-paper)' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '64px 22px 96px' }}>
        <OrderCard order={order} />
      </div>
    </div>
  )
}
