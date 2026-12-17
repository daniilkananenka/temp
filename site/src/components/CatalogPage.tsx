import Link from 'next/link'
import { categories, cardsOf, childrenOf, getCategory, productsIn, topCategories, type Category } from '@/lib/catalog'
import { collectionSeed } from '@/lib/cms-seed'
import { CatalogView } from './CatalogView'
import { CatalogCollections } from './collections'
import { SearchBox } from './header-client'
import { Icon } from './Icon'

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
 * Запасная страница /catalog (если открыли по прямой ссылке):
 * основной вход в каталог теперь открывается оверлеем поверх текущей страницы.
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
