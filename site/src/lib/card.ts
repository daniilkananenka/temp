import type { IndexItem } from './catalog'

/** Карточка товара в списках: только то, что нужно для отрисовки и фильтров. */
export type CardItem = {
  slug: string
  name: string
  sku: string | null
  cat: string
  img: string | null
  imgScale?: [number, number, number]
  price: number
  /** Цена до скидки и скидка, % — товар в акции */
  old?: number
  sale?: number
  unit: string
  minOrder: number
  /** Единиц в упаковке */
  step: number
  own: boolean
  stock: 'in' | 'order'
  /** Подраздел каталога — для выбора цвета */
  group: string
  /** Размеры одной строкой — для вида «списком» */
  specs: string
  /** Короткий бейдж типа товара для карточки-постера («ЛИТОЙ», «ФОРМОВАННЫЙ», «12 ЯЧЕЕК») */
  badge?: string
  /** Компактные размеры («9×9×10», «⌀17×13») */
  dims?: string
  /** Компактный объём или фасовка («0,3 л», «70 л», «20 кг») */
  volLabel?: string
  chips: string[]
  volume?: number
  shape?: string
  material?: string
  rank: number
}

/** Карточка из индекса каталога (/data/index.json) — для страниц, которые собираются в браузере: поиск, подборки. */
export const cardFromIndex = (i: IndexItem): CardItem => ({
  slug: i.s,
  name: i.n,
  sku: i.k,
  cat: i.c,
  img: i.i,
  ...(i.is ? { imgScale: i.is } : {}),
  price: i.p,
  ...(i.op ? { old: i.op, sale: i.sp } : {}),
  unit: i.u,
  minOrder: i.m,
  step: i.st,
  own: i.o === 1,
  stock: i.sk,
  group: i.g,
  specs: i.dm ?? '',
  ...(i.bd ? { badge: i.bd } : {}),
  ...(i.dm ? { dims: i.dm } : {}),
  ...(i.vl ? { volLabel: i.vl } : {}),
  chips: i.ch,
  volume: i.v,
  shape: i.sh,
  material: i.mt,
  rank: i.r,
})
