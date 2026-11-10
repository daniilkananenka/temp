import type { ServerProps } from 'payload'
import React from 'react'

type Tile = { label: string; value: number; href: string; tone?: 'alert' | 'warn' | 'ok' }

const tones = {
  alert: { bg: 'rgba(192, 70, 40, .12)', fg: '#c0462c' },
  warn: { bg: 'rgba(184, 134, 11, .14)', fg: '#a87808' },
  ok: { bg: 'rgba(29, 92, 60, .12)', fg: '#2f8f5b' },
}

function TileView({ t }: { t: Tile }) {
  const tone = tones[t.tone ?? 'ok']
  return (
    <a
      href={t.href}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        padding: '16px 18px',
        borderRadius: 8,
        border: '1px solid var(--theme-elevation-150)',
        background: 'var(--theme-elevation-0)',
        textDecoration: 'none',
        color: 'var(--theme-text)',
      }}
    >
      <span style={{ fontSize: 30, fontWeight: 700, color: t.value ? tone.fg : 'var(--theme-elevation-400)' }}>{t.value}</span>
      <span style={{ fontSize: 13, opacity: 0.8 }}>{t.label}</span>
      {t.value > 0 && t.tone !== 'ok' && (
        <span style={{ alignSelf: 'flex-start', fontSize: 11, padding: '2px 8px', borderRadius: 99, background: tone.bg, color: tone.fg, fontWeight: 600 }}>
          требует внимания
        </span>
      )}
    </a>
  )
}

const ROLE_HINT: Record<string, string> = {
  admin: 'Весь контент сайтов, страны и сотрудники.',
  marketing: 'Каталог, баннеры, страницы, калькулятор. Правки сразу видны на сайте и попадают в историю версий.',
}

export async function Dashboard({ payload, user }: ServerProps) {
  const count = (collection: 'categories' | 'banners' | 'pages', where: Record<string, unknown> = {}) =>
    payload.count({ collection, where: where as never, overrideAccess: true }).then((r) => r.totalDocs)

  const [internal, banners, pages] = await Promise.all([
    count('categories', { isInternal: { equals: true } }),
    count('banners'),
    count('pages'),
  ])

  const products = await payload.find({
    collection: 'products',
    limit: 2000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { images: true, description: true, specs: true },
  })
  const docs = products.docs as Array<{ images?: unknown[] | null; description?: unknown; specs?: unknown[] | null }>
  const noPhoto = docs.filter((d) => !d.images || d.images.length === 0).length
  const noDescription = docs.filter((d) => !d.description).length
  const noSpecs = docs.filter((d) => !d.specs || d.specs.length === 0).length

  const u = user as { name?: string; roles?: string[] } | undefined
  const roles = u?.roles ?? []
  const enc = (w: string) => w.replace(/\[/g, '%5B').replace(/\]/g, '%5D')

  const catalog: Tile[] = [
    { label: 'Товаров всего', value: docs.length, href: '/admin/collections/products', tone: 'ok' },
    { label: 'Товаров без фото', value: noPhoto, href: enc('/admin/collections/products?where[images][exists]=false'), tone: 'warn' },
    { label: 'Без описания', value: noDescription, href: enc('/admin/collections/products?where[description][exists]=false'), tone: 'warn' },
    { label: 'Без таблицы характеристик', value: noSpecs, href: '/admin/collections/products', tone: 'warn' },
    { label: 'Служебных категорий (не показываются на сайтах)', value: internal, href: enc('/admin/collections/categories?where[isInternal][equals]=true'), tone: 'ok' },
  ]
  const content: Tile[] = [
    { label: 'Баннеров', value: banners, href: '/admin/collections/banners', tone: 'ok' },
    { label: 'Страниц', value: pages, href: '/admin/collections/pages', tone: 'ok' },
  ]
  const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }

  return (
    <div style={{ marginBottom: 32 }}>
      <div
        style={{
          padding: '20px 22px',
          borderRadius: 10,
          background: 'linear-gradient(120deg, #17492f, #1d5c3c 60%, #2a7a51)',
          color: '#fff',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>Здравствуйте{u?.name ? `, ${u.name.split(' ')[0]}` : ''}</div>
          <div style={{ opacity: 0.85, fontSize: 14, marginTop: 4, maxWidth: 680 }}>
            {roles.map((r) => ROLE_HINT[r]).filter(Boolean).join(' ') || 'Панель управления сайтами Amina.'}
          </div>
        </div>
        <a href="/" target="_blank" rel="noreferrer" style={{ color: '#fff', border: '1px solid rgba(255,255,255,.4)', padding: '8px 14px', borderRadius: 6, textDecoration: 'none', fontWeight: 600 }}>
          Открыть сайт ↗
        </a>
      </div>

      <h4 style={{ margin: '0 0 10px' }}>Каталог</h4>
      <div style={grid}>{catalog.map((t) => <TileView key={t.label} t={t} />)}</div>

      <h4 style={{ margin: '22px 0 10px' }}>Контент</h4>
      <div style={grid}>{content.map((t) => <TileView key={t.label} t={t} />)}</div>
    </div>
  )
}
