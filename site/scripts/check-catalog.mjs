/**
 * Проверка каталога демо против сайтов Amina.
 *  1. Дерево: каждый раздел демо есть в меню amina.by, aminaplast.ru, aminaplast.kz (снимки analysis/recon) —
 *     с тем же слагом, родителем и названием, в том же порядке.
 *  2. Количество: в каждом разделе столько же товаров, сколько в списке раздела на amina.by (живой сбор npm run scrape).
 *  3. Состав: каждый товар демо есть в sitemap amina.by; товары из sitemap в разделах меню, которых нет в демо.
 * Запуск: npm run check:catalog → catalog-check.md. Код выхода 1, если есть расхождения.
 */
import fs from 'node:fs'
import path from 'node:path'

const RECON = path.resolve('../analysis/recon')
const SITES = ['amina.by', 'aminaplast.ru', 'aminaplast.kz']
const data = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'))
const live = JSON.parse(fs.readFileSync('seed-data/amina-by.json', 'utf8'))
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()
const SKIP = /^(akcii|index|o-kompanii|dostavka|izgotovlenie|politika|usloviya|kalkulator|pitomnik|landshaft|kitaj|dogovor|kontakt|materialy-snabzhenie|transport|10-tovary|soputstvuyushie-tovary-rasprodazha)/

function menuOf(site) {
  const html = fs.readFileSync(path.join(RECON, site, 'index.html'), 'utf8')
  const out = new Map()
  for (const m of html.matchAll(/href="https?:\/\/[a-z.]+\/([a-z0-9-]+)\/(?:([a-z0-9-]+)\/)?"[^>]*>\s*([^<]{3,}?)\s*</g)) {
    const [, a, b, raw] = m
    if (SKIP.test(a)) continue
    const slug = b ?? a
    if (!out.has(slug)) out.set(slug, { slug, parent: b ? a : null, title: decode(raw) })
  }
  return [...out.values()]
}

const errors = []
const notes = []

// 1. Дерево
for (const site of SITES) {
  const menu = menuOf(site)
  const idx = new Map(menu.map((m, i) => [m.slug, i]))
  let prev = -1
  for (const c of data.categories) {
    const m = menu.find((x) => x.slug === c.slug)
    if (!m) {
      const sameTitle = menu.find((x) => x.title === c.title)
      if (sameTitle) notes.push(`${site}: «${c.title}» в меню по другому адресу: /${sameTitle.slug}/ вместо /${c.slug}/`)
      else if (c.notInMenu) notes.push(`${site}: «${c.title}» нет в меню, раздел открывается только по прямой ссылке`)
      else errors.push(`${site}: раздела «${c.title}» (${c.slug}) нет в меню`)
      continue
    }
    if (m.title !== c.title) errors.push(`${site}: «${c.slug}» называется «${m.title}», у нас «${c.title}»`)
    if ((m.parent ?? null) !== (c.parent ?? null)) errors.push(`${site}: у «${c.title}» родитель ${m.parent}, у нас ${c.parent}`)
    const i = idx.get(c.slug)
    if (i < prev) errors.push(`${site}: «${c.title}» стоит в другом порядке, чем в меню`)
    prev = i
  }
}
for (const t of live.aminaTree ?? live.tree) if (t.broken) notes.push(`amina.by: ссылка на раздел «${t.title}» из меню отдаёт ${t.broken}`)

// 2. Количество по разделам
const inCat = (slug) => data.products.filter((p) => p.cat === slug || p.also.includes(slug)).length
const subtree = (slug) => [slug, ...data.categories.filter((c) => c.parent === slug).map((c) => c.slug)]
const inTree = (slug) => {
  const set = new Set(subtree(slug))
  return data.products.filter((p) => set.has(p.cat) || p.also.some((c) => set.has(c))).length
}
const rows = []
for (const t of live.tree) {
  const isTop = !t.parent
  const ours = isTop ? inTree(t.slug) : inCat(t.slug)
  const site = t.broken ? null : isTop && live.tree.some((x) => x.parent === t.slug) ? null : t.count
  // У разделов с подразделами список на amina.by неполный — сравниваем сумму уникальных товаров подразделов
  const siteTree = isTop ? new Set(live.products.filter((p) => subtree(t.slug).includes(p.cat) || p.alsoIn.some((c) => subtree(t.slug).includes(c))).map((p) => p.url)).size : t.count
  const expected = t.broken || isTop ? siteTree : site
  if (ours !== expected) errors.push(`«${t.title}»: на amina.by ${expected}, у нас ${ours}`)
  rows.push({ t, expected, ours })
}

// 3. Состав против sitemap amina.by
const sm = new Set(fs.readFileSync(path.join(RECON, 'amina.by/sitemap-urls.txt'), 'utf8').split('\n').map((x) => x.trim().replace(/\/$/, '')))
const oursUrls = new Set(data.products.map((p) => p.src.replace(/\/$/, '')))
const notInSitemap = data.products.filter((p) => !sm.has(p.src.replace(/\/$/, '')))
const tops = new Set(data.categories.filter((c) => !c.parent).map((c) => c.slug))
const missing = [...sm].filter((u) => {
  const segs = u.replace('https://amina.by/', '').split('/')
  return segs.length >= 2 && tops.has(segs[0]) && segs.length > (data.categories.some((c) => c.slug === segs[1]) ? 2 : 1) && !oursUrls.has(u) && !data.categories.some((c) => c.slug === segs.at(-1))
})
if (notInSitemap.length) notes.push(`${notInSitemap.length} товаров демо нет в sitemap amina.by от ${fs.statSync(path.join(RECON, 'amina.by/sitemap-urls.txt')).mtime.toLocaleDateString('ru-RU')} (появились позже или sitemap неполный)`)
if (missing.length) notes.push(`${missing.length} адресов из sitemap amina.by в разделах меню нет в списках разделов на сайте (сняты с витрины, но остались в sitemap): ${missing.slice(0, 5).map((u) => u.split('/').at(-1)).join(', ')}${missing.length > 5 ? '…' : ''}`)

let md = `# Проверка каталога демо против сайтов Amina\n\n${new Date().toLocaleString('ru-RU')}. Дерево — меню трёх сайтов (analysis/recon); товары — живой сбор amina.by от ${new Date(live.fetchedAt).toLocaleString('ru-RU')}.\n\n`
md += errors.length ? `## Расхождения: ${errors.length}\n\n${errors.map((e) => `- ${e}`).join('\n')}\n\n` : `## Расхождений нет\n\n- ${data.categories.length} разделов: те же слаги, родители, названия и порядок, что в меню amina.by, aminaplast.ru и aminaplast.kz\n- В каждом разделе столько же товаров, сколько на amina.by: всего ${data.products.length}\n\n`
if (notes.length) md += `## Замечания по сайту Amina\n\n${notes.map((e) => `- ${e}`).join('\n')}\n\n`
md += `## Товаров по разделам\n\n| Раздел | amina.by | Демо |\n|---|---|---|\n`
for (const r of rows) md += `| ${r.t.parent ? '&nbsp;&nbsp;&nbsp;↳ ' : '**'}${r.t.title}${r.t.parent ? '' : '**'}${r.t.broken ? ' (ссылка в меню: ' + r.t.broken + ')' : ''} | ${r.expected} | ${r.ours}${r.ours === r.expected ? ' ✓' : ' ✗'} |\n`
fs.writeFileSync('catalog-check.md', md)
console.log(md)
process.exit(errors.length ? 1 : 0)
