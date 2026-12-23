/**
 * Каталог для серверных компонентов (страницы собираются статически).
 * В клиентские компоненты передаём только нужные поля — весь JSON в браузер не уходит.
 * В рабочей версии этот модуль читает товары, цены и остатки из ERP.
 */
import raw from '@/data/catalog.json'
import rawImgScale from '@/data/img-scale.json'
import { unitWeightKg } from './pricing'
import type { CardItem } from './card'

const IMG_SCALES = rawImgScale as unknown as Record<string, [number, number, number]>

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
  /** Цена до скидки и скидка, % — товар в акции (SALE); price уже со скидкой, она действует и в корзине */
  oldPrice?: number
  sale?: number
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

/** Компактная запись для клиента: поиск, корзина, кабинет. */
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
  /** Цена до скидки и скидка, % */
  op?: number
  sp?: number
  /** Постер-бейдж, компактные размеры, объём/фасовка, [масштаб, dx%, dy%] */
  bd?: string
  dm?: string
  vl?: string
  is?: [number, number, number]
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
/**
 * Товары со скидкой — блок «Акции» на главной amina.by (18.11), цены как там: amina — источник правды.
 * old — цена до скидки, price — со скидкой, sale — процент на плашке. Цена снижена везде, в корзине и счёте тоже.
 * В рабочей версии — из ERP или CMS.
 */
export const SALE: Record<string, { old: number; price: number; sale: number }> = {
  'omu-osennee-3-kg': { old: 10.3, price: 9.17, sale: 11 },
  'setka-zatenyayushaya-30-35-2-m-50-m-35-gm2-rossiya': { old: 71.17, price: 63.34, sale: 11 },
  'setka-zatenyayushaya-30-35-3-m-100-m-35-gm2': { old: 213.5, price: 190.02, sale: 11 },
  'sumka-s-ruchkami-t875-1002535-120-gm2-20sht': { old: 12, price: 10, sale: 17 },
  'gorshok-d22sm-h175sm-obem-5l-tverdyj-litoj': { old: 0.96, price: 0.82, sale: 15 },
  'gorshok-vysokij-12h12h20sm-obem-2l-formovannyj-frp-12-novink': { old: 0.48, price: 0.41, sale: 15 },
  'kasseta-16-yacheek-135-ml-595x195x127147mm-klubnika-lite-ist': { old: 7, price: 5.95, sale: 15 },
  'kasseta-54-yachejki-530h310h50-mm-0085-l': { old: 2.16, price: 1.84, sale: 15 },
  'luna-3-l-komplekt-kashpo-dlya-cvetov-luna-3-trc-terrakot': { old: 6, price: 4.98, sale: 17 },
  'avrora-3l-komplekt-kashpo-drenazhnaya-vstavka-nakladka-avr-3-lbl-svetlo-goluboj': { old: 6.2, price: 5.27, sale: 15 },
  'stella-5l-komplekt-kashpo-dlya-cvetov-so-vstavkoj-stella-5-olk-olivkovyj': { old: 9, price: 7.56, sale: 16 },
  'udobrenie-bona-forte-professional-rassada-i-cherenkovanie-ka': { old: 69.5, price: 61.16, sale: 12 },
  'omu-dlya-roz-25-kg': { old: 11, price: 9.46, sale: 14 },
  'udobrenie-bona-forte-granulirovannoe-prolongirovannoe-dlya-g': { old: 28, price: 24.92, sale: 11 },
  'udobrenie-bona-forte-zhidkoe-dlya-hvojnyh-rastenij-kanistra': { old: 27, price: 24.03, sale: 11 },
}
export const products: Product[] = data.products.map((p) => {
  const own = !!p.material
  const sale = SALE[p.slug]
  const priced = sale ? { price: sale.price, oldPrice: sale.old, sale: sale.sale } : {}
  // У части товаров Amina вместо артикула «0» — считаем, что артикула нет
  const sku = p.sku && p.sku !== '0' ? p.sku : null
  return { ...p, ...priced, sku, own, stock: own ? 'in' : 'order', colored: own && COLORED_KINDS.has(p.kind) }
})
/** Товары со скидкой — для главной, по убыванию скидки */
export const saleProducts = () => products.filter((p) => p.sale).sort((a, b) => (b.sale ?? 0) - (a.sale ?? 0))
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
  ['Объём, л', (v) => `${v} л`],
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

const fmtNum = (n: number) => String(n).replace('.', ',')

/** Короткие данные для карточки-постера и строки: тип («ЛИТОЙ»), размеры («9×9×10»), объём («0,3 л»). */
export function productPosterMeta(p: Product): { badge?: string; dims?: string; volLabel?: string } {
  const t = p.tech ?? {}
  let badge: string | undefined
  if (p.material === 'Литые') badge = 'ЛИТОЙ'
  else if (p.material === 'Формованные') badge = 'ФОРМОВАННЫЙ'
  else if (t.cells) badge = `${t.cells} ЯЧЕЕК`
  else if (t.density) badge = `${t.density} г/м²`

  const specVal = (label: string) => p.specs.find(([l]) => l === label)?.[1]?.replace('.', ',')
  const len = specVal('Длина, см')
  const wid = specVal('Ширина, см')
  const hSpec = specVal('Высота, см')
  const dSpec = specVal('Диаметр, см')

  let dims: string | undefined
  if (t.shape === 'square' && t.diameter && t.height) {
    dims = `${fmtNum(t.diameter)}×${fmtNum(t.diameter)}×${fmtNum(t.height)} см`
  } else if (len && wid && hSpec) {
    dims = `${len}×${wid}×${hSpec} см`
  } else if (t.diameter && t.height) {
    dims = `⌀${fmtNum(t.diameter)}×${fmtNum(t.height)} см`
  } else if (dSpec && hSpec) {
    dims = `⌀${dSpec}×${hSpec} см`
  } else if (t.rollWidth && t.rollLength) {
    dims = `${fmtNum(t.rollWidth)}×${fmtNum(t.rollLength)} м`
  } else if (t.length) {
    dims = `${fmtNum(t.length)} см`
  } else if (dSpec) {
    dims = `⌀${dSpec} см`
  } else if (wid && hSpec) {
    dims = `${wid}×${hSpec} см`
  }

  let volLabel: string | undefined
  if (t.volume) volLabel = `${fmtNum(t.volume)} л`
  else if (t.packL) volLabel = t.packL < 1 && p.name.includes('мл') ? `${Math.round(t.packL * 1000)} мл` : `${fmtNum(t.packL)} л`
  else if (t.packKg) volLabel = `${fmtNum(t.packKg)} кг`
  else if (t.cellVolume) volLabel = `${fmtNum(t.cellVolume)} л`

  return { badge, dims, volLabel }
}

const sorted = [...products].sort(defaultSort)
const rank = new Map(sorted.map((p, i) => [p.slug, i]))
export const toCard = (p: Product): CardItem => {
  const poster = productPosterMeta(p)
  const imgScale = p.img ? IMG_SCALES[p.img] : undefined
  return {
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    cat: p.kind,
    img: p.img,
    ...(imgScale ? { imgScale } : {}),
    price: p.price,
    ...(p.oldPrice ? { old: p.oldPrice, sale: p.sale } : {}),
    unit: p.unit,
    minOrder: p.minOrder,
    step: p.step,
    own: p.own,
    stock: p.stock,
    group: p.cat,
    specs: cardSpecs(p),
    ...(poster.badge ? { badge: poster.badge } : {}),
    ...(poster.dims ? { dims: poster.dims } : {}),
    ...(poster.volLabel ? { volLabel: poster.volLabel } : {}),
    chips: cardChips(p).map(([, v]) => v),
    volume: p.tech.volume,
    shape: p.tech.shape,
    material: p.material,
    rank: rank.get(p.slug) ?? 999,
  }
}
export const toIndex = (p: Product): IndexItem => {
  const poster = productPosterMeta(p)
  const imgScale = p.img ? IMG_SCALES[p.img] : undefined
  return {
    s: p.slug,
    n: p.name,
    k: p.sku,
    c: p.kind,
    i: p.img,
    ...(imgScale ? { is: imgScale } : {}),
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
    ...(p.oldPrice ? { op: p.oldPrice, sp: p.sale } : {}),
    ...(poster.badge ? { bd: poster.badge } : {}),
    ...(poster.dims ? { dm: poster.dims } : {}),
    ...(poster.volLabel ? { vl: poster.volLabel } : {}),
  }
}

export const cardsOf = (list: Product[]) => list.map(toCard).sort((a, b) => a.rank - b.rank)
