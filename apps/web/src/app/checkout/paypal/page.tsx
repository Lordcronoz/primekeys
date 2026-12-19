'use client'

import { Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { PayPalScriptProvider, PayPalButtons, usePayPalScriptReducer } from '@paypal/react-paypal-js'
import { ArrowLeft, Check } from 'lucide-react'
import { confirmPayPalOrder } from '@/lib/api'

const CLIENT_ID  = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!
const IS_SANDBOX = process.env.NEXT_PUBLIC_PAYPAL_SANDBOX === 'true'

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', AUD: 'A$', CAD: 'C$', SGD: 'S$', CHF: 'Fr', NZD: 'NZ$', PHP: '₱',
}

function PayPalButtonsInner({ total, currency, description, onSuccess, onError }: {
  total: number; currency: string; description: string
  onSuccess: (id: string) => void; onError: () => void
}) {
  const [{ isResolved, isRejected }] = usePayPalScriptReducer()

  if (isRejected) return (
    <div role="alert" style={{
      padding: '16px 20px',
      borderRadius: 12,
      background: 'var(--pk-red-bg)',
      border: '1px solid var(--pk-red-line)',
      color: 'var(--pk-red)',
      fontSize: 14,
      lineHeight: 1.6,
    }}>
      <p style={{ fontWeight: 700, margin: '0 0 4px' }}>PayPal failed to load.</p>
      <p style={{ margin: '0 0 14px' }}>Please check your internet connection and refresh the page to try again.</p>
      <button
        onClick={() => window.location.reload()}
        style={{
          minHeight: 44, padding: '0 22px',
          background: 'var(--pk-ink)', border: '1px solid var(--pk-ink)',
          borderRadius: 980, color: 'var(--pk-on-primary)',
          fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
        }}
      >
        Refresh and retry
      </button>
    </div>
  )

  if (!isResolved) return (
    <div style={{
      minHeight: 50, borderRadius: 12, background: 'var(--pk-paper-2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
      color: 'var(--pk-ink-2)', fontSize: 14,
    }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
        style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round"/>
      </svg>
      Loading PayPal…
    </div>
  )

  return (
    <PayPalButtons
      style={{ layout: 'vertical', color: 'gold', shape: 'rect', label: 'pay', height: 50 }}
      createOrder={(_d, a) => a.order.create({
        intent: 'CAPTURE',
        purchase_units: [{ amount: { currency_code: currency, value: total.toFixed(2) }, description }],
      })}
      onApprove={async (d, a) => {
        try { const o = await a.order!.capture(); onSuccess(o.id ?? d.orderID) }
        catch (e) { console.error('[PayPal]', e); onError() }
      }}
      onError={(e) => { console.error('[PayPal]', e); onError() }}
    />
  )
}

function CheckoutContent() {
  const params      = useSearchParams()
  const router      = useRouter()
  const productName = params.get('name')     || 'Subscription'
  const months      = parseInt(params.get('months')   || '1')
  const total       = parseFloat(params.get('total')  || '0')
  const currency    = params.get('currency') || 'USD'
  const iconSrc     = params.get('icon')     || ''
  const custName    = params.get('custName') || ''
  const custEmail   = params.get('email')    || ''
  const custPhone   = params.get('phone')    || ''
  const productId   = params.get('productId')|| productName.toLowerCase()

  const [success, setSuccess] = useState<string | null>(null)
  const [error, setError]     = useState(false)

  const sym      = CURRENCY_SYMBOLS[currency] || currency + ' '
  const perMonth = (total / months).toFixed(2)
  const desc     = `PRIMEKEYS, ${productName} (${months} month${months > 1 ? 's' : ''})`

  const handleSuccess = async (paypalOrderId: string) => {
    try {
      // 1. Create order in Firestore + send invoice email automatically
      await confirmPayPalOrder({
        paypalOrderId,
        name:     custName,
        email:    custEmail,
        phone:    custPhone,
        product:  productId,
        duration: months,
        total,
        currency,
      })
    } catch (e) {
      console.error('[PayPal confirm]', e)
      // Non-fatal, still show success and open WhatsApp
    }
    setSuccess(paypalOrderId)
    // 2. Also open WhatsApp as backup notification
    const msg = encodeURIComponent(
      `Hi! PayPal payment done.\n\nProduct: ${productName}\nDuration: ${months} month${months > 1 ? 's' : ''}\nAmount: ${currency} ${total}\nPayPal ID: ${paypalOrderId}\n\nPlease send my credentials.`
    )
    window.open(`https://wa.me/918111956481?text=${msg}`, '_blank')
  }

  return (
    <>
      <style>{`
        body { background: var(--pk-paper); }
        @keyframes spin { to { transform: rotate(360deg); } }

        .co-shell {
          min-height: 100svh;
          background: var(--pk-paper);
          color: var(--pk-ink);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          padding: 56px 28px 96px;
        }
        .co-shell *.co-shell *::before.co-shell *::after { box-sizing: border-box; }
        .co-shell :focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }

        .co-inner {
          max-width: 880px; margin: 0 auto;
          display: grid; grid-template-columns: 1fr 1fr; gap: 72px; align-items: start;
        }

        .co-logo { display: inline-flex; align-items: center; min-height: 44px; margin-bottom: 40px; text-decoration: none; }
        .co-logo span:first-child { font-size: 18px; font-weight: 800; color: var(--pk-gold-dark); letter-spacing: -0.02em; }
        .co-logo span:last-child  { font-size: 18px; font-weight: 800; color: var(--pk-ink); letter-spacing: -0.02em; }

        .co-section-label {
          font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          color: var(--pk-ink-3); margin: 0 0 20px;
        }

        .co-product { display: flex; align-items: center; gap: 16px; padding-bottom: 24px; }
        .co-product-icon {
          width: 52px; height: 52px; border-radius: 14px;
          background: var(--pk-paper-2);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; font-size: 20px; font-weight: 700; color: var(--pk-ink);
        }
        .co-product-name { font-size: 17px; font-weight: 600; color: var(--pk-ink); margin: 0 0 2px; }
        .co-product-type { font-size: 14px; color: var(--pk-ink-2); margin: 0; }

        .co-line {
          display: flex; justify-content: space-between; align-items: center; gap: 20px;
          padding: 14px 0;
          border-top: 1px solid var(--pk-line);
        }
        .co-ll { font-size: 14px; color: var(--pk-ink-2); }
        .co-lv { font-size: 14px; color: var(--pk-ink); font-weight: 600; text-align: right; }

        .co-total-row {
          display: flex; justify-content: space-between; align-items: baseline; gap: 20px;
          padding-top: 20px; border-top: 1px solid var(--pk-line);
        }
        .co-total-label { font-size: 15px; font-weight: 700; color: var(--pk-ink); }
        .co-total-amt   { font-size: 28px; font-weight: 700; color: var(--pk-ink); letter-spacing: -0.03em; }

        .co-title { font-size: 30px; font-weight: 700; color: var(--pk-ink); letter-spacing: -0.03em; margin: 0 0 10px; }
        .co-sub   { font-size: 15px; color: var(--pk-ink-2); margin: 0 0 32px; line-height: 1.65; }

        .co-sandbox {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 13px; font-weight: 600;
          padding: 8px 14px; border-radius: 980; margin-bottom: 24px;
          background: var(--pk-paper-2); border: 1px solid var(--pk-line); color: var(--pk-gold-dark);
        }

        .co-error {
          padding: 12px 16px; border-radius: 12px; margin-bottom: 20px;
          background: var(--pk-red-bg); border: 1px solid var(--pk-red-line);
          color: var(--pk-red); font-size: 14px; line-height: 1.5;
        }

        .co-method-label {
          font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          color: var(--pk-ink-3); margin: 0 0 16px;
        }

        .co-quiet { font-size: 13.5px; line-height: 1.6; color: var(--pk-ink-2); margin: 24px 0 0; }

        .co-back-btn {
          display: inline-flex; align-items: center; gap: 6px; margin-top: 12px;
          background: none; border: none; cursor: pointer; padding: 0 2px;
          color: var(--pk-ink-2); font-size: 14px; font-weight: 500; font-family: inherit;
          min-height: 44px;
        }
        .co-back-btn:hover { color: var(--pk-ink); text-decoration: underline; text-underline-offset: 4px; }

        .co-success { padding-top: 8px; }
        .co-success-icon {
          width: 64px; height: 64px; border-radius: 50%; margin-bottom: 24px;
          background: var(--pk-green-bg);
          display: flex; align-items: center; justify-content: center;
        }
        .co-success h2 { font-size: 28px; font-weight: 700; color: var(--pk-ink); letter-spacing: -0.025em; margin: 0 0 10px; }
        .co-success-id { font-family: monospace; font-size: 13px; color: var(--pk-ink-2); margin: 0 0 16px; }
        .co-success p  { font-size: 15px; color: var(--pk-ink-2); line-height: 1.65; margin: 0 0 32px; }
        .co-success-btn {
          display: inline-flex; align-items: center; gap: 8px;
          min-height: 52px; padding: 0 32px; border-radius: 980; cursor: pointer;
          background: var(--pk-ink); color: var(--pk-on-primary); border: 1px solid var(--pk-ink);
          font-size: 16px; font-weight: 600; font-family: inherit;
          transition: background 0.15s;
        }
        .co-success-btn:hover { opacity: .88; }

        @media (max-width: 760px) {
          .co-shell { padding: 40px 22px 72px; }
          .co-inner { grid-template-columns: 1fr; gap: 48px; }
          .co-logo { margin-bottom: 28px; }
        }
      `}</style>

      <div className="co-shell">
        <div className="co-inner">

          {/* ─── Order summary ─── */}
          <div>
            <div className="co-logo" aria-label="PrimeKeys">
              <span>PRIME</span><span>KEYS</span>
            </div>

            <p className="co-section-label">Order summary</p>

            <div className="co-product">
              <div className="co-product-icon">
                {iconSrc
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={decodeURIComponent(iconSrc)} alt={productName} width={30} height={30} style={{ objectFit: 'contain' }} />
                  : <span aria-hidden="true">{productName[0]}</span>
                }
              </div>
              <div>
                <p className="co-product-name">{productName}</p>
                <p className="co-product-type">Premium subscription</p>
              </div>
            </div>

            <div>
              <div className="co-line">
                <span className="co-ll">Monthly price</span>
                <span className="co-lv">{sym}{perMonth}/mo</span>
              </div>
              <div className="co-line">
                <span className="co-ll">Duration</span>
                <span className="co-lv">{months} month{months > 1 ? 's' : ''}</span>
              </div>
              <div className="co-line">
                <span className="co-ll">Delivery</span>
                <span className="co-lv">WhatsApp, usually within 5 minutes</span>
              </div>
            </div>

            <div className="co-total-row">
              <span className="co-total-label">Total due</span>
              <span className="co-total-amt">{sym}{total.toFixed(2)}</span>
            </div>
          </div>

          {/* ─── Payment ─── */}
          <div>
            {success ? (
              <div className="co-success">
                <div className="co-success-icon">
                  <Check size={30} color="var(--pk-green)" />
                </div>
                <h2>Payment successful</h2>
                <p className="co-success-id">#{success.slice(-12).toUpperCase()}</p>
                <p>WhatsApp has been opened to notify your order. Your credentials will be delivered, usually within 5 minutes.</p>
                <button onClick={() => router.back()} className="co-success-btn"><ArrowLeft size={16} /> Back to store</button>
              </div>
            ) : (
              <div>
                <h1 className="co-title">Complete your order</h1>
                <p className="co-sub">Pay with PayPal. Your subscription is delivered to WhatsApp after payment.</p>

                {IS_SANDBOX && (
                  <div className="co-sandbox">
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--pk-gold-dark)', display: 'inline-block' }} aria-hidden="true" />
                    Sandbox mode, no real charge
                  </div>
                )}

                {error && (
                  <div role="alert" className="co-error">
                    Payment failed or was cancelled. Please try again.
                  </div>
                )}

                <p className="co-method-label">Payment method</p>

                {CLIENT_ID ? (
                  <PayPalScriptProvider options={{ clientId: CLIENT_ID, currency, intent: 'capture' }}>
                    <PayPalButtonsInner
                      total={total} currency={currency} description={desc}
                      onSuccess={handleSuccess} onError={() => setError(true)}
                    />
                  </PayPalScriptProvider>
                ) : (
                  <div role="alert" style={{ padding: '16px 20px', borderRadius: 12, background: 'var(--pk-red-bg)', border: '1px solid var(--pk-red-line)', color: 'var(--pk-red)', fontSize: 14, lineHeight: 1.6 }}>
                    <p style={{ fontWeight: 700, margin: '0 0 4px' }}>PayPal not configured.</p>
                    <p style={{ margin: 0 }}>The <code>NEXT_PUBLIC_PAYPAL_CLIENT_ID</code> environment variable is missing. Add it in your Vercel project settings.</p>
                  </div>
                )}

                <p className="co-quiet">Delivery usually within 5 minutes of payment (up to 24 hours). Support 10 AM–10 PM IST.</p>

                <button onClick={() => router.back()} className="co-back-btn">
                  <ArrowLeft size={15} /> Go back
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  )
}

export default function PayPalCheckoutPage() {
  return (
    <Suspense fallback={
      <div style={{ background: 'var(--pk-paper)', minHeight: '100svh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--pk-ink-3)" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }} role="status" aria-label="Loading">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round"/>
        </svg>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  )
}
