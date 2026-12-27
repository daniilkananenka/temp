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

const CAT_PREVIEW_IMG: Record<string, string> = {
  'gorshki-i-kontejnery': '/img/promo/single-pot-2l.webp?v=4',
  'kassety-poddony-ramki': '/img/promo/02046ded313e.webp?v=4',
  'kashpo-i-vazony': '/img/promo/5ec6a291807b.webp?v=4',
  'grunty-i-udobreniya': '/img/promo/d0c495f989a7.webp?v=4',
  'ukryvnye-materialy': '/img/promo/0fe28b099e08.webp?v=4',
  'opory-i-upakovka-koma': '/img/p/185e7005e819-a560.webp',
  inventar: '/img/promo/e6506b77cc5b.webp?v=4',
}

const sections: DesktopCatalogSection[] = topCategories.map((t) => {
  let img = CAT_PREVIEW_IMG[t.slug]
  if (!img) {
    const first = productsIn(t.slug).find((p) => p.img)
    if (first?.img) img = `/img/p/${first.img}-a560.webp`
  }
  return {
    slug: t.slug,
    title: SHORT_CAT_TITLE[t.slug] ?? t.title,
    children: childrenOf(t.slug).map((c) => ({ slug: c.slug, title: c.short })),
    img,
  }
})

export default function Page() {
  return <CatalogRootView sections={sections} />
}
