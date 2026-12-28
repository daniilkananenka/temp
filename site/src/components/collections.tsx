'use client'

import Link from 'next/link'
import { useCallback, useMemo, type CSSProperties } from 'react'
import { ACCENTS, HOME_LIMIT, type Collection } from '@/lib/cms'
import { useCatalogIndex } from '@/lib/client/catalog-index'
import { useFileUrl, useLiveCollections } from '@/lib/client/cms'
import { formatMoney } from '@/lib/pricing'
import { Icon } from './Icon'

/** Фото и цена товаров исходных подборок — готовы при сборке, чтобы главная не ждала индекс каталога. */
export type Seed = Record<string, { i: string | null; p: number | null }>

export const collectionHref = (c: Pick<Collection, 'slug'>) => `/collection?c=${c.slug}`

/** Сохраняет текущую страницу перед переходом в подборку, чтобы кнопка «Назад» возвращала именно сюда. */
export function rememberCollectionFrom() {
  try {
    const cur = `${window.location.pathname}${window.location.search}`
    if (!cur.startsWith('/collection') && !cur.startsWith('/product/')) {
      sessionStorage.setItem('amina:coll-from', cur)
    }
  } catch {}
}

export const accentStyle = (c: Pick<Collection, 'accent'>) => {
  const a = ACCENTS[c.accent]
  return { '--c-bg': a.bg, '--c-ink': a.ink, '--c-dot': a.dot } as CSSProperties
}

export type ItemInfo = (slug: string) => { i: string | null; p: number | null } | undefined

/** Фото и цена товара: из заготовки или из индекса каталога (его грузим, только если товара нет в заготовке). */
export function useItemInfo(list: Collection[], seed: Seed): ItemInfo {
  const need = list.some((c) => c.items.some((s) => !(s in seed)))
  const idx = useCatalogIndex(need)
  return useCallback(
    (slug: string) => {
      const x = idx?.get(slug)
      return x ? { i: x.i, p: x.p } : seed[slug]
    },
    [idx, seed],
  )
}

export function summary(c: Collection, info: ItemInfo) {
  const prices = c.items.map((s) => info(s)?.p).filter((p): p is number => !!p)
  const n = c.items.length
  const word = n % 10 === 1 && n % 100 !== 11 ? 'товар' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'товара' : 'товаров'
  return `${n} ${word}${prices.length ? ` · от ${formatMoney(Math.min(...prices))}` : ''}`
}

/** Обложка подборки: фото товара без фона на цвете подборки или своё фото маркетолога. */
export function CollectionCover({ c, eager = false }: { c: Collection; eager?: boolean }) {
  const photo = useFileUrl(c.cover?.kind === 'photo' ? c.cover.file : null)
  if (c.cover?.kind === 'photo') {
    // eslint-disable-next-line @next/next/no-img-element
    return photo ? <img className="coll-photo" src={photo} alt="" /> : <span className="coll-ph" aria-hidden="true"><Icon name="image" size={28} /></span>
  }
  if (c.cover?.kind === 'image') {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="coll-photo" src={c.cover.src} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  }
  if (c.cover?.kind === 'product') {
    return (
      <span className="coll-cut">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/img/p/${c.cover.img}-480.webp`} srcSet={`/img/p/${c.cover.img}-480.webp 480w, /img/p/${c.cover.img}-800.webp 800w`} sizes="(max-width: 760px) 60vw, 360px" alt="" width={480} height={480} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      </span>
    )
  }
  return (
    <span className="coll-ph" aria-hidden="true">
      <Icon name="layers" size={28} />
    </span>
  )
}

export function Thumbs({ c, info, n }: { c: Collection; info: ItemInfo; n: number }) {
  const cover = c.cover?.kind === 'product' ? c.cover.img : null
  const imgs = Array.from(new Set(c.items.map((s) => info(s)?.i).filter((i): i is string => !!i && i !== cover))).slice(0, n)
  if (!imgs.length) return null
  return (
    <span className="coll-thumbs" aria-hidden="true">
      {imgs.map((i) => (
        <span key={i}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/p/${i}-240.webp`} alt="" width={120} height={120} loading="lazy" decoding="async" />
        </span>
      ))}
    </span>
  )
}

/** Большая карточка подборки: первая на главной. */
export function CollectionFeature({ c, info }: { c: Collection; info: ItemInfo }) {
  return (
    <Link className={`coll-feature${c.cover?.kind === 'photo' ? ' has-photo' : ''}`} href={collectionHref(c)} style={accentStyle(c)} prefetch={false} onClick={rememberCollectionFrom}>
      <span className="coll-body">
        <span className="coll-eyebrow">Подборка</span>
        <span className="coll-title">{c.title}</span>
        {c.lead && <span className="coll-lead">{c.lead}</span>}
        <span className="coll-meta mono">{summary(c, info)}</span>
        <span className="coll-cta">
          Смотреть подборку <Icon name="arrow" size={15} />
        </span>
      </span>
      <span className="coll-media">
        <CollectionCover c={c} eager />
        {c.cover?.kind !== 'photo' && <Thumbs c={c} info={info} n={2} />}
      </span>
    </Link>
  )
}

/** Компактная карточка подборки: рядом с большой и в каталоге. */
export function CollectionTile({ c, info }: { c: Collection; info: ItemInfo }) {
  return (
    <Link className={`coll-tile${c.cover?.kind === 'photo' ? ' has-photo' : ''}`} href={collectionHref(c)} style={accentStyle(c)} prefetch={false} onClick={rememberCollectionFrom}>
      <span className="coll-media">
        <CollectionCover c={c} />
      </span>
      <span className="coll-body">
        <span className="coll-title">{c.title}</span>
        {c.lead && <span className="coll-lead">{c.lead}</span>}
        <span className="coll-meta mono">{summary(c, info)}</span>
      </span>
    </Link>
  )
}

/** Подборки на главной: первая крупно, до трёх карточками под ней — блок одной ширины. */
export function HomeCollections({ seed }: { seed: Seed }) {
  const live = useLiveCollections()
  const list = useMemo(() => live.filter((c) => c.home).slice(0, HOME_LIMIT), [live])
  const info = useItemInfo(list, seed)
  if (!list.length) return null
  const [first, ...rest] = list
  return (
    <section className="section colls-section" aria-labelledby="colls-h">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="eyebrow">Подборки</div>
            <h2 id="colls-h">Готовые подборки</h2>
            <p>Всё для одной задачи собрано вместе: выберите подборку и закажите нужное одним заказом</p>
          </div>
        </div>
        <CollectionFeature c={first} info={info} />
        {rest.length > 0 && (
          <div className={`colls-row n${rest.length}`}>
            {rest.map((c) => (
              <CollectionTile key={c.id} c={c} info={info} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export const COLLECTION_ICON: Record<string, string> = {
  'vsyo-dlya-klubniki': 'strawberry',
  'vsyo-dlya-golubiki': 'blueberry',
  'teplica-i-parnik': 'greenhouse',
  'start-sezona-rassady': 'sprout',
  'hvojnyj-pitomnik': 'pine',
}

/** Все подборки на странице каталога — мягкие цветные карточки с иконкой в светлом бейдже. */
export function CatalogCollections({ seed }: { seed?: Seed }) {
  void seed
  const list = useLiveCollections()
  if (!list.length) return null
  return (
    <section className="ux-sheet-card ux-cat-block" aria-labelledby="cat-colls-h">
      <h2 id="cat-colls-h" className="ux-cat-heading">Подборки</h2>
      <div className="ux-coll-list">
        {list.map((c) => (
          <Link key={c.id} className="ux-coll-pill" href={collectionHref(c)} style={accentStyle(c)} onClick={rememberCollectionFrom}>
            <span className="ux-coll-ic" aria-hidden="true">
              <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={22} />
            </span>
            <span className="ux-coll-pill-title">{c.title}</span>
            <Icon name="chev" size={16} className="ux-coll-chev" />
          </Link>
        ))}
      </div>
    </section>
  )
}

/** Подборки в выпадающем меню каталога — цветные карточки с иконками, как везде на сайте */
export function MenuCollections({ onPick }: { onPick: () => void }) {
  const list = useLiveCollections()
  if (!list.length) return null
  return (
    <div className="cmenu-colls">
      <div className="cmenu-coll-grid">
        {list.map((c) => (
          <Link
            key={c.id}
            className="cmenu-coll-pill"
            href={collectionHref(c)}
            style={accentStyle(c)}
            prefetch={false}
            onClick={() => {
              rememberCollectionFrom()
              onPick()
            }}
          >
            <span className="cmenu-coll-ic" aria-hidden="true">
              <Icon name={COLLECTION_ICON[c.slug] ?? 'layers'} size={15} />
            </span>
            <span className="cmenu-coll-title">{c.title}</span>
            <Icon name="chev" size={14} className="cmenu-coll-chev" />
          </Link>
        ))}
      </div>
    </div>
  )
}
