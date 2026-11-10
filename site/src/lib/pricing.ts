import { PRICE_FIELD, type RegionCode } from './constants'

export type Tier = { minQty: number; discount: number }

export type PricedProduct = {
  priceBy?: number | null
  priceRu?: number | null
  priceKz?: number | null
  tech?: {
    volume?: number | null
    packKg?: number | null
    packL?: number | null
    rollWidth?: number | null
    rollLength?: number | null
    density?: number | null
  } | null
  category?: unknown
}

export const regionPrice = (p: PricedProduct, region: RegionCode): number | null => {
  const v = p[PRICE_FIELD[region]]
  return typeof v === 'number' ? v : null
}

export const roundMoney = (v: number, digits = 2) => {
  const f = 10 ** digits
  return Math.round(v * f) / f
}

/** Наибольшая скидка из порогов, которых достигло количество. */
export const tierDiscount = (qty: number, tiers: Tier[] = []) =>
  tiers.reduce((best, t) => (qty >= t.minQty && t.discount > best ? t.discount : best), 0)

/** Цена за единицу с учётом скидки от объёма и индивидуальной скидки клиента. */
export function unitPrice(base: number | null, qty: number, tiers: Tier[], customerDiscount = 0, digits = 2) {
  if (base == null) return null
  const d = Math.min(40, tierDiscount(qty, tiers) + (customerDiscount || 0))
  return roundMoney(base * (1 - d / 100), digits)
}

/** Ориентировочный вес единицы, кг — для предварительного расчёта доставки. */
export function unitWeightKg(p: PricedProduct): number {
  const t = p.tech ?? {}
  if (t.packKg) return t.packKg
  if (t.packL) return t.packL * 0.45
  if (t.rollWidth && t.rollLength) return (t.rollWidth * t.rollLength * (t.density || 100)) / 1000
  if (t.volume) return Math.max(0.015, t.volume * 0.035)
  return 0.25
}

export function formatMoney(value: number | null | undefined, currency: { symbol: string; digits: number }) {
  if (value == null) return null
  const s = value.toLocaleString('ru-RU', { minimumFractionDigits: currency.digits, maximumFractionDigits: currency.digits })
  return `${s} ${currency.symbol}`
}
