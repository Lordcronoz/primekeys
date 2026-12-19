'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { MessageCircle, Search } from 'lucide-react'
import { CATEGORIES } from '@primekeys/shared'
import { useCatalogue } from '@/hooks/useCatalogue'
import { useCurrency } from '@/context/CurrencyContext'
import { ProductCard } from '@/components/ProductCard'
import { getProductPricing } from '@/lib/productPrice'

type SortId = 'recommended' | 'price-asc' | 'price-desc' | 'savings' | 'name'

const SORTS: { id: SortId; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'savings', label: 'Biggest saving vs official' },
  { id: 'name', label: 'Name A–Z' },
]

export function StoreBrowser({
  initialCategory = 'all',
  initialQuery = '',
  lockCategory = false,
}: {
  initialCategory?: string
  initialQuery?: string
  lockCategory?: boolean
}) {
  const products = useCatalogue()
  const { currencyCode } = useCurrency()
  const [category, setCategory] = useState(initialCategory)
  const [query, setQuery] = useState(initialQuery)
  const [sort, setSort] = useState<SortId>('recommended')
  const [inStockOnly, setInStockOnly] = useState(false)

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: products.length }
    for (const p of products) map[p.category] = (map[p.category] || 0) + 1
    return map
  }, [products])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = products.filter(p => {
      if (category !== 'all' && p.category !== category) return false
      if (inStockOnly && p.stockOut) return false
      if (!q) return true
      const haystack = [p.name, p.description, p.category, ...(p.tags || [])]
        .join(' ')
        .toLowerCase()
      return q.split(/\s+/).every(word => haystack.includes(word))
    })

    const price = (p: (typeof products)[number]) =>
      getProductPricing(p, currencyCode).perMonth
    const savings = (p: (typeof products)[number]) =>
      getProductPricing(p, currencyCode).savingsPct ?? -1

    return [...filtered].sort((a, b) => {
      // Out-of-stock always sinks, whatever the sort.
      if (!!a.stockOut !== !!b.stockOut) return a.stockOut ? 1 : -1
      switch (sort) {
        case 'price-asc': return price(a) - price(b)
        case 'price-desc': return price(b) - price(a)
        case 'savings': return savings(b) - savings(a)
        case 'name': return a.name.localeCompare(b.name)
        default: {
          const score = (p: typeof a) =>
            (p.featured ? 0 : 2) + (p.badge ? 0 : 1)
          return score(a) - score(b)
        }
      }
    })
  }, [products, category, query, sort, inStockOnly, currencyCode])

  const hasFilters = query.trim() !== '' || inStockOnly || (!lockCategory && category !== 'all')

  const clearFilters = () => {
    setQuery('')
    setInStockOnly(false)
    if (!lockCategory) setCategory('all')
  }

  return (
    <>
      <div className="pk2-toolbar">
        <div className="pk2-wrap">
          <div className="pk2-toolbar-row">
            <div className="pk2-search">
              <Search size={17} aria-hidden />
              <label htmlFor="store-search" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                Search subscriptions
              </label>
              <input
                id="store-search"
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search Netflix, Spotify, ChatGPT…"
                autoComplete="off"
              />
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
              Sort
              <select
                className="pk2-select"
                value={sort}
                onChange={e => setSort(e.target.value as SortId)}
                aria-label="Sort subscriptions"
              >
                {SORTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <button
              type="button"
              className="pk2-toggle"
              aria-pressed={inStockOnly}
              onClick={() => setInStockOnly(v => !v)}
            >
              In stock only
            </button>
            {hasFilters && (
              <button type="button" className="pk2-toggle" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          <div className="pk2-pills pk-scroll-row" role="group" aria-label="Filter by category">
            {CATEGORIES.map(c =>
              lockCategory ? (
                <Link
                  key={c.id}
                  href={c.id === 'all' ? '/store' : `/store/category/${c.id}`}
                  className={`pk2-pill${category === c.id ? ' pk2-pill-active' : ''}`}
                  aria-current={category === c.id ? 'page' : undefined}
                >
                  {c.label} <small>{counts[c.id] || 0}</small>
                </Link>
              ) : (
                <button
                  key={c.id}
                  type="button"
                  className="pk2-pill"
                  aria-pressed={category === c.id}
                  onClick={() => setCategory(c.id)}
                >
                  {c.label} <small>{counts[c.id] || 0}</small>
                </button>
              ),
            )}
          </div>
        </div>
      </div>

      <div className="pk2-wrap" style={{ paddingBottom: 72 }}>
        <p className="pk2-results-line" role="status">
          {visible.length} {visible.length === 1 ? 'subscription' : 'subscriptions'}
          {category !== 'all' && ` in ${CATEGORIES.find(c => c.id === category)?.label || category}`}
          {query.trim() && <> matching &ldquo;{query.trim()}&rdquo;</>}
          {' · '}prices per month on a 1-month plan, in {currencyCode}
        </p>

        {visible.length === 0 ? (
          <div className="pk2-empty">
            <h2 style={{ fontSize: 22, letterSpacing: '-.02em', marginBottom: 10 }}>
              Nothing matches that — yet.
            </h2>
            <p className="pk2-small" style={{ maxWidth: 460, margin: '0 auto 22px' }}>
              Try a shorter search, or ask us on WhatsApp. We add products through the
              catalogue regularly and will tell you honestly if we can get what you want.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="pk2-btn pk2-btn-ghost" onClick={clearFilters}>
                Clear search &amp; filters
              </button>
              <a
                href={`https://wa.me/918111956481?text=${encodeURIComponent(`Hi! Do you sell ${query.trim() || 'this subscription'}?`)}`}
                target="_blank"
                rel="noreferrer"
                className="pk2-btn pk2-btn-wa"
              >
                <MessageCircle size={16} aria-hidden /> Ask on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="pk2-grid">
            {visible.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        <div className="pk2-note" style={{ marginTop: 40 }}>
          <strong style={{ color: 'var(--pk-ink)' }}>Want something that is not listed, or buying for a team?</strong>{' '}
          Message us on{' '}
          <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
            WhatsApp
          </a>{' '}
          with the product and duration. Support hours are 10 AM–10 PM IST, every day.
          Not sure how shared access works?{' '}
          <Link href="/guides/shared-vs-private-subscriptions" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>
            Read this first
          </Link>.
        </div>
      </div>
    </>
  )
}
