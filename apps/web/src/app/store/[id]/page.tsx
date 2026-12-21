'use client'

import { useParams } from 'next/navigation'
import { useState } from 'react'
import { DURATIONS, CURRENCIES } from '@primekeys/shared'
import { useCatalogue } from '@/hooks/useCatalogue'
import { useCurrency } from '@/context/CurrencyContext'
import { useCart } from '@/context/CartContext'
import Link from 'next/link'
import { ArrowLeft, Check, MessageCircle, Shield, Zap, Clock, ShoppingBag, Share2 } from 'lucide-react'

import { BRAND_LOGOS } from '@/lib/brandLogos'

// ── PayPal supported currencies ───────────────────────────
const PAYPAL_CURRENCIES = ['EUR', 'GBP', 'AUD', 'CAD', 'CHF', 'NZD', 'PHP', 'SGD', 'USD']

function formatPrice(amount: number, currencyCode: string): string {
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR
  if (currencyCode === 'INR') return `${curr.symbol}${Math.round(amount)}`
  return `${curr.symbol}${parseFloat(amount.toFixed(2))}`
}

function calcPrice(baseINR: number, months: number, currencyCode: string) {
  const dur = DURATIONS.find(d => d.months === months) || DURATIONS[0]
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR
  const totalINR = Math.round(baseINR * dur.mult)
  const perMonthINR = Math.round(totalINR / months)
  const total = currencyCode === 'INR' ? totalINR : parseFloat((totalINR * curr.rate).toFixed(2))
  const perMonth = currencyCode === 'INR' ? perMonthINR : parseFloat((perMonthINR * curr.rate).toFixed(2))
  return { total, perMonth, symbol: curr.symbol, saveLabel: dur.saveLabel ? `${dur.saveLabel} vs 1 month` : '' }
}

// ── Main page ─────────────────────────────────────────────
export default function ProductPage() {
  const params = useParams()
  const { currencyCode } = useCurrency()
  const allProducts = useCatalogue()
  const { addToCart, items } = useCart()
  const [selectedMonths, setSelectedMonths] = useState(1)
  const [ordering, setOrdering] = useState(false)
  const [cartAdded, setCartAdded] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const id = typeof params.id === 'string' ? params.id : params.id?.[0]
  const product = allProducts.find(p => p.id === id)

  if (!product) {
    return (
      <div className="pk2" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8, padding: 24 }}>
        <p style={{ fontSize: 18, color: 'var(--pk-ink-2)' }}>Product not found.</p>
        <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--pk-gold-dark)', fontWeight: 600, textDecoration: 'none', fontSize: 15 }}>← Back to Store</Link>
      </div>
    )
  }

  // Admin-uploaded logo takes priority over official brand logo
  const iconSrc = product.customLogo || BRAND_LOGOS[product.id]

  // Per-currency override: if admin set a custom monthly price for this currency,
  // use it directly (scaled by duration multiplier) instead of auto-converting from INR
  const customMonthlyForCurrency = product.customPrices?.[currencyCode]

  function calcEffectivePrice(months: number) {
    const p = product! // non-null: guarded above
    if (customMonthlyForCurrency !== undefined) {
      const dur       = DURATIONS.find(d => d.months === months) || DURATIONS[0]
      const discRate  = 1 - (p.discount || 0) / 100
      const monthly   = parseFloat((customMonthlyForCurrency * discRate).toFixed(2))
      const total     = parseFloat((monthly * dur.mult).toFixed(2))
      // Per-month is the duration total spread over its months, not the
      // 1-month price repeated. Longer plans cost less per month.
      const perMonth  = parseFloat((total / months).toFixed(2))
      const savePct   = months > 1 && monthly > 0
        ? Math.round((1 - perMonth / monthly) * 100)
        : 0
      return {
        total, perMonth,
        symbol: (CURRENCIES[currencyCode] || CURRENCIES.INR).symbol,
        saveLabel: savePct > 0 ? `Save ${savePct}% vs 1 month` : '',
      }
    }
    return calcPrice(p.effectiveINR, months, currencyCode)
  }

  const { total, perMonth, saveLabel } = calcEffectivePrice(selectedMonths)
  const originalTotal = (() => {
    if (!product.discount) return null
    if (customMonthlyForCurrency !== undefined) {
      const dur = DURATIONS.find(d => d.months === selectedMonths) || DURATIONS[0]
      return parseFloat((customMonthlyForCurrency * (dur.mult / selectedMonths) * selectedMonths).toFixed(2))
    }
    return calcPrice(product.customPrice ?? product.baseINR, selectedMonths, currencyCode).total
  })()
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR
  const isUPI = currencyCode === 'INR'

  // Market price (official retail), admin-set, auto-converted
  const marketPerMonth = (() => {
    if (!product.marketPriceINR) return null
    if (currencyCode === 'INR') return product.marketPriceINR
    return parseFloat((product.marketPriceINR * curr.rate).toFixed(2))
  })()
  const savingsPct = marketPerMonth && perMonth < marketPerMonth
    ? Math.round((1 - perMonth / marketPerMonth) * 100) : null

  const inCart = items.some(i => i.product.id === product.id)
  const handleAddToCart = () => {
    addToCart(product as any, selectedMonths)
    setCartAdded(true)
    setTimeout(() => setCartAdded(false), 2000)
  }
  const handleShare = async () => {
    const url = `https://www.primekeys.app/store/${product.id}`
    const shareData = {
      title: `${product.name} at PrimeKeys`,
      text: `${product.name} subscription from PrimeKeys, delivered on WhatsApp.`,
      url,
    }
    if (navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch (err) {
        // User dismissed the share sheet; do not fall through to copy.
        if ((err as Error)?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setShareState('copied')
    } catch {
      setShareState('failed')
    }
    setTimeout(() => setShareState('idle'), 2500)
  }
  const handleUPIOrder = () => {
    setOrdering(true)
    const msg = encodeURIComponent(
      `Hi! I'd like to order *${product.name}*, ${selectedMonths} month${selectedMonths > 1 ? 's' : ''} for ${formatPrice(total, currencyCode)}.\n\nPlease confirm and send payment details.`
    )
    window.open(`https://wa.me/918111956481?text=${msg}`, '_blank')
    setTimeout(() => setOrdering(false), 2000)
  }

  const handlePayPalCheckout = () => {
    const paypalCurrency = PAYPAL_CURRENCIES.includes(currencyCode) ? currencyCode : 'USD'
    // If we had to fall back to a different PayPal currency, recalculate the price in that currency
    const { total: paypalTotal } = paypalCurrency === currencyCode
      ? calcEffectivePrice(selectedMonths)
      : calcPrice(product.effectiveINR, selectedMonths, paypalCurrency)
    const checkoutParams = new URLSearchParams({
      product:    product.id,
      name:       product.name,
      months:     String(selectedMonths),
      total:      String(paypalTotal),
      currency:   paypalCurrency,
      productId:  product.id,
      icon:       encodeURIComponent(product.customLogo || BRAND_LOGOS[product.id] || ''),
    })
    window.location.href = `/checkout/paypal?${checkoutParams.toString()}`
  }

  const orderCard = (
    <div
      className="pk-sticky-card" style={{ position: 'sticky', top: 88, background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 20 }}>
      <div style={{ padding: 30 }}>
        {/* Market price, one quiet line, no compare box */}
        {marketPerMonth && (
          <p style={{ fontSize: 14, color: 'var(--pk-ink-2)', lineHeight: 1.6, marginBottom: 20 }}>
            {savingsPct !== null && (
              <><span style={{ color: 'var(--pk-green)', fontWeight: 700 }}>{savingsPct}% below</span>{' the official price of '}</>
            )}
            {savingsPct === null && 'Official price: '}
            <span style={{ textDecoration: 'line-through' }}>
              {currencyCode === 'INR' ? `₹${Math.round(marketPerMonth)}` : `${curr.symbol}${marketPerMonth}`}/mo
            </span>
          </p>
        )}

        {/* Price */}
        <div style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-ink-3)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8 }}>Price per month</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <p style={{ fontSize: 40, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.04em', lineHeight: 1 }}>
              {formatPrice(perMonth, currencyCode)}
            </p>
            <span style={{ fontSize: 15, color: 'var(--pk-ink-2)' }}>/mo</span>
          </div>
          {saveLabel && <p style={{ fontSize: 13.5, color: 'var(--pk-green)', marginTop: 8, fontWeight: 600 }}>{saveLabel}</p>}
          {(product.discount || 0) > 0 && (
            <p style={{ fontSize: 13.5, color: 'var(--pk-ink-2)', marginTop: 4 }}>{product.discount}% discount applied</p>
          )}
        </div>

        {/* Duration */}
        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-ink-3)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 12 }}>Select duration</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
          {DURATIONS.map(dur => {
            const { total: t, perMonth: pm, saveLabel: durSaveLabel } = calcEffectivePrice(dur.months)
            const sel          = selectedMonths === dur.months
            const durStockOut  = (product.stockOutDurations || []).includes(dur.label)
            return (
              <button key={dur.months} type="button"
                onClick={() => { if (!durStockOut) setSelectedMonths(dur.months) }}
                disabled={durStockOut}
                aria-pressed={sel}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  width: '100%', minHeight: 56, textAlign: 'left', fontFamily: 'inherit',
                  padding: '12px 16px', borderRadius: 14,
                  border: `1px solid ${sel && !durStockOut ? 'var(--pk-ink)' : 'var(--pk-line)'}`,
                  background: sel && !durStockOut ? 'var(--pk-paper-2)' : 'var(--pk-card)',
                  cursor: durStockOut ? 'not-allowed' : 'pointer',
                  opacity: durStockOut ? 0.6 : 1,
                }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                  <div aria-hidden style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${sel && !durStockOut ? 'var(--pk-ink)' : 'var(--pk-line-strong)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {sel && !durStockOut && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--pk-ink)' }} />}
                  </div>
                  <span style={{ fontSize: 15, fontWeight: sel ? 700 : 500, color: durStockOut ? 'var(--pk-ink-3)' : 'var(--pk-ink)' }}>{dur.label}</span>
                  {durStockOut
                    ? <span style={{ fontSize: 12, color: 'var(--pk-red)', fontWeight: 700 }}>Out of stock</span>
                    : durSaveLabel
                      ? <span style={{ fontSize: 12.5, color: 'var(--pk-green)', fontWeight: 600 }}>{durSaveLabel}</span>
                      : null
                  }
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: 15, fontWeight: 700, color: durStockOut ? 'var(--pk-ink-3)' : 'var(--pk-ink)' }}>
                    {durStockOut ? ', ' : (currencyCode === 'INR' ? `₹${Math.round(t)}` : `${curr.symbol}${t}`)}
                  </p>
                  <p style={{ fontSize: 12.5, color: 'var(--pk-ink-2)' }}>
                    {!durStockOut && `${currencyCode === 'INR' ? `₹${Math.round(pm)}` : `${curr.symbol}${pm}`}/mo`}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Total */}
        <div style={{ borderTop: '1px solid var(--pk-line)', paddingTop: 20, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16 }}>
            <span style={{ fontSize: 15, color: 'var(--pk-ink-2)' }}>Total</span>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: 22, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.02em' }}>{formatPrice(total, currencyCode)}</p>
              {originalTotal && <p style={{ fontSize: 13, color: 'var(--pk-ink-3)', textDecoration: 'line-through', marginTop: 2 }}>{formatPrice(originalTotal, currencyCode)}</p>}
            </div>
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--pk-ink-2)', marginTop: 10 }}>
            Delivered on WhatsApp, usually within 5 minutes
          </p>
        </div>

        {/* Add to Cart button */}
        {!product.stockOut && (
          <button
            onClick={handleAddToCart}
            style={{
              width: '100%', minHeight: 52, borderRadius: 980, marginBottom: 10,
              background: 'transparent',
              border: `1px solid ${inCart || cartAdded ? 'var(--pk-green)' : 'var(--pk-line-strong)'}`,
              color: inCart || cartAdded ? 'var(--pk-green)' : 'var(--pk-ink)',
              fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: inCart ? 'default' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <ShoppingBag size={16} />
            {inCart ? 'Added to Bag ✓' : cartAdded ? 'Added! ✓' : 'Add to Bag'}
          </button>
        )}

        {/* CTA */}
        {product.stockOut ? (
          <div style={{ width: '100%', minHeight: 56, borderRadius: 980, background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pk-ink-3)', fontSize: 15, fontWeight: 600 }}>
            Currently Out of Stock
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* ── PayPal (all currencies) ── */}
            <button onClick={handlePayPalCheckout}
              style={{ width: '100%', minHeight: 56, borderRadius: 980, background: '#FFD140', border: 'none', color: '#003087', fontSize: 15, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, letterSpacing: '-0.01em' }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.88')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}>
              <svg height="20" viewBox="0 0 124 33" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M46.211 6.749h-6.839a.95.95 0 0 0-.939.802l-2.766 17.537a.57.57 0 0 0 .564.658h3.265a.95.95 0 0 0 .939-.803l.746-4.73a.95.95 0 0 1 .938-.803h2.165c4.505 0 7.105-2.18 7.784-6.5.306-1.89.013-3.375-.872-4.415-.972-1.142-2.696-1.746-4.985-1.746zM47 13.154c-.374 2.454-2.249 2.454-4.062 2.454h-1.032l.724-4.583a.57.57 0 0 1 .563-.481h.473c1.235 0 2.4 0 3.002.704.359.42.469 1.044.332 1.906zM66.654 13.075h-3.275a.57.57 0 0 0-.563.481l-.145.916-.229-.332c-.709-1.029-2.29-1.373-3.868-1.373-3.619 0-6.71 2.741-7.312 6.586-.313 1.918.132 3.752 1.22 5.031.998 1.176 2.426 1.666 4.125 1.666 2.916 0 4.533-1.875 4.533-1.875l-.146.91a.57.57 0 0 0 .562.66h2.95a.95.95 0 0 0 .939-.803l1.77-11.209a.568.568 0 0 0-.561-.658zm-4.565 6.374c-.316 1.871-1.801 3.127-3.695 3.127-.951 0-1.711-.305-2.199-.883-.484-.574-.668-1.391-.514-2.301.295-1.855 1.805-3.152 3.67-3.152.93 0 1.686.309 2.184.892.499.589.697 1.411.554 2.317zM84.096 13.075h-3.291a.954.954 0 0 0-.787.417l-4.539 6.686-1.924-6.425a.953.953 0 0 0-.912-.678h-3.234a.57.57 0 0 0-.541.754l3.625 10.638-3.408 4.811a.57.57 0 0 0 .465.9h3.287a.949.949 0 0 0 .781-.408l10.946-15.8a.57.57 0 0 0-.468-.895z" fill="#003087"/>
                <path d="M94.992 6.749h-6.84a.95.95 0 0 0-.938.802l-2.766 17.537a.569.569 0 0 0 .562.658h3.51a.665.665 0 0 0 .656-.562l.785-4.971a.95.95 0 0 1 .938-.803h2.164c4.506 0 7.105-2.18 7.785-6.5.307-1.89.012-3.375-.873-4.415-.971-1.142-2.694-1.746-4.983-1.746zm.789 6.405c-.373 2.454-2.248 2.454-4.062 2.454h-1.031l.725-4.583a.568.568 0 0 1 .562-.481h.473c1.234 0 2.4 0 3.002.704.359.42.468 1.044.331 1.906zM115.434 13.075h-3.273a.567.567 0 0 0-.562.481l-.145.916-.23-.332c-.709-1.029-2.289-1.373-3.867-1.373-3.619 0-6.709 2.741-7.311 6.586-.312 1.918.131 3.752 1.219 5.031 1 1.176 2.426 1.666 4.125 1.666 2.916 0 4.533-1.875 4.533-1.875l-.146.91a.57.57 0 0 0 .564.66h2.949a.95.95 0 0 0 .938-.803l1.771-11.209a.571.571 0 0 0-.565-.658zm-4.565 6.374c-.314 1.871-1.801 3.127-3.695 3.127-.949 0-1.711-.305-2.199-.883-.484-.574-.666-1.391-.514-2.301.297-1.855 1.805-3.152 3.67-3.152.93 0 1.686.309 2.184.892.501.589.699 1.411.554 2.317zM119.295 7.23l-2.807 17.858a.569.569 0 0 0 .562.658h2.822c.524 0 .969-.381.938-.803l2.768-17.536a.57.57 0 0 0-.562-.659h-3.158a.571.571 0 0 0-.563.482z" fill="#009cde"/>
                <path d="M7.266 29.154l.523-3.322-1.165-.027H1.061L4.927 1.292a.316.316 0 0 1 .314-.268h9.38c3.114 0 5.263.648 6.385 1.927.526.6.861 1.227 1.023 1.917.17.724.173 1.589.007 2.644l-.012.077v.676l.526.298a3.69 3.69 0 0 1 1.065.812c.45.513.741 1.165.864 1.938.127.795.085 1.741-.123 2.812-.24 1.232-.628 2.305-1.152 3.183a6.547 6.547 0 0 1-1.825 2.07c-.696.49-1.523.861-2.458 1.104-.907.237-1.945.357-3.083.357h-.734c-.524 0-1.033.188-1.434.528a2.249 2.249 0 0 0-.744 1.362l-.055.299-1.029 6.527-.047.239c-.012.076-.032.114-.059.139a.158.158 0 0 1-.101.038H7.266z" fill="#003087"/>
                <path d="M23.048 7.667c-.028.179-.06.362-.096.55-1.237 6.351-5.469 8.545-10.874 8.545H9.326c-.661 0-1.218.48-1.321 1.132L6.596 26.83l-.399 2.533a.704.704 0 0 0 .695.814h4.881c.578 0 1.069-.42 1.16-.99l.048-.248.919-5.832.059-.32c.09-.572.582-.992 1.16-.992h.73c4.729 0 8.431-1.92 9.513-7.476.452-2.321.218-4.259-.978-5.622a4.667 4.667 0 0 0-1.336-1.030z" fill="#009cde"/>
                <path d="M21.791 7.151a9.757 9.757 0 0 0-1.203-.267 15.284 15.284 0 0 0-2.426-.177h-7.352a1.172 1.172 0 0 0-1.159.992L8.05 17.605l-.045.289a1.336 1.336 0 0 1 1.321-1.132h2.752c5.405 0 9.637-2.195 10.874-8.545.037-.188.068-.371.096-.55a6.645 6.645 0 0 0-1.257-.516z" fill="#012169"/>
              </svg>
              Pay with PayPal
            </button>
            {/* ── WhatsApp (INR only) ── */}
            {isUPI && (
              <button onClick={handleUPIOrder} disabled={ordering}
                style={{ width: '100%', minHeight: 52, borderRadius: 980, background: 'transparent', border: '1px solid var(--pk-line-strong)', color: 'var(--pk-ink)', fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: ordering ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                onMouseEnter={e => { if (!ordering) (e.currentTarget.style.opacity = '0.7') }}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}>
                <MessageCircle size={16} />
                {ordering ? 'Opening WhatsApp...' : 'Order via WhatsApp'}
              </button>
            )}
          </div>
        )}

        <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--pk-ink-2)', marginTop: 20 }}>
          Questions? <a href={`https://wa.me/918111956481?text=${encodeURIComponent(`Hi! I have a question about ${product.name} (${selectedMonths} month${selectedMonths > 1 ? 's' : ''}, ${formatPrice(total, currencyCode)}).`)}`} target="_blank" rel="noreferrer" style={{ color: 'var(--pk-gold-dark)', fontWeight: 600, textUnderlineOffset: 3 }}>Chat with us</a>
        </p>
      </div>
    </div>
  )

  return (
    <div className="pk2" style={{ minHeight: '100vh' }}>
      <div className="pk2-wrap" style={{ paddingTop: 'clamp(40px, 6vw, 72px)', paddingBottom: 'clamp(72px, 10vw, 120px)' }}>

        {/* Back */}
        <Link href="/store" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minHeight: 44, color: 'var(--pk-ink-2)', textDecoration: 'none', fontSize: 14.5, fontWeight: 600, marginBottom: 40 }}>
          <ArrowLeft size={16} /> Back to Store
        </Link>

        <div className="pk-product-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', gap: 64, alignItems: 'start' }}>

          {/* ── Left col ── */}
          <div style={{ minWidth: 0 }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24, marginBottom: 32, flexWrap: 'wrap' }}>
              <div style={{ width: 80, height: 80, borderRadius: 20, background: 'var(--pk-paper-2)', border: '1px solid var(--pk-line)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                {iconSrc
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={iconSrc} alt={product.name} width={80} height={80} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
                  : <span style={{ fontSize: 28, fontWeight: 700, color: 'var(--pk-ink)' }}>{product.name[0]}</span>
                }
              </div>
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <h1 style={{ fontSize: 'clamp(32px, 4vw, 44px)', fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.035em', lineHeight: 1.1, marginBottom: 10 }}>{product.name}</h1>
                {product.badge && (
                  <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10 }}>{product.badge}</p>
                )}
                {product.stockOut && (
                  <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--pk-red)', marginBottom: 10 }}>Out of stock</p>
                )}
                <p style={{ fontSize: 16.5, color: 'var(--pk-ink-2)', lineHeight: 1.65, maxWidth: 560 }}>{product.description}</p>
                <button
                  type="button"
                  onClick={handleShare}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 7, minHeight: 44,
                    marginTop: 6, padding: 0, background: 'none', border: 'none',
                    color: shareState === 'copied' ? 'var(--pk-green)' : 'var(--pk-gold-dark)',
                    fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
                    textDecoration: 'underline', textUnderlineOffset: 3,
                  }}
                >
                  {shareState === 'copied' ? <Check size={15} aria-hidden /> : <Share2 size={15} aria-hidden />}
                  <span aria-live="polite">{shareState === 'copied' ? 'Link copied' : shareState === 'failed' ? 'Copy failed, try again' : 'Share this plan'}</span>
                </button>
              </div>
            </div>

            {/* Access type + key facts, as one plain line */}
            {product.tags.length > 0 && (
              <p style={{ fontSize: 14.5, color: 'var(--pk-ink-2)', marginBottom: 48 }}>
                {product.tags.join('  ·  ')}
              </p>
            )}

            {/* Features */}
            <div style={{ marginBottom: 56 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-gold-dark)', letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: 20 }}>What's included</p>
              <ul style={{ listStyle: 'none', display: 'grid', gap: 14, padding: 0, margin: 0 }}>
                {product.features.map(f => (
                  <li key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <Check size={18} color="var(--pk-green)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
                    <span style={{ fontSize: 15.5, color: 'var(--pk-ink-2)', lineHeight: 1.6 }}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Trust lines */}
            <div style={{ borderBottom: '1px solid var(--pk-line)' }}>
              {[
                { icon: <Zap size={17} />, label: 'WhatsApp Delivery', sub: 'Usually within 5 minutes' },
                { icon: <Shield size={17} />, label: 'If It Stops Working', sub: 'We fix it and add back lost days' },
                { icon: <Clock size={17} />, label: 'Support 10 AM–10 PM IST', sub: 'Every day on WhatsApp' },
              ].map(b => (
                <div key={b.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 24px', padding: '22px 4px', borderTop: '1px solid var(--pk-line)' }}>
                  <p style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15.5, fontWeight: 600, color: 'var(--pk-ink)' }}>
                    <span aria-hidden style={{ color: 'var(--pk-gold-dark)', display: 'flex' }}>{b.icon}</span>
                    {b.label}
                  </p>
                  <p style={{ fontSize: 14.5, color: 'var(--pk-ink-2)' }}>{b.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right col, Order card (PayPalScriptProvider lives here for non-INR) ── */}
          {orderCard}
        </div>
      </div>
      {/* Sticky buy bar, mobile only (see globals.css) */}
      {!product.stockOut && (
        <div className="pk-mobile-buybar">
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--pk-ink)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</p>
            <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: 0 }}>{formatPrice(total, currencyCode)} · {selectedMonths} month{selectedMonths > 1 ? 's' : ''}</p>
          </div>
          <button onClick={handleAddToCart} style={{ minHeight: 48, padding: '0 24px', borderRadius: 980, background: 'var(--pk-ink)', color: 'var(--pk-on-primary)', border: '1px solid var(--pk-ink)', fontSize: 15, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', flexShrink: 0 }}>
            {inCart || cartAdded ? 'Added ✓' : 'Add to Bag'}
          </button>
        </div>
      )}
    </div>
  )
}
