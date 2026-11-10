/**
 * Сбор каталога с amina.by: дерево разделов из меню, товары каждого раздела, страница каждого товара
 * (название, артикул, цена BYN, наличие, минимальная партия, характеристики, фото).
 * Результат: seed-data/amina-by.json и фото в seed-data/.cache/img (сырые страницы — в seed-data/.cache/html).
 * Запуск: npm run scrape (повторный запуск берёт страницы из кеша; --fresh — скачать заново).
 */
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'https://amina.by'
const CACHE = path.resolve('seed-data/.cache')
const OUT = path.resolve('seed-data/amina-by.json')
const FRESH = process.argv.includes('--fresh')
const UA = 'Mozilla/5.0 (compatible; DivaTech catalog sync for Amina demo)'
fs.mkdirSync(path.join(CACHE, 'html'), { recursive: true })
fs.mkdirSync(path.join(CACHE, 'img'), { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const decode = (s) =>
  s
    .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()
const keyOf = (url) => url.replace(BASE, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 180) || 'home'

async function get(url, binary = false) {
  const file = path.join(CACHE, binary ? 'img' : 'html', binary ? keyOf(url) + path.extname(new URL(url).pathname) : keyOf(url) + '.html')
  if (!FRESH && fs.existsSync(file)) return binary ? file : fs.readFileSync(file, 'utf8')
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      if (binary) {
        fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
        return file
      }
      const text = await res.text()
      fs.writeFileSync(file, text)
      await sleep(150)
      return text
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e.message}`)
      await sleep(1000 * attempt)
    }
  }
}

/** Параллельно, но не больше n запросов одновременно — бережём сайт клиента. */
async function pool(items, n, fn) {
  const out = []
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++
        out[k] = await fn(items[k], k)
      }
    }),
  )
  return out
}

// ---------- 1. Дерево из меню ----------
const SKIP = /^(akcii|index|o-kompanii|dostavka|izgotovlenie|politika|usloviya|kalkulator|pitomnik|landshaft|kitaj|dogovor|kontakt|blog|image|catalog)/
const home = await get(BASE + '/')
const tree = []
for (const m of home.matchAll(/href="https?:\/\/amina\.by\/([a-z0-9-]+)\/(?:([a-z0-9-]+)\/)?"[^>]*>\s*([^<]{3,}?)\s*</g)) {
  const [, a, b, raw] = m
  if (SKIP.test(a)) continue
  const slug = b ?? a
  if (!tree.some((t) => t.slug === slug)) tree.push({ slug, parent: b ? a : null, title: decode(raw), url: `${BASE}/${a}/${b ? b + '/' : ''}` })
}
console.log('разделов в меню:', tree.length)

// Подразделы, которых нет в меню, но есть в sitemap (у «Декоративных горшков» ссылка в меню отдаёт 404)
const sitemap = await get(BASE + '/sitemap.xml').catch(() => '')
const subs = new Set()
for (const m of sitemap.matchAll(/<loc>https:\/\/amina\.by\/([a-z0-9-]+)\/([a-z0-9-]+)\/[a-z0-9-]+\/<\/loc>/g)) {
  const [, top, sub] = m
  if (tree.some((t) => t.slug === top && !t.parent) && !tree.some((t) => t.slug === sub)) subs.add(`${top}/${sub}`)
}
for (const ts of subs) {
  const [top, sub] = ts.split('/')
  const html = await get(`${BASE}/${top}/${sub}/`).catch(() => null)
  const title = html && decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '').replace(/<[^>]+>/g, ''))
  if (!title) continue
  const at = tree.findLastIndex((t) => t.slug === top || t.parent === top)
  tree.splice(at + 1, 0, { slug: sub, parent: top, title, url: `${BASE}/${top}/${sub}/`, notInMenu: true })
  console.log('  подраздел не в меню:', title)
}

// ---------- 2. Товары по разделам ----------
const productUrls = new Map() // url -> Set(slug раздела)
await pool(tree, 3, async (c) => {
  let html
  try {
    html = await get(`${c.url}?limit=1000`)
  } catch (e) {
    c.broken = e.message.split(': ').pop() // например, ссылка из меню отдаёт 404
    c.count = 0
    console.warn('  раздел недоступен:', c.title, c.broken)
    return
  }
  const urls = new Set()
  for (const m of html.matchAll(/<h4><a href="(https:\/\/amina\.by\/[^"]+\/)"><span itemprop="name">/g)) urls.add(m[1])
  c.count = urls.size
  for (const u of urls) {
    if (!productUrls.has(u)) productUrls.set(u, new Set())
    productUrls.get(u).add(c.slug)
  }
})
console.log('товаров в разделах:', productUrls.size)

// ---------- 3. Страницы товаров ----------
const bySlug = new Map(tree.map((t) => [t.slug, t]))
const depth = (slug) => (bySlug.get(slug)?.parent ? 2 : 1)
let done = 0
const failed = []
const products = (await pool([...productUrls.entries()], 3, async ([url, cats]) => {
  let html
  try {
    html = await get(url)
  } catch (e) {
    failed.push(e.message)
    return null
  }
  const pick = (re) => html.match(re)?.[1]
  const name = decode(pick(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? '').replace(/<[^>]+>/g, '')
  const attrs = [...html.matchAll(/itemprop="additionalProperty"[\s\S]*?itemprop="name">([\s\S]*?)<\/td>\s*<td itemprop="value">([\s\S]*?)<\/td>/g)].map((m) => [decode(m[1]), decode(m[2].replace(/<[^>]+>/g, ''))])
  // Раздел: самый глубокий из меню, где товар есть в списке; при равенстве — по хлебным крошкам
  const crumbs = [...(html.match(/<ul class="breadcrumb">([\s\S]*?)<\/ul>/)?.[1] ?? '').matchAll(/href="https:\/\/amina\.by\/([^"]*)"/g)].map((m) => m[1].split('/').filter(Boolean).at(-1))
  const listed = [...cats].sort((a, b) => depth(b) - depth(a))
  const cat = listed.find((s) => crumbs.includes(s)) ?? listed[0]
  const big = pick(/<a[^>]+href="(https:\/\/amina\.by\/image\/cache\/[^"]+?(?:800x800|1000x1000)[^"]*)"/) ?? pick(/src="(https:\/\/amina\.by\/image\/cache\/[^"]+)"[^>]*itemprop="image"/)
  const extra = [...new Set([...html.matchAll(/data-zoom-image="(https:\/\/amina\.by\/image\/[^"]+)"/g)].map((m) => m[1]))]
  const price = Number(pick(/itemprop="price" content="([\d.]+)"/) ?? 0)
  if (++done % 50 === 0) console.log('  страниц товаров:', done)
  return {
    id: pick(/name="product_id" value="(\d+)"/) ?? null,
    url,
    cat,
    alsoIn: listed.filter((s) => s !== cat),
    name,
    sku: decode(pick(/itemprop="mpn" content="([^"]*)"/) ?? '') || null,
    price: price > 0 ? price : null,
    currency: pick(/itemprop="priceCurrency" content="([A-Z]+)"/) ?? 'BYN',
    stock: /InStock/.test(pick(/itemprop="availability" href="([^"]+)"/) ?? '') ? 'in' : 'order',
    minOrder: Number(pick(/class="minimumvalue" value="(\d+)"/) ?? 1) || 1,
    attrs,
    description: decode((pick(/itemprop="description"[^>]*>([\s\S]*?)<\/div>/) ?? '').replace(/<[^>]+>/g, ' ')).slice(0, 1500),
    image: big ?? null,
    images: extra.slice(0, 6),
  }
})).filter(Boolean)
if (failed.length) console.warn('  страниц товаров с ошибкой:', failed.length, failed.slice(0, 5))

// ---------- 4. Фото ----------
let imgs = 0
await pool(products.filter((p) => p.image), 3, async (p) => {
  try {
    p.imageFile = path.relative(path.resolve('seed-data'), await get(p.image, true))
    imgs++
  } catch (e) {
    console.warn('  фото не скачалось:', p.name, e.message)
  }
})

fs.writeFileSync(OUT, JSON.stringify({ source: BASE, fetchedAt: new Date().toISOString(), tree, products, failed }, null, 1))
console.log(`готово: разделов ${tree.length}, товаров ${products.length}, с ценой ${products.filter((p) => p.price).length}, фото ${imgs} → ${path.relative(process.cwd(), OUT)}`)
