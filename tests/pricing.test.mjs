// Pricing parity: the storefront (packages/shared) and the server
// verifier (apps/web/src/lib/backend/pricing.ts) must agree on every
// product, duration and currency, or checkout verification breaks.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PRODUCTS, DURATIONS, CURRENCIES, calcPrice } from '../packages/shared/index.ts'
import { calcServerPrice, calcCataloguePrice, verifyPrice } from '../apps/web/src/lib/backend/pricing.ts'

test('duration multipliers are the agreed set and get cheaper per month', () => {
  assert.deepEqual(
    DURATIONS.map(d => [d.months, d.mult]),
    [[1, 1.0], [3, 2.7], [6, 5.2], [12, 9.5]],
  )
  for (const d of DURATIONS) {
    assert.ok(d.mult <= d.months, `${d.months} months must not cost more than paying monthly`)
    assert.ok(d.mult / d.months <= 1)
  }
})

test('per-month price is total divided by months, within rounding', () => {
  for (const p of PRODUCTS) {
    let previousPerMonth = Infinity
    for (const d of DURATIONS) {
      const { total, perMonth } = calcPrice(p.baseINR, d.months, 'INR')
      assert.equal(total, Math.round(p.baseINR * d.mult), `${p.id} ${d.months}mo total`)
      assert.ok(Math.abs(perMonth - total / d.months) <= 0.5, `${p.id} ${d.months}mo per-month`)
      assert.ok(perMonth <= previousPerMonth, `${p.id} longer plan must not cost more per month`)
      previousPerMonth = perMonth
    }
  }
})

test('server price matches storefront price for every product, duration, currency', () => {
  for (const p of PRODUCTS) {
    for (const d of DURATIONS) {
      for (const currency of Object.keys(CURRENCIES)) {
        const storefront = calcPrice(p.baseINR, d.months, currency).total
        const server = calcServerPrice(p.id, d.months, currency).expectedTotal
        assert.equal(server, storefront, `${p.id} ${d.months}mo ${currency}`)
        const catalogue = calcCataloguePrice(p.id, d.months, currency, {})
        assert.equal(catalogue?.expectedTotal, storefront, `catalogue ${p.id} ${d.months}mo ${currency}`)
      }
    }
  }
})

test('catalogue overrides: custom price, discount, per-currency price, custom product', () => {
  // Admin custom monthly price replaces the base price.
  assert.equal(
    calcCataloguePrice('netflix', 3, 'INR', { netflix: { customPrice: 200 } })?.expectedTotal,
    Math.round(200 * 2.7),
  )
  // Discount applies to the monthly price before the duration multiplier.
  assert.equal(
    calcCataloguePrice('netflix', 1, 'INR', { netflix: { discount: 10 } })?.expectedTotal,
    Math.round(149 * 0.9),
  )
  // Per-currency override is a monthly price in that currency.
  assert.equal(
    calcCataloguePrice('netflix', 6, 'USD', { netflix: { customPrices: { USD: 2 } } })?.expectedTotal,
    parseFloat((2 * 5.2).toFixed(2)),
  )
  // Admin-added custom products price from their stored base price.
  assert.equal(
    calcCataloguePrice('custom-thing', 12, 'INR', { 'custom-thing': { isCustom: true, basePrice: 100 } })?.expectedTotal,
    950,
  )
})

test('catalogue pricing refuses what it cannot price instead of guessing', () => {
  assert.equal(calcCataloguePrice('nope', 1, 'INR', {}), null)
  assert.equal(calcCataloguePrice('netflix', 2, 'INR', {}), null)
  assert.equal(calcCataloguePrice('netflix', 1, 'XXX', {}), null)
  assert.equal(calcCataloguePrice('netflix', 1, 'INR', { netflix: { customPrice: -5 } }), null)
})

test('verifyPrice accepts within tolerance and rejects outside it', () => {
  const { expectedTotal } = calcServerPrice('spotify', 6, 'INR')
  assert.equal(verifyPrice('spotify', 6, 'INR', expectedTotal), true)
  assert.equal(verifyPrice('spotify', 6, 'INR', expectedTotal * 1.01), true)
  assert.equal(verifyPrice('spotify', 6, 'INR', expectedTotal * 1.1), false)
  assert.equal(verifyPrice('spotify', 6, 'INR', 1), false)
})
