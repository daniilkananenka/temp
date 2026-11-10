import Link from 'next/link'
import React from 'react'
import type { Banner, Media, Product } from '@/payload-types'
import { BannerSlider } from '@/components/BannerSlider'
import { Icon } from '@/components/Icon'
import { ProductGrid } from '@/components/ProductCard'
import { ProductImage } from '@/components/ProductImage'
import type { RegionCode } from '@/lib/constants'
import { currencyOf, getCategories, getPayloadClient, getRegion, imgWide, regionProductWhere } from '@/lib/site'

export default async function HomePage() {
  const payload = await getPayloadClient()
  const region = await getRegion()
  const code = region.code as RegionCode
  const currency = currencyOf(region)
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 2 })
  const cats = await getCategories()

  // Счётчики по категориям — только видимые в стране товары
  const visibleWhere = await regionProductWhere(code)
  const all = await payload.find({ collection: 'products', where: visibleWhere, depth: 0, pagination: false, limit: 5000, select: { category: true } })
  const countBy = new Map<number, number>()
  for (const d of all.docs as Product[]) {
    const id = typeof d.category === 'object' ? d.category.id : d.category
    countBy.set(id, (countBy.get(id) ?? 0) + 1)
  }
  const leaf = cats.filter((c) => countBy.get(c.id))

  const bannerRes = await payload.find({
    collection: 'banners',
    where: { and: [{ active: { equals: true } }, { visibleIn: { in: [code] } }] },
    sort: 'sort',
    depth: 1,
    limit: 10,
  })
  const banners = (bannerRes.docs as Banner[])
    .map((b) => ({ id: b.id, src: imgWide(b.image as Media) ?? '', alt: b.title, href: b.link }))
    .filter((b) => b.src)

  const heroProducts = ((settings.heroProducts ?? []) as Product[]).filter((p) => typeof p === 'object')
  const featuredIds = ((settings.featured ?? []) as (Product | number)[]).map((p) => (typeof p === 'object' ? p.id : p))
  const featuredRes = featuredIds.length
    ? await payload.find({ collection: 'products', where: await regionProductWhere(code, [{ id: { in: featuredIds } }]), depth: 1, limit: 12 })
    : await payload.find({ collection: 'products', where: await regionProductWhere(code, [{ featured: { equals: true } }]), depth: 1, limit: 8 })
  const featured = featuredRes.docs as Product[]


  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">{settings.heroEyebrow}</div>
            <h1>{settings.heroTitle}</h1>
            {settings.heroLead && <p className="lead">{settings.heroLead}</p>}
            <div className="hero-actions">
              <Link className="btn btn-clay btn-lg" href="/catalog">
                Открыть каталог
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/calculator">
                <Icon name="bolt" size={16} /> Рассчитать комплект
              </Link>
            </div>
          </div>
          {heroProducts.length > 0 && (
            <div className="stage" aria-label="Продукция Amina">
              {heroProducts.slice(0, 3).map((p, k) => (
                <Link key={p.id} href={`/product/${p.slug}`} className={`stage-item i${k}`} title={p.name}>
                  <ProductImage media={p.images?.[0] as Media} alt={p.name} size="full" eager />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="trust">
        <div className="wrap">
          <div className="t">
            <span className="ic"><Icon name="factory" size={22} /></span>
            <div><b>Своё производство</b><span>Литьё и формовка в Гродно, без посредников</span></div>
          </div>
          <div className="t">
            <span className="ic"><Icon name="truck" size={22} /></span>
            <div><b>Отгрузка со склада</b><span>{(region.warehouses ?? []).map((w) => w.title.replace(/^Склад( и самовывоз)?\s*/i, '') || w.address.match(/г\.\s*([^,]+)/)?.[1] || region.name).join(', ')}</span></div>
          </div>
          <div className="t">
            <span className="ic"><Icon name="calc" size={22} /></span>
            <div><b>Расчёт под площадку</b><span>Тара, субстрат, удобрение и агроткань одним списком</span></div>
          </div>
          <div className="t">
            <span className="ic"><Icon name="shield" size={22} /></span>
            <div><b>Скидка от объёма</b><span>Чем больше партия, тем ниже цена за штуку</span></div>
          </div>
        </div>
      </section>

      {banners.length > 0 && (
        <section className="section-tight">
          <div className="wrap">
            <BannerSlider banners={banners} />
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: banners.length ? 24 : undefined }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">Каталог</div>
              <h2>Что производим и поставляем</h2>
            </div>
            <Link className="btn btn-ghost" href="/catalog">
              Весь каталог <Icon name="chev" size={14} />
            </Link>
          </div>
          <div className="grid cols-4">
            {leaf.map((c) => (
              <Link key={c.id} className="cat-tile" href={`/catalog/${c.slug}`}>
                <div className="cover">
                  <ProductImage media={c.image as Media} alt={c.title} categorySlug={c.slug} />
                </div>
                <div className="body">
                  <h3>{c.title}</h3>
                  <p>{c.description}</p>
                  <span className="count">{countBy.get(c.id)} позиций →</span>
                </div>
              </Link>
            ))}
            <Link className="cat-tile" href="/calculator" style={{ background: 'var(--green)', color: '#fff', borderColor: 'var(--green)' }}>
              <div className="body" style={{ justifyContent: 'center', padding: 24 }}>
                <Icon name="bolt" size={28} />
                <h3 style={{ marginTop: 10 }}>Не знаете, сколько нужно?</h3>
                <p style={{ color: 'var(--green-050)' }}>Калькулятор питомниковода посчитает тару, субстрат, осмокот и агроткань под вашу площадку.</p>
                <span className="count" style={{ color: '#fff' }}>Открыть калькулятор →</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <div className="eyebrow">Ходовые позиции</div>
                <h2>Чаще всего заказывают</h2>
              </div>
            </div>
            <ProductGrid items={featured} region={code} currency={currency} />
          </div>
        </section>
      )}

      {(settings.steps ?? []).length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <div className="eyebrow">Для оптовых клиентов</div>
                <h2>Как проходит заказ</h2>
                <p>Каждая заявка и заказ попадают в систему к менеджеру вашей страны — с историей и всеми параметрами.</p>
              </div>
              <Link className="btn btn-ghost" href="/account">
                Кабинет клиента <Icon name="chev" size={14} />
              </Link>
            </div>
            <div className="steps">
              {settings.steps!.map((s) => (
                <div className="step" key={s.id ?? s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">{region.name}</div>
              <h2>Склады и самовывоз</h2>
            </div>
            <Link className="btn btn-ghost" href="/info/delivery">
              Доставка и оплата <Icon name="chev" size={14} />
            </Link>
          </div>
          <div className="wh">
            {(region.warehouses ?? []).map((w) => (
              <div className="panel" key={w.id ?? w.address}>
                <b>{w.title}</b>
                <span className="iline small"><Icon name="pin" size={14} /><span>{w.address}</span></span>
                {w.hours && <span className="iline small muted"><Icon name="clock" size={14} /><span>{w.hours}</span></span>}
              </div>
            ))}
            <div className="panel">
              <b>{region.legalEntity}</b>
              <span className="small muted">{region.legalDetails}</span>
              {(region.emails ?? []).slice(0, 2).map((e) => (
                <a className="row small link" key={e.email} href={`mailto:${e.email}`}>
                  <Icon name="mail" size={14} /> {e.email}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
