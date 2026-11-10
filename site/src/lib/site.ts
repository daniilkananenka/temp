import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'
import type { Customer, Media, Product, Region } from '@/payload-types'
import { CART_COOKIE, CUSTOMER_COOKIE, PRICE_FIELD, REGION_CODES, REGION_COOKIE, type RegionCode } from './constants'
import { loadCategoryTree, visibleCategories, withDescendants, type CategoryNode } from './category-tree'
import type { Tier } from './pricing'

export const getPayloadClient = cache(() => getPayload({ config }))

// ---------- Регион ----------
export const getRegionCode = cache(async (): Promise<RegionCode> => {
  const v = (await cookies()).get(REGION_COOKIE)?.value as RegionCode | undefined
  return v && (REGION_CODES as readonly string[]).includes(v) ? v : 'by'
})

export const getAllRegions = cache(async () => {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'regions', limit: 10, depth: 0, sort: 'code' })
  return res.docs as Region[]
})

export const getRegion = cache(async (): Promise<Region> => {
  const code = await getRegionCode()
  const all = await getAllRegions()
  return all.find((r) => r.code === code) ?? all[0]
})

export type Currency = { symbol: string; digits: number; code: string }
export const currencyOf = (r: Region): Currency => ({ symbol: r.currencySymbol, digits: r.fractionDigits ?? 2, code: r.currency })

export const priceIn = (p: Pick<Product, 'priceBy' | 'priceRu' | 'priceKz'>, region: RegionCode): number | null => {
  const v = p[PRICE_FIELD[region]]
  return typeof v === 'number' ? v : null
}

export const getPricing = cache(async () => {
  const payload = await getPayloadClient()
  const g = await payload.findGlobal({ slug: 'pricing', depth: 0 })
  return {
    tiers: ((g.tiers ?? []) as { minQty: number; discount: number }[]).map((t) => ({ minQty: t.minQty, discount: t.discount })) as Tier[],
    managerLimit: g.managerLimit ?? 3,
  }
})

// ---------- Клиент (личный кабинет) ----------
// Отдельная cookie, чтобы вход в кабинет не выкидывал сотрудника из админки в том же браузере.
export const getCustomer = cache(async (): Promise<Customer | null> => {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value
  if (!token) return null
  const payload = await getPayloadClient()
  try {
    const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
    if (user && (user as { collection?: string }).collection === 'customers') return user as unknown as Customer
  } catch {
    /* истёкший токен */
  }
  return null
})

// ---------- Корзина (cookie: [[productId, qty], …]) ----------
export type CartLine = { id: number; qty: number }
export const readCart = cache(async (): Promise<CartLine[]> => {
  const raw = (await cookies()).get(CART_COOKIE)?.value
  if (!raw) return []
  try {
    const arr = JSON.parse(raw) as [number, number][]
    return arr.filter((x) => Number.isFinite(x[0]) && x[1] > 0).map(([id, qty]) => ({ id: Number(id), qty: Math.floor(qty) }))
  } catch {
    return []
  }
})

// ---------- Каталог ----------
export const getCategories = cache(async () => {
  const payload = await getPayloadClient()
  const region = await getRegionCode()
  return visibleCategories(payload, region)
})

export async function regionProductWhere(region: RegionCode, extra: Where[] = [], categoryIds?: number[]): Promise<Where> {
  const payload = await getPayloadClient()
  const visible = (await visibleCategories(payload, region)).map((c) => c.id)
  const ids = categoryIds ? categoryIds.filter((id) => visible.includes(id)) : visible
  return {
    and: [{ category: { in: ids.length ? ids : [-1] } }, { visibleIn: { in: [region] } }, ...extra],
  }
}

export async function categoryWithChildren(slug: string): Promise<{ node: CategoryNode; ids: number[]; all: CategoryNode[] } | null> {
  const payload = await getPayloadClient()
  const region = await getRegionCode()
  const all = await loadCategoryTree(payload)
  const node = all.find((c) => c.slug === slug)
  if (!node || !node.effective.includes(region)) return null
  return { node, ids: withDescendants(all, node.id), all }
}

/** Товар, видимый в текущей стране, или null (служебные и скрытые позиции дают 404). */
export async function getVisibleProduct(slug: string): Promise<Product | null> {
  const payload = await getPayloadClient()
  const region = await getRegionCode()
  const where = await regionProductWhere(region, [{ slug: { equals: slug } }])
  const res = await payload.find({ collection: 'products', where, limit: 1, depth: 1 })
  return (res.docs[0] as Product | undefined) ?? null
}

export const mainImage = (p: Pick<Product, 'images'>): Media | null => {
  const first = p.images?.[0]
  return first && typeof first === 'object' ? (first as Media) : null
}
export const imgCard = (m: Media | null | undefined) => (m ? m.sizes?.card?.url || m.url || null : null)
export const imgWide = (m: Media | null | undefined) => (m ? m.sizes?.wide?.url || m.url || null : null)

export const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
