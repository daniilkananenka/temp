'use client'

import Link from 'next/link'
import { useLiveCollections } from '@/lib/client/cms'
import type { MenuSection } from './CatalogOverlay'
import { accentStyle, COLLECTION_ICON, CollectionCover, collectionHref, rememberCollectionFrom } from './collections'
import { Icon } from './Icon'
import { categoryMeta } from './nav-data'

export type DesktopCatalogSection = MenuSection & { img?: string }

/**
 * Страница «Каталог» (/catalog):
 * - на ПК: подборки цветными карточками и категории с ровным списком подразделов.
 * - на телефоне: единая верхняя шапка с логотипом (из SiteChrome), ниже подборки
 *   компактными плашками и карточки категорий с ровным списком подразделов.
 */
export function CatalogRootView({ sections }: { sections: DesktopCatalogSection[] }) {
  const collections = useLiveCollections()

  return (
    <div className="ux-app-page ux-catroot-page">
      <div className="wrap ux-catroot-wrap">
        <h1 className="ux-catroot-desktop-title">Каталог</h1>

        {collections.length > 0 && (
          <section className="ux-catroot-colls-sec" aria-labelledby="catroot-colls-h">
            <h2 id="catroot-colls-h" className="ux-catroot-block-title">Подборки</h2>
            <div className="ux-catroot-sec-lbl ux-catroot-mob-lbl">Подборки</div>

            {/* Десктоп: 4 цветные карточки в ряд — белое превью, название и стрелка */}
            <div className="ux-catroot-colls-grid">
              {collections.map((c) => (
                <Link
                  key={c.id}
                  href={collectionHref(c)}
                  className="ux-catroot-coll-card"
                  style={accentStyle(c)}
                  prefetch={false}
                  onClick={rememberCollectionFrom}
                >
                  <span className="ux-catroot-coll-thumb" aria-hidden="true">
                    <CollectionCover c={c} />
                  </span>
                  <span className="ux-catroot-coll-title">{c.title}</span>
                  <Icon name="arrow" size={16} className="ux-catroot-coll-arrow" />
                </Link>
              ))}
            </div>

            {/* Телефон: компактные списочные плашки — иконка и название */}
            <div className="ux-catroot-mob-coll-list">
              {collections.map((c) => (
                <Link
                  key={c.id}
                  href={collectionHref(c)}
                  className="ux-catroot-mob-coll-pill"
                  style={accentStyle(c)}
                  prefetch={false}
                  onClick={rememberCollectionFrom}
                >
                  <span className="ux-catroot-mob-coll-ic" aria-hidden="true">
                    <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={15} />
                  </span>
                  <span className="ux-catroot-mob-coll-title">{c.title}</span>
                  <Icon name="chev" size={14} className="ux-catroot-mob-coll-chev" />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="ux-catroot-cats" aria-labelledby="catroot-cats-h">
          <h2 id="catroot-cats-h" className="ux-catroot-block-title">Категории</h2>
          <div className="ux-catroot-sec-lbl ux-catroot-mob-lbl">Категории</div>

          {/* Десктоп: карточки категорий с небольшой картинкой слева, названием справа и ровным списком подразделов */}
          <div className="ux-catroot-grid">
            {sections.map((s) => {
              const meta = categoryMeta(s.slug)
              return (
                <div key={s.slug} className="ux-catroot-grid-card">
                  <Link href={`/catalog/${s.slug}`} className="ux-catroot-grid-top" prefetch={false}>
                    <span className="ux-catroot-grid-thumb" aria-hidden="true">
                      {s.img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.img} alt="" width={128} height={128} loading="lazy" decoding="async" />
                      ) : (
                        <span className="ux-catroot-ic" style={{ background: meta.bg, color: meta.fg }}>
                          <Icon name={meta.icon} size={22} />
                        </span>
                      )}
                    </span>
                    <span className="ux-catroot-grid-title-row">
                      <span className="hm-cat-title">{s.title}</span>
                    </span>
                  </Link>

                  {s.children.length > 0 && (
                    <ul className="ux-catroot-sublinks">
                      {s.children.map((c) => (
                        <li key={c.slug}>
                          <Link href={`/catalog/${c.slug}`} className="ux-catroot-subrow" prefetch={false}>
                            <span>{c.title}</span>
                            <Icon name="chev" size={13} className="ux-catroot-subrow-chev" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>

          {/* Телефон: карточки категорий с сразу видимыми подразделами в ровном списке */}
          <ul className="ux-catroot-list">
            {sections.map((s) => {
              const meta = categoryMeta(s.slug)
              const hasChildren = s.children.length > 0
              return (
                <li key={s.slug} className="ux-catroot-item">
                  <Link href={`/catalog/${s.slug}`} className="ux-catroot-link" prefetch={false}>
                    <span className="ux-catroot-item-thumb" aria-hidden="true">
                      {s.img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.img} alt="" width={96} height={96} loading="lazy" decoding="async" />
                      ) : (
                        <span className="ux-catroot-ic" style={{ background: meta.bg, color: meta.fg }}>
                          <Icon name={meta.icon} size={20} />
                        </span>
                      )}
                    </span>
                    <span className="ux-catroot-title">{s.title}</span>
                    <Icon name="chev" size={14} className="ux-catroot-row-chev" />
                  </Link>

                  {hasChildren && (
                    <ul className="ux-catroot-sublist">
                      {s.children.map((c) => (
                        <li key={c.slug}>
                          <Link href={`/catalog/${c.slug}`} className="ux-catroot-sublink" prefetch={false}>
                            <span>{c.title}</span>
                            <Icon name="chev" size={14} className="ux-catroot-sub-chev" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
