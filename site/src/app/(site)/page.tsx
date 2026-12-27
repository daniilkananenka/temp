import { HomeView, type HomeCategoryItem } from '@/components/site/HomeView'
import { saleProducts, toCard } from '@/lib/catalog'
import { collectionSeed } from '@/lib/cms-seed'
import rawNews from '@/data/news.json'
import type { Post } from '@/lib/cms-content'

const POPULAR_CATS: HomeCategoryItem[] = [
  {
    id: 'pots',
    title: 'Горшки',
    href: '/catalog/gorshki-i-kontejnery',
    imgs: [
      '/img/promo/single-pot-60l.webp?v=4',
      '/img/promo/single-pot-2l.webp?v=4',
      '/img/promo/single-pot-tall.webp?v=4',
      '/img/p/7620ff781580-a560.webp',
    ],
  },
  {
    id: 'cassettes',
    title: 'Кассеты',
    href: '/catalog/kassety-poddony-ramki',
    imgs: [
      '/img/promo/02046ded313e.webp?v=4',
      '/img/promo/fb453b38576c.webp?v=4',
      '/img/promo/b19ec2a430fa.webp?v=4',
      '/img/promo/41c8286bb72d.webp?v=4',
    ],
  },
  {
    id: 'kashpo',
    title: 'Кашпо',
    href: '/catalog/kashpo-i-vazony',
    imgs: [
      '/img/promo/5ec6a291807b.webp?v=4',
      '/img/promo/2523db44aa2b.webp?v=4',
      '/img/p/4e7072ddfa5d-a560.webp',
      '/img/p/cc21415c5ff8-a560.webp',
    ],
  },
  {
    id: 'fertilizers',
    title: 'Удобрения',
    href: '/catalog/udobreniya',
    imgs: [
      '/img/promo/a03f5c847e6e.webp?v=4',
      '/img/p/8c9a394063a0-a560.webp',
      '/img/p/f8342d8fe73c-a560.webp',
      '/img/p/d898fb6b907d-a560.webp',
    ],
  },
]

const saleItems = saleProducts()
  .filter((p) => !!p.img)
  .sort((a, b) => (b.sale ?? 0) - (a.sale ?? 0))
  .map(toCard)

const initialBlogPosts = (rawNews as Post[])
  .filter((p) => p.status === 'live')
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 6)

export default function HomePage() {
  return (
    <HomeView
      saleItems={saleItems}
      popularCategories={POPULAR_CATS}
      collectionSeed={collectionSeed}
      initialPosts={initialBlogPosts}
    />
  )
}
