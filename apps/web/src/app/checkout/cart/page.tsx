'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { calcPrice, formatPrice, CURRENCIES, DURATIONS, UPI_ID, WISE_LINK } from '@primekeys/shared'
import { useCurrency } from '@/context/CurrencyContext'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { useCatalogue, type CatalogueProduct } from '@/hooks/useCatalogue'
import { createOrderClient, notifyOrderAsync } from '@/lib/orderClient'
import { PayPalScriptProvider, PayPalButtons, usePayPalScriptReducer } from '@paypal/react-paypal-js'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { PhoneInput } from '@/components/ui/PhoneInput'

const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || ''

/** Fire-and-forget: send combined customer + admin email after all cart orders are placed */
function notifyCartAsync({
  name, email, phone, currency, paymentMethod, orders: placedOrders, cartItems,
}: {
  name: string; email: string; phone: string; currency: string; paymentMethod: string
  orders: { id: string; product: string }[]
  cartItems: { product: { id: string; name: string; effectiveINR: number; customPrices?: Record<string, number> }; months: number }[]
}) {
  const items = placedOrders.map(o => {
    const ci = cartItems.find(c => c.product.name === o.product)
    return {
      orderId:  o.id,
      product:  o.product,
      duration: ci?.months || 1,
      total:    ci ? itemTotal(ci.product.effectiveINR, ci.product.customPrices, ci.months, currency) : 0,
    }
  })
  fetch('/api/cart-notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, phone, currency, paymentMethod, items }),
  }).catch(err => console.warn('[cart-notify] non-critical fail:', err))
}

// ── PayPal button inner (handles loading / error states) ───
function PayPalInner({ total, currency, description, onSuccess, onError }: {
  total: number; currency: string; description: string
  onSuccess: (id: string) => void; onError: () => void
}) {
  const [{ isResolved, isRejected }] = usePayPalScriptReducer()
  if (isRejected) return (
    <div role="alert" style={{ padding: '12px 16px', borderRadius: 12, background: 'var(--pk-red-bg)', border: '1px solid var(--pk-red-line)', fontSize: 14, lineHeight: 1.5, color: 'var(--pk-red)' }}>
      PayPal failed to load. Please refresh or use Wise below.
    </div>
  )
  if (!isResolved) return (
    <div style={{ minHeight: 48, borderRadius: 12, background: 'var(--pk-paper-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pk-ink-2)', fontSize: 14, gap: 8 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round"/></svg>
      Loading PayPal…
    </div>
  )
  return (
    <PayPalButtons
      style={{ layout: 'vertical', color: 'gold', shape: 'rect', label: 'pay', height: 48 }}
      createOrder={(_d, a) => a.order.create({
        intent: 'CAPTURE',
        purchase_units: [{ amount: { currency_code: currency, value: total.toFixed(2) }, description }],
      })}
      onApprove={async (d, a) => {
        try { const o = await a.order!.capture(); onSuccess(o.id ?? d.orderID) }
        catch (e) { console.error('[PayPal]', e); onError() }
      }}
      onError={e => { console.error('[PayPal]', e); onError() }}
    />
  )
}

// ── helpers ────────────────────────────────────────────────
function roundPrice(n: number, currency: string) {
  return currency === 'INR' ? Math.round(n) : parseFloat(n.toFixed(2))
}

function itemTotal(
  effectiveINR: number,
  customPrices: Record<string, number> | undefined,
  months: number,
  currencyCode: string,
): number {
  const customMonthly = customPrices?.[currencyCode]
  if (customMonthly !== undefined) {
    const dur = DURATIONS.find(d => d.months === months) || DURATIONS[0]
    return parseFloat((customMonthly * (dur.mult / months) * months).toFixed(2))
  }
  return calcPrice(effectiveINR, months, currencyCode).total
}


// ── sub-components ─────────────────────────────────────────

// ─── Shared shells (minimal-premium tokens, see DESIGN.md) ────────────────────
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: 'var(--pk-card)',
      border: '1px solid var(--pk-line)',
      borderRadius: 20,
      overflow: 'hidden',
      ...style,
    }}>
      {children}
    </div>
  )
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: '24px 28px' }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--pk-ink-3)', margin: '0 0 16px' }}>{label}</h3>
      {children}
    </div>
  )
}

function Divider() {
  return <div style={{ height: 1, background: 'var(--pk-line)', margin: '0 28px' }} />
}

function Steps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Checkout progress" style={{ display: 'flex', gap: 28, listStyle: 'none', margin: '0 0 36px', padding: 0, flexWrap: 'wrap' }}>
      {(['Details', 'Payment', 'Done'] as const).map((label, i) => {
        const n = i + 1
        const active = step === n
        return (
          <li key={label} aria-current={active ? 'step' : undefined} style={{
            fontSize: 14, fontWeight: active ? 700 : 500,
            color: active ? 'var(--pk-ink)' : 'var(--pk-ink-2)',
            borderBottom: active ? '2px solid var(--pk-gold-dark)' : '2px solid transparent',
            paddingBottom: 6,
          }}>
            {n}. {label}
          </li>
        )
      })}
    </ol>
  )
}

function Spin() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round" /></svg>
  )
}

const labelStyle: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)', display: 'block', marginBottom: 8 }
const fieldStyle: React.CSSProperties = {
  background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 12,
  color: 'var(--pk-ink)', fontSize: 15, height: 48, padding: '0 16px',
}
const fieldFocus = (e: React.FocusEvent<HTMLInputElement>) => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')
const fieldBlur = (e: React.FocusEvent<HTMLInputElement>) => (e.currentTarget.style.borderColor = 'var(--pk-line)')

const primaryBtnStyle: React.CSSProperties = {
  minHeight: 52, padding: '0 32px',
  background: 'var(--pk-ink)', color: 'var(--pk-on-primary)',
  border: '1px solid var(--pk-ink)', borderRadius: 980,
  fontSize: 16, fontWeight: 600, fontFamily: 'inherit',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  transition: 'background 0.15s', flexShrink: 0,
}
const ghostBtnStyle: React.CSSProperties = {
  minHeight: 52, padding: '0 28px',
  background: 'transparent', color: 'var(--pk-ink)',
  border: '1px solid var(--pk-line-strong)', borderRadius: 980,
  fontSize: 15, fontWeight: 600, fontFamily: 'inherit',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  transition: 'border-color 0.15s, background 0.15s',
}

// Focus/placeholder polish for checkout inputs.
const checkoutCss = `
  .pk-checkout :focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
  .pk-checkout input::placeholder { color: var(--pk-ink-3); opacity: 1; }
  .pk-checkout input:focus { box-shadow: none !important; }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
`


// ── main ───────────────────────────────────────────────────
function CartCheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currencyCode } = useCurrency()
  const { user } = useAuth()
  const { clearCart } = useCart()
  const catalogue = useCatalogue()

  // Rebuild cart items from URL params (set by CartDrawer checkout link)
  const count = parseInt(searchParams.get('count') || '0')
  type CartEntry = { product: CatalogueProduct; months: number }
  const cartItems: CartEntry[] = []
  for (let i = 0; i < count; i++) {
    const productId = searchParams.get(`p${i}`)
    const months    = parseInt(searchParams.get(`m${i}`) || '1')
    const product   = catalogue.find(p => p.id === productId)
    if (product) cartItems.push({ product, months })
  }

  const [step, setStep]        = useState<1|2|3>(1)
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' })
  const [orders, setOrders]    = useState<{ id: string; product: string }[]>([])
  const [loading, setLoading]  = useState(false)
  const [error, setError]      = useState('')
  const [utr, setUtr]          = useState('')
  const [failedItems, setFailedItems] = useState<string[]>([])

  useEffect(() => {
    if (user) {
      setFormData(p => ({
        ...p,
        email: user.email || '',
        name:  user.displayName || '',
      }))
    }
  }, [user])

  // ── loading skeleton while catalogue loads ─────────────
  if (catalogue.length === 0) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--pk-paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT }}>
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
        <div role="status" aria-label="Loading" style={{ width: 32, height: 32, border: '2px solid var(--pk-line)', borderTopColor: 'var(--pk-ink)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    )
  }

  if (count === 0 || cartItems.length === 0) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--pk-paper)', color: 'var(--pk-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8, padding: '72px 24px', fontFamily: FONT }}>
        <p style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>Your bag is empty</p>
        <Link href="/store" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, fontSize: 15, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Back to store</Link>
      </div>
    )
  }

  const grandTotal = cartItems.reduce(
    (acc, item) => acc + itemTotal(item.product.effectiveINR, item.product.customPrices, item.months, currencyCode),
    0,
  )

  // ── Step 1, Place all orders ──────────────────────────
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      setError('Please fill in all contact details.'); return
    }
    setLoading(true); setError('')
    try {
      const placed: { id: string; product: string }[] = []
      const failed: string[] = []
      for (const item of cartItems) {
        const total   = itemTotal(item.product.effectiveINR, item.product.customPrices, item.months, currencyCode)
        const rounded = roundPrice(total, currencyCode)
        const payload = {
          name:     formData.name.trim(),
          email:    formData.email.trim(),
          phone:    formData.phone.trim(),
          product:  item.product.id,
          duration: item.months,
          total:    rounded,
          currency: currencyCode,
        }
        try {
          // Write directly to Firestore via client SDK (no Admin SDK needed)
          const orderId = await createOrderClient(payload)
          placed.push({ id: orderId, product: item.product.name })
          // Fire-and-forget emails
          notifyOrderAsync(orderId, payload)
        } catch (itemErr: any) {
          console.error('Item order failed:', item.product.id, itemErr)
          failed.push(item.product.name)
        }
      }
      if (placed.length > 0) {
        setOrders(placed)
        if (failed.length > 0) {
          setError(`${failed.join(', ')} could not be processed, please contact us on WhatsApp.`)
        }
        setStep(2)
      } else {
        setError('Could not save your order. Please try again or contact us.')
        setFailedItems(cartItems.map(i => i.product.name))
      }
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Something went wrong. Please try again.')
      setFailedItems(cartItems.map(i => i.product.name))
    } finally {
      setLoading(false)
    }
  }

  // ── Step 2, Payment confirmation ─────────────────────
  const handlePaymentDone = (e: React.FormEvent) => {
    e.preventDefault()
    if (currencyCode === 'INR' && utr.replace(/\D/g, '').length < 6) {
      setError('Please enter a valid UTR / reference number.'); return
    }
    setError('')
    // Send thank-you email to customer + admin alert
    notifyCartAsync({
      name: formData.name, email: formData.email, phone: formData.phone,
      currency: currencyCode, paymentMethod: currencyCode === 'INR' ? 'upi' : 'wise',
      orders, cartItems,
    })
    clearCart()
    setStep(3)
  }

  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR

  return (
    <div className="pk-checkout" style={{ minHeight: '100vh', background: 'var(--pk-paper)', color: 'var(--pk-ink)', paddingTop: 52, fontFamily: FONT }}>
      <style>{checkoutCss}</style>

      <div style={{ maxWidth: 560, margin: '0 auto', padding: '56px 24px 96px' }}>

        <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--pk-ink-2)', fontSize: 14, fontWeight: 500, textDecoration: 'none', minHeight: 44, marginBottom: 16 }}>
          <ArrowLeft size={15} /> Back to store
        </Link>

        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', margin: '0 0 24px' }}>Checkout</h1>

        <Steps step={step} />

        {/* Error + WhatsApp fallback */}
        {error && (
          <div style={{ marginBottom: 24 }}>
            <div role="alert" style={{ padding: '12px 16px', background: 'var(--pk-red-bg)', border: '1px solid var(--pk-red-line)', borderRadius: 12, fontSize: 14, lineHeight: 1.5, color: 'var(--pk-red)', marginBottom: failedItems.length > 0 ? 12 : 0 }}>
              {error}
            </div>
            {failedItems.length > 0 && (
              <a
                href={`https://wa.me/918111956481?text=${encodeURIComponent(
                  `Hi! I'd like to order:\n${cartItems.map(i => `• ${i.product.name} (${i.months} month${i.months > 1 ? 's' : ''})`).join('\n')}\n\nTotal: ${formatPrice(grandTotal, currencyCode)}\nCurrency: ${currencyCode}\nName: ${formData.name}`
                )}`}
                target="_blank" rel="noreferrer"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  minHeight: 52, padding: '0 24px', borderRadius: 980,
                  background: 'var(--pk-card)',
                  border: '1px solid var(--pk-line-strong)',
                  color: 'var(--pk-ink)', fontWeight: 600, fontSize: 15, textDecoration: 'none',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12 0C5.373 0 0 5.373 0 12c0 2.134.558 4.133 1.532 5.864L.057 23.57a.5.5 0 0 0 .614.612l5.807-1.461A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z"/>
                </svg>
                Complete order on WhatsApp
              </a>
            )}
          </div>
        )}

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <form onSubmit={handlePlaceOrder} style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <Card>
              <Section label="Order summary">
                <div>
                  {cartItems.map((item, idx) => {
                    const t = itemTotal(item.product.effectiveINR, item.product.customPrices, item.months, currencyCode)
                    return (
                      <div key={item.product.id} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20,
                        padding: '14px 0',
                        borderBottom: idx < cartItems.length - 1 ? '1px solid var(--pk-line)' : 'none',
                      }}>
                        <div>
                          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--pk-ink)', margin: 0 }}>{item.product.name}</p>
                          <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '2px 0 0' }}>{item.months} month{item.months > 1 ? 's' : ''}</p>
                        </div>
                        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--pk-ink)', margin: 0 }}>
                          {formatPrice(t, currencyCode)}
                        </p>
                      </div>
                    )
                  })}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 16, borderTop: '1px solid var(--pk-line)' }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--pk-ink)' }}>Total</span>
                    <span style={{ fontSize: 24, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.03em' }}>
                      {formatPrice(grandTotal, currencyCode)}
                    </span>
                  </div>
                </div>
              </Section>

              <Divider />

              <Section label="Contact details">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label htmlFor="cart-name" style={labelStyle}>Full name</label>
                    <Input
                      id="cart-name"
                      placeholder="Full name"
                      autoComplete="name"
                      value={formData.name}
                      onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                      required
                      style={fieldStyle}
                      onFocus={fieldFocus}
                      onBlur={fieldBlur}
                    />
                  </div>
                  <div>
                    <span id="cart-phone-label" style={labelStyle}>WhatsApp number</span>
                    <div className="pk-phone" role="group" aria-labelledby="cart-phone-label">
                      <PhoneInput
                        value={formData.phone}
                        onChange={phone => setFormData(p => ({ ...p, phone }))}
                        placeholder="WhatsApp number"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cart-email" style={labelStyle}>Email</label>
                    <Input
                      id="cart-email"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={formData.email}
                      onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                      required
                      style={fieldStyle}
                      onFocus={fieldFocus}
                      onBlur={fieldBlur}
                    />
                  </div>
                </div>
              </Section>
            </Card>

            {/* Total + CTA */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '0 0 2px' }}>Total today</p>
                  <p style={{ fontSize: 28, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.03em', margin: 0 }}>
                    {formatPrice(grandTotal, currencyCode)}
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '4px 0 0' }}>
                    {cartItems.length} subscription{cartItems.length > 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...primaryBtnStyle,
                    background: loading ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? <Spin /> : <>Place order <ArrowRight size={16} /></>}
                </button>
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--pk-ink-2)', margin: '20px 0 0' }}>
                Delivery usually within 5 minutes of payment (up to 24 hours). Support 10 AM–10 PM IST.
              </p>
            </div>
          </form>
        )}

        {/* ── STEP 2, Payment ── */}
        {step === 2 && (
          <form onSubmit={handlePaymentDone} style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <Card>
              <Section label="Complete payment">
                <div style={{ marginBottom: 28 }}>
                  <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '0 0 4px' }}>Amount to pay</p>
                  <p style={{ fontSize: 32, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.03em', margin: 0 }}>
                    {formatPrice(grandTotal, currencyCode)}
                  </p>
                </div>

                {currencyCode === 'INR' ? (
                  /* ── UPI ── */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div style={{ padding: '16px 0', borderTop: '1px solid var(--pk-line)', borderBottom: '1px solid var(--pk-line)' }}>
                      <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '0 0 4px' }}>UPI ID</p>
                      <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '0.01em', margin: 0, wordBreak: 'break-all' }}>{UPI_ID}</p>
                      <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '6px 0 0' }}>Send the exact amount and note your order name.</p>
                    </div>
                    <div>
                      <label htmlFor="cart-utr" style={labelStyle}>UTR / reference number</label>
                      <Input
                        id="cart-utr"
                        placeholder="12-digit UTR number"
                        inputMode="numeric"
                        value={utr}
                        onChange={e => setUtr(e.target.value.replace(/\D/g, '').slice(0, 20))}
                        style={fieldStyle}
                        onFocus={fieldFocus}
                        onBlur={fieldBlur}
                      />
                      <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '8px 0 0' }}>Enter this after paying so we can verify your payment.</p>
                    </div>
                  </div>
                ) : (
                  /* ── PayPal + Wise for international ── */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                    {/* PayPal */}
                    {PAYPAL_CLIENT_ID ? (
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--pk-ink-3)', margin: '0 0 14px' }}>Pay with PayPal</p>
                        <PayPalScriptProvider options={{ clientId: PAYPAL_CLIENT_ID, currency: currencyCode, intent: 'capture' }}>
                          <PayPalInner
                            total={parseFloat(grandTotal.toFixed(2))}
                            currency={currencyCode}
                            description={`PRIMEKEYS, ${cartItems.length} subscription${cartItems.length > 1 ? 's' : ''}`}
                            onSuccess={async (paypalOrderId) => {
                              // Server verifies the PayPal capture and marks
                              // the pending orders paid. The client must not
                              // write order status directly.
                              try {
                                const res = await fetch('/api/paypal-confirm', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    paypalOrderId,
                                    orderIds: orders.map(o => o.id).filter(Boolean),
                                    name: formData.name.trim(),
                                    email: formData.email.trim(),
                                    phone: formData.phone.trim(),
                                    total: parseFloat(grandTotal.toFixed(2)),
                                    currency: currencyCode,
                                  }),
                                })
                                if (!res.ok) throw new Error(`paypal-confirm failed: ${res.status}`)
                              } catch (confirmErr) {
                                console.error('[PayPal confirm]', confirmErr)
                                setError(`Payment received, but we could not confirm your order automatically. Please do not pay again. Contact us on WhatsApp with your PayPal ID ${paypalOrderId} and we will sort it out.`)
                                return
                              }
                              // Send thank-you email to customer + admin alert
                              notifyCartAsync({
                                name: formData.name, email: formData.email, phone: formData.phone,
                                currency: currencyCode, paymentMethod: 'paypal',
                                orders, cartItems,
                              })
                              clearCart()
                              setStep(3)
                            }}
                            onError={() => setError('PayPal payment failed or was cancelled. Please try again or use Wise below.')}
                          />
                        </PayPalScriptProvider>
                      </div>
                    ) : null}

                    {/* Wise fallback */}
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--pk-ink-3)', margin: '0 0 14px' }}>
                        {PAYPAL_CLIENT_ID ? 'Or send via Wise' : 'Send via Wise / bank transfer'}
                      </p>
                      <a
                        href={WISE_LINK}
                        target="_blank" rel="noreferrer"
                        style={{ ...ghostBtnStyle, display: 'flex', textDecoration: 'none' }}
                      >
                        Open Wise ↗
                      </a>
                    </div>
                  </div>
                )}
              </Section>
            </Card>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button
                type="button"
                onClick={() => { setError(''); setStep(1) }}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                  color: 'var(--pk-ink-2)', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 500,
                  minHeight: 44, padding: '0 4px',
                }}
              >
                <ArrowLeft size={15} /> Back
              </button>
              <div style={{ flex: 1 }} />
              <button
                type="submit"
                style={{ ...primaryBtnStyle, cursor: 'pointer' }}
              >
                {currencyCode === 'INR' ? <>Verify and confirm <ArrowRight size={16} /></> : <>I've paid <ArrowRight size={16} /></>}
              </button>
            </div>

            <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', margin: 0 }}>
              Questions?{' '}
              <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
                Chat on WhatsApp
              </a>
            </p>
          </form>
        )}

        {/* ── STEP 3, Success ── */}
        {step === 3 && (
          <div style={{ paddingTop: 24 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'var(--pk-green-bg)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 24,
            }}>
              <CheckCircle2 size={32} color="var(--pk-green)" />
            </div>

            <h2 style={{ fontSize: 28, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.025em', margin: '0 0 10px' }}>
              All orders placed
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--pk-ink-2)', margin: 0, maxWidth: 440 }}>
              Credentials for {orders.length} subscription{orders.length > 1 ? 's' : ''} will arrive on your WhatsApp, usually within 5 minutes.
            </p>

            {/* Order IDs */}
            {orders.length > 0 && (
              <div style={{ marginTop: 36, borderTop: '1px solid var(--pk-line)' }}>
                {orders.map(o => (
                  <div key={o.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20,
                    padding: '16px 0', fontSize: 15,
                    borderBottom: '1px solid var(--pk-line)',
                  }}>
                    <span style={{ color: 'var(--pk-ink-2)' }}>{o.product}</span>
                    <span style={{ color: 'var(--pk-ink)', fontFamily: 'monospace', fontSize: 13, fontWeight: 600 }}>
                      #{o.id?.slice(-8)?.toUpperCase() || 'CONFIRMED'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 36 }}>
              <button
                onClick={() => router.push('/store')}
                style={{ ...primaryBtnStyle, cursor: 'pointer' }}
              >
                Shop more
              </button>
              <button
                onClick={() => router.push('/portal')}
                style={{ ...ghostBtnStyle, cursor: 'pointer' }}
              >
                My account
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function CartCheckoutPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: 'var(--pk-paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div role="status" aria-label="Loading" style={{ width: 32, height: 32, border: '2px solid var(--pk-line)', borderTopColor: 'var(--pk-ink)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <CartCheckoutContent />
    </Suspense>
  )
}
