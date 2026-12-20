const PRODUCTS: Record<string, number> = {
  netflix:  149,
  spotify:   99,
  youtube:   89,
  chatgpt:  899,
  disney:   129,
  canva:    199,
  amazon:   149,
  linkedin: 599,
  appletv:   99,
}

const DURATIONS: Record<number, number> = {
  1:  1.0,
  3:  2.7,
  6:  5.2,
  12: 9.5,
}

const CURRENCY_RATES: Record<string, number> = {
  INR: 1, USD: 0.012, AED: 0.044, GBP: 0.0095, AUD: 0.018,
  SGD: 0.016, CAD: 0.016, EUR: 0.011, MYR: 0.056,
  QAR: 0.044, SAR: 0.045, KWD: 0.0037,
}

export function calcServerPrice(productId: string, durationMonths: number, currency: string) {
  const baseINR = PRODUCTS[productId] ?? 149
  const mult    = DURATIONS[durationMonths] ?? 1.0
  const rate    = CURRENCY_RATES[currency] ?? 1
  const totalINR = Math.round(baseINR * mult)
  const total    = currency === 'INR' ? totalINR : parseFloat((totalINR * rate).toFixed(2))
  return { expectedTotal: total, currency }
}

/**
 * Catalogue-aware price, mirroring the cart client (useCatalogue merge +
 * itemTotal in checkout/cart): admin customPrice/discount and per-currency
 * customPrices overrides from the catalogue/config document, plus custom
 * products added by admin. Returns null when the product, duration or
 * currency is not one the server can price, so callers can reject instead
 * of guessing a price for a payment verification.
 */
export function calcCataloguePrice(
  productId: string,
  durationMonths: number,
  currency: string,
  catalogue: Record<string, any>,
): { expectedTotal: number; currency: string } | null {
  const mult = DURATIONS[durationMonths]
  const rate = CURRENCY_RATES[currency]
  if (mult === undefined || rate === undefined) return null

  const override = (catalogue && typeof catalogue[productId] === 'object' && catalogue[productId]) || {}

  const customMonthly = override.customPrices?.[currency]
  if (typeof customMonthly === 'number' && Number.isFinite(customMonthly) && customMonthly >= 0) {
    return { expectedTotal: parseFloat((customMonthly * mult).toFixed(2)), currency }
  }

  let baseINR: number
  if (productId in PRODUCTS) {
    baseINR = override.customPrice ?? PRODUCTS[productId]
  } else if (override.isCustom) {
    baseINR = override.customPrice ?? override.basePrice
  } else {
    return null
  }
  if (typeof baseINR !== 'number' || !Number.isFinite(baseINR) || baseINR <= 0) return null

  const discount = typeof override.discount === 'number' ? override.discount : 0
  const effectiveINR = Math.round(baseINR * (1 - discount / 100))
  if (effectiveINR <= 0) return null

  const totalINR = Math.round(effectiveINR * mult)
  const total = currency === 'INR' ? totalINR : parseFloat((totalINR * rate).toFixed(2))
  return { expectedTotal: total, currency }
}

export function verifyPrice(
  productId: string, durationMonths: number, currency: string, submittedTotal: number, tolerancePercent = 2
): boolean {
  const { expectedTotal } = calcServerPrice(productId, durationMonths, currency)
  const diff = Math.abs(submittedTotal - expectedTotal) / expectedTotal
  return diff <= tolerancePercent / 100
}
