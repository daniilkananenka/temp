import Link from 'next/link'
import React from 'react'
import { cardsOf, categories, getCategory, products, productsIn, topCategories, childrenOf, type Category } from '@/lib/catalog'
import { CatalogView } from './CatalogView'
import { TreeActiveScroll } from './TreeActiveScroll'

/** Общая раскладка каталога: дерево категорий слева, список с фильтрами справа. */
export function CatalogPage({ cat }: { cat?: Category }) {
  const list = cat ? productsIn(cat.slug) : products
  const parent = cat?.parent ? getCategory(cat.parent) : undefined
  const count = (slug: string) => productsIn(slug).length
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        {cat ? <Link href="/catalog">Каталог</Link> : <span>Каталог</span>}
        {parent && (
          <>
            <span>/</span>
            <Link href={`/catalog/${parent.slug}`}>{parent.title}</Link>
          </>
        )}
        {cat && (
          <>
            <span>/</span>
            <span>{cat.title}</span>
          </>
        )}
      </nav>
      <div className="catalog">
        <aside className="filters cat-tree" aria-label="Категории">
          <Link href="/catalog" aria-current={!cat ? 'page' : undefined}>
            Все товары <span className="n">{products.length}</span>
          </Link>
          {topCategories.map((t) => (
            <React.Fragment key={t.slug}>
              <Link href={`/catalog/${t.slug}`} aria-current={cat?.slug === t.slug ? 'page' : undefined} prefetch={false}>
                {t.title} <span className="n">{count(t.slug)}</span>
              </Link>
              {childrenOf(t.slug).map((c) => (
                <Link key={c.slug} className="child" href={`/catalog/${c.slug}`} aria-current={cat?.slug === c.slug ? 'page' : undefined} prefetch={false}>
                  {c.short} <span className="n">{count(c.slug)}</span>
                </Link>
              ))}
            </React.Fragment>
          ))}
          <TreeActiveScroll active={cat?.slug} />
        </aside>
        <div>
          {/* Разделы чипами: на телефоне и планшете дерева слева нет */}
          {(() => {
            const list = !cat ? topCategories : childrenOf(cat.slug).length ? childrenOf(cat.slug) : parent ? childrenOf(parent.slug) : []
            return list.length > 0 ? (
              <div className={`subcats${cat ? '' : ' subcats-top'}`}>
                {list.map((c) => (
                  <Link key={c.slug} className="chip chip-btn" href={`/catalog/${c.slug}`} aria-current={c.slug === cat?.slug ? 'page' : undefined} prefetch={false}>
                    {c.short} · {count(c.slug)}
                  </Link>
                ))}
              </div>
            ) : null
          })()}
          <CatalogView items={cardsOf(list)} title={cat ? cat.title : 'Весь каталог'} />
          {cat?.description && <p className="muted small cat-desc">{cat.description}</p>}
        </div>
      </div>
    </div>
  )
}

export const allCategorySlugs = () => categories.map((c) => ({ slug: c.slug }))
