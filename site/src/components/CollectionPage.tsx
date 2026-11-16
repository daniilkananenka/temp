'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo } from 'react'
import { cardFromIndex } from '@/lib/card'
import { collectionState, STATE_LABEL } from '@/lib/cms'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useCollections } from '@/lib/client/cms'
import { useHydrated } from '@/lib/client/store'
import { formatMoney } from '@/lib/pricing'
import { CatalogView } from './CatalogView'
import { accentStyle, CollectionCover } from './collections'
import { Icon } from './Icon'

/**
 * Страница подборки. Подборки создаёт маркетинг в CMS, поэтому страница собирается в браузере:
 * адрес /collection?c=<slug>, товары — из индекса каталога в порядке, который задал маркетолог.
 * Черновик и запланированную подборку видно только по ссылке предпросмотра из CMS (&preview=1).
 */
export function CollectionPage() {
  const params = useSearchParams()
  const slug = params.get('c') ?? ''
  const preview = params.get('preview') === '1'
  const hydrated = useHydrated()
  const all = useCollections()
  const c = all.find((x) => x.slug === slug)
  const state = c ? collectionState(c) : null
  const visible = !!c && (state === 'live' || preview)
  const idx = useCatalogIndex(visible)

  const items = useMemo(() => {
    if (!c || !idx) return null
    return c.items.flatMap((s, i) => {
      const it = idx.get(s)
      return it ? [{ ...cardFromIndex(it), rank: i }] : []
    })
  }, [c, idx])

  useEffect(() => {
    if (c && visible) document.title = `${c.title} · Amina`
  }, [c, visible])

  if (!hydrated) return <div className="wrap coll-loading" />

  if (!c || !visible) {
    return (
      <div className="wrap">
        <div className="panel empty" style={{ margin: '48px auto', maxWidth: 520 }}>
          <h1 className="h2">Подборка больше не действует</h1>
          <p className="muted">Её сняли с сайта или закончился срок показа. Все товары — в каталоге</p>
          <Link className="btn btn-primary" href="/catalog">
            Открыть каталог
          </Link>
        </div>
      </div>
    )
  }

  const prices = (items ?? []).map((i) => i.price)

  return (
    <>
      {state !== 'live' && (
        <div className="coll-preview">
          <div className="wrap">
            <Icon name="eye" size={15} />
            <span>
              Предпросмотр · <b>{STATE_LABEL[state!].label}</b>. Покупатели эту подборку не видят
            </span>
            <Link className="link" href={`/admin/collection?id=${c.id}`}>
              Вернуться к редактированию
            </Link>
          </div>
        </div>
      )}
      <section className={`coll-hero${c.cover?.kind === 'photo' ? ' has-photo' : ''}`} style={accentStyle(c)}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Навигация">
            <Link href="/">Главная</Link>
            <span>/</span>
            <Link href="/catalog">Каталог</Link>
            <span>/</span>
            <span>Подборки</span>
          </nav>
          <div className="coll-hero-grid">
            <div className="coll-hero-text">
              <h1>{c.title}</h1>
              {c.lead && <p className="coll-hero-lead">{c.lead}</p>}
              {c.text && <p className="coll-hero-text-body">{c.text}</p>}
              <p className="coll-meta mono">
                {c.items.length} в подборке{prices.length ? ` · от ${formatMoney(Math.min(...prices))}` : ''}
              </p>
            </div>
            <div className="coll-hero-media">
              <CollectionCover c={c} eager />
            </div>
          </div>
        </div>
      </section>
      <div className="wrap coll-items wide-list">
        {items ? (
          items.length ? (
            <CatalogView items={items} title={c.title} hideTitle orderLabel="Как в подборке" attributes={false} />
          ) : (
            <div className="panel empty">
              <h3>В подборке пока нет товаров</h3>
            </div>
          )
        ) : (
          <p className="muted">Загружаем товары…</p>
        )}
      </div>
    </>
  )
}
