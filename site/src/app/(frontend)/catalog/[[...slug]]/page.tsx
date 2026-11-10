import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Where } from 'payload'
import React, { Suspense } from 'react'
import type { Product } from '@/payload-types'
import { FilterControls, FiltersPanel, SortSelect } from '@/components/CatalogFilters'
import { Icon } from '@/components/Icon'
import { ProductGrid } from '@/components/ProductCard'
import { PRICE_FIELD, type RegionCode } from '@/lib/constants'
import { categoryWithChildren, currencyOf, getCategories, getPayloadClient, getRegion, regionProductWhere } from '@/lib/site'

type Props = { params: Promise<{ slug?: string[] }>; searchParams: Promise<Record<string, string | undefined>> }
const PER_PAGE = 24

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  if (!slug?.[0]) return { title: 'Каталог' }
  const c = await categoryWithChildren(slug[0])
  return c ? { title: c.node.title, description: c.node.description ?? undefined } : { title: 'Категория не найдена' }
}

export default async function CatalogPage({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const region = await getRegion()
  const code = region.code as RegionCode
  const currency = currencyOf(region)
  const payload = await getPayloadClient()
  const cats = await getCategories()

  let cat: Awaited<ReturnType<typeof categoryWithChildren>> = null
  if (slug?.[0]) {
    cat = await categoryWithChildren(slug[0])
    if (!cat) notFound() // в т.ч. служебные и скрытые в этой стране категории
  }

  const q = (sp.q ?? '').trim().slice(0, 80)
  const priceField = PRICE_FIELD[code]
  const extra: Where[] = []
  if (q) extra.push({ or: [{ name: { like: q } }, { sku: { like: q } }] })
  const num = (v?: string) => (v && Number.isFinite(Number(v.replace(',', '.'))) ? Number(v.replace(',', '.')) : null)
  const vmin = num(sp.vmin)
  const vmax = num(sp.vmax)
  if (vmin != null) extra.push({ 'tech.volume': { greater_than_equal: vmin } })
  if (vmax != null) extra.push({ 'tech.volume': { less_than_equal: vmax } })
  if (sp.shape) extra.push({ 'tech.shape': { equals: sp.shape } })
  if (sp.price === '1') extra.push({ [priceField]: { exists: true } })
  if (sp.photo === '1') extra.push({ images: { exists: true } })

  const baseWhere = await regionProductWhere(code, q ? [extra[0]] : [], cat?.ids)
  const where = await regionProductWhere(code, extra, cat?.ids)

  const sortMap: Record<string, string | string[]> = {
    popular: ['-featured', 'name'],
    price: priceField,
    '-price': `-${priceField}`,
    volume: 'tech.volume',
    name: 'name',
  }
  const page = Math.max(1, Number(sp.page) || 1)
  const res = await payload.find({ collection: 'products', where, depth: 1, limit: PER_PAGE, page, sort: sortMap[sp.sort ?? 'popular'] ?? sortMap.popular })

  // Фасеты считаем по выдаче без фильтров (но с поиском и категорией)
  const facetDocs = await payload.find({ collection: 'products', where: baseWhere, depth: 0, pagination: false, limit: 5000, select: { tech: true, category: true } })
  const shapes = Array.from(new Set((facetDocs.docs as Product[]).map((d) => d.tech?.shape).filter(Boolean))) as string[]
  const hasVolume = (facetDocs.docs as Product[]).some((d) => d.tech?.volume)
  const allInRegion = await payload.find({ collection: 'products', where: await regionProductWhere(code, q ? [extra[0]] : []), depth: 0, pagination: false, limit: 5000, select: { category: true } })
  const countBy = new Map<number, number>()
  for (const d of allInRegion.docs as Product[]) {
    const id = typeof d.category === 'object' ? d.category.id : d.category
    countBy.set(id, (countBy.get(id) ?? 0) + 1)
  }
  const subtreeCount = (id: number) => {
    let n = countBy.get(id) ?? 0
    for (const c of cats) if (c.parent === id) n += subtreeCount(c.id)
    return n
  }
  const tops = cats.filter((c) => c.parent == null || !cats.some((x) => x.id === c.parent))
  const activeFilters = [sp.price, sp.photo, sp.shape, sp.vmin, sp.vmax].filter(Boolean).length
  const title = cat ? cat.node.title : q ? `Поиск: «${q}»` : 'Весь каталог'
  const pageHref = (n: number) => {
    const next = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])
    if (n > 1) next.set('page', String(n))
    else next.delete('page')
    return `${cat ? `/catalog/${cat.node.slug}` : '/catalog'}${next.size ? `?${next}` : ''}`
  }

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        {cat ? (
          <>
            <Link href="/catalog">Каталог</Link>
            {cat.node.parent != null && cats.find((c) => c.id === cat!.node.parent) && (
              <>
                <span>/</span>
                <Link href={`/catalog/${cats.find((c) => c.id === cat!.node.parent)!.slug}`}>{cats.find((c) => c.id === cat!.node.parent)!.title}</Link>
              </>
            )}
            <span>/</span>
            <span>{cat.node.title}</span>
          </>
        ) : (
          <span>Каталог</span>
        )}
      </nav>
      <div className="catalog">
        <FiltersPanel active={activeFilters}>
          <h4>Категории</h4>
          <div className="cat-tree">
            <Link href={q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog'} aria-current={!cat ? 'page' : undefined}>
              Все товары <span className="n">{allInRegion.totalDocs}</span>
            </Link>
            {tops.map((t) => (
              <React.Fragment key={t.id}>
                <Link href={`/catalog/${t.slug}${q ? `?q=${encodeURIComponent(q)}` : ''}`} aria-current={cat?.node.id === t.id ? 'page' : undefined}>
                  {t.title} <span className="n">{subtreeCount(t.id)}</span>
                </Link>
                {cats
                  .filter((c) => c.parent === t.id)
                  .map((c) => (
                    <Link key={c.id} className="child" href={`/catalog/${c.slug}${q ? `?q=${encodeURIComponent(q)}` : ''}`} aria-current={cat?.node.id === c.id ? 'page' : undefined}>
                      {c.title} <span className="n">{subtreeCount(c.id)}</span>
                    </Link>
                  ))}
              </React.Fragment>
            ))}
          </div>
          <Suspense fallback={null}>
            <FilterControls shapes={shapes} hasVolume={hasVolume} />
          </Suspense>
        </FiltersPanel>

        <div>
          <div className="section-head" style={{ marginBottom: 14 }}>
            <div>
              <div className="eyebrow">{cat ? 'Категория' : 'Каталог'} · цены в {region.currency}</div>
              <h2 style={{ fontSize: 28, marginTop: 4 }}>{title}</h2>
              {cat?.node.description && <p>{cat.node.description}</p>}
            </div>
          </div>
          <div className="toolbar">
            <span className="small muted">
              Найдено: <b className="mono">{res.totalDocs}</b>
            </span>
            {q && (
              <Link className="chip" href={cat ? `/catalog/${cat.node.slug}` : '/catalog'}>
                «{q}» <Icon name="close" size={11} />
              </Link>
            )}
            <span className="spacer" />
            <Suspense fallback={null}>
              <SortSelect />
            </Suspense>
          </div>
          {res.docs.length ? (
            <ProductGrid items={res.docs as Product[]} region={code} currency={currency} cols={3} />
          ) : (
            <div className="panel empty">
              <h3>Ничего не нашлось</h3>
              <p className="muted" style={{ margin: '8px 0 16px' }}>
                Попробуйте убрать фильтры или поискать по артикулу. Нужной позиции нет — менеджер подберёт аналог.
              </p>
              <Link className="btn btn-primary" href="/info/custom">
                Оставить заявку
              </Link>
            </div>
          )}
          {res.totalPages > 1 && (
            <nav className="pager" aria-label="Страницы">
              {res.hasPrevPage && <Link href={pageHref(page - 1)}>←</Link>}
              {Array.from({ length: res.totalPages }, (_, k) => k + 1).map((n) =>
                n === page ? (
                  <span key={n} aria-current="page">{n}</span>
                ) : (
                  <Link key={n} href={pageHref(n)}>{n}</Link>
                ),
              )}
              {res.hasNextPage && <Link href={pageHref(page + 1)}>→</Link>}
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
