import { categories, cardsOf, childrenOf, getCategory, productsIn, topCategories, type Category } from '@/lib/catalog'
import { CatalogView, type CatalogTreeNode } from './CatalogView'

export function CatalogPage({ cat }: { cat: Category }) {
  const parent = cat.parent ? getCategory(cat.parent) : undefined
  const root = parent ?? cat
  const subs = childrenOf(root.slug)
  const items = cardsOf(productsIn(root.slug))
  const subLinks = subs.length > 0 ? subs.map((c) => ({ slug: c.slug, title: c.short })) : undefined
  const tree: CatalogTreeNode[] = topCategories.map((t) => ({
    slug: t.slug,
    title: t.short,
    count: productsIn(t.slug).length,
    children: childrenOf(t.slug).map((c) => ({
      slug: c.slug,
      title: c.short,
      count: productsIn(c.slug).length,
    })),
  }))

  return (
    <div className="ux-app-page">
      <CatalogView
        items={items}
        title={root.title}
        subs={subLinks}
        tree={tree}
        parentSlug={root.slug}
        activeSubSlug={parent ? cat.slug : null}
      />
    </div>
  )
}

export const allCategorySlugs = () => categories.map((c) => ({ slug: c.slug }))
