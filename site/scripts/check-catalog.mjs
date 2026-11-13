/**
 * Проверка каталога демо против amina.by. Разделы у демо свои (scripts/taxonomy.mjs), главное — товары.
 *  1. Раскладка: каждый товар лежит ровно в одном подразделе демо, пустых разделов нет,
 *     у каждого раздела amina.by есть новый раздел-наследник (для редиректов).
 *  2. Количество: в каждом разделе amina.by столько же товаров, сколько в списке раздела на сайте (живой сбор npm run scrape) —
 *     считается по исходному разделу товара (aminaCat). Товары без цены демо не показывает — они вычитаются.
 *  3. Состав: каждый товар демо есть в sitemap amina.by; товары из sitemap в разделах меню, которых нет в демо.
 * Запуск: npm run check:catalog → catalog-check.md. Код выхода 1, если есть расхождения.
 */
import fs from 'node:fs'
import path from 'node:path'
import { buildMapping, REDIRECT_TO_CATALOG } from './taxonomy.mjs'

const RECON = path.resolve('../analysis/recon')
const data = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'))
const live = JSON.parse(fs.readFileSync('seed-data/amina-by.json', 'utf8'))


const errors = []
const notes = []

// 1. Раскладка по разделам демо
const leaves = new Set(data.categories.filter((c) => c.parent).map((c) => c.slug))
for (const p of data.products) if (!leaves.has(p.cat)) errors.push(`«${p.name}»: раздел «${p.cat}» — не подраздел демо`)
for (const c of data.categories) {
  const n = data.products.filter((p) => p.cat === c.slug || data.categories.some((k) => k.parent === c.slug && k.slug === p.cat)).length
  if (!n) errors.push(`Раздел «${c.title}» пустой`)
}
const mapped = buildMapping()
for (const t of live.aminaTree ?? live.tree) if (!mapped.has(t.slug) && !REDIRECT_TO_CATALOG.has(t.slug)) errors.push(`Раздел amina.by «${t.title}» (${t.slug}) никуда не перенесён`)
// Товары без цены демо не показывает: «цена по запросу» — дыра в данных
const priced = live.products.filter((p) => p.price != null)
const unpricedIn = (slugs) => live.products.filter((p) => p.price == null && (slugs.includes(p.cat) || p.alsoIn.some((c) => slugs.includes(c)))).length
const uniq = new Set(data.products.map((p) => p.src))
if (uniq.size !== priced.length) errors.push(`Товаров в демо ${uniq.size}, на amina.by с ценой ${priced.length}`)
for (const t of live.aminaTree ?? live.tree) if (t.broken) notes.push(`amina.by: ссылка на раздел «${t.title}» из меню отдаёт ${t.broken}`)

// 2. Количество по разделам
const inCat = (slug) => data.products.filter((p) => p.aminaCat === slug || p.aminaAlso.includes(slug)).length
const subtree = (slug) => [slug, ...live.tree.filter((c) => c.parent === slug).map((c) => c.slug)]
const inTree = (slug) => {
  const set = new Set(subtree(slug))
  return data.products.filter((p) => set.has(p.aminaCat) || p.aminaAlso.some((c) => set.has(c))).length
}
const rows = []
for (const t of live.tree) {
  const isTop = !t.parent
  const ours = isTop ? inTree(t.slug) : inCat(t.slug)
  const site = t.broken ? null : isTop && live.tree.some((x) => x.parent === t.slug) ? null : t.count - unpricedIn([t.slug])
  // У разделов с подразделами список на amina.by неполный — сравниваем сумму уникальных товаров подразделов
  const siteTree = isTop ? new Set(priced.filter((p) => subtree(t.slug).includes(p.cat) || p.alsoIn.some((c) => subtree(t.slug).includes(c))).map((p) => p.url)).size : t.count - unpricedIn([t.slug])
  const expected = t.broken || isTop ? siteTree : site
  if (ours !== expected) errors.push(`«${t.title}»: на amina.by ${expected}, у нас ${ours}`)
  rows.push({ t, expected, ours })
}

// 3. Состав против sitemap amina.by
const sm = new Set(fs.readFileSync(path.join(RECON, 'amina.by/sitemap-urls.txt'), 'utf8').split('\n').map((x) => x.trim().replace(/\/$/, '')))
const oursUrls = new Set(data.products.map((p) => p.src.replace(/\/$/, '')))
const notInSitemap = data.products.filter((p) => !sm.has(p.src.replace(/\/$/, '')))
const tops = new Set(live.tree.filter((c) => !c.parent).map((c) => c.slug))
const missing = [...sm].filter((u) => {
  const segs = u.replace('https://amina.by/', '').split('/')
  return segs.length >= 2 && tops.has(segs[0]) && segs.length > (live.tree.some((c) => c.slug === segs[1]) ? 2 : 1) && !oursUrls.has(u) && !live.tree.some((c) => c.slug === segs.at(-1))
})
if (notInSitemap.length) notes.push(`${notInSitemap.length} товаров демо нет в sitemap amina.by от ${fs.statSync(path.join(RECON, 'amina.by/sitemap-urls.txt')).mtime.toLocaleDateString('ru-RU')} (появились позже или sitemap неполный)`)
if (missing.length) notes.push(`${missing.length} адресов из sitemap amina.by в разделах меню нет в списках разделов на сайте (сняты с витрины, но остались в sitemap): ${missing.slice(0, 5).map((u) => u.split('/').at(-1)).join(', ')}${missing.length > 5 ? '…' : ''}`)

let md = `# Проверка каталога демо против amina.by\n\n${new Date().toLocaleString('ru-RU')}. Товары — живой сбор amina.by от ${new Date(live.fetchedAt).toLocaleString('ru-RU')}. Разделы демо свои (scripts/taxonomy.mjs), редиректы со старых адресов — [redirects.md](redirects.md).\n\n`
md += errors.length ? `## Расхождения: ${errors.length}\n\n${errors.map((e) => `- ${e}`).join('\n')}\n\n` : `## Расхождений нет\n\n- Все ${data.products.length} товаров amina.by с ценой есть в демо (${live.products.length - priced.length} без цены не показываем), каждый ровно в одном из ${leaves.size} подразделов (${data.categories.length - leaves.size} разделов)\n- В каждом разделе amina.by столько же товаров, сколько на сайте\n\n`
if (notes.length) md += `## Замечания по сайту Amina\n\n${notes.map((e) => `- ${e}`).join('\n')}\n\n`
md += `## Товаров по разделам amina.by\n\n«На сайте» — товары amina.by с ценой.\n\n| Раздел amina.by | На сайте | В демо |\n|---|---|---|\n`
for (const r of rows) md += `| ${r.t.parent ? '&nbsp;&nbsp;&nbsp;↳ ' : '**'}${r.t.title}${r.t.parent ? '' : '**'}${r.t.broken ? ' (ссылка в меню: ' + r.t.broken + ')' : ''} | ${r.expected} | ${r.ours}${r.ours === r.expected ? ' ✓' : ' ✗'} |\n`
fs.writeFileSync('catalog-check.md', md)
console.log(md)
process.exit(errors.length ? 1 : 0)
