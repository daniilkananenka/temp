/**
 * Бенчмарк скорости: Lighthouse в мобильном режиме (эмуляция Moto G Power, медленный 4G,
 * замедление CPU ×4) по ключевым страницам статичной сборки.
 * Запуск: npm run build && npm start (в другом окне) && npm run bench
 * Результат: benchmarks/summary.md (+ полные JSON в benchmarks/raw/, не в git).
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BENCH_URL ?? 'http://localhost:3000'
const CHROME = process.env.CHROME_PATH
const catalog = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'))
const ic35 = catalog.products.find((p) => (p.sku ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') === 'ic35b').slug
const PAGES = [
  ['Главная', '/'],
  ['Каталог (все позиции)', '/catalog'],
  ['Категория', '/catalog/gorshki-litye-tverdye'],
  ['Карточка товара IC-35b', `/product/${ic35}`],
  ['Калькулятор', '/calculator'],
  ['Вход', '/login'],
  ['Корзина', '/cart'],
]
fs.mkdirSync('benchmarks/raw', { recursive: true })

const rows = []
for (const preset of ['mobile', 'desktop']) {
  for (const [name, url] of preset === 'desktop' ? PAGES.slice(0, 4) : PAGES) {
    const out = path.join('benchmarks/raw', `${preset}-${url.replace(/\W+/g, '_') || 'home'}.json`)
    const args = ['-y', 'lighthouse@12.8.2', BASE + url, '--output=json', `--output-path=${out}`, '--quiet', '--only-categories=performance,accessibility,best-practices', '--chrome-flags=--headless=new --no-sandbox']
    if (preset === 'desktop') args.push('--preset=desktop')
    execFileSync('npx', args, { stdio: 'inherit', env: { ...process.env, CHROME_PATH: CHROME } })
    const r = JSON.parse(fs.readFileSync(out, 'utf8'))
    const a = r.audits
    const ms = (k) => a[k].numericValue
    rows.push({
      preset, name, url,
      perf: Math.round(r.categories.performance.score * 100),
      a11y: Math.round(r.categories.accessibility.score * 100),
      bp: Math.round(r.categories['best-practices'].score * 100),
      fcp: ms('first-contentful-paint'), lcp: ms('largest-contentful-paint'), tbt: ms('total-blocking-time'), cls: a['cumulative-layout-shift'].numericValue, si: ms('speed-index'),
      bytes: a['total-byte-weight'].numericValue, nonComposited: a['non-composited-animations']?.details?.items?.length ?? 0,
      js: (a['resource-summary']?.details?.items ?? []).find((i) => i.resourceType === 'script')?.transferSize ?? 0,
    })
    console.log(rows.at(-1))
  }
}

const s = (v) => `${(v / 1000).toFixed(2)} с`
const kb = (v) => `${Math.round(v / 1024)} КБ`
let md = `# Бенчмарк скорости сайта Amina\n\nLighthouse 12.8.2, ${new Date().toLocaleString('ru-RU')}. Mobile: эмуляция Moto G Power, медленный 4G (150 мс RTT, 1,6 Мбит/с), CPU ×4. Сервер: статичная сборка с brotli (\`npm start\`).\n\n`
md += '| Режим | Страница | Скорость | Доступность | Практики | FCP | LCP | TBT | CLS | Вес | JS |\n|---|---|---|---|---|---|---|---|---|---|---|\n'
for (const r of rows) md += `| ${r.preset} | ${r.name} | **${r.perf}** | ${r.a11y} | ${r.bp} | ${s(r.fcp)} | ${s(r.lcp)} | ${Math.round(r.tbt)} мс | ${r.cls.toFixed(3)} | ${kb(r.bytes)} | ${kb(r.js)} |\n`
md += `\nНекомпозитных анимаций (дёргают кадры) на всех страницах: ${rows.reduce((x, r) => x + r.nonComposited, 0)}\n`
fs.writeFileSync('benchmarks/summary.md', md)
console.log(md)
