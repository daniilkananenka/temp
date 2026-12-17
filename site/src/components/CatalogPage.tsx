import Link from 'next/link'
import { Suspense } from 'react'
import { cardsOf, categories, childrenOf, getCategory, productsIn, topCategories, type Category } from '@/lib/catalog'
import { collectionSeed } from '@/lib/cms-seed'
import { CatalogCategoryBranch, CatalogView } from './CatalogView'
import { CatalogCollections } from './collections'
import { SearchBox } from './header-client'
import { Icon } from './Icon'
import { SearchSkeleton } from './Skeletons'

const count = (slug: string) => productsIn(slug).length

const CATEGORY_ICON: Record<string, string> = {
  'gorshki-i-kontejnery': 'catPot',
  'kassety-poddony-ramki': 'catCassette',
  'kashpo-i-vazony': 'catPlanter',
  'grunty-i-udobreniya': 'catSoil',
  'ukryvnye-materialy': 'catCover',
  'opory-i-upakovka-koma': 'catSupport',
  inventar: 'catTools',
}

/**
 * Корень каталога:
 * На телефоне — нативный верхний поиск в стиле WB/Ozon, мягкие карточки подборок и чистый список категорий.
 */
export function CatalogIndex() {
  return (
    <div className="ux-app-page">
      <div className="ux-mobile-search-bar">
        <SearchBox />
      </div>

      <div className="wrap ux-catalog-root ux-sheet-stack">
        <CatalogCollections seed={collectionSeed} />

        <section className="ux-sheet-card ux-cat-block" aria-labelledby="cat-sections-h">
          <h2 id="cat-sections-h" className="ux-cat-heading">Категории</h2>
          <ul className="ux-cat-list">
            {topCategories.map((t) => (
              <li key={t.slug}>
                <Link className="ux-cat-row" href={`/catalog/${t.slug}`} prefetch={false}>
                  <span className="ux-cat-row-ic" aria-hidden="true">
                    <Icon name={CATEGORY_ICON[t.slug] ?? 'box'} size={21} />
                  </span>
                  <span className="ux-cat-row-title">{t.title}</span>
                  <Icon name="chev" size={16} className="ux-cat-row-chev" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export function CatalogPage({ cat }: { cat: Category }) {
  const parent = cat.parent ? getCategory(cat.parent) : undefined
  const subs = !cat.parent ? childrenOf(cat.slug) : []
  const items = cardsOf(productsIn(cat.slug))

  if (subs.length > 0) {
    const subItems = subs.map((c) => ({
      slug: c.slug,
      title: c.short,
      count: count(c.slug),
    }))
    return (
      <div className="ux-app-page">
        <Suspense fallback={<SearchSkeleton />}>
          <CatalogCategoryBranch
            slug={cat.slug}
            title={cat.title}
            totalCount={items.length}
            subs={subItems}
            items={items}
          />
        </Suspense>
      </div>
    )
  }

  const siblings = parent
    ? childrenOf(parent.slug).map((c) => ({
        slug: c.slug,
        title: c.short,
        count: count(c.slug),
      }))
    : undefined

  return (
    <div className="ux-app-page">
      <CatalogView
        items={items}
        title={cat.title}
        backHref={parent ? `/catalog/${parent.slug}` : '/catalog'}
        subs={siblings}
        parentSlug={parent?.slug}
        parentTitle={parent?.title}
        parentCount={parent ? count(parent.slug) : undefined}
        activeSubSlug={parent ? cat.slug : undefined}
      />
    </div>
  )
}

export const allCategorySlugs = () => categories.map((c) => ({ slug: c.slug }))
