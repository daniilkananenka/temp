import { getProduct } from './catalog'
import { DEFAULT_COLLECTIONS } from './cms'

/** Фото и цены товаров исходных подборок — для сборки страниц (главная, каталог). Только для сервера. */
export const collectionSeed = Object.fromEntries(
  DEFAULT_COLLECTIONS.flatMap((c) => c.items).flatMap((s) => {
    const p = getProduct(s)
    return p ? [[s, { i: p.img, p: p.price }]] : []
  }),
) as Record<string, { i: string | null; p: number | null }>
