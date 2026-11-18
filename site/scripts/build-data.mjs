/**
 * Сборка данных каталога из seed-data → src/data/catalog.json + сжатые картинки в public/img.
 * Запуск: npm run data (результат лежит в репозитории, повторять только при смене исходников).
 *
 * Источники: каталог калькулятора aminaplast.ru (233 позиции), фото и баннеры amina.by.
 * Цены в BYN — с amina.by. Демо: минимальные партии, наличие.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { buildMapping, materialOf, REDIRECT_TO_CATALOG, TAXONOMY } from './taxonomy.mjs'

const ROOT = process.cwd()
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, 'seed-data/products.json'), 'utf8'))
const OUT_JSON = path.join(ROOT, 'src/data/catalog.json')
const IMG_DIR = path.join(ROOT, 'public/img')

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

function specsOf(sp) {
  const r = sp.raw
  const out = []
  const add = (label, v, unit = '') => {
    if (v === undefined || v === null || v === '') return
    const s = typeof v === 'number' ? v.toLocaleString('ru-RU') : String(v)
    out.push([label, unit ? `${s} ${unit}` : s])
  }
  if (sp.cat.startsWith('gorshki')) {
    add('Тип', r.vid === 'литой' ? 'литой (твёрдый)' : 'мягкий (формованный)')
    add('Объём', r.obem, 'л')
    add(r.kvadrat ? 'Размер верха' : 'Диаметр', r.kvadrat ? `${r.shir}×${r.dl}` : r.shir, 'см')
    add('Высота', r.h, 'см')
  }
  if (sp.cat === 'kassety') {
    add('Тип', r.vid)
    add('Ячеек', r.yach)
    add('Объём ячейки', num(r.obem) ? Math.round(r.obem * 1000) : undefined, 'мл')
    add('Размер ячейки', r.yach_razm)
    add('Габариты', r.dl && r.shir ? `${r.dl}×${r.shir}${r.h ? '×' + r.h : ''}` : undefined, 'см')
  }
  if (sp.cat === 'udobreniya') add('Фасовка', r.upak_kg, 'кг')
  if (sp.cat === 'grunt') add('Объём упаковки', r.upak_l, 'л')
  if (sp.cat === 'agrotkan') {
    add('Плотность', r.plotn, 'г/м²')
    add('Ширина', r.shir_m, 'м')
    add('Длина рулона', r.dlina_m, 'м')
  }
  if (sp.cat === 'krepezh') {
    add('Длина', r.dlina_sm, 'см')
    add('В упаковке', r.upak_sht, 'шт')
  }
  return out
}

function techOf(sp) {
  const r = sp.raw
  const isPot = sp.cat.startsWith('gorshki')
  const t = {
    volume: isPot ? num(r.obem) : undefined,
    diameter: isPot ? num(r.shir) : sp.cat === 'kassety' ? num(r.shir) : undefined,
    height: num(r.h),
    shape: isPot ? (r.kvadrat ? (r.forma === 'vysokij' ? 'tall' : 'square') : r.forma === 'vysokij' ? 'tall' : 'round') : undefined,
    cells: num(r.yach),
    cellVolume: sp.cat === 'kassety' ? num(r.obem) : undefined,
    length: sp.cat === 'kassety' ? num(r.dl) : undefined,
    packQty: num(r.upak_sht),
    packKg: num(r.upak_kg),
    packL: num(r.upak_l),
    rollWidth: num(r.shir_m),
    rollLength: num(r.dlina_m),
    density: num(r.plotn),
  }
  return Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined))
}

const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
const usedSlugs = new Set()
function slugOf(s) {
  const base = s
    .toLowerCase()
    .split('')
    .map((c) => TR[c] ?? c)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
  let slug = base
  let i = 2
  while (usedSlugs.has(slug)) slug = `${base}-${i++}`
  usedSlugs.add(slug)
  return slug
}

// ---------- Категории: дерево каталога Amina ----------
// Слаги, названия и порядок — из меню amina.by / aminaplast.ru / aminaplast.kz (analysis/recon/*/index.html).
// Адреса разделов совпадают с текущими сайтами: /catalog/<слаг> ↔ amina.by/<родитель>/<слаг>/.
// short — подпись в дереве под родителем (без повторения названия родителя).
export const AMINA_TREE = [
  { slug: 'gorshki-myagkie-formovannye', short: 'Горшки мягкие', title: 'Горшки мягкие (формованные)', description: 'Лёгкие формованные горшки для рассады и доращивания: меньше вес, дешевле логистика' },
  { slug: 'gorshki-myagkie-kvadratnye', parent: 'gorshki-myagkie-formovannye', title: 'Горшки мягкие - квадратные', short: 'Квадратные' },
  { slug: 'gorshki-myagkie-kruglye-standartnye', parent: 'gorshki-myagkie-formovannye', title: 'Горшки мягкие - круглые (стандартные)', short: 'Круглые (стандартные)' },
  { slug: 'gorshki-myagkie-kvadratno-kruglye', parent: 'gorshki-myagkie-formovannye', title: 'Горшки мягкие - квадратно-круглые', short: 'Квадратно-круглые' },
  { slug: 'gorshki-myagkie-vysokie-roza', parent: 'gorshki-myagkie-formovannye', title: 'Горшки мягкие - высокие (РОЗА)', short: 'Высокие (РОЗА)' },
  { slug: 'gorshki-litye-tverdye', short: 'Горшки литые', title: 'Горшки литые (твердые)', description: 'Прочные литые горшки и контейнеры до 80 л для питомников и многократного использования' },
  { slug: 'gorshki-litye-kvadratnye', parent: 'gorshki-litye-tverdye', title: 'Горшки литые - квадратные', short: 'Квадратные' },
  { slug: 'litye-litye-kruglye-standartnye', parent: 'gorshki-litye-tverdye', title: 'Горшки литые - круглые (стандартные)', short: 'Круглые (стандартные)' },
  { slug: 'gorshki-litye-kvadratno-kruglye', parent: 'gorshki-litye-tverdye', title: 'Горшки литые - квадратно-круглые', short: 'Квадратно-круглые' },
  { slug: 'gorshki-litye-vysokie-roza', parent: 'gorshki-litye-tverdye', title: 'Горшки литые - высокие (РОЗА)', short: 'Высокие (РОЗА)' },
  { slug: 'kashpo', short: 'Кашпо', title: 'Кашпо, декоративные горшки', description: 'Кашпо для цветов и рассады: мягкие формованные и твёрдые литые, усы для подвеса' },
  { slug: 'dekorativnye-kashpo', parent: 'kashpo', title: 'Декоративные кашпо', short: 'Декоративные кашпо' },
  { slug: 'kashpo-myagkie-formovannye', parent: 'kashpo', title: 'Кашпо мягкие (формованные)', short: 'Мягкие (формованные)' },
  { slug: 'kashpo-tverdye-litye', parent: 'kashpo', title: 'Кашпо твердые (литые)', short: 'Твёрдые (литые)' },
  { slug: 'kassety-dlya-rassady-transportnye-ramki-poddony', short: 'Кассеты и поддоны', title: 'Кассеты для рассады, транспортные рамки, поддоны, минипарники', description: 'Кассеты для рассады и транспортные рамки под ручную и механизированную посадку' },
  { slug: 'miniparniki-formovannye', parent: 'kassety-dlya-rassady-transportnye-ramki-poddony', title: 'Минипарники формованные', short: 'Минипарники формованные' },
  { slug: 'kassety-i-poddony-formovannye', parent: 'kassety-dlya-rassady-transportnye-ramki-poddony', title: 'Кассеты и поддоны - формованные', short: 'Кассеты и поддоны формованные' },
  { slug: 'kassety-dlya-rassady-litye', parent: 'kassety-dlya-rassady-transportnye-ramki-poddony', title: 'Кассеты для рассады - литые', short: 'Кассеты литые' },
  { slug: 'transportnye-kassety-ramki-formovannye', parent: 'kassety-dlya-rassady-transportnye-ramki-poddony', title: 'Транспортные кассеты (рамки) - формованные', short: 'Транспортные рамки формованные' },
  { slug: 'transportnye-kassety-ramki-litye', parent: 'kassety-dlya-rassady-transportnye-ramki-poddony', title: 'Транспортные кассеты (рамки) - литые', short: 'Транспортные рамки литые' },
  { slug: 'kassety-invitro', parent: 'kassety-dlya-rassady-transportnye-ramki-poddony', title: 'Кассеты INVITRO', short: 'Кассеты INVITRO' },
  { slug: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', short: 'Сопутствующие', title: 'Сопутствующие товары (осмокот, агроткань и т.п.)', description: 'Грунты, удобрения, агроткань и спанбонд, чтобы собрать комплект в одном заказе' },
  { slug: 'agrotkan', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Агроткань', short: 'Агроткань' },
  { slug: 'bambukovye-opory', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Бамбуковые опоры', short: 'Бамбуковые опоры' },
  { slug: 'grunt', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Грунт', short: 'Грунт' },
  { slug: 'meshkovina', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Мешковина', short: 'Мешковина' },
  { slug: 'oborudovanie', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Оборудование', short: 'Оборудование' },
  { slug: 'pochvouluchshiteli-mulcha', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Почвоулучшители, мульча', short: 'Почвоулучшители, мульча' },
  { slug: 'setka-dlya-komov', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Сетка для комов', short: 'Сетка для комов' },
  { slug: 'setka-zatenyayushaya', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Сетка затеняющая', short: 'Сетка затеняющая' },
  { slug: 'spanbond', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Спанбонд', short: 'Спанбонд' },
  { slug: 'sredstva-zashity-rastenij-szr', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Средства защиты растений - СЗР', short: 'Средства защиты растений' },
  { slug: 'sredstva-individualnoj-zashity', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Средства индивидуальной защиты', short: 'Средства индивидуальной защиты' },
  { slug: 'sumki-dlya-rastenij', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Сумки для растений', short: 'Сумки для растений' },
  { slug: 'tovary-dlya-podvyazki', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Товары для подвязки', short: 'Товары для подвязки' },
  { slug: 'udobreniya', parent: 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp', title: 'Удобрения', short: 'Удобрения' },
  { slug: '06-soputstvuyushie-tovary-pod-zakaz', short: 'Под заказ', title: 'Сопутствующие товары (под заказ)' },
  { slug: 'soputka-prochaya-pod-zakaz', parent: '06-soputstvuyushie-tovary-pod-zakaz', title: 'Сопутка прочая (под заказ)', short: 'Сопутка прочая (под заказ)' },
  { slug: 'hozyajstvennye-tovary', short: 'Хозяйственные товары', title: 'Хозяйственные товары, специзделия, ящики для грибов' },
  { slug: 'dekorativnye-gorshki-dlya-cvetov', short: 'Декоративные горшки', title: 'Декоративные горшки для цветов' },
  { slug: 'sadovye-kashpo-balkonnye-yashiki', parent: 'dekorativnye-gorshki-dlya-cvetov', title: 'Садовые кашпо, балконные ящики', short: 'Садовые кашпо, балконные ящики' },
  { slug: 'ulichnye-dekorativnye-vazony-dlya-cvetov', parent: 'dekorativnye-gorshki-dlya-cvetov', title: 'Уличные декоративные вазоны для цветов', short: 'Уличные вазоны' },
]
const TREE_SLUGS = new Set(AMINA_TREE.map((c) => c.slug))

/** Раздел Amina по ссылке товара на aminaplast.ru: последний известный сегмент пути. */
function aminaCategory(sp) {
  const path = sp.src.split(/aminaplast\.ru\//)[1] ?? ''
  const segs = path.split('?')[0].split('/').filter(Boolean)
  const known = segs.filter((x) => TREE_SLUGS.has(x))
  if (known.length) return known[known.length - 1]
  // Две позиции на старых адресах вида index.php?route=product — по типу из калькулятора
  return { udobreniya: 'udobreniya', grunt: 'grunt', agrotkan: 'agrotkan' }[sp.cat] ?? null
}

// ---------- Картинки ----------
fs.rmSync(IMG_DIR, { recursive: true, force: true })
fs.mkdirSync(path.join(IMG_DIR, 'p'), { recursive: true })
fs.mkdirSync(path.join(IMG_DIR, 'b'), { recursive: true })
const imgCache = new Map()
async function productImage(file) {
  if (imgCache.has(file)) return imgCache.get(file)
  const src = path.join(ROOT, 'seed-data', file)
  const id = createHash('sha1').update(file).digest('hex').slice(0, 12)
  const meta = await sharp(src).metadata()
  const out = { id, w: meta.width, h: meta.height }
  for (const w of [240, 480, 800]) {
    // Карточки рендерятся на белом — прозрачность не нужна, а белый фон жмётся лучше
    await sharp(src).resize({ width: Math.min(w, meta.width), withoutEnlargement: true }).flatten({ background: '#ffffff' }).webp({ quality: 72, effort: 4 }).toFile(path.join(IMG_DIR, 'p', `${id}-${w}.webp`))
  }
  // Прозрачная версия — для первого экрана, где товары стоят на цветном фоне
  await sharp(src).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 74, effort: 6, alphaQuality: 80 }).toFile(path.join(IMG_DIR, 'p', `${id}-a560.webp`))
  imgCache.set(file, out)
  return out
}

// Ссылки баннеров из старого дерева разделов → разделы демо (scripts/taxonomy.mjs)
const BANNER_LINK = {
  'f04712afc4b6': '/product/kasseta-12-yacheek-250-ml-695x166x110mm-klubnika-lite-novink',
  '07a4b16563e4': '/catalog/miniparniki-formovannye',
  '/catalog/gorshki': '/catalog/gorshki-i-kontejnery',
  '/catalog/kassety': '/catalog/kassety-poddony-ramki',
}
const banners = []
for (const b of SRC.banners) {
  const src = path.join(ROOT, 'seed-data/img/banners', b.file)
  const id = b.file.replace(/\.\w+$/, '')
  for (const w of [800, 1280, 1920]) {
    await sharp(src).resize({ width: w }).webp({ quality: 70, effort: 6 }).toFile(path.join(IMG_DIR, 'b', `${id}-${w}.webp`))
  }
  banners.push({ id, title: b.title, link: BANNER_LINK[id] ?? BANNER_LINK[b.link] ?? b.link })
}

// ---------- Товары: каталог amina.by (npm run scrape) ----------
// Названия, артикулы, цены BYN, наличие, минимальная партия, характеристики и фото — с amina.by.
// Цены RU/KZ — пересчёт по соотношению реальных цен IC35B на трёх сайтах (демо).
// Технические поля для калькулятора — из калькулятора aminaplast.ru, где товар совпал, иначе из характеристик и названия.
const AM = JSON.parse(fs.readFileSync(path.join(ROOT, 'seed-data/amina-by.json'), 'utf8'))
const last = (u) => u.split('?')[0].split('/').filter(Boolean).at(-1)
const norm = (k) => (k ?? '').toLowerCase().replace(/х/g, 'x').replace(/[^a-z0-9]/g, '')
const seedByUrl = new Map(SRC.products.map((sp) => [last(sp.src), sp]))
const seedBySku = new Map(SRC.products.filter((sp) => sp.code).map((sp) => [norm(sp.code), sp]))
const parentOf = new Map(AM.tree.map((t) => [t.slug, t.parent]))
const fnum = (v) => {
  const n = Number(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : undefined
}

function kindOf(cat, name) {
  const top = parentOf.get(cat) ?? cat
  if (/колыш|скоб|усы для кашпо/i.test(name)) return 'krepezh'
  if (top === 'gorshki-myagkie-formovannye') return 'gorshki-myagkie'
  if (top === 'gorshki-litye-tverdye') return 'gorshki-litye'
  if (top === 'kassety-dlya-rassady-transportnye-ramki-poddony') return 'kassety'
  if (cat === 'grunt' || cat === 'udobreniya') return cat
  if (cat === 'agrotkan' || cat === 'spanbond') return 'agrotkan'
  if (top === 'kashpo' || top === 'dekorativnye-gorshki-dlya-cvetov') return 'kashpo'
  return 'other'
}

function techFrom(ap, kind, sp) {
  const a = Object.fromEntries(ap.attrs)
  const t = sp ? techOf(sp) : {}
  const isPot = kind.startsWith('gorshki')
  t.height ??= fnum(a['Высота, см'])
  if (isPot || kind === 'kashpo') {
    t.volume ??= fnum(a['Объем, л']) ?? fnum(ap.name.match(/(\d+[.,]?\d*)\s*л\b/)?.[1])
    t.diameter ??= fnum(a['Диаметр, см']) ?? fnum(a['Ширина, см'])
    t.shape ??= /kvadratn/.test(ap.cat) ? 'square' : /vysokie/.test(ap.cat) ? 'tall' : 'round'
  }
  if (kind === 'kassety') {
    t.cells ??= fnum(ap.name.match(/(\d+)\s*яч/i)?.[1])
    t.length ??= fnum(a['Длина, см'])
    t.diameter ??= fnum(a['Ширина, см'])
  }
  if (kind === 'udobreniya') t.packKg ??= fnum(ap.name.match(/(\d+[.,]?\d*)\s*кг/i)?.[1])
  if (kind === 'grunt') t.packL ??= fnum(ap.name.match(/(\d+[.,]?\d*)\s*л\b/i)?.[1])
  if (kind === 'agrotkan') {
    const m = ap.name.match(/(\d+[.,]?\d*)\s*м?\s*[x×х*]\s*(\d+[.,]?\d*)\s*м/i)
    if (m) {
      t.rollWidth ??= fnum(m[1])
      t.rollLength ??= fnum(m[2])
    }
    t.density ??= fnum(ap.name.match(/(\d+)\s*г\s*\/?\s*м/i)?.[1])
  }
  if (kind === 'krepezh') t.packQty ??= fnum(ap.name.match(/\((\d+)\s*шт/i)?.[1])
  return Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined && v !== null))
}

const HIDE_ATTR = new Set(['Поставщик'])

const products = []
let matched = 0
const TO_NEW = buildMapping()
// Товары без цены на сайт не берём: «цена по запросу» — дыра в данных, которую в рабочей версии закрываем в ERP
const unpriced = AM.products.filter((ap) => ap.price == null)
for (const ap of AM.products) {
  if (ap.price == null) continue
  const sp = seedByUrl.get(last(ap.url)) ?? (ap.sku ? seedBySku.get(norm(ap.sku)) : undefined)
  if (sp) matched++
  const kind = kindOf(ap.cat, ap.name)
  // У amina.by товары без фото отдают общую картинку no_image — её не берём, на сайте будет своя заглушка по типу товара
  const img = ap.imageFile && !/no_image/i.test(ap.image ?? ap.imageFile) ? await productImage(ap.imageFile) : null
  const pallet = fnum(Object.fromEntries(ap.attrs)['Кол-во на паллете, шт.'])
  let slug = last(ap.url)
  while (usedSlugs.has(slug)) slug += '-2'
  usedSlugs.add(slug)
  products.push({
    slug,
    name: ap.name,
    sku: ap.sku,
    // Раздел демо (scripts/taxonomy.mjs); исходный раздел amina.by — для проверки каталога и редиректов
    cat: TO_NEW.get(ap.cat) ?? ap.cat,
    also: [],
    aminaCat: ap.cat,
    aminaAlso: ap.alsoIn ?? [],
    material: materialOf(ap.cat),
    kind,
    img: img ? img.id : null,
    studio: Boolean(ap.imageFile?.endsWith('.png')),
    price: ap.price,
    unit: sp?.unit ?? 'шт',
    minOrder: ap.minOrder,
    // Заказ кратен минимальной партии (упаковке): 50, 100, 150… — ручной ввод округляется до неё
    step: Math.max(1, ap.minOrder || 1),
    palletQty: pallet ?? null,
    stock: ap.stock,
    specs: ap.attrs.filter(([k]) => !HIDE_ATTR.has(k)),
    description: ap.description || '',
    tech: techFrom(ap, kind, sp),
    src: ap.url,
  })
}
console.log(`с калькулятором aminaplast.ru совпало: ${matched}; без цены, не взяли: ${unpriced.length}`)

// Ходовые позиции и первый экран
const studio = products.filter((p) => p.studio)
const pick = (kind, k) => studio.filter((x) => x.kind === kind).slice(0, k)
const ic35 = products.find((p) => norm(p.sku) === 'ic35b')
const featured = [...new Set([ic35, ...pick('gorshki-litye', 2), ...pick('gorshki-myagkie', 3), ...pick('kassety', 2)].filter(Boolean).map((p) => p.slug))]
const heroSoft = studio.find((x) => norm(x.sku) === 'fp11') ?? pick('gorshki-myagkie', 1)[0]
const heroCas = pick('kassety', 1)[0]
const hero = [ic35, heroSoft, heroCas].filter(Boolean).map((p) => p.slug)

// Разделы демо — своя группировка (scripts/taxonomy.mjs), товары те же, что на amina.by
const flat = TAXONOMY.flatMap((t) => [{ ...t, parent: null }, ...t.children.map((c) => ({ ...c, parent: t.slug }))])
const categories = flat.map((c, i) => {
  const inside = new Set(c.parent ? [c.slug] : [c.slug, ...flat.filter((x) => x.parent === c.slug).map((x) => x.slug)])
  const preferIc35 = (c.slug === 'gorshki-i-kontejnery' || c.slug === 'gorshki-litye') && ic35
  const cover = preferIc35 ? ic35 : studio.find((x) => x.img && inside.has(x.cat)) ?? products.find((x) => x.img && inside.has(x.cat))
  return { slug: c.slug, title: c.title, short: c.short, parent: c.parent, sort: i, description: c.description ?? '', image: cover?.img ?? null }
})

// Редиректы со старых адресов: раздел amina.by → новый раздел демо (таблица redirects.md и firebase.json)
{
  const titleOf = new Map(flat.map((c) => [c.slug, c.title]))
  const rows = AMINA_TREE.map((a) => {
    const to = REDIRECT_TO_CATALOG.has(a.slug) ? '/catalog' : `/catalog/${TO_NEW.get(a.slug)}`
    const n = new Set(products.filter((p) => p.aminaCat === a.slug || p.aminaAlso.includes(a.slug) || AMINA_TREE.some((x) => x.parent === a.slug && (p.aminaCat === x.slug))).map((p) => p.slug)).size
    const amina = `https://amina.by/${a.parent ? `${a.parent}/` : ''}${a.slug}/`
    return { a, from: `/catalog/${a.slug}`, to, toTitle: to === '/catalog' ? 'Каталог' : titleOf.get(TO_NEW.get(a.slug)), amina, n }
  })
  let md = '# Редиректы разделов каталога\n\n'
  md += 'Каталог демо сгруппирован по-своему (scripts/taxonomy.mjs): 7 разделов по задаче покупателя вместо дерева amina.by. '
  md += 'Товары те же. Таблица — план редиректов со старых адресов разделов; для демо они же заданы в firebase.json. '
  md += 'Генерируется `npm run data`.\n\n'
  md += '| Раздел amina.by | Старый адрес | Новый адрес | Новый раздел | Товаров |\n|---|---|---|---|---|\n'
  for (const r of rows) md += `| ${r.a.parent ? '↳ ' : ''}${r.a.title} | [${r.amina.replace('https://', '')}](${r.amina}) | \`${r.to}\` | ${r.toTitle} | ${r.n} |\n`
  fs.writeFileSync(path.join(ROOT, 'redirects.md'), md)
  // В демо адреса разделов повторяли слаги amina.by: старые /catalog/<слаг> ведём на новые (кроме совпавших)
  const fbPath = path.join(ROOT, 'firebase.json')
  const fb = JSON.parse(fs.readFileSync(fbPath, 'utf8'))
  const newSlugs = new Set(flat.map((c) => c.slug))
  // Страницы, убранные с сайта: «Отсрочка платежа» (решение 16.11 — не рекламировать отсрочку)
  const pages = [{ source: '/info/b2b', destination: '/info/payment', type: 301 }]
  fb.hosting.redirects = [...rows.filter((r) => !newSlugs.has(r.a.slug)).map((r) => ({ source: r.from, destination: r.to, type: 301 })), ...pages]
  fs.writeFileSync(fbPath, JSON.stringify(fb, null, 2) + '\n')
}

// Калькулятор: товары по умолчанию
const ofKind = (k) => products.filter((p) => p.kind === k && p.price)
const soil = ofKind('grunt').filter((p) => p.tech.packL).sort((a, b) => b.tech.packL - a.tech.packL)[0]
const fert = ofKind('udobreniya').filter((p) => p.tech.packKg).sort((a, b) => (/осмокот|osmocote/i.test(b.name) ? 1 : 0) - (/осмокот|osmocote/i.test(a.name) ? 1 : 0) || b.tech.packKg - a.tech.packKg)[0]
const cover = ofKind('agrotkan').find((p) => p.tech.rollLength === 100 && p.tech.rollWidth) ?? ofKind('agrotkan').find((p) => p.tech.rollWidth)
const fastener = ofKind('krepezh').find((p) => !/усы/i.test(p.name))

const data = {
  categories,
  aminaTree: AM.tree.map(({ slug, parent, title, broken, notInMenu, count }) => ({ slug, parent, title, broken, notInMenu, count })),
  products,
  banners,
  featured,
  hero,
  calculator: {
    floorShare: 0.75, defaultArea: 500, defaultCount: 20000, compaction: 1.15, fertilizerNorm: 3, overlapCm: 15, tuckCm: 20, fastenerStep: 1,
    soil: soil?.slug, fert: fert?.slug, cover: cover?.slug, fastener: fastener?.slug,
  },
}
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true })
fs.writeFileSync(OUT_JSON, JSON.stringify(data))
console.log(`товаров ${products.length}, фото ${imgCache.size}, баннеров ${banners.length}, json ${(fs.statSync(OUT_JSON).size / 1024).toFixed(0)} КБ`)
