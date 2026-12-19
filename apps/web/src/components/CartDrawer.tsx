'use client'

import { useEffect } from 'react'
import { X, ShoppingBag, Trash2, ArrowRight } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { useCurrency } from '@/context/CurrencyContext'
import { calcPrice, formatPrice, CURRENCIES, DURATIONS } from '@primekeys/shared'
import Link from 'next/link'

const svgDataUri = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`
const BRAND_ICONS: Record<string, string> = {
  netflix:  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#E50914" d="M5.398 0v.006c3.028 8.556 5.37 15.175 8.348 23.596 2.344.058 4.85.398 4.854.398-2.8-7.924-5.923-16.747-8.487-24zm8.489 0v9.63L18.6 24c-.538.086-2.953.408-4.32.6L9.386 13.098v10.821L5.398 24V0z"/></svg>`),
  spotify:  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#1DB954" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>`),
  youtube:  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#FF0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>`),
  chatgpt:  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#10a37f" d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073z"/></svg>`),
  disney:   svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#113CCF" d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0z"/></svg>`),
  canva:    svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#00C4CC" d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0z"/></svg>`),
  amazon:   svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#FF9900" d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0z"/></svg>`),
  linkedin: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#0A66C2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z"/></svg>`),
  appletv:  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#171512" d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98z"/></svg>`),
}

const DURATION_OPTS = [
  { months: 1,  label: '1 Month'  },
  { months: 3,  label: '3 Months' },
  { months: 6,  label: '6 Months' },
  { months: 12, label: '1 Year'   },
]

export function CartDrawer() {
  const { items, removeFromCart, updateMonths, clearCart, isOpen, closeCart, totalItems } = useCart()
  const { currencyCode } = useCurrency()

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
        className="pk-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 901,
          width: '100%', maxWidth: 420,
          background: '#ffffff',
          borderLeft: '1px solid #e7e1d3',
          display: 'flex', flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(23,21,18,0.12)',
          color: '#171512',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px 16px',
          borderBottom: '1px solid #e7e1d3',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: '#171512', letterSpacing: '-0.02em', margin: 0 }}>
              Your bag
            </p>
            <p style={{ fontSize: 13, color: '#4c4740', margin: '2px 0 0' }}>
              {totalItems} item{totalItems !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={closeCart}
            aria-label="Close bag"
            style={{
              width: 44, height: 44, borderRadius: 980,
              background: 'transparent',
              border: '1px solid #e7e1d3',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: '#171512', fontFamily: 'inherit',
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
              <ShoppingBag size={28} color="#6f6a61" />
              <div>
                <p style={{ fontSize: 16, fontWeight: 600, color: '#171512', margin: '0 0 4px' }}>Your bag is empty</p>
                <p style={{ fontSize: 14, color: '#4c4740', margin: 0 }}>Add subscriptions from the store.</p>
              </div>
              <button
                onClick={closeCart}
                style={{
                  marginTop: 8, minHeight: 48, padding: '0 28px', borderRadius: 980,
                  background: '#171512',
                  color: '#ffffff', border: '1px solid #171512', fontSize: 15, fontWeight: 600, cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Browse store
              </button>
            </div>
          ) : (
            items.map(item => {
              const icon = item.product.customLogo || BRAND_ICONS[item.product.id]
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
                    borderBottom: '1px solid #e7e1d3',
                    opacity: isStockOut ? 0.65 : 1,
                  }}
                >
                  {/* Top row: icon + name + remove */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: '#f4f1ea',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                    }}>
                      {icon
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={icon} alt={item.product.name} width={26} height={26} style={{ objectFit: 'contain' }} />
                        : <span style={{ fontSize: 17, fontWeight: 700, color: '#171512' }}>{item.product.name[0]}</span>
                      }
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 15, fontWeight: 600, color: '#171512', letterSpacing: '-0.01em', margin: 0 }}>
                        {item.product.name}
                      </p>
                      <p style={{ fontSize: 13, color: isStockOut ? '#b3261e' : '#4c4740', margin: '2px 0 0' }}>
                        {isStockOut ? 'Out of stock' : `${formatPrice(perMonth, currencyCode)}/mo`}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      aria-label={`Remove ${item.product.name} from bag`}
                      style={{
                        width: 44, height: 44, borderRadius: 980, flexShrink: 0,
                        background: 'transparent', border: 'none',
                        color: '#4c4740', cursor: 'pointer', fontFamily: 'inherit',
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
                            border: `1px solid ${durStockOut ? '#f3c6c2' : sel ? '#171512' : '#e7e1d3'}`,
                            background: sel && !durStockOut ? '#171512' : '#ffffff',
                            color: durStockOut ? '#b3261e' : sel ? '#ffffff' : '#4c4740',
                            cursor: durStockOut ? 'not-allowed' : 'pointer',
                            opacity: durStockOut ? 0.7 : 1,
                            transition: 'background 0.15s, color 0.15s, border-color 0.15s',
                            display: 'flex', flexDirection: 'column',
                            alignItems: 'center', justifyContent: 'center', gap: 1,
                            fontFamily: 'inherit', padding: '6px 4px',
                          }}
                        >
                          <span>{opt.label}</span>
                          <span style={{ fontSize: 11, color: durStockOut ? '#b3261e' : sel ? 'rgba(255,255,255,0.75)' : '#6f6a61', fontWeight: 600 }}>
                            {durStockOut ? 'N/A' : (currencyCode === 'INR' ? `₹${Math.round(t)}` : `${(CURRENCIES[currencyCode] || CURRENCIES.INR).symbol}${t}`)}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Item subtotal */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: '#4c4740' }}>{item.months} month{item.months > 1 ? 's' : ''}</span>
                    <span style={{ fontSize: 16, fontWeight: 700, color: '#171512', letterSpacing: '-0.02em' }}>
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
            borderTop: '1px solid #e7e1d3',
            background: '#fbfaf7',
          }}>
            {/* Total */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
              marginBottom: 16,
            }}>
              <p style={{ fontSize: 14, color: '#4c4740', margin: 0 }}>
                Total · {items.length} subscription{items.length > 1 ? 's' : ''}
              </p>
              <p style={{ fontSize: 24, fontWeight: 700, color: '#171512', letterSpacing: '-0.03em', margin: 0 }}>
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
                background: '#171512',
                color: '#ffffff', textDecoration: 'none',
                fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#2c2822')}
              onMouseLeave={e => (e.currentTarget.style.background = '#171512')}
            >
              Checkout <ArrowRight size={16} />
            </Link>

            <button
              onClick={clearCart}
              style={{
                marginTop: 8, width: '100%', minHeight: 44,
                background: 'transparent', border: 'none',
                color: '#4c4740', fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <Trash2 size={13} /> Clear bag
            </button>

            <p style={{ textAlign: 'center', fontSize: 12.5, color: '#4c4740', margin: '4px 0 0', lineHeight: 1.5 }}>
              Delivery usually within 5 minutes of payment.
            </p>
          </div>
        )}
      </div>
    </>
  )
}
