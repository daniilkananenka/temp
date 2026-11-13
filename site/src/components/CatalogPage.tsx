import Link from 'next/link'
import { cardsOf, categories, childrenOf, featured, getCategory, productsIn, topCategories, type Category } from '@/lib/catalog'
import { collectionSeed } from '@/lib/cms-seed'
import { CatalogView } from './CatalogView'
import { CatalogCollections } from './collections'
import { Icon } from './Icon'
import { ProductGrid } from './ProductCard'
import { ProductImage } from './ui'

const count = (slug: string) => productsIn(slug).length

/** Хлебные крошки каталога */
function Crumbs({ cat, parent }: { cat?: Category; parent?: Category }) {
  return (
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
  )
}

/**
 * Вход в каталог: плитки разделов с подразделами. Покупатель сразу выбирает раздел,
 * а не листает все товары или всё дерево. Ниже — ходовые позиции.
 */
export function CatalogIndex() {
  return (
    <div className="wrap">
      <Crumbs />
      <h1 className="page-title">Каталог</h1>
      <CatalogCollections seed={collectionSeed} />
      <section className="cat-section" aria-labelledby="cat-sections-h">
        <div className="cat-section-head">
          <h2 id="cat-sections-h">Разделы</h2>
        </div>
        <div className="cat-index">
          {topCategories.map((t) => (
            <section key={t.slug} className="cat-card">
              <Link className="cat-card-head" href={`/catalog/${t.slug}`} prefetch={false}>
                <span className="cover">
                  <ProductImage img={t.image} alt="" cat={t.slug} sizes="120px" />
                </span>
                <span className="cat-card-title">
                  <b>{t.title}</b>
                  <span className="count">{count(t.slug)} позиций</span>
                </span>
              </Link>
              <ul className="cat-card-subs">
                {childrenOf(t.slug).map((c) => (
                  <li key={c.slug}>
                    <Link href={`/catalog/${c.slug}`} prefetch={false}>
                      {c.short} <span className="n">{count(c.slug)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>Ходовые позиции</h2>
          <Link className="btn btn-ghost" href="/calculator" prefetch={false}>
            Рассчитать комплект <Icon name="chev" size={14} />
          </Link>
        </div>
        <ProductGrid items={cardsOf(featured)} />
      </section>
    </div>
  )
}

/**
 * Раздел каталога: слева только его ветка (раздел и подразделы), остальные разделы — одной строкой каждый;
 * справа список с фильтрами.
 */
export function CatalogPage({ cat }: { cat: Category }) {
  const parent = cat.parent ? getCategory(cat.parent) : undefined
  const top = parent ?? cat
  const subs = childrenOf(top.slug)
  return (
    <div className="wrap">
      <Crumbs cat={cat} parent={parent} />
      <div className="catalog">
        <aside className="filters cat-tree" aria-label="Разделы каталога">
          <Link className="cat-back" href="/catalog">
            <Icon name="back" size={13} /> Весь каталог
          </Link>
          <Link className="cat-top" href={`/catalog/${top.slug}`} aria-current={cat.slug === top.slug ? 'page' : undefined} prefetch={false}>
            {top.title} <span className="n">{count(top.slug)}</span>
          </Link>
          {subs.map((c) => (
            <Link key={c.slug} className="child" href={`/catalog/${c.slug}`} aria-current={cat.slug === c.slug ? 'page' : undefined} prefetch={false}>
              {c.short} <span className="n">{count(c.slug)}</span>
            </Link>
          ))}
          <div className="cat-others">
            <span className="tiny dim">Другие разделы</span>
            {topCategories
              .filter((t) => t.slug !== top.slug)
              .map((t) => (
                <Link key={t.slug} href={`/catalog/${t.slug}`} prefetch={false}>
                  {t.short} <span className="n">{count(t.slug)}</span>
                </Link>
              ))}
          </div>
        </aside>
        <div>
          {/* Подразделы чипами: на телефоне и планшете колонки слева нет */}
          {subs.length > 0 && (
            <div className="subcats">
              <Link className="chip chip-btn" href={`/catalog/${top.slug}`} aria-current={cat.slug === top.slug ? 'page' : undefined} prefetch={false}>
                Все · {count(top.slug)}
              </Link>
              {subs.map((c) => (
                <Link key={c.slug} className="chip chip-btn" href={`/catalog/${c.slug}`} aria-current={c.slug === cat.slug ? 'page' : undefined} prefetch={false}>
                  {c.short} · {count(c.slug)}
                </Link>
              ))}
            </div>
          )}
          <CatalogView items={cardsOf(productsIn(cat.slug))} title={cat.title} description={cat.description} />
        </div>
      </div>
    </div>
  )
}

export const allCategorySlugs = () => categories.map((c) => ({ slug: c.slug }))
