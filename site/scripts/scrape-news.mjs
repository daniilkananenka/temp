/**
 * Акции и новости с amina.by → src/data/news.json (исходные записи CMS; сайт берёт их по запросу /data/news.json) и обложки в public/img/news (WebP).
 * Текст записи переводится в Markdown (заголовки, жирный, списки); ссылки на старый сайт становятся обычным текстом.
 * Запуск: node scripts/scrape-news.mjs [--fresh]. Сырые страницы — в seed-data/.cache/news.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const BASE = 'https://amina.by'
const CACHE = path.resolve('seed-data/.cache/news')
const OUT = path.resolve('src/data/news.json')
const IMG = path.resolve('public/img/news')
const FRESH = process.argv.includes('--fresh')
/** Сколько последних записей переносим */
const LIMIT = 30
const UA = 'Mozilla/5.0 (compatible; DivaTech news sync for Amina demo)'
fs.mkdirSync(CACHE, { recursive: true })
fs.mkdirSync(IMG, { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ENT = { quot: '"', amp: '&', '#39': "'", laquo: '«', raquo: '»', nbsp: ' ', lt: '<', gt: '>', mdash: '—', ndash: '–', hellip: '…', bdquo: '„', ldquo: '“', rdquo: '”' }
const decode = (s) => s.replace(/&(#?\w+);/g, (m, k) => ENT[k] ?? (k.startsWith('#') ? String.fromCharCode(Number(k.slice(1))) : m))
const text = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
const keyOf = (url) => url.replace(BASE, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 180) || 'home'

async function get(url, binary = false) {
  const file = path.join(CACHE, keyOf(url) + (binary ? '.bin' : '.html'))
  if (!FRESH && fs.existsSync(file)) return binary ? fs.readFileSync(file) : fs.readFileSync(file, 'utf8')
  for (let i = 1; i <= 3; i++) {
    try {
      const res = await fetch(encodeURI(decodeURI(url)), { headers: { 'User-Agent': UA } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const body = binary ? Buffer.from(await res.arrayBuffer()) : await res.text()
      fs.writeFileSync(file, body)
      await sleep(250)
      return body
    } catch (e) {
      if (i === 3) throw e
      await sleep(1000 * i)
    }
  }
}

/** HTML записи → Markdown: ## заголовки, **жирный**, списки, абзацы. Ссылки — текстом, картинки и пустые блоки убираем */
function toMarkdown(html) {
  let s = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1')
    .replace(/<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => (text(t) ? `**${text(t)}**` : ''))
    .replace(/<(i|em)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => (text(t) ? `*${text(t)}*` : ''))
    .replace(/<h[1-2]\b[^>]*>([\s\S]*?)<\/h[1-2]>/gi, (_, t) => `\n\n## ${text(t).replace(/\*\*/g, '')}\n\n`)
    .replace(/<h[3-6]\b[^>]*>([\s\S]*?)<\/h[3-6]>/gi, (_, t) => `\n\n### ${text(t).replace(/\*\*/g, '')}\n\n`)
    .replace(/<ol\b[^>]*>([\s\S]*?)<\/ol>/gi, (_, inner) => {
      let n = 0
      return '\n\n' + inner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (__, t) => `${++n}. ${text(t)}\n`).replace(/<[^>]+>/g, '') + '\n'
    })
    .replace(/<ul\b[^>]*>([\s\S]*?)<\/ul>/gi, (_, inner) => '\n\n' + inner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (__, t) => `- ${text(t)}\n`).replace(/<[^>]+>/g, '') + '\n')
    .replace(/<\/(p|div|tr|table)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
  s = decode(s)
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\*\*\s*\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const listUrls = (html) => [...new Set([...html.matchAll(/href="(https:\/\/amina\.by\/akcii-i-novosti\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))].filter((u) => !/\/(akcii|novosti|stati)\/$/.test(u))

async function main() {
  const all = new Set()
  for (let page = 1; page <= 12; page++) {
    const html = await get(`${BASE}/akcii-i-novosti/${page > 1 ? `?page=${page}` : ''}`)
    const urls = listUrls(html)
    const before = all.size
    urls.forEach((u) => all.add(u))
    if (all.size === before) break
  }
  const promos = new Set()
  for (let page = 1; page <= 5; page++) {
    const before = promos.size
    listUrls(await get(`${BASE}/akcii-i-novosti/akcii/${page > 1 ? `?page=${page}` : ''}`)).forEach((u) => (promos.add(u), all.add(u)))
    if (promos.size === before) break
  }
  console.log(`записей: ${all.size}, из них акций: ${promos.size}`)

  const posts = []
  for (const url of all) {
    const html = await get(url)
    const slug = url.split('/').filter(Boolean).pop().slice(0, 80).replace(/-+$/, '')
    const title = text(html.match(/<h1[^>]*itemprop="headline"[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '')
    const after = html.slice(html.indexOf('itemprop="headline"'))
    const d = after.match(/(\d{2})\.(\d{2})\.(\d{4})/)
    const desc = html.match(/<div itemprop="description">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/)?.[1] ?? html.match(/<div itemprop="description">([\s\S]*?)<\/div>/)?.[1] ?? ''
    if (!title || !desc) {
      console.warn('пропуск', url)
      continue
    }
    const body = toMarkdown(desc)
    const first = (body.split('\n\n').find((p) => p && !p.startsWith('#') && !p.startsWith('-')) ?? '').replace(/\*\*/g, '').replace(/\*/g, '')
    // Анонс — до 240 знаков, по границе слова
    const lead = first.length > 240 ? first.slice(0, 240).replace(/\s+\S*$/, '') + '…' : first
    const imgSrc = after.match(/<div id="content"[\s\S]*?<img[^>]+src="([^"]+)"/)?.[1] ?? html.match(/<div class="col-md-12">\s*<img[^>]+src="([^"]+)"/)?.[1]
    let cover = null
    if (imgSrc && !/amina\.png/.test(imgSrc)) {
      try {
        // Уменьшенная копия OpenCart (…/cache/…-600x450.jpg) дополнена белыми полями — берём исходник, а поля, если остались, обрезаем
        const original = imgSrc.replace('/image/cache/', '/image/').replace(/-\d+x\d+(\.\w+)$/, '$1')
        const buf = await get(original, true).catch(() => get(imgSrc, true))
        const trimmed = await sharp(buf).trim({ background: '#ffffff', threshold: 12 }).toBuffer()
        await sharp(trimmed).resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(IMG, `${slug}.webp`))
        cover = `/img/news/${slug}.webp`
      } catch (e) {
        console.warn('картинка не скачалась', slug, e.message)
      }
    }
    const isPromo = promos.has(url) || /^(акция|скидк|суперскидк|супер ?цен|распродаж)/i.test(title)
    // Сразу в виде записи CMS: id, обложка, статус — сайт и админка читают как есть
    posts.push({ id: `n-${slug}`.slice(0, 40), slug, kind: isPromo ? 'promo' : 'news', title, date: d ? `${d[3]}-${d[2]}-${d[1]}` : '', term: '', lead, body, cover: cover ? { kind: 'image', src: cover } : null, link: '', linkLabel: '', items: [], seoTitle: '', seoDescription: lead.slice(0, 160), status: 'live', updatedAt: 0 })
  }
  posts.sort((a, b) => b.date.localeCompare(a.date))
  // 30 записей: все акции (для карусели на главной) и последние новости до общего числа; лишние обложки удаляем
  const promoPosts = posts.filter((p) => p.kind === 'promo')
  const keep = [...promoPosts, ...posts.filter((p) => p.kind === 'news').slice(0, Math.max(0, LIMIT - promoPosts.length))].sort((a, b) => b.date.localeCompare(a.date))
  const used = new Set(keep.map((p) => `${p.slug}.webp`))
  for (const f of fs.readdirSync(IMG)) if (!used.has(f)) fs.rmSync(path.join(IMG, f))
  posts.length = 0
  posts.push(...keep)
  fs.writeFileSync(OUT, JSON.stringify(posts))
  console.log(`сохранено: ${posts.length} → ${path.relative(process.cwd(), OUT)}; акций ${posts.filter((p) => p.kind === 'promo').length}, с обложкой ${posts.filter((p) => p.cover).length}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
