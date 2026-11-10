import type { Payload } from 'payload'
import { REGION_CODES, type RegionCode } from './constants'

export type MediaRef = {
  id: number
  url?: string | null
  alt?: string | null
  sizes?: { card?: { url?: string | null } | null; wide?: { url?: string | null } | null } | null
}

export type CategoryNode = {
  id: number
  title: string
  slug: string
  parent: number | null
  visibleIn: RegionCode[]
  isInternal: boolean
  sort: number
  description: string | null
  image: MediaRef | null
  /** В каких странах категория реально видна с учётом всех родителей. */
  effective: RegionCode[]
}

let cache: { at: number; nodes: CategoryNode[] } | null = null
const TTL = 10_000

export function invalidateCategoryTree() {
  cache = null
}

const idOf = (v: unknown): number | null =>
  v == null ? null : typeof v === 'object' ? ((v as { id?: number }).id ?? null) : Number(v)

export async function loadCategoryTree(payload: Payload): Promise<CategoryNode[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.nodes
  const res = await payload.find({
    collection: 'categories',
    limit: 1000,
    pagination: false,
    depth: 1,
    sort: 'sort',
    overrideAccess: true,
  })
  const raw = res.docs as unknown as Array<Record<string, unknown>>
  const nodes: CategoryNode[] = raw.map((d) => ({
    id: Number(d.id),
    title: String(d.title ?? ''),
    slug: String(d.slug ?? ''),
    parent: idOf(d.parent),
    visibleIn: ((d.visibleIn as RegionCode[] | null) ?? []).filter(Boolean),
    isInternal: Boolean(d.isInternal),
    sort: Number(d.sort ?? 0),
    description: (d.description as string | null) ?? null,
    image: d.image && typeof d.image === 'object' ? (d.image as MediaRef) : null,
    effective: [],
  }))
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const memo = new Map<number, RegionCode[]>()
  const resolve = (n: CategoryNode, depth = 0): RegionCode[] => {
    if (memo.has(n.id)) return memo.get(n.id)!
    if (n.isInternal || depth > 20) {
      memo.set(n.id, [])
      return []
    }
    let own = n.visibleIn
    if (n.parent != null) {
      const p = byId.get(n.parent)
      const pe = p ? resolve(p, depth + 1) : []
      own = own.filter((r) => pe.includes(r))
    }
    memo.set(n.id, own)
    return own
  }
  nodes.forEach((n) => (n.effective = resolve(n)))
  cache = { at: Date.now(), nodes }
  return nodes
}

/** Категории, видимые на сайте страны (с учётом наследования от родителей). */
export async function visibleCategories(payload: Payload, region: RegionCode) {
  const nodes = await loadCategoryTree(payload)
  return nodes.filter((n) => n.effective.includes(region))
}

/** id категорий, которые видны хотя бы в одной стране — для публичного API. */
export async function publicCategoryIds(payload: Payload) {
  const nodes = await loadCategoryTree(payload)
  return nodes.filter((n) => REGION_CODES.some((r) => n.effective.includes(r))).map((n) => n.id)
}

/** Сама категория и все её потомки. */
export function withDescendants(nodes: CategoryNode[], rootId: number): number[] {
  const out = [rootId]
  for (let i = 0; i < out.length; i++) {
    for (const n of nodes) if (n.parent === out[i] && !out.includes(n.id)) out.push(n.id)
  }
  return out
}
