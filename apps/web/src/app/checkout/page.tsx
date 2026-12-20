'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PRODUCTS, calcPrice, formatPrice, UPI_ID, WISE_LINK } from '@primekeys/shared'
import { useCurrency } from '@/context/CurrencyContext'
import { useAuth } from '@/context/AuthContext'
import { useCatalogue } from '@/hooks/useCatalogue'
import { createOrderClient, notifyOrderAsync } from '@/lib/orderClient'
import { verifyUPI } from '@/lib/api'
import Link from 'next/link'

async function validatePromo(code: string) {
  const res = await fetch('/api/validate-promo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  return res.json() as Promise<{ valid: boolean; discount: number }>
}
import { CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { PhoneInput } from '@/components/ui/PhoneInput'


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


// ─── Main ─────────────────────────────────────────────────────────────────────
function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currencyCode } = useCurrency()
  const { user } = useAuth()

  const productId = searchParams.get('product')
  const months = parseInt(searchParams.get('months') || '3')
  const catalogue = useCatalogue()
  const product = catalogue.find(p => p.id === productId) || PRODUCTS.find(p => p.id === productId)

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' })
  const [promo, setPromo] = useState('')
  const [promoValid, setPromoValid] = useState(false)
  const [promoDiscount, setPromoDiscount] = useState(0)
  const [promoLoading, setPromoLoading] = useState(false)
  const [promoNote, setPromoNote] = useState('')
  const autoPromoTried = useRef(false)
  const [order, setOrder] = useState<any>(null)
  const [utr, setUtr] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // A referral link (?ref=CODE) is captured into localStorage on
  // landing; prefill it here and validate once, automatically.
  useEffect(() => {
    if (autoPromoTried.current) return
    autoPromoTried.current = true
    let code = ''
    try {
      code = (searchParams.get('ref') || localStorage.getItem('pk-ref-code') || '')
        .trim().toUpperCase()
    } catch {}
    if (!code || !/^[A-Z0-9_-]{3,20}$/.test(code)) return
    setPromo(code)
    setPromoLoading(true)
    validatePromo(code)
      .then(result => {
        if (result.valid) {
          setPromoValid(true)
          setPromoDiscount(result.discount)
          setPromoNote('Referral code applied from your invite link.')
        } else {
          try { localStorage.removeItem('pk-ref-code') } catch {}
          setPromoNote('That referral code could not be applied. You can remove it or try another.')
        }
      })
      .catch(() => setPromoNote('We could not check that referral code. Tap Apply to try again.'))
      .finally(() => setPromoLoading(false))
  }, [searchParams])

  useEffect(() => {
    if (!product) router.push('/store')
    if (user && !formData.email) setFormData(p => ({ ...p, email: user.email || '', name: user.displayName || '' }))
  }, [product, router, user, formData.email])

  if (!product) return null

  const pricing = calcPrice((product as any).effectiveINR || product.baseINR, months, currencyCode)

  const handleSubmitDetails = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    try {
      const finalTotal = promoValid
        ? parseFloat((pricing.total * (1 - promoDiscount / 100)).toFixed(2))
        : pricing.total
      const payload = {
        name: formData.name, email: formData.email, phone: formData.phone,
        product: product.id, duration: months, total: finalTotal, currency: currencyCode,
        referralCode: promoValid ? promo : '',
      }
      // Write directly to Firestore via client SDK (no Admin SDK needed)
      const orderId = await createOrderClient(payload)
      notifyOrderAsync(orderId, payload)
      setOrder({ id: orderId, email: formData.email })
      setStep(2)
    } catch (err: any) { setError(err.message || 'Something went wrong.') }
    finally { setLoading(false) }
  }

  const handleApplyPromo = async () => {
    if (!promo.trim()) return
    setPromoLoading(true)
    try {
      const result = await validatePromo(promo.trim().toUpperCase())
      if (result.valid) {
        setPromoValid(true)
        setPromoDiscount(result.discount)
      } else {
        setPromoValid(false)
        setPromoDiscount(0)
        setError('That referral code is not valid. Check it and try again.')
        setTimeout(() => setError(''), 3000)
      }
    } catch { setError('Could not verify code, try again') }
    finally { setPromoLoading(false) }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (currencyCode !== 'INR') { setStep(3); return }
    if (!utr || utr.length < 12) { setError('Enter a valid 12-digit UTR number'); return }
    setLoading(true); setError('')
    try { await verifyUPI({ orderId: order.id, email: order.email, utrNumber: utr }); setStep(3) }
    catch (err: any) { setError(err.message || 'Verification failed.') }
    finally { setLoading(false) }
  }

  return (
    <div className="pk-checkout" style={{ minHeight: '100vh', background: 'var(--pk-paper)', color: 'var(--pk-ink)', paddingTop: 52, fontFamily: FONT }}>
      <style>{checkoutCss}</style>

      <div style={{ maxWidth: 560, margin: '0 auto', padding: '56px 24px 96px' }}>

        <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--pk-ink-2)', fontSize: 14, fontWeight: 500, textDecoration: 'none', minHeight: 44, marginBottom: 16 }}>
          <ArrowLeft size={15} /> Back to store
        </Link>

        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', margin: '0 0 24px' }}>Checkout</h1>

        <Steps step={step} />

        {error && (
          <div role="alert" style={{ marginBottom: 24, padding: '12px 16px', background: 'var(--pk-red-bg)', border: '1px solid var(--pk-red-line)', borderRadius: 12, fontSize: 14, lineHeight: 1.5, color: 'var(--pk-red)' }}>
            {error}
          </div>
        )}

        {/* ── STEP 1: DETAILS ─────────────────────────────── */}
        {step === 1 && (
          <form onSubmit={handleSubmitDetails} style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>

            <Card>
              <Section label="Subscription">
                <p style={{ fontSize: 17, fontWeight: 600, color: 'var(--pk-ink)', margin: 0 }}>{product.name}</p>
                <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', margin: '4px 0 0' }}>{months} month{months > 1 ? 's' : ''} plan</p>
              </Section>

              <Divider />

              <Section label="Contact details">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label htmlFor="co-name" style={labelStyle}>Full name</label>
                    <Input
                      id="co-name"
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
                    <span id="co-phone-label" style={labelStyle}>WhatsApp number</span>
                    <div className="pk-phone" role="group" aria-labelledby="co-phone-label">
                      <PhoneInput
                        value={formData.phone}
                        onChange={phone => setFormData(p => ({ ...p, phone }))}
                        placeholder="WhatsApp number"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="co-email" style={labelStyle}>Email</label>
                    <Input
                      id="co-email"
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

              <Divider />

              <Section label="Referral code">
                <label htmlFor="co-promo" style={labelStyle}>Code <span style={{ color: 'var(--pk-ink-2)', fontWeight: 500 }}>(optional)</span></label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Input
                    id="co-promo"
                    placeholder="Friend's referral code"
                    value={promo}
                    onChange={e => { setPromo(e.target.value.toUpperCase()); setPromoValid(false) }}
                    disabled={promoValid}
                    style={{ ...fieldStyle, flex: 1 }}
                    onFocus={fieldFocus}
                    onBlur={fieldBlur}
                  />
                  {promoValid ? (
                    <div style={{ minHeight: 48, padding: '0 18px', borderRadius: 980, background: 'var(--pk-green-bg)', color: 'var(--pk-green)', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                      {promoDiscount}% off applied
                    </div>
                  ) : (
                    <button type="button" onClick={handleApplyPromo} disabled={promoLoading || !promo.trim()} style={{
                      ...ghostBtnStyle, minHeight: 48, padding: '0 24px', fontSize: 14,
                      cursor: promoLoading || !promo.trim() ? 'not-allowed' : 'pointer',
                      opacity: promoLoading || !promo.trim() ? 0.55 : 1,
                    }}>
                      {promoLoading ? 'Checking…' : 'Apply'}
                    </button>
                  )}
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--pk-ink-2)', margin: '10px 0 0' }}>
                  {promoNote || (promoValid
                    ? '10% off this order, applied above.'
                    : 'A friend\'s referral code gives 10% off this order.')}
                </p>
              </Section>

              <Divider />

              {/* Order total */}
              <Section label="Order total">
                {(() => {
                  const finalTotal = promoValid ? Math.round(pricing.total * (1 - promoDiscount / 100)) : pricing.total
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 0', fontSize: 15 }}>
                      <span style={{ color: 'var(--pk-ink-2)' }}>{months}-month plan</span>
                      <span style={{ textAlign: 'right', color: promoValid ? 'var(--pk-ink-2)' : 'var(--pk-ink)', fontWeight: 600, textDecoration: promoValid ? 'line-through' : 'none' }}>{formatPrice(pricing.total, currencyCode)}</span>
                      {promoValid && <>
                        <span style={{ color: 'var(--pk-green)' }}>Referral discount</span>
                        <span style={{ textAlign: 'right', color: 'var(--pk-green)', fontWeight: 600 }}>−{promoDiscount}%</span>
                      </>}
                      <span style={{ color: 'var(--pk-ink-2)' }}>Delivery</span>
                      <span style={{ textAlign: 'right', color: 'var(--pk-green)', fontWeight: 600 }}>Free</span>
                      <span style={{ color: 'var(--pk-ink-2)' }}>Taxes</span>
                      <span style={{ textAlign: 'right', color: 'var(--pk-ink)', fontWeight: 600 }}>Included</span>
                      {promoValid && <>
                        <span style={{ color: 'var(--pk-ink)', fontWeight: 700, paddingTop: 12, borderTop: '1px solid var(--pk-line)' }}>Total</span>
                        <span style={{ textAlign: 'right', color: 'var(--pk-ink)', fontWeight: 700, paddingTop: 12, borderTop: '1px solid var(--pk-line)' }}>{formatPrice(finalTotal, currencyCode)}</span>
                      </>}
                    </div>
                  )
                })()}
              </Section>
            </Card>

            {/* Total + CTA */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '0 0 2px' }}>Total today</p>
                  <p style={{ fontSize: 28, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.03em', margin: 0 }}>
                    {formatPrice(promoValid ? Math.round(pricing.total * (1 - promoDiscount / 100)) : pricing.total, currencyCode)}
                  </p>
                </div>
                <button type="submit" disabled={loading} style={{
                  ...primaryBtnStyle,
                  background: loading ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}>
                  {loading ? <Spin /> : <>Place order <ArrowRight size={16} /></>}
                </button>
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--pk-ink-2)', margin: '20px 0 0' }}>
                Delivery usually within 5 minutes of payment (up to 24 hours). Support 10 AM–10 PM IST.
              </p>
            </div>
          </form>
        )}

        {/* ── STEP 2: PAYMENT ─────────────────────────────── */}
        {step === 2 && (
          <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <Card>
              <Section label={currencyCode === 'INR' ? 'UPI payment' : 'Wise transfer'}>
                {currencyCode === 'INR' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
                    <div style={{
                      background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', borderRadius: 16, padding: 16,
                      width: 168, height: 168, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', textAlign: 'center',
                    }}>
                      <div style={{ color: 'var(--pk-ink)', fontSize: 12, fontWeight: 700, lineHeight: 1.6 }}>
                        <p style={{ fontSize: 28, margin: 0 }}>QR</p>
                        <p style={{ fontSize: 12, margin: 0, wordBreak: 'break-all' }}>{UPI_ID}</p>
                      </div>
                    </div>
                    <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--pk-ink-2)', textAlign: 'center', margin: 0 }}>
                      Pay <strong style={{ color: 'var(--pk-ink)' }}>{formatPrice(promoValid ? Math.round(pricing.total * (1 - promoDiscount / 100)) : pricing.total, currencyCode)}</strong> to{' '}
                      <span style={{ color: 'var(--pk-gold-dark)', fontWeight: 600 }}>{UPI_ID}</span>
                    </p>
                    <div style={{ width: '100%' }}>
                      <label htmlFor="co-utr" style={labelStyle}>UTR / reference number</label>
                      <Input
                        id="co-utr"
                        placeholder="Enter 12-digit UTR / reference no."
                        inputMode="numeric"
                        value={utr}
                        onChange={e => setUtr(e.target.value.replace(/[^0-9]/g, ''))}
                        maxLength={12}
                        required
                        style={fieldStyle}
                        onFocus={fieldFocus}
                        onBlur={fieldBlur}
                      />
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center', textAlign: 'center' }}>
                    <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--pk-ink-2)', margin: 0 }}>
                      Send <strong style={{ color: 'var(--pk-ink)' }}>{formatPrice(promoValid ? Math.round(pricing.total * (1 - promoDiscount / 100)) : pricing.total, currencyCode)}</strong> via Wise. Once done, click the button below.
                    </p>
                    <a href={WISE_LINK} target="_blank" rel="noreferrer" style={{ ...ghostBtnStyle, textDecoration: 'none' }}>
                      Open Wise ↗
                    </a>
                  </div>
                )}
              </Section>
            </Card>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button type="button" onClick={() => setStep(1)} style={{
                background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                color: 'var(--pk-ink-2)', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 500,
                minHeight: 44, padding: '0 4px',
              }}>
                <ArrowLeft size={15} /> Back
              </button>
              <div style={{ flex: 1 }} />
              <button type="submit" disabled={loading} style={{
                ...primaryBtnStyle,
                background: loading ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}>
                {loading ? <Spin /> : currencyCode === 'INR' ? <>Verify <ArrowRight size={16} /></> : <>I've paid <ArrowRight size={16} /></>}
              </button>
            </div>
          </form>
        )}

        {/* ── STEP 3: SUCCESS ─────────────────────────────── */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <div style={{ paddingTop: 24 }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'var(--pk-green-bg)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 24,
              }}>
                <CheckCircle2 size={32} color="var(--pk-green)" />
              </div>
              <h2 style={{ fontSize: 28, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.025em', margin: '0 0 10px' }}>Order confirmed</h2>
              <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--pk-ink-2)', margin: 0, maxWidth: 440 }}>
                Credentials heading to your WhatsApp at{' '}
                <strong style={{ color: 'var(--pk-ink)' }}>{formData.phone}</strong>, usually within 5 minutes.
              </p>

              <div style={{ marginTop: 36, borderTop: '1px solid var(--pk-line)' }}>
                {[
                  { label: 'Order ID', val: order?.id ? `#${order.id.slice(-8).toUpperCase()}` : 'ORD-0001', mono: true },
                  { label: 'Product', val: product.name },
                  { label: 'Status', val: 'Pending delivery', gold: true },
                ].map(({ label, val, mono, gold }: any) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 20, fontSize: 15, padding: '16px 0', borderBottom: '1px solid var(--pk-line)' }}>
                    <span style={{ color: 'var(--pk-ink-2)' }}>{label}</span>
                    <span style={{ color: gold ? 'var(--pk-gold-dark)' : 'var(--pk-ink)', fontFamily: mono ? 'monospace' : 'inherit', fontWeight: 600, textAlign: 'right' }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={() => router.push('/store')} style={{ ...primaryBtnStyle, cursor: 'pointer' }}>
                Continue shopping
              </button>
              <button onClick={() => router.push(`/portal/track/${order?.id}`)} style={{ ...ghostBtnStyle, cursor: 'pointer' }}>
                Track order
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--pk-paper)' }} />}>
      <CheckoutContent />
    </Suspense>
  )
}
