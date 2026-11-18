/**
 * Каталог для серверных компонентов (страницы собираются статически).
 * В клиентские компоненты передаём только нужные поля — весь JSON в браузер не уходит.
 * В рабочей версии этот модуль читает товары, цены и остатки из ERP.
 */
import raw from '@/data/catalog.json'
import { unitWeightKg } from './pricing'
import type { CardItem } from './card'

export type Tech = {
  volume?: number
  diameter?: number
  height?: number
  shape?: 'round' | 'square' | 'tall'
  cells?: number
  cellVolume?: number
  length?: number
  packQty?: number
  packKg?: number
  packL?: number
  rollWidth?: number
  rollLength?: number
  density?: number
}

export type Product = {
  slug: string
  name: string
  sku: string | null
  /** Подраздел каталога демо (scripts/taxonomy.mjs) */
  cat: string
  /** Другие разделы демо, где товар тоже показывается */
  also: string[]
  /** Исходный раздел на amina.by — для проверки каталога и редиректов */
  aminaCat: string
  aminaAlso: string[]
  /** Формованные или литые: на amina.by это были разные разделы, у нас — фильтр */
  material?: string
  /** Тип товара для калькулятора и заглушки фото */
  kind: string
  img: string | null
  studio: boolean
  /** Цена за единицу, BYN. Товары без цены на сайт не попадают (scripts/build-data.mjs) */
  price: number
  unit: string
  minOrder: number
  step: number
  palletQty: number | null
  /** Своё производство (литые и формованные изделия): по умолчанию «в наличии», сопутствующее — «под заказ» */
  own: boolean
  stock: 'in' | 'order'
  /** Выпускается в цвете (свойство товара; в рабочей версии — из ERP, здесь — правило ниже + отметка в CMS) */
  colored: boolean
  specs: [string, string][]
  description: string
  tech: Tech
  src: string
}

export type Category = { slug: string; title: string; short: string; parent: string | null; sort: number; description: string; image: string | null }
export type TreeNode = { slug: string; title: string; parent?: string | null; broken?: string; notInMenu?: boolean; count?: number }

/** Компактная запись для клиента: поиск, корзина, быстрый заказ, кабинет. */
export type IndexItem = {
  s: string
  n: string
  k: string | null
  c: string
  i: string | null
  p: number
  u: string
  m: number
  st: number
  w: number
  /** Поля карточки: характеристики, объём, форма, материал, место в «ходовых» */
  ch: string[]
  v?: number
  sh?: string
  mt?: string
  r: number
  /** Подраздел каталога — для разделов в выдаче поиска */
  g: string
  /** Своё производство */
  o?: 1
  /** Наличие по правилу каталога (CMS может переопределить) */
  sk: 'in' | 'order'
  /** Штук на паллете */
  pq?: number
  /** Выпускается в цвете */
  cl?: 1
}

type Raw = {
  categories: Category[]
  aminaTree: TreeNode[]
  products: Product[]
  banners: { id: string; title: string; link: string }[]
  featured: string[]
  hero: string[]
  calculator: {
    floorShare: number
    defaultArea: number
    defaultCount: number
    compaction: number
    fertilizerNorm: number
    overlapCm: number
    tuckCm: number
    fastenerStep: number
    soil: string
    fert: string
    cover: string
    fastener: string
  }
}

const data = raw as unknown as Raw

export const categories = [...data.categories].sort((a, b) => a.sort - b.sort)
/**
 * Наличие по правилу клиента (созвон 16.11): своё производство — всегда «в наличии» (отгрузим со склада
 * или сделаем за несколько дней), сопутствующие товары — «под заказ». Остатки не показываем.
 * Отдельные товары маркетинг может пометить вручную в CMS («Наличие»).
 */
/** Литые и мягкие горшки своего производства выпускаются в цвете — исходная отметка товара, CMS правит её по каждому товару */
const COLORED_KINDS = new Set(['gorshki-litye', 'gorshki-myagkie'])
export const products: Product[] = data.products.map((p) => {
  const own = !!p.material
  return { ...p, own, stock: own ? 'in' : 'order', colored: own && COLORED_KINDS.has(p.kind) }
})
/** Полное дерево каталога Amina, включая разделы без товаров в демо (для проверки) */
export const aminaTree = data.aminaTree
export const productsOfKind = (kind: string) => products.filter((p) => p.kind === kind)
export const banners = data.banners
export const calculatorDefaults = data.calculator

const bySlug = new Map(products.map((p) => [p.slug, p]))
export const getProduct = (slug: string) => bySlug.get(slug)
export const getCategory = (slug: string) => categories.find((c) => c.slug === slug)
export const topCategories = categories.filter((c) => !c.parent)
export const childrenOf = (slug: string) => categories.filter((c) => c.parent === slug)

/** Категория вместе с подкатегориями. */
export function catSlugs(slug: string) {
  return [slug, ...childrenOf(slug).map((c) => c.slug)]
}
export const productsIn = (slug: string) => {
  const set = new Set(catSlugs(slug))
  return products.filter((p) => set.has(p.cat) || p.also.some((c) => set.has(c)))
}

export const featured = data.featured.map(getProduct).filter(Boolean) as Product[]
export const heroProducts = data.hero.map(getProduct).filter(Boolean) as Product[]

/** Ходовые сверху, затем по названию — порядок по умолчанию. */
const featuredRank = new Map(data.featured.map((s, i) => [s, i]))
export const defaultSort = (a: Product, b: Product) =>
  (featuredRank.get(a.slug) ?? 999) - (featuredRank.get(b.slug) ?? 999) || (a.img ? 0 : 1) - (b.img ? 0 : 1) || a.name.localeCompare(b.name, 'ru')

/** Характеристики для карточки: две самые полезные. */
const CHIP: [string, (v: string) => string][] = [
  ['Объем, л', (v) => `${v} л`],
  ['Диаметр, см', (v) => `⌀ ${v} см`],
  ['Высота, см', (v) => `h ${v} см`],
  ['Длина, см', (v) => `${v} см`],
]
export const cardChips = (p: Product): [string, string][] =>
  CHIP.flatMap(([label, fmt]) => {
    const v = p.specs.find(([l]) => l === label)?.[1]
    return v ? [[label, fmt(v.replace('.', ','))] as [string, string]] : []
  }).slice(0, 2)

/** Размеры для строки списка: сторона или диаметр, высота */
const cardSpecs = (p: Product) => {
  const v = (label: string) => p.specs.find(([l]) => l === label)?.[1]?.replace('.', ',')
  const side = v('Длина, см') ?? v('Ширина, см')
  const d = v('Диаметр, см')
  const h = v('Высота, см')
  const size = [side ? `${side}×${side}` : d ? `⌀ ${d}` : null, h ? `h ${h}` : null].filter(Boolean).join(' · ')
  return size ? `${size} см` : ''
}

const sorted = [...products].sort(defaultSort)
const rank = new Map(sorted.map((p, i) => [p.slug, i]))
export const toCard = (p: Product): CardItem => ({
  slug: p.slug,
  name: p.name,
  sku: p.sku,
  cat: p.kind,
  img: p.img,
  price: p.price,
  unit: p.unit,
  minOrder: p.minOrder,
  step: p.step,
  own: p.own,
  stock: p.stock,
  group: p.cat,
  specs: cardSpecs(p),
  chips: cardChips(p).map(([, v]) => v),
  volume: p.tech.volume,
  shape: p.tech.shape,
  material: p.material,
  rank: rank.get(p.slug) ?? 999,
})
export const toIndex = (p: Product): IndexItem => ({
  s: p.slug,
  n: p.name,
  k: p.sku,
  c: p.kind,
  i: p.img,
  p: p.price,
  u: p.unit,
  m: p.minOrder,
  st: p.step,
  w: Math.round(unitWeightKg(p.tech) * 1000) / 1000,
  ch: cardChips(p).map(([, v]) => v),
  v: p.tech.volume,
  sh: p.tech.shape,
  mt: p.material,
  r: rank.get(p.slug) ?? 999,
  g: p.cat,
  ...(p.own ? { o: 1 as const } : {}),
  sk: p.stock,
  ...(p.palletQty ? { pq: p.palletQty } : {}),
  ...(p.colored ? { cl: 1 as const } : {}),
})

export const cardsOf = (list: Product[]) => list.map(toCard).sort((a, b) => a.rank - b.rank)
