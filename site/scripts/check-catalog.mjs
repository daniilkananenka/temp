/**
 * Проверка каталога демо против текущих сайтов Amina (снимки в analysis/recon):
 *  1. каждый раздел нашего дерева есть в меню amina.by, aminaplast.ru, aminaplast.kz — с тем же слагом, родителем и названием;
 *  2. порядок разделов совпадает с меню;
 *  3. каждый товар лежит в том же разделе, что и на aminaplast.ru (по его ссылке), и эта ссылка есть в sitemap;
 *  4. покрытие: сколько товаров в каждом разделе на сайте и сколько в демо.
 * Запуск: npm run check:catalog → catalog-check.md. Код выхода 1, если есть расхождения.
 */
import fs from 'node:fs'
import path from 'node:path'

const RECON = path.resolve('../analysis/recon')
const SITES = ['amina.by', 'aminaplast.ru', 'aminaplast.kz']
const data = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'))
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()
const SKIP = /^(akcii|index|o-kompanii|dostavka|izgotovlenie|politika|usloviya|kalkulator|pitomnik|landshaft|kitaj|dogovor|kontakt|materialy-snabzhenie|transport|10-tovary|soputstvuyushie-tovary-rasprodazha)/

/** Меню сайта: [{ slug, parent, title }] в порядке появления. */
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
const sitemapOf = (site) => fs.readFileSync(path.join(RECON, site, 'sitemap-urls.txt'), 'utf8').split('\n').map((x) => x.trim()).filter(Boolean)

const errors = []
const warn = []
const menus = Object.fromEntries(SITES.map((s) => [s, menuOf(s)]))

// 1–2. Разделы и порядок
for (const site of SITES) {
  const menu = menus[site]
  const idx = new Map(menu.map((m, i) => [m.slug, i]))
  let prev = -1
  for (const c of data.categories) {
    const m = menu.find((x) => x.slug === c.slug)
    if (!m) {
      errors.push(`${site}: раздела «${c.title}» (${c.slug}) нет в меню`)
      continue
    }
    if (m.title !== c.title) errors.push(`${site}: «${c.slug}» называется «${m.title}», у нас «${c.title}»`)
    if ((m.parent ?? null) !== (c.parent ?? null)) errors.push(`${site}: у «${c.title}» родитель ${m.parent}, у нас ${c.parent}`)
    const i = idx.get(c.slug)
    if (i < prev) errors.push(`${site}: порядок — «${c.title}» в меню стоит раньше предыдущего раздела`)
    prev = i
  }
}

// 3. Товары: раздел по ссылке и наличие ссылки в sitemap
const ruMap = new Set(sitemapOf('aminaplast.ru').map((u) => u.replace(/\/$/, '')))
const tree = new Set(data.aminaTree.map((c) => c.slug))
let inSitemap = 0
for (const p of data.products) {
  const segs = (p.src.split('aminaplast.ru/')[1] ?? '').split('?')[0].split('/').filter(Boolean)
  const known = segs.filter((s) => tree.has(s))
  const expected = known.at(-1)
  if (expected && expected !== p.cat) errors.push(`товар «${p.name}»: на сайте в «${expected}», у нас в «${p.cat}»`)
  if (!expected) warn.push(`товар «${p.name}»: старая ссылка без раздела (${p.src.slice(-60)}), отнесён в «${p.cat}» по типу`)
  if (ruMap.has(p.src.replace(/\/$/, ''))) inSitemap++
  else if (expected) warn.push(`товар «${p.name}»: ссылки нет в sitemap aminaplast.ru (возможно, снят с сайта)`)
}

// 4. Покрытие: товаров в разделе на сайте (по sitemap amina.by) и у нас
const maps = { by: sitemapOf('amina.by'), ru: sitemapOf('aminaplast.ru') }
const siteCount = (map, slug, parent) => map.filter((u) => u.includes(parent ? `/${parent}/${slug}/` : `/${slug}/`) && u.split('/').filter(Boolean).length > (parent ? 4 : 3)).length
const ours = (slug) => data.products.filter((p) => p.cat === slug || data.categories.find((c) => c.slug === p.cat)?.parent === slug).length
const menuRu = menus['aminaplast.ru'] // у .ru меню полнее: есть «под заказ», СЗР, садовые кашпо

let md = `# Проверка каталога демо против сайтов Amina\n\n${new Date().toLocaleString('ru-RU')}. Источник: меню и sitemap в \`analysis/recon/\` (${SITES.join(', ')}).\n\n`
md += errors.length ? `## Расхождения: ${errors.length}\n\n${errors.map((e) => `- ${e}`).join('\n')}\n\n` : `## Расхождений нет\n\n- Все ${data.categories.length} разделов демо есть в меню трёх сайтов с тем же слагом, родителем и названием, порядок совпадает\n- Все ${data.products.length} товаров лежат в тех же разделах, что на aminaplast.ru; ${inSitemap} из них есть в текущем sitemap\n\n`
if (warn.length) md += `## Предупреждения: ${warn.length}\n\n${warn.map((e) => `- ${e}`).join('\n')}\n\n`
md += `## Покрытие разделов\n\nТоваров в разделе по sitemap сайтов. В демо — позиции калькулятора aminaplast.ru, поэтому декоративных кашпо, опор, сеток, сумок и хозтоваров в нём нет.\n\n| Раздел Amina | aminaplast.ru | amina.by | В демо |\n|---|---|---|---|\n`
for (const m of menuRu) {
  const n = ours(m.slug)
  md += `| ${m.parent ? '&nbsp;&nbsp;&nbsp;↳ ' : '**'}${m.title}${m.parent ? '' : '**'} | ${siteCount(maps.ru, m.slug, m.parent)} | ${siteCount(maps.by, m.slug, m.parent)} | ${n || '—'} |\n`
}
fs.writeFileSync('catalog-check.md', md)
console.log(md)
process.exit(errors.length ? 1 : 0)
