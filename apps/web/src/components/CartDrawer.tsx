'use client'

import { useEffect, useRef } from 'react'
import { X, ShoppingBag, Trash2, ArrowRight } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { useCurrency } from '@/context/CurrencyContext'
import { calcPrice, formatPrice, CURRENCIES, DURATIONS } from '@primekeys/shared'
import Link from 'next/link'

import { BRAND_LOGOS } from '@/lib/brandLogos'

const DURATION_OPTS = [
  { months: 1,  label: '1 Month'  },
  { months: 3,  label: '3 Months' },
  { months: 6,  label: '6 Months' },
  { months: 12, label: '1 Year'   },
]

export function CartDrawer() {
  const { items, removeFromCart, updateMonths, clearCart, isOpen, closeCart, totalItems } = useCart()
  const { currencyCode } = useCurrency()

  const drawerRef = useRef<HTMLDivElement>(null)

  // Escape closes, Tab stays inside, focus returns to the opener
  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement as HTMLElement | null
    const drawer = drawerRef.current
    drawer?.querySelector<HTMLElement>('button, a[href]')?.focus()
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { closeCart(); return }
      if (e.key !== 'Tab' || !drawer) return
      const focusables = Array.from(drawer.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], select, input, [tabindex]:not([tabindex="-1"])'))
      if (!focusables.length) return
      const first = focusables[0], last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); opener?.focus?.() }
  }, [isOpen, closeCart])

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  // Compute price per item
  function itemPrice(productId: string, effectiveINR: number, customPrices: Record<string,number>|undefined, months: number) {
    const customMonthly = customPrices?.[currencyCode]
    if (customMonthly !== undefined) {
      const dur = DURATIONS.find(d => d.months === months) || DURATIONS[0]
      const total = parseFloat((customMonthly * (dur.mult / months) * months).toFixed(2))
      return { total, perMonth: parseFloat((total / months).toFixed(2)) }
    }
    const { total, perMonth } = calcPrice(effectiveINR, months, currencyCode)
    return { total, perMonth }
  }

  // Cart total
  const cartTotal = items.reduce((acc, item) => {
    const { total } = itemPrice(item.product.id, item.product.effectiveINR, item.product.customPrices, item.months)
    return acc + total
  }, 0)

  // Build checkout URL with all items encoded
  const checkoutParams = new URLSearchParams()
  items.forEach((item, i) => {
    checkoutParams.set(`p${i}`, item.product.id)
    checkoutParams.set(`m${i}`, String(item.months))
  })
  checkoutParams.set('count', String(items.length))
  const checkoutUrl = `/checkout/cart?${checkoutParams.toString()}`

  if (!isOpen) return null

  return (
    <>
      <style>{`
        @keyframes pk-drawer-in { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes pk-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
        .pk-drawer { animation: pk-drawer-in 0.28s ease both; }
        .pk-backdrop { animation: pk-backdrop-in 0.2s ease both; }
        .pk-drawer :focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) {
          .pk-drawer, .pk-backdrop { animation: none; }
        }
      `}</style>

      {/* Backdrop */}
      <div
        className="pk-backdrop"
        onClick={closeCart}
        style={{
          position: 'fixed', inset: 0, zIndex: 900,
          background: 'rgba(23,21,18,0.45)',
        }}
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className="pk-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 901,
          width: '100%', maxWidth: 420,
          background: 'var(--pk-card)',
          borderLeft: '1px solid var(--pk-line)',
          display: 'flex', flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(23,21,18,0.12)',
          color: 'var(--pk-ink)',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px 16px',
          borderBottom: '1px solid var(--pk-line)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em', margin: 0 }}>
              Your bag
            </p>
            <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '2px 0 0' }}>
              {totalItems} item{totalItems !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={closeCart}
            aria-label="Close bag"
            style={{
              width: 44, height: 44, borderRadius: 980,
              background: 'transparent',
              border: '1px solid var(--pk-line)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: 'var(--pk-ink)', fontFamily: 'inherit',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 24px' }}>
          {items.length === 0 ? (
            <div style={{
              height: '100%', display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              gap: 16, paddingBottom: 40, textAlign: 'center',
            }}>
              <ShoppingBag size={28} color="var(--pk-ink-3)" />
              <div>
                <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--pk-ink)', margin: '0 0 4px' }}>Your bag is empty</p>
                <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', margin: 0 }}>Add subscriptions from the store.</p>
              </div>
              <button
                onClick={closeCart}
                style={{
                  marginTop: 8, minHeight: 48, padding: '0 28px', borderRadius: 980,
                  background: 'var(--pk-ink)',
                  color: 'var(--pk-on-primary)', border: '1px solid var(--pk-ink)', fontSize: 15, fontWeight: 600, cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Browse store
              </button>
            </div>
          ) : (
            items.map(item => {
              const icon = item.product.customLogo || BRAND_LOGOS[item.product.id]
              const { total, perMonth } = itemPrice(
                item.product.id, item.product.effectiveINR,
                item.product.customPrices, item.months
              )
              const isStockOut = item.product.stockOut
              return (
                <div
                  key={item.product.id}
                  style={{
                    padding: '20px 0',
                    borderBottom: '1px solid var(--pk-line)',
                    opacity: isStockOut ? 0.65 : 1,
                  }}
                >
                  {/* Top row: icon + name + remove */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: 'var(--pk-paper-2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                    }}>
                      {icon
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={icon} alt={item.product.name} width={44} height={44} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
                        : <span style={{ fontSize: 17, fontWeight: 700, color: 'var(--pk-ink)' }}>{item.product.name[0]}</span>
                      }
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--pk-ink)', letterSpacing: '-0.01em', margin: 0 }}>
                        {item.product.name}
                      </p>
                      <p style={{ fontSize: 13, color: isStockOut ? 'var(--pk-red)' : 'var(--pk-ink-2)', margin: '2px 0 0' }}>
                        {isStockOut ? 'Out of stock' : `${formatPrice(perMonth, currencyCode)}/mo`}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      aria-label={`Remove ${item.product.name} from bag`}
                      style={{
                        width: 44, height: 44, borderRadius: 980, flexShrink: 0,
                        background: 'transparent', border: 'none',
                        color: 'var(--pk-ink-2)', cursor: 'pointer', fontFamily: 'inherit',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Duration picker */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }} role="group" aria-label={`Duration for ${item.product.name}`}>
                    {DURATION_OPTS.map(opt => {
                      const { total: t } = itemPrice(
                        item.product.id, item.product.effectiveINR,
                        item.product.customPrices, opt.months
                      )
                      const sel = item.months === opt.months
                      const durStockOut = (item.product.stockOutDurations || []).includes(opt.label)
                      return (
                        <button
                          key={opt.months}
                          onClick={() => { if (!durStockOut) updateMonths(item.product.id, opt.months) }}
                          disabled={durStockOut}
                          aria-pressed={sel}
                          style={{
                            flex: 1, minWidth: 68,
                            minHeight: 48, borderRadius: 12, fontSize: 12.5, fontWeight: sel ? 700 : 500,
                            border: `1px solid ${durStockOut ? 'var(--pk-red-line)' : sel ? 'var(--pk-ink)' : 'var(--pk-line)'}`,
                            background: sel && !durStockOut ? 'var(--pk-ink)' : 'var(--pk-card)',
                            color: durStockOut ? 'var(--pk-red)' : sel ? 'var(--pk-on-primary)' : 'var(--pk-ink-2)',
                            cursor: durStockOut ? 'not-allowed' : 'pointer',
                            opacity: durStockOut ? 0.7 : 1,
                            transition: 'background 0.15s, color 0.15s, border-color 0.15s',
                            display: 'flex', flexDirection: 'column',
                            alignItems: 'center', justifyContent: 'center', gap: 1,
                            fontFamily: 'inherit', padding: '6px 4px',
                          }}
                        >
                          <span>{opt.label}</span>
                          <span style={{ fontSize: 11, color: durStockOut ? 'var(--pk-red)' : sel ? 'rgba(255,255,255,0.75)' : 'var(--pk-ink-3)', fontWeight: 600 }}>
                            {durStockOut ? 'N/A' : (currencyCode === 'INR' ? `₹${Math.round(t)}` : `${(CURRENCIES[currencyCode] || CURRENCIES.INR).symbol}${t}`)}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Item subtotal */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: 'var(--pk-ink-2)' }}>{item.months} month{item.months > 1 ? 's' : ''}</span>
                    <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em' }}>
                      {formatPrice(total, currencyCode)}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div style={{
            padding: '20px 24px 24px', flexShrink: 0,
            borderTop: '1px solid var(--pk-line)',
            background: 'var(--pk-paper)',
          }}>
            {/* Total */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
              marginBottom: 16,
            }}>
              <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', margin: 0 }}>
                Total · {items.length} subscription{items.length > 1 ? 's' : ''}
              </p>
              <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.03em', margin: 0 }}>
                {formatPrice(cartTotal, currencyCode)}
              </p>
            </div>

            {/* CTA */}
            <Link
              href={checkoutUrl}
              onClick={closeCart}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                minHeight: 52, borderRadius: 980,
                background: 'var(--pk-ink)',
                color: 'var(--pk-on-primary)', textDecoration: 'none',
                fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.88')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--pk-ink)')}
            >
              Checkout <ArrowRight size={16} />
            </Link>

            <button
              onClick={clearCart}
              style={{
                marginTop: 8, width: '100%', minHeight: 44,
                background: 'transparent', border: 'none',
                color: 'var(--pk-ink-2)', fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <Trash2 size={13} /> Clear bag
            </button>

            <p style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--pk-ink-2)', margin: '4px 0 0', lineHeight: 1.5 }}>
              Delivery usually within 5 minutes of payment.
            </p>
          </div>
        )}
      </div>
    </>
  )
}
