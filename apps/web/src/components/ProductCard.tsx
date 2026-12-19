'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, ShoppingBag } from 'lucide-react'
import { CATEGORIES } from '@primekeys/shared'
import { useCurrency } from '@/context/CurrencyContext'
import { useCart } from '@/context/CartContext'
import type { CatalogueProduct } from '@/hooks/useCatalogue'
import { getProductPricing } from '@/lib/productPrice'
import { BrandLogo } from './BrandLogo'

export function ProductCard({ product }: { product: CatalogueProduct }) {
  const { currencyCode } = useCurrency()
  const { addToCart, items, openCart } = useCart()
  const [added, setAdded] = useState(false)

  const pricing = getProductPricing(product, currencyCode)
  const isStockOut = product.stockOut || false
  const oneMonthOut = (product.stockOutDurations || []).includes('1 Month')
  const inCart = items.some(i => i.product.id === product.id)
  const categoryLabel = CATEGORIES.find(c => c.id === product.category)?.label
  const tags = (product.tags || []).slice(0, 2)

  const handleAdd = () => {
    if (isStockOut || oneMonthOut) return
    if (inCart) {
      openCart()
      return
    }
    addToCart(product, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  const badge = isStockOut
    ? <span className="pk-card-badge pk-card-badge-out">Out of stock</span>
    : pricing.savingsPct
      ? <span className="pk-card-badge">Save {pricing.savingsPct}%</span>
      : (product.discount || 0) > 0
        ? <span className="pk-card-badge">{product.discount}% off</span>
        : product.badge
          ? <span className="pk-card-badge pk-card-badge-neutral">{product.badge}</span>
          : null

  return (
    <article className={`pk-card${isStockOut ? ' pk-card-out' : ''}`}>
      <div className="pk-card-top">
        <BrandLogo id={product.id} name={product.name} customLogo={product.customLogo} />
        <div style={{ minWidth: 0 }}>
          <h3 className="pk-card-name">
            <Link href={`/store/${product.id}`}>{product.name}</Link>
          </h3>
          {categoryLabel && <p className="pk-card-cat">{categoryLabel}</p>}
        </div>
        {badge}
      </div>

      {product.description && product.description !== product.name && (
        <p className="pk-card-desc">{product.description}</p>
      )}

      {tags.length > 0 && (
        <ul className="pk-card-tags" aria-label={`${product.name} highlights`}>
          {tags.map(tag => <li key={tag}>{tag}</li>)}
        </ul>
      )}

      {pricing.displayMarket && pricing.displaySavings && (
        <p className="pk-card-compare">
          <span>Official price <s>{pricing.displayMarket}/mo</s></span>
          <strong>You save {pricing.displaySavings}/mo</strong>
        </p>
      )}

      <div className="pk-card-foot">
        <p className="pk-card-price-label">From</p>
        <p className="pk-card-price">
          {pricing.displayPrice}<small>/month</small>
          {pricing.displayOriginal && <s>{pricing.displayOriginal}</s>}
        </p>
        <div className="pk-card-actions">
          <Link href={`/store/${product.id}`} className="pk-card-view">
            View plans
          </Link>
          <button
            type="button"
            className="pk-card-add"
            onClick={handleAdd}
            disabled={isStockOut || oneMonthOut}
            aria-label={
              isStockOut
                ? `${product.name} is out of stock`
                : oneMonthOut
                  ? `${product.name} 1-month plan is out of stock, view other durations`
                  : inCart
                    ? `${product.name} is in your bag, open bag`
                    : `Add ${product.name} 1 month to bag`
            }
          >
            {inCart || added ? <Check size={15} aria-hidden /> : <ShoppingBag size={15} aria-hidden />}
            {isStockOut ? 'Out of stock' : oneMonthOut ? '1 mo unavailable' : inCart ? 'In bag' : added ? 'Added' : 'Add 1 mo'}
          </button>
        </div>
      </div>
    </article>
  )
}
