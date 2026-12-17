import { HomeView } from '@/components/site/HomeView'
import { featured, products, toCard } from '@/lib/catalog'

const featuredSlugs = new Set(featured.map((p) => p.slug))

const initialPopular = [
  ...featured,
  ...products
    .filter((p) => !featuredSlugs.has(p.slug))
    .sort((a, b) => Number(!a.img) - Number(!b.img) || Number(!b.sale) - Number(!a.sale)),
]
  .slice(0, 24)
  .map(toCard)

export default function HomePage() {
  return <HomeView initialPopular={initialPopular} totalCount={products.length} />
}
