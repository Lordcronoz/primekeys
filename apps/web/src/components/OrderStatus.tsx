'use client'

import { CheckCircle2, Clock, AlertCircle, Loader2, XCircle, HelpCircle } from 'lucide-react'
import { PRODUCTS, formatPrice } from '@primekeys/shared'

export interface TrackedOrder {
  id: string
  product: string
  duration?: number
  total?: number
  currency?: string
  paymentMethod?: string
  status: string
  createdAt?: string | null
  utrSubmittedAt?: string | null
  activatedAt?: string | null
}

/** Firestore Timestamp, ISO string, epoch ms, or {seconds} to a Date. */
export function toDate(value: unknown): Date | null {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value === 'object') {
    const v = value as { toDate?: () => Date; seconds?: number; _seconds?: number }
    if (typeof v.toDate === 'function') {
      const d = v.toDate()
      return Number.isNaN(d.getTime()) ? null : d
    }
    const seconds = v.seconds ?? v._seconds
    if (typeof seconds === 'number') return new Date(seconds * 1000)
    return null
  }
  const d = new Date(value as string | number)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatOrderDate(value: unknown): string | null {
  const d = toDate(value)
  if (!d) return null
  return d.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  })
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType; desc: string }> = {
  pending: {
    label: 'Awaiting payment', color: 'var(--pk-gold-dark)', icon: Clock,
    desc: 'Your order is placed. We are waiting for payment confirmation.',
  },
  utr_submitted: {
    label: 'Verifying payment', color: 'var(--pk-gold-dark)', icon: Loader2,
    desc: 'We received your payment reference and are verifying it. This is done by hand, so it can take a little while during support hours.',
  },
  activated: {
    label: 'Delivered', color: 'var(--pk-green)', icon: CheckCircle2,
    desc: 'Your subscription is active. Login details were sent to your WhatsApp.',
  },
  rejected: {
    label: 'Payment not verified', color: 'var(--pk-red)', icon: XCircle,
    desc: 'We could not verify this payment. Message us on WhatsApp with your order ID and we will sort it out.',
  },
  cancelled: {
    label: 'Order cancelled', color: 'var(--pk-red)', icon: XCircle,
    desc: 'This order was cancelled. If you paid for it, message us on WhatsApp with your order ID.',
  },
  refunded: {
    label: 'Refunded', color: 'var(--pk-ink-2)', icon: AlertCircle,
    desc: 'This order was refunded. Message us on WhatsApp if you need anything else.',
  },
}

const UNKNOWN_STATUS = {
  label: 'Status unavailable', color: 'var(--pk-ink-2)', icon: HelpCircle,
  desc: 'We cannot show a clear status for this order right now. Message us on WhatsApp with your order ID and we will check.',
}

export default function OrderStatus({ order }: { order: TrackedOrder }) {
  const product = PRODUCTS.find(p => p.id === order.product)
  const status = STATUS_CONFIG[order.status] || UNKNOWN_STATUS
  const StatusIcon = status.icon
  const known = order.status in STATUS_CONFIG
  const stopped = ['rejected', 'cancelled', 'refunded'].includes(order.status)

  const steps = [
    { label: 'Order placed', state: 'done' as const },
    {
      label: order.status === 'utr_submitted' ? 'Verifying payment' : 'Payment verified',
      state: order.status === 'activated' ? 'done' as const
        : order.status === 'utr_submitted' ? 'current' as const
        : 'upcoming' as const,
    },
    {
      label: 'Credentials sent',
      state: order.status === 'activated' ? 'done' as const : 'upcoming' as const,
    },
  ]

  const paymentLabel = order.paymentMethod === 'paypal' ? 'PayPal'
    : order.paymentMethod === 'wise' ? 'Wise'
    : order.paymentMethod === 'upi' ? 'UPI'
    : order.currency === 'INR' ? 'UPI' : 'Wise'

  const rows: { label: string; value: string }[] = [
    { label: 'Service', value: product?.name || order.product },
  ]
  if (order.duration) {
    rows.push({ label: 'Duration', value: `${order.duration} month${order.duration > 1 ? 's' : ''}` })
  }
  if (typeof order.total === 'number' && order.currency) {
    rows.push({ label: 'Total', value: formatPrice(order.total, order.currency) })
  }
  rows.push({ label: 'Payment', value: paymentLabel })
  const created = formatOrderDate(order.createdAt)
  if (created) rows.push({ label: 'Ordered', value: created })
  const submitted = formatOrderDate(order.utrSubmittedAt)
  if (submitted) rows.push({ label: 'Payment submitted', value: submitted })
  const activated = formatOrderDate(order.activatedAt)
  if (activated) rows.push({ label: 'Delivered', value: activated })

  return (
    <div>
      <div style={{ padding: '8px 0 36px', textAlign: 'center' }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px',
        }}>
          <StatusIcon size={24} style={{ color: status.color }} aria-hidden />
        </div>
        <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.025em', margin: '0 0 8px' }}>
          {status.label}
        </h2>
        <p style={{ fontSize: 15, color: 'var(--pk-ink-2)', lineHeight: 1.65, margin: 0 }}>{status.desc}</p>
        <p style={{ fontSize: 13, color: 'var(--pk-ink-3)', marginTop: 12 }}>
          Order #{order.id.slice(-8).toUpperCase()}
        </p>
      </div>

      {known && !stopped && (
        <ol aria-label="Order progress" style={{ listStyle: 'none', margin: 0, borderTop: '1px solid var(--pk-line)', padding: '28px 0 8px' }}>
          {steps.map((step, i) => (
            <li key={step.label} aria-current={step.state === 'current' ? 'step' : undefined}
              style={{ display: 'flex', alignItems: 'flex-start', gap: 14, paddingBottom: i < steps.length - 1 ? 0 : 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: step.state === 'done' ? 'var(--pk-green-bg)' : 'var(--pk-card)',
                  border: `1.5px solid ${step.state === 'done' ? 'var(--pk-green)' : step.state === 'current' ? 'var(--pk-gold-dark)' : 'var(--pk-line-strong)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  {step.state === 'done'
                    ? <CheckCircle2 size={16} style={{ color: 'var(--pk-green)' }} aria-hidden />
                    : step.state === 'current'
                      ? <Loader2 size={15} style={{ color: 'var(--pk-gold-dark)' }} aria-hidden />
                      : <Clock size={14} style={{ color: 'var(--pk-ink-3)' }} aria-hidden />}
                </div>
                {i < steps.length - 1 && (
                  <div aria-hidden style={{ width: 1.5, height: 24, background: step.state === 'done' ? 'var(--pk-green)' : 'var(--pk-line)', marginTop: 4, marginBottom: 4 }} />
                )}
              </div>
              <p style={{
                fontSize: 14, margin: '8px 0 0',
                fontWeight: step.state === 'upcoming' ? 500 : 600,
                color: step.state === 'upcoming' ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
              }}>
                {step.label}
              </p>
            </li>
          ))}
        </ol>
      )}

      <div style={{ borderTop: '1px solid var(--pk-line)', padding: '28px 0 8px', marginTop: 20 }}>
        <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 12px' }}>
          Order details
        </h3>
        {rows.map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '12px 0', borderBottom: '1px solid var(--pk-line)' }}>
            <span style={{ fontSize: 13, color: 'var(--pk-ink-2)' }}>{label}</span>
            <span style={{ fontSize: 13, color: 'var(--pk-ink)', fontWeight: 600, textAlign: 'right' }}>{value}</span>
          </div>
        ))}
      </div>

      {order.status !== 'activated' && (
        <div style={{ textAlign: 'center', padding: '24px 0 0' }}>
          <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', margin: '0 0 16px' }}>
            Need help? Message us on WhatsApp, 10 AM to 10 PM IST.
          </p>
          <a
            href="https://wa.me/918111956481"
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '12px 24px',
              borderRadius: 980, background: 'var(--pk-ink)', color: 'var(--pk-on-primary)',
              fontWeight: 700, fontSize: 14, textDecoration: 'none',
            }}
          >
            Contact support
          </a>
        </div>
      )}
    </div>
  )
}
