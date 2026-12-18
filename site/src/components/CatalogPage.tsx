import { categories, cardsOf, childrenOf, getCategory, productsIn, type Category } from '@/lib/catalog'
import { CatalogView } from './CatalogView'

export function CatalogPage({ cat }: { cat: Category }) {
  const parent = cat.parent ? getCategory(cat.parent) : undefined
  const root = parent ?? cat
  const subs = childrenOf(root.slug)
  const items = cardsOf(productsIn(root.slug))
  const subLinks = subs.length > 0 ? subs.map((c) => ({ slug: c.slug, title: c.short })) : undefined

  return (
    <div className="ux-app-page">
      <CatalogView
        items={items}
        title={root.title}
        subs={subLinks}
        parentSlug={subs.length > 0 ? root.slug : undefined}
        activeSubSlug={parent ? cat.slug : null}
      />
    </div>
  )
}

export const allCategorySlugs = () => categories.map((c) => ({ slug: c.slug }))
