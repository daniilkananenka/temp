import { HomeView } from '@/components/site/HomeView'
import { banners, featured, saleProducts, toCard } from '@/lib/catalog'

const sale = saleProducts()
  .sort((a, b) => Number(!a.img) - Number(!b.img))
  .map(toCard)

const popular = featured.map(toCard)

export default function HomePage() {
  return <HomeView banners={banners} saleItems={sale} popularItems={popular} />
}
