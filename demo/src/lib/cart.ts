import type { Category, Media, Product } from '@/payload-types'
import type { RegionCode } from './constants'
import { roundMoney, unitPrice, unitWeightKg } from './pricing'
import { getCustomer, getPayloadClient, getPricing, getRegion, priceIn, readCart, regionProductWhere } from './site'

export type CartRow = {
  product: Product
  image: Media | null
  categorySlug: string | null
  qty: number
  unitPrice: number | null
  lineTotal: number | null
  tierDiscount: number
}

/** Корзина с ценами, посчитанными на сервере по прайсу страны (тот же расчёт, что и при оформлении). */
export async function loadCart() {
  const region = await getRegion()
  const code = region.code as RegionCode
  const digits = region.fractionDigits ?? 2
  const lines = await readCart()
  const { tiers, managerLimit } = await getPricing()
  const customer = await getCustomer()
  const payload = await getPayloadClient()
  const res = lines.length
    ? await payload.find({ collection: 'products', where: await regionProductWhere(code, [{ id: { in: lines.map((l) => l.id) } }]), depth: 1, limit: lines.length, pagination: false })
    : { docs: [] as Product[] }

  const rows: CartRow[] = []
  let subtotal = 0
  let weight = 0
  let missing = false
  for (const l of lines) {
    const p = (res.docs as Product[]).find((d) => d.id === l.id)
    if (!p) continue
    const qty = Math.max(l.qty, p.minOrder ?? 1)
    const base = priceIn(p, code)
    const up = unitPrice(base, qty, tiers, 0, digits)
    const lt = up == null ? null : roundMoney(up * qty, digits)
    if (lt == null) missing = true
    else subtotal += lt
    weight += unitWeightKg(p as never) * qty
    const td = tiers.reduce((b, t) => (qty >= t.minQty && t.discount > b ? t.discount : b), 0)
    rows.push({
      product: p,
      image: (p.images?.[0] && typeof p.images[0] === 'object' ? p.images[0] : null) as Media | null,
      categorySlug: typeof p.category === 'object' ? ((p.category as Category).slug ?? null) : null,
      qty,
      unitPrice: up,
      lineTotal: lt,
      tierDiscount: td,
    })
  }
  subtotal = roundMoney(subtotal, digits)
  const discountPct = customer?.discount ?? 0
  const discount = roundMoney((subtotal * discountPct) / 100, digits)
  const hidden = lines.length - rows.length
  return { region, rows, subtotal, discountPct, discount, weight, missing, customer, managerLimit, hidden }
}
