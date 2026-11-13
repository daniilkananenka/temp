import type { IndexItem } from './catalog'

/** Карточка товара в списках: только то, что нужно для отрисовки и фильтров. */
export type CardItem = {
  slug: string
  name: string
  sku: string | null
  cat: string
  img: string | null
  price: number
  unit: string
  minOrder: number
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
  unit: i.u,
  minOrder: i.m,
  chips: i.ch,
  volume: i.v,
  shape: i.sh,
  material: i.mt,
  rank: i.r,
})
