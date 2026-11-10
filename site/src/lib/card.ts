import type { Prices } from './pricing'

/** Карточка товара в списках: только то, что нужно для отрисовки и фильтров. */
export type CardItem = {
  slug: string
  name: string
  sku: string | null
  cat: string
  img: string | null
  price: Prices | null
  unit: string
  minOrder: number
  chips: string[]
  volume?: number
  shape?: string
  rank: number
}
