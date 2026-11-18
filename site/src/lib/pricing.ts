import { SITE } from './site'

/** Ступень скидки за объём: от скольки упаковок (коробок). Товар без упаковки — штучно, упаковка = 1 */
export type Tier = { packs: number; discount: number }

/** Скидка от объёма в упаковках (демо). В рабочей версии — из ERP. */
export const TIERS: Tier[] = [
  { packs: 10, discount: 3 },
  { packs: 30, discount: 6 },
  { packs: 100, discount: 10 },
]

/** Упаковка товара: сколько единиц в коробке; 1 — продаётся поштучно */
export const packOf = (step: number) => (step > 1 ? step : 1)
/** Как называть упаковку: своя тара — в коробках, остальное — в упаковках */
export const packWord = (own: boolean) => (own ? 'кор.' : 'уп.')

export const roundMoney = (v: number, digits = SITE.digits) => {
  const f = 10 ** digits
  return Math.round(v * f) / f
}

/** Скидка за объём: qty — в единицах товара, pack — единиц в упаковке */
export const tierDiscount = (qty: number, pack = 1, tiers: Tier[] = TIERS) =>
  tiers.reduce((best, t) => (qty >= t.packs * packOf(pack) && t.discount > best ? t.discount : best), 0)

/** Следующая ступень: сколько упаковок и единиц нужно до неё */
export const nextTier = (qty: number, pack = 1, tiers: Tier[] = TIERS) => {
  const t = tiers.filter((x) => x.packs * packOf(pack) > qty).sort((a, b) => a.packs - b.packs)[0]
  return t ? { ...t, minQty: t.packs * packOf(pack) } : undefined
}

/** Цена за единицу со скидкой от объёма. */
export function unitPrice(base: number, qty: number, pack = 1) {
  return roundMoney(base * (1 - tierDiscount(qty, pack) / 100))
}

/** Цена цветного варианта: наценка в процентах к базовой */
export const withMarkup = (base: number, markup: number) => (markup ? roundMoney(base * (1 + markup / 100)) : base)

export function formatMoney(value: number, digits = SITE.digits) {
  return `${value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${SITE.symbol}`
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
