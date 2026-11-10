import { REGIONS, type RegionCode } from './regions'

export type Prices = { by: number; ru: number; kz: number }
export type Tier = { minQty: number; discount: number }

/** Скидка от объёма (демо). В рабочей версии — из ERP. */
export const TIERS: Tier[] = [
  { minQty: 500, discount: 3 },
  { minQty: 2000, discount: 6 },
  { minQty: 10000, discount: 10 },
]

export const roundMoney = (v: number, digits = 2) => {
  const f = 10 ** digits
  return Math.round(v * f) / f
}

export const tierDiscount = (qty: number, tiers: Tier[] = TIERS) =>
  tiers.reduce((best, t) => (qty >= t.minQty && t.discount > best ? t.discount : best), 0)

export const nextTier = (qty: number, tiers: Tier[] = TIERS) => tiers.filter((t) => t.minQty > qty).sort((a, b) => a.minQty - b.minQty)[0]

/** Цена за единицу со скидкой от объёма. */
export function unitPrice(base: number, qty: number, region: RegionCode) {
  return roundMoney(base * (1 - tierDiscount(qty) / 100), REGIONS[region].digits)
}

export function formatMoney(value: number, region: RegionCode, digits?: number) {
  const r = REGIONS[region]
  const d = digits ?? r.digits
  return `${value.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d })} ${r.symbol}`
}

export const fmtQty = (n: number) => n.toLocaleString('ru-RU')

/** Ориентировочный вес единицы, кг — для предварительного расчёта доставки. */
export function unitWeightKg(t: { packKg?: number; packL?: number; rollWidth?: number; rollLength?: number; density?: number; volume?: number } = {}) {
  if (t.packKg) return t.packKg
  if (t.packL) return t.packL * 0.45
  if (t.rollWidth && t.rollLength) return (t.rollWidth * t.rollLength * (t.density || 100)) / 1000
  if (t.volume) return Math.max(0.015, t.volume * 0.035)
  return 0.25
}

/** Количество кратно шагу и не меньше минимальной партии. */
export function normalizeQty(qty: number, minOrder: number, step: number) {
  const q = Math.max(minOrder, Math.floor(qty) || minOrder)
  return step > 1 ? Math.ceil(q / step) * step : q
}
