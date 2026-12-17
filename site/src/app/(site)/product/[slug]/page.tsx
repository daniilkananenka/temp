import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductDetailView } from '@/components/ProductDetailView'
import { cardsOf, getCategory, getProduct, productPosterMeta, products, productsIn } from '@/lib/catalog'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).slug)
  if (!p) return {}
  const spec = p.specs.map(([l, v]) => `${l}: ${v}`).join(', ')
  return { title: p.name, description: `${p.name}. ${spec}. Производитель Amina, опт.`.slice(0, 300) }
}

export default async function ProductPage({ params }: Props) {
  const p = getProduct((await params).slug)
  if (!p) notFound()
  const cat = getCategory(p.cat)!
  const related = cardsOf(productsIn(cat.slug).filter((x) => x.slug !== p.slug)).slice(0, 5)
  const poster = productPosterMeta(p)

  return (
    <ProductDetailView
      p={{
        slug: p.slug,
        name: p.name,
        sku: p.sku,
        kind: p.kind,
        img: p.img,
        price: p.price,
        oldPrice: p.oldPrice,
        sale: p.sale,
        unit: p.unit,
        minOrder: p.minOrder,
        step: p.step,
        own: p.own,
        colored: p.colored,
        specs: p.specs,
        description: p.description,
        badge: poster.badge,
        dims: poster.dims,
        volLabel: poster.volLabel,
        catSlug: cat.slug,
        catTitle: cat.short || cat.title,
      }}
      related={related}
    />
  )
}
