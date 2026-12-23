import type { Metadata } from 'next'
import { childrenOf, productsIn, topCategories } from '@/lib/catalog'
import { CatalogRootView, type DesktopCatalogSection } from '@/components/CatalogRootView'

export const metadata: Metadata = {
  title: 'Каталог',
  description: 'Горшки, кассеты, кашпо, грунты, удобрения и укрывные материалы оптом от производителя',
}

/** Короткие однострочные заголовки для ровного ряда карточек на ПК */
const SHORT_CAT_TITLE: Record<string, string> = {
  'kassety-poddony-ramki': 'Кассеты и поддоны',
  'ukryvnye-materialy': 'Укрытия и сетки',
  'opory-i-upakovka-koma': 'Опоры и упаковка',
}

const CAT_PREVIEW_IMGS: Record<string, string[]> = {
  'gorshki-i-kontejnery': [
    '/img/promo/single-pot-60l.webp?v=4',
    '/img/promo/single-pot-2l.webp?v=4',
    '/img/promo/single-pot-tall.webp?v=4',
    '/img/p/7620ff781580-a560.webp',
  ],
  'kassety-poddony-ramki': [
    '/img/promo/02046ded313e.webp?v=4',
    '/img/promo/fb453b38576c.webp?v=4',
    '/img/promo/b19ec2a430fa.webp?v=4',
    '/img/promo/41c8286bb72d.webp?v=4',
  ],
  'kashpo-i-vazony': [
    '/img/promo/5ec6a291807b.webp?v=4',
    '/img/promo/2523db44aa2b.webp?v=4',
    '/img/p/4e7072ddfa5d-a560.webp',
    '/img/p/cc21415c5ff8-a560.webp',
  ],
  'grunty-i-udobreniya': [
    '/img/promo/d0c495f989a7.webp?v=4',
    '/img/promo/2dcd0e779359.webp?v=4',
    '/img/promo/3808a529fd18.webp?v=4',
    '/img/promo/a03f5c847e6e.webp?v=4',
  ],
}

const sections: DesktopCatalogSection[] = topCategories.map((t) => {
  let imgs = CAT_PREVIEW_IMGS[t.slug]
  if (!imgs) {
    const seen = new Set<string>()
    imgs = productsIn(t.slug)
      .filter((p) => {
        if (!p.img || seen.has(p.img)) return false
        seen.add(p.img)
        return true
      })
      .slice(0, 4)
      .map((p) => `/img/p/${p.img}-a560.webp`)
  }
  return {
    slug: t.slug,
    title: SHORT_CAT_TITLE[t.slug] ?? t.title,
    children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short })),
    imgs,
  }
})

export default function Page() {
  return <CatalogRootView sections={sections} />
}
