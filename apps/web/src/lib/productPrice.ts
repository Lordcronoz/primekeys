import { calcPrice, CURRENCIES } from '@primekeys/shared'
import type { CatalogueProduct } from '@/hooks/useCatalogue'

/**
 * Single source for the per-month price shown on cards, the homepage and
 * store sorting. This preserves the formula ProductCard already used:
 * per-currency admin override (with discount applied), otherwise the
 * catalogue effective INR price converted with the shared currency rates.
 */
export function getProductPricing(product: CatalogueProduct, currencyCode: string) {
  const customMonthlyPrice = product.customPrices?.[currencyCode]
  const perMonth = customMonthlyPrice !== undefined
    ? parseFloat((customMonthlyPrice * (1 - (product.discount || 0) / 100)).toFixed(2))
    : calcPrice(product.effectiveINR, 1, currencyCode).perMonth

  const originalPerMonth = (product.discount || 0) === 0
    ? null
    : customMonthlyPrice !== undefined
      ? parseFloat(customMonthlyPrice.toFixed(2))
      : calcPrice(product.customPrice ?? product.baseINR, 1, currencyCode).perMonth

  const marketPerMonth = !product.marketPriceINR
    ? null
    : currencyCode === 'INR'
      ? product.marketPriceINR
      : parseFloat((product.marketPriceINR * (CURRENCIES[currencyCode] || CURRENCIES.INR).rate).toFixed(2))

  const savingsPct = marketPerMonth && perMonth < marketPerMonth
    ? Math.round((1 - perMonth / marketPerMonth) * 100)
    : null
  const savingsAmount = marketPerMonth && perMonth < marketPerMonth
    ? marketPerMonth - perMonth
    : null

  const symbols: Record<string, string> = {
    USD: '$', AED: 'AED ', GBP: '£', EUR: '€', AUD: 'A$', SGD: 'S$',
    CAD: 'C$', MYR: 'RM ', QAR: 'QAR ', SAR: 'SAR ', KWD: 'KWD ',
  }
  const symbol = currencyCode === 'INR' ? '₹' : (symbols[currencyCode] || `${currencyCode} `)
  const format = (n: number) =>
    currencyCode === 'INR' ? `₹${Math.round(n).toLocaleString('en-IN')}` : `${symbol}${parseFloat(n.toFixed(2))}`

  return {
    perMonth,
    originalPerMonth,
    marketPerMonth,
    savingsPct,
    savingsAmount,
    displayPrice: format(perMonth),
    displayOriginal: originalPerMonth === null ? null : format(originalPerMonth),
    displayMarket: marketPerMonth === null ? null : format(marketPerMonth),
    displaySavings: savingsAmount === null ? null : format(savingsAmount),
  }
}
