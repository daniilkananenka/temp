import { products, toIndex } from '@/lib/catalog'

export const dynamic = 'force-static'

/** Компактный индекс каталога для поиска, корзины, быстрого заказа и кабинета. */
export function GET() {
  return Response.json(products.map(toIndex))
}
