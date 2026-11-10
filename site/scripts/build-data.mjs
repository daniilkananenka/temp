/**
 * Сборка данных каталога из seed-data → src/data/catalog.json + сжатые картинки в public/img.
 * Запуск: npm run data (результат лежит в репозитории, повторять только при смене исходников).
 *
 * Источники: каталог калькулятора aminaplast.ru (233 позиции), фото и баннеры amina.by.
 * Демо: цены (кроме IC-35b — реальная точка 10,80 BYN / 268,40 ₽ / 2281 ₸), минимальные партии, наличие.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = process.cwd()
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, 'seed-data/products.json'), 'utf8'))
const OUT_JSON = path.join(ROOT, 'src/data/catalog.json')
const IMG_DIR = path.join(ROOT, 'public/img')

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const round2 = (v) => Math.round(v * 100) / 100

// ---------- Цены: калибровка по реальной точке IC-35b ----------
const RU_K = 268.4 / 10.8
const KZ_K = 2281 / 10.8
function demoPriceBy(sp) {
  const r = sp.raw
  const vol = num(r.obem)
  switch (sp.cat) {
    case 'gorshki-litye':
      if (vol && vol >= 60) return null // крупные контейнеры — цена по запросу
      return vol ? round2(0.35 + vol * 0.3) : null
    case 'gorshki-myagkie':
      return vol ? round2(0.03 + vol * 0.09) : null
    case 'kassety':
      return round2(0.25 + (num(r.yach) ?? 20) * 0.012)
    case 'udobreniya': {
      const kg = num(r.upak_kg)
      return kg ? round2(kg * (kg >= 10 ? 5.2 : 9)) : null
    }
    case 'grunt': {
      const l = num(r.upak_l)
      return l ? round2(l * 0.22) : null
    }
    case 'agrotkan': {
      const area = (num(r.shir_m) ?? 0) * (num(r.dlina_m) ?? 0)
      return area ? round2(area * 0.55 * ((num(r.plotn) ?? 60) / 100) + 3) : null
    }
    case 'krepezh':
      return round2(0.06 * (num(r.upak_sht) ?? 1) + 1.5)
    default:
      return null
  }
}

// Минимальная партия и шаг (кратность упаковке) — демо, по типу товара
const MIN_ORDER = { 'gorshki-litye': 50, 'gorshki-myagkie': 100, kassety: 50 }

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
  const src = path.join(ROOT, 'seed-data/img/products', file)
  const id = file.replace(/\.\w+$/, '')
  const meta = await sharp(src).metadata()
  const out = { id, w: meta.width, h: meta.height }
  for (const w of [240, 480, 800]) {
    // Карточки рендерятся на белом — прозрачность не нужна, а белый фон жмётся лучше
    await sharp(src).resize({ width: Math.min(w, meta.width), withoutEnlargement: true }).flatten({ background: '#ffffff' }).webp({ quality: 72, effort: 6 }).toFile(path.join(IMG_DIR, 'p', `${id}-${w}.webp`))
  }
  // Прозрачная версия — для первого экрана, где товары стоят на цветном фоне
  await sharp(src).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 74, effort: 6, alphaQuality: 80 }).toFile(path.join(IMG_DIR, 'p', `${id}-a560.webp`))
  imgCache.set(file, out)
  return out
}

const banners = []
for (const b of SRC.banners) {
  const src = path.join(ROOT, 'seed-data/img/banners', b.file)
  const id = b.file.replace(/\.\w+$/, '')
  for (const w of [800, 1280, 1920]) {
    await sharp(src).resize({ width: w }).webp({ quality: 70, effort: 6 }).toFile(path.join(IMG_DIR, 'b', `${id}-${w}.webp`))
  }
  banners.push({ id, title: b.title, link: b.link })
}

// ---------- Товары ----------
const products = []
for (const sp of SRC.products) {
  const isIC35 = sp.code === 'IC-35b'
  const by = isIC35 ? 10.8 : demoPriceBy(sp)
  const minOrder = MIN_ORDER[sp.cat] ?? 1
  const img = sp.img ? await productImage(sp.img) : null
  const cat = aminaCategory(sp)
  if (!cat) throw new Error(`Нет раздела Amina для ${sp.name}: ${sp.src}`)
  products.push({
    slug: slugOf(sp.name),
    name: sp.name,
    sku: sp.code || null,
    cat,
    kind: sp.cat,
    img: img ? img.id : null,
    studio: Boolean(sp.img && sp.img.endsWith('.png')),
    price: by == null ? null : { by, ru: isIC35 ? 268.4 : round2(by * RU_K), kz: isIC35 ? 2281 : Math.round(by * KZ_K) },
    realPrice: isIC35,
    unit: sp.unit,
    minOrder,
    step: minOrder,
    palletQty: isIC35 ? 700 : null,
    stock: by == null ? 'order' : 'in',
    specs: [...specsOf(sp), ...(isIC35 ? [['Штук на паллете', '700'], ['GTIN', '4810237000256']] : [])],
    tech: techOf(sp),
    src: sp.src,
  })
}

// Ходовые позиции и первый экран
const studio = products.filter((p) => p.studio)
const pick = (kind, k) => studio.filter((x) => x.kind === kind && !x.cat.startsWith('kashpo')).slice(0, k)
const featured = [...pick('gorshki-litye', 3), ...pick('gorshki-myagkie', 3), ...pick('kassety', 2)].map((p) => p.slug)
const ic35 = products.find((p) => p.sku === 'IC-35b')
const heroSoft = studio.find((x) => x.kind === 'gorshki-myagkie' && x.sku === 'FP-11') ?? pick('gorshki-myagkie', 1)[0]
const heroCas = pick('kassety', 1)[0]
const hero = [ic35, heroSoft, heroCas].map((p) => p.slug)

// Дерево: только разделы, в которых есть товары демо, и их родители. Порядок — как в меню Amina.
const used = new Set(products.map((p) => p.cat))
for (const c of AMINA_TREE) if (c.parent && used.has(c.slug)) used.add(c.parent)
const subtree = (slug) => [slug, ...AMINA_TREE.filter((c) => c.parent === slug).map((c) => c.slug)]
const categories = AMINA_TREE.filter((c) => used.has(c.slug)).map((c, i) => {
  const inside = new Set(subtree(c.slug))
  const cover = c.slug === 'gorshki-litye-tverdye' ? ic35 : studio.find((x) => inside.has(x.cat))
  return { slug: c.slug, title: c.title, short: c.short ?? c.title, parent: c.parent ?? null, sort: i, description: c.description ?? '', image: cover?.img ?? null }
})

// Калькулятор: товары по умолчанию
const find = (pred) => SRC.products.find(pred)
const slugBySrc = (sp) => sp && products[SRC.products.indexOf(sp)].slug
const soil = [...SRC.products].filter((x) => x.cat === 'grunt').sort((a, b) => (num(b.raw.upak_l) ?? 0) - (num(a.raw.upak_l) ?? 0))[0]
const fert = find((x) => x.raw._kcat === 'osmokot' && num(x.raw.upak_kg) === 25) ?? find((x) => x.raw._kcat === 'osmokot')
const cover = find((x) => x.cat === 'agrotkan' && num(x.raw.dlina_m) === 100) ?? find((x) => x.cat === 'agrotkan')
const fastener = find((x) => x.cat === 'krepezh' && num(x.raw.upak_sht) === 100) ?? find((x) => x.cat === 'krepezh')

const data = {
  categories,
  aminaTree: AMINA_TREE,
  products,
  banners,
  featured,
  hero,
  calculator: {
    floorShare: 0.75, defaultArea: 500, defaultCount: 20000, compaction: 1.15, fertilizerNorm: 3, overlapCm: 15, tuckCm: 20, fastenerStep: 1,
    soil: slugBySrc(soil), fert: slugBySrc(fert), cover: slugBySrc(cover), fastener: slugBySrc(fastener),
  },
}
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true })
fs.writeFileSync(OUT_JSON, JSON.stringify(data))
console.log(`товаров ${products.length}, фото ${imgCache.size}, баннеров ${banners.length}, json ${(fs.statSync(OUT_JSON).size / 1024).toFixed(0)} КБ`)
