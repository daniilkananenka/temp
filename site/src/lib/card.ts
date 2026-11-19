import type { IndexItem } from './catalog'

/** Карточка товара в списках: только то, что нужно для отрисовки и фильтров. */
export type CardItem = {
  slug: string
  name: string
  sku: string | null
  cat: string
  img: string | null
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
  price: i.p,
  ...(i.op ? { old: i.op, sale: i.sp } : {}),
  unit: i.u,
  minOrder: i.m,
  step: i.st,
  own: i.o === 1,
  stock: i.sk,
  group: i.g,
  specs: '',
  chips: i.ch,
  volume: i.v,
  shape: i.sh,
  material: i.mt,
  rank: i.r,
})
