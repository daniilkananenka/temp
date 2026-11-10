/**
 * Наполнение демо-базы реальными данными Amina.
 * Запуск: npm run seed   (повторно — npm run reset)
 *
 * Источники: каталог калькулятора aminaplast.ru (233 позиции), фото и баннеры amina.by,
 * контакты/склады/юрлица — со страниц amina.by, aminaplast.ru, aminaplast.kz (см. analysis/recon).
 * Демо-данные: цены (кроме IC35B), тарифы доставки, учётные записи, примеры заказов и заявок.
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import config from '../payload.config'
import type { RegionCode } from '../lib/constants'
import { regionPrice, roundMoney, unitPrice, unitWeightKg, type Tier } from '../lib/pricing'
import { doc, h, list, p } from './lexical'

type RawItem = Record<string, unknown> & { _kcat?: string }
type SeedProduct = {
  id: string
  cat: string
  name: string
  code: string
  src: string
  unit: string
  img: string | null
  raw: RawItem
}
type SeedData = { products: SeedProduct[]; banners: { file: string; title: string; link: string; sort: number }[] }

const ROOT = process.cwd()
const DATA: SeedData = JSON.parse(fs.readFileSync(path.join(ROOT, 'seed-data/products.json'), 'utf-8'))
const IMG = (sub: string, f: string) => path.join(ROOT, 'seed-data/img', sub, f)
const PASSWORD = 'amina2026'
const log = (...a: unknown[]) => console.log('  ·', ...a)

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

// ---------- Цены: калибровка по реальной точке IC35B (10,80 BYN / 268,40 RUB / 2281 KZT) ----------
const RU_K = 268.4 / 10.8
const KZ_K = 2281 / 10.8
function demoPriceBy(sp: SeedProduct): number | null {
  const r = sp.raw
  const vol = num(r.obem)
  switch (sp.cat) {
    case 'gorshki-litye':
      if (vol && vol >= 60) return null // крупные контейнеры — цена по запросу
      return vol ? roundMoney(0.35 + vol * 0.3) : null
    case 'gorshki-myagkie':
      return vol ? roundMoney(0.03 + vol * 0.09) : null
    case 'kassety':
      return roundMoney(0.25 + (num(r.yach) ?? 20) * 0.012)
    case 'udobreniya': {
      const kg = num(r.upak_kg)
      return kg ? roundMoney(kg * (kg >= 10 ? 5.2 : 9)) : null
    }
    case 'grunt': {
      const l = num(r.upak_l)
      return l ? roundMoney(l * 0.22) : null
    }
    case 'agrotkan': {
      const area = (num(r.shir_m) ?? 0) * (num(r.dlina_m) ?? 0)
      return area ? roundMoney(area * 0.55 * ((num(r.plotn) ?? 60) / 100) + 3) : null
    }
    case 'krepezh':
      return roundMoney(0.06 * (num(r.upak_sht) ?? 1) + 1.5)
    default:
      return null
  }
}

const MIN_ORDER: Record<string, number> = { 'gorshki-litye': 50, 'gorshki-myagkie': 100, kassety: 50 }

function specsOf(sp: SeedProduct) {
  const r = sp.raw
  const out: { label: string; value: string }[] = []
  const add = (label: string, v: unknown, unit = '') => {
    if (v === undefined || v === null || v === '') return
    const s = typeof v === 'number' ? v.toLocaleString('ru-RU') : String(v)
    out.push({ label, value: unit ? `${s} ${unit}` : s })
  }
  if (sp.code) add('Артикул', sp.code)
  if (sp.cat.startsWith('gorshki')) {
    add('Тип', r.vid === 'литой' ? 'литой (твёрдый)' : 'мягкий (формованный)')
    add('Объём', r.obem, 'л')
    add(r.kvadrat ? 'Размер верха' : 'Диаметр', r.kvadrat ? `${r.shir}×${r.dl}` : r.shir, 'см')
    add('Высота', r.h, 'см')
  }
  if (sp.cat === 'kassety') {
    add('Тип', r.vid)
    add('Ячеек', r.yach)
    add('Объём ячейки', num(r.obem) ? Math.round((r.obem as number) * 1000) : undefined, 'мл')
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

function techOf(sp: SeedProduct) {
  const r = sp.raw
  const isPot = sp.cat.startsWith('gorshki')
  return {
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
}

// ---------- Справочники ----------
const CATEGORIES = [
  { key: 'gorshki', title: 'Горшки и контейнеры', slug: 'gorshki', sort: 10, description: 'Мягкие формованные и литые горшки собственного производства — от рассадных 0,2 л до контейнеров 80 л.' },
  { key: 'gorshki-myagkie', parent: 'gorshki', title: 'Горшки мягкие формованные', slug: 'gorshki-myagkie', sort: 11, description: 'Лёгкие горшки для рассады и доращивания: меньше вес — дешевле логистика.' },
  { key: 'gorshki-litye', parent: 'gorshki', title: 'Горшки литые твёрдые', slug: 'gorshki-litye', sort: 12, description: 'Прочные литые горшки и контейнеры для питомников и многократного использования.' },
  { key: 'kassety', title: 'Кассеты и поддоны', slug: 'kassety', sort: 20, description: 'Кассеты для рассады и транспортные кассеты под ручную и механизированную посадку.' },
  { key: 'soput', title: 'Сопутствующие товары', slug: 'soputstvuyushchie', sort: 30, description: 'Грунты, удобрения, агроткань и крепёж — чтобы собрать комплект в одном заказе.' },
  { key: 'grunt', parent: 'soput', title: 'Грунты и субстраты', slug: 'grunt', sort: 31, description: 'Торфяные грунты и субстраты для рассады и контейнерной культуры.' },
  { key: 'udobreniya', parent: 'soput', title: 'Удобрения', slug: 'udobreniya', sort: 32, description: 'Пролонгированные удобрения (Осмокот) и водорастворимые удобрения Буйского химзавода.' },
  { key: 'agrotkan', parent: 'soput', title: 'Агроткань и укрытие', slug: 'agrotkan', sort: 33, description: 'Застилочная агроткань под площадки и спанбонд.' },
  { key: 'krepezh', parent: 'soput', title: 'Крепёж и аксессуары', slug: 'krepezh', sort: 34, description: 'Колышки и скобы для агроткани, усы для кашпо.' },
  // Служебный раздел — как «ОМТС» на .ru, который сейчас утекает в sitemap (Н1).
  { key: 'omts', title: 'ОМТС — снабжение (служебная)', slug: 'materialy-snabzhenie-omts', sort: 900, isInternal: true, description: 'Внутренние позиции снабжения. Не публикуются.' },
  { key: 'omts-labels', parent: 'omts', title: '03 Этикетки', slug: 'omts-03-etiketki', sort: 901, description: 'Служебная подкатегория.' },
  { key: 'omts-bags', parent: 'omts', title: '02 Пакеты — под ВБ', slug: 'omts-02-pakety-pod-vb', sort: 902, description: 'Служебная подкатегория.' },
] as const

const INTERNAL_PRODUCTS = [
  { cat: 'omts-labels', name: 'Термоэтикетки 70×100, 500 шт', sku: 'OMTS-LBL-70100' },
  { cat: 'omts-labels', name: 'Стикеры 58×40 евростандарт d105, набор 5 шт., со штрихкодом', sku: 'OMTS-STK-5840' },
  { cat: 'omts-bags', name: 'Пакет ПВД 550×700 мм, 35 мкм, 1000 шт', sku: 'OMTS-PVD-550700' },
]

const REGIONS = [
  {
    code: 'by', name: 'Беларусь', domain: 'amina.by', currency: 'BYN', currencySymbol: 'р.', fractionDigits: 2,
    phones: [
      { label: 'Отдел продаж', display: '+375 29 286-80-60', tel: '+375292868060', kind: 'phone' },
      { label: 'Отдел продаж', display: '+375 29 286-86-81', tel: '+375292868681', kind: 'phone' },
      { label: 'Viber', display: '+375 33 310-03-96', tel: '+375333100396', kind: 'viber' },
    ],
    emails: [
      { label: 'Отдел продаж', email: 'sale01@amina.by' },
      { label: 'Отдел продаж', email: 'sale02@amina.by' },
      { label: 'Заказы', email: 'zakaz@amina.by' },
    ],
    warehouses: [{ title: 'Склад и самовывоз', address: 'г. Гродно, ул. Горького, 91', hours: 'Пн–Пт 8:30–17:00, Сб–Вс выходной' }],
    legalEntity: 'ООО «ПНД-Групп»',
    legalDetails: 'Юр. адрес: 231741, Гродненская обл., Гродненский р-н, д. Новая Гожа, 16',
    paymentMethods: [
      { title: 'Наличными или картой', note: 'при самовывозе со склада в Гродно' },
      { title: 'Безналичный расчёт', note: 'на расчётный счёт по счёту-фактуре' },
      { title: 'ЕРИП' },
      { title: 'Наложенный платёж', note: 'при доставке Европочтой' },
    ],
    deliveryMethods: [
      { code: 'pickup', title: 'Самовывоз, Гродно', baseCost: 0, perKg: 0, note: 'ул. Горького, 91 — бесплатно' },
      { code: 'autolight', title: 'Автолайт Экспресс', baseCost: 12, perKg: 0.4, note: 'по Беларуси, по тарифам перевозчика' },
      { code: 'europost', title: 'Европочта', baseCost: 6, perKg: 0.6, note: 'до отделения или курьером' },
    ],
    seoDescription: 'Производитель пластиковых горшков, кассет для рассады и кашпо в Гродно. Опт и розница по Беларуси. Тел. +375 29 286-80-60.',
  },
  {
    code: 'ru', name: 'Россия', domain: 'aminaplast.ru', currency: 'RUB', currencySymbol: '₽', fractionDigits: 2,
    phones: [
      { label: 'Бесплатно по России', display: '8 800 7777-305', tel: '+78007777305', kind: 'phone' },
      { label: 'Отдел продаж', display: '+7 995 888-08-70', tel: '+79958880870', kind: 'phone' },
    ],
    emails: [{ label: 'Отдел продаж', email: 'sale01@aminaplast.ru' }, { label: 'Отдел продаж', email: 'sale02@aminaplast.ru' }],
    warehouses: [
      { title: 'Склад Подольск', address: 'г. Подольск, м-н Ново-Сырово, ул. 8 Марта, 2', hours: 'Пн–Пт 9:00–17:30 (заезд до 17:00)' },
      { title: 'Склад Краснодар', address: 'Краснодарский край, Динской р-н, пос. Янтарный, ул. Новая, 1/1', hours: 'Пн–Пт 9:00–17:30' },
    ],
    legalEntity: 'ООО «Аминатрейд»',
    legalDetails: 'ИНН 6732109776',
    paymentMethods: [{ title: 'Безналичный расчёт', note: 'по счёту для юрлиц и ИП' }, { title: 'Другие способы', note: 'по согласованию с менеджером' }],
    deliveryMethods: [
      { code: 'pickup-podolsk', title: 'Самовывоз, Подольск', baseCost: 0, perKg: 0, note: 'склад м-н Ново-Сырово' },
      { code: 'pickup-krd', title: 'Самовывоз, Краснодар', baseCost: 0, perKg: 0, note: 'пос. Янтарный' },
      { code: 'tk', title: 'Транспортная компания', baseCost: 450, perKg: 14, note: 'до терминала ТК по тарифам перевозчика' },
    ],
    seoDescription: 'Производитель горшков, кассет и кашпо для рассады. Склады в Подольске и Краснодаре, доставка по России. Тел. 8 800 7777-305.',
  },
  {
    code: 'kz', name: 'Казахстан', domain: 'aminaplast.kz', currency: 'KZT', currencySymbol: '₸', fractionDigits: 0,
    phones: [
      { label: 'Отдел продаж', display: '+7 777 747-36-36', tel: '+77777473636', kind: 'phone' },
      { label: 'Опт', display: '+7 777 747-36-55', tel: '+77777473655', kind: 'phone' },
      { label: 'WhatsApp', display: '+7 777 747-38-55', tel: '+77777473855', kind: 'whatsapp' },
    ],
    emails: [{ label: 'Розница', email: 'sale@aminaplast.kz' }, { label: 'Опт', email: 'opt@aminaplast.kz' }],
    warehouses: [{ title: 'Склад Алматы', address: 'г. Алматы, Ташкентский тракт, 18/8', hours: 'Пн–Пт 9:00–18:00, Сб–Вс выходной' }],
    legalEntity: 'ТОО «Amina Sauda»',
    legalDetails: 'БИН 230440044528. Юр. адрес: Алматинская обл., Карасайский р-н, с. Кемертоган',
    paymentMethods: [{ title: 'Безналичный расчёт', note: 'по счёту' }, { title: 'Kaspi', note: 'для розничных покупок' }],
    deliveryMethods: [
      { code: 'pickup', title: 'Самовывоз, Алматы', baseCost: 0, perKg: 0, note: 'Ташкентский тракт, 18/8' },
      { code: 'tk', title: 'Доставка по Казахстану', baseCost: 2500, perKg: 80, note: 'транспортной компанией' },
    ],
    seoDescription: 'Производитель горшков, кассет и кашпо для рассады. Склад в Алматы, доставка по Казахстану, мы на Kaspi. Тел. +7 777 747-36-36.',
  },
]

const STAFF = [
  { key: 'admin', email: 'admin@amina.test', name: 'Администратор DivaTech', roles: ['admin'] },
  { key: 'marketing', email: 'marketing@amina.test', name: 'Анна — контент-менеджер', roles: ['marketing'] },
]

const TIERS: Tier[] = [
  { minQty: 500, discount: 3 },
  { minQty: 2000, discount: 6 },
  { minQty: 10000, discount: 10 },
]

// ---------- Основной сценарий ----------
async function main() {
  const payload = await getPayload({ config })
  const existing = await payload.count({ collection: 'users', overrideAccess: true })
  if (existing.totalDocs > 0) {
    console.log('База уже заполнена. Чтобы пересоздать: npm run reset')
    process.exit(0)
  }
  console.log('Заполняю демо-базу Amina…')

  // Сотрудники
  for (const { key: _key, ...s } of STAFF) {
    await payload.create({ collection: 'users', data: { ...s, password: PASSWORD } as never, overrideAccess: true })
  }
  log('сотрудники:', STAFF.length)

  // Страны
  for (const r of REGIONS) await payload.create({ collection: 'regions', data: r as never, overrideAccess: true })
  log('страны: 3')

  // Медиа
  const mediaByFile = new Map<string, number>()
  const productFiles = Array.from(new Set(DATA.products.map((x) => x.img).filter(Boolean))) as string[]
  for (const f of productFiles) {
    const sp = DATA.products.find((x) => x.img === f)!
    const m = await payload.create({ collection: 'media', data: { alt: sp.name }, filePath: IMG('products', f), overrideAccess: true })
    mediaByFile.set(f, m.id as number)
  }
  for (const b of DATA.banners) {
    const m = await payload.create({ collection: 'media', data: { alt: b.title }, filePath: IMG('banners', b.file), overrideAccess: true })
    mediaByFile.set(b.file, m.id as number)
  }
  log('фото и баннеры:', mediaByFile.size, '(сжаты в WebP)')

  // Категории
  const catId: Record<string, number> = {}
  for (const c of CATEGORIES) {
    const cover = DATA.products.find((x) => (x.cat === c.key || (c.key === 'gorshki' && x.code === 'IC-35b')) && x.img?.endsWith('.png'))
    const doc = await payload.create({
      collection: 'categories',
      data: {
        title: c.title,
        slug: c.slug,
        sort: c.sort,
        description: c.description,
        parent: 'parent' in c ? catId[c.parent] : undefined,
        isInternal: 'isInternal' in c ? c.isInternal : false,
        image: cover?.img ? mediaByFile.get(cover.img) : undefined,
      } as never,
      overrideAccess: true,
    })
    catId[c.key] = doc.id as number
  }
  log('категории:', CATEGORIES.length, '(из них служебных: 3)')

  // Товары
  const productId = new Map<string, number>()
  const usedSlugs = new Set<string>()
  const slugOf = (s: string) => {
    let base = s
      .toLowerCase()
      .replace(/[ё]/g, 'e')
      .replace(/[а-я]/g, (ch) => ({ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' })[ch] ?? '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80)
    let slug = base
    let i = 2
    while (usedSlugs.has(slug)) slug = `${base}-${i++}`
    usedSlugs.add(slug)
    return slug
  }
  let n = 0
  for (const sp of DATA.products) {
    const isIC35 = sp.code === 'IC-35b'
    const by = isIC35 ? 10.8 : demoPriceBy(sp)
    const data = {
      name: sp.name,
      slug: slugOf(sp.name),
      sku: sp.code || undefined,
      category: catId[sp.cat],
      images: sp.img ? [mediaByFile.get(sp.img)] : [],
      priceBy: by,
      priceRu: isIC35 ? 268.4 : by == null ? null : roundMoney(by * RU_K),
      priceKz: isIC35 ? 2281 : by == null ? null : Math.round(by * KZ_K),
      priceSource: isIC35 ? 'site' : 'demo',
      unit: sp.unit,
      minOrder: MIN_ORDER[sp.cat] ?? 1,
      palletQty: isIC35 ? 700 : undefined,
      availability: by == null ? 'to_order' : 'in_stock',
      specs: [...specsOf(sp), ...(isIC35 ? [{ label: 'Штук на паллете', value: '700' }, { label: 'GTIN', value: '4810237000256' }] : [])],
      tech: { ...techOf(sp), gtin: isIC35 ? '4810237000256' : undefined },
      sourceUrl: sp.src,
      featured: false,
    }
    const created = await payload.create({ collection: 'products', data: data as never, overrideAccess: true })
    productId.set(sp.id, created.id as number)
    if (++n % 50 === 0) log('товары:', n)
  }
  for (const ip of INTERNAL_PRODUCTS) {
    await payload.create({
      collection: 'products',
      data: { name: ip.name, sku: ip.sku, slug: slugOf(ip.name), category: catId[ip.cat], unit: 'упак', priceSource: 'demo' } as never,
      overrideAccess: true,
    })
  }
  log('товары:', n, '+ 3 служебные позиции ОМТС')

  // Подборки для главной
  const withPhoto = DATA.products.filter((x) => x.img?.endsWith('.png')) // студийные фото, без новостных картинок с надписями
  const pick = (cat: string, k: number) => withPhoto.filter((x) => x.cat === cat).slice(0, k)
  const featured = [...pick('gorshki-litye', 3), ...pick('gorshki-myagkie', 3), ...pick('kassety', 2)]
  for (const f of featured) {
    await payload.update({ collection: 'products', id: productId.get(f.id)!, data: { featured: true } as never, overrideAccess: true })
  }
  const ic35 = DATA.products.find((x) => x.code === 'IC-35b')!
  const heroSoft = withPhoto.find((x) => x.cat === 'gorshki-myagkie' && x.code === 'FP-11') ?? pick('gorshki-myagkie', 1)[0]
  const heroCas = pick('kassety', 1)[0]
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      heroEyebrow: 'Производство в Гродно',
      heroTitle: 'Тара для рассады и питомников',
      heroLead:
        'Мягкие и литые горшки, кассеты, грунты, удобрения и агроткань. Рассчитайте комплект под свою площадку — менеджер проверит и выставит счёт.',
      heroProducts: [productId.get(ic35.id), productId.get(heroSoft.id), productId.get(heroCas.id)],
      steps: [
        { title: 'Подберите тару', text: 'В каталоге или калькуляторе: он посчитает горшки, субстрат, удобрение и агроткань под площадку.' },
        { title: 'Отправьте заявку', text: 'Расчёт или корзина попадают к менеджеру вашей страны вместе со всеми параметрами.' },
        { title: 'Получите счёт', text: 'Менеджер проверит наличие, применит вашу скидку и согласует условия.' },
        { title: 'Заберите со склада', text: 'Самовывоз или доставка перевозчиком из ближайшего склада.' },
      ],
      featured: featured.map((f) => productId.get(f.id)),
    } as never,
    overrideAccess: true,
  })

  // Калькулятор: товары по умолчанию
  const find = (pred: (x: SeedProduct) => boolean) => DATA.products.find(pred)
  const soil = [...DATA.products].filter((x) => x.cat === 'grunt').sort((a, b) => (num(b.raw.upak_l) ?? 0) - (num(a.raw.upak_l) ?? 0))[0]
  const fert = find((x) => x.raw._kcat === 'osmokot' && num(x.raw.upak_kg) === 25) ?? find((x) => x.raw._kcat === 'osmokot')
  const cover = find((x) => x.cat === 'agrotkan' && num(x.raw.dlina_m) === 100) ?? find((x) => x.cat === 'agrotkan')
  const fastener = find((x) => x.cat === 'krepezh' && num(x.raw.upak_sht) === 100) ?? find((x) => x.cat === 'krepezh')
  await payload.updateGlobal({
    slug: 'calculator',
    data: {
      floorShare: 0.75, defaultArea: 500, defaultCount: 20000, compaction: 1.15, fertilizerNorm: 3,
      overlapCm: 15, tuckCm: 20, fastenerStep: 1,
      soilProduct: soil && productId.get(soil.id),
      fertilizerProduct: fert && productId.get(fert.id),
      coverProduct: cover && productId.get(cover.id),
      fastenerProduct: fastener && productId.get(fastener.id),
      disclaimer: 'Расчёт предварительный. Менеджер проверит наличие, подберёт аналоги и пришлёт счёт с учётом вашей скидки.',
    } as never,
    overrideAccess: true,
  })
  await payload.updateGlobal({ slug: 'pricing', data: { tiers: TIERS, managerLimit: 3 } as never, overrideAccess: true })
  log('настройки главной, калькулятора и цен')

  // Баннеры
  for (const b of DATA.banners) {
    await payload.create({
      collection: 'banners',
      data: { title: b.title, image: mediaByFile.get(b.file), link: b.link, sort: b.sort, active: true } as never,
      overrideAccess: true,
    })
  }
  log('баннеры:', DATA.banners.length)

  // Страницы
  await payload.create({
    collection: 'pages',
    data: {
      title: 'О производстве',
      slug: 'about',
      lead: 'Производим пластиковую тару для рассады и питомников в Гродно и поставляем её в Беларусь, Россию и Казахстан.',
      content: doc(
        h('Что производим'),
        list([
          'Мягкие формованные горшки — для рассады и доращивания.',
          'Литые твёрдые горшки и контейнеры до 80 л — для питомников и многократного использования.',
          'Кассеты для рассады и транспортные кассеты — под ручную и механизированную посадку.',
          'Декоративные кашпо и цветочные горшки.',
        ]),
        h('Весь комплект — в одном заказе'),
        p('Кроме собственной тары поставляем грунты и субстраты, пролонгированные и водорастворимые удобрения, агроткань и крепёж. Калькулятор питомниковода подберёт комплект под вашу площадку.'),
        h('Кому поставляем'),
        list(['Тепличные комбинаты и овощеводческие хозяйства', 'Питомники растений и декоративные хозяйства', 'Ягодные хозяйства', 'Садовые центры, магазины и дистрибьюторы']),
        h('Изготовление на заказ'),
        p('На нашем оборудовании изготавливаем пластиковые изделия по чертежу или образцу заказчика.'),
      ),
    } as never,
    overrideAccess: true,
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: 'Доставка и оплата',
      slug: 'delivery',
      lead: 'Условия зависят от страны — переключите её в шапке сайта.',
      showRegionTerms: true,
      content: doc(
        h('Как считается доставка'),
        p('Стоимость зависит от веса, объёма и адреса. При оформлении заказа сайт рассчитывает её предварительно по весу, точную сумму по тарифам перевозчика подтверждает менеджер.'),
        h('Минимальная партия и скидки'),
        p('Минимальная партия указана в карточке каждого товара. Для крупных партий скидка от объёма применяется автоматически, для постоянных клиентов — индивидуальная скидка в личном кабинете.'),
      ),
    } as never,
    overrideAccess: true,
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: 'Изготовление на заказ',
      slug: 'custom',
      lead: 'Изготовим пластиковые изделия по вашему чертежу или образцу на собственном оборудовании.',
      showCustomForm: true,
      content: doc(
        h('Как это работает'),
        list(['Присылаете чертёж, образец или техническое задание.', 'Оцениваем оснастку, материал и тираж.', 'Согласуем образец и запускаем серию.'], true),
        p('Оставьте заявку ниже — менеджер свяжется с вами в рабочее время.'),
      ),
    } as never,
    overrideAccess: true,
  })
  log('страницы: 3')

  // Клиенты
  const custBy = await payload.create({
    collection: 'customers',
    data: {
      email: 'demo@amina.test', password: 'demo2026', company: 'ООО «Зелёный питомник» (демо)', contactName: 'Ольга Петрова',
      phone: '+375 29 000-00-00', unp: '190000000', region: 'by', discount: 5, manager: { name: 'Ирина' },
      legalAddress: 'г. Гродно (демо-адрес)',
    } as never,
    overrideAccess: true,
  })
  const custRu = await payload.create({
    collection: 'customers',
    data: {
      email: 'demo.ru@amina.test', password: 'demo2026', company: 'ИП Соколов А. В. (демо)', contactName: 'Андрей Соколов',
      phone: '+7 900 000-00-00', unp: '000000000000', region: 'ru', discount: 0, manager: { name: 'Максим' },
    } as never,
    overrideAccess: true,
  })
  log('клиенты: 2 (вход в кабинет: demo@amina.test / demo2026)')

  // Заказы и заявки — история в личном кабинете демо-клиентов
  const regionDocs = await payload.find({ collection: 'regions', overrideAccess: true, limit: 3 })
  const regionOf = (code: RegionCode) => regionDocs.docs.find((r) => r.code === code)!
  const byCode = (code: string) => DATA.products.find((x) => x.code === code)
  const prodDoc = async (sp: SeedProduct) => payload.findByID({ collection: 'products', id: productId.get(sp.id)!, depth: 0, overrideAccess: true })

  async function buildOrder(region: RegionCode, discount: number, lines: [SeedProduct | undefined, number][]) {
    const reg = regionOf(region)
    const digits = reg.fractionDigits ?? 2
    const items = []
    let subtotal = 0
    let weight = 0
    let missing = false
    for (const [sp, qty] of lines) {
      if (!sp) continue
      const pd = await prodDoc(sp)
      const base = regionPrice(pd as never, region)
      const up = unitPrice(base, qty, TIERS, 0, digits)
      const lineTotal = up == null ? null : roundMoney(up * qty, digits)
      if (lineTotal == null) missing = true
      else subtotal += lineTotal
      weight += unitWeightKg(pd as never) * qty
      items.push({ product: pd.id, name: pd.name, sku: pd.sku, qty, unit: pd.unit, unitPrice: up, lineTotal })
    }
    subtotal = roundMoney(subtotal, digits)
    const discountAmount = roundMoney((subtotal * discount) / 100, digits)
    return { items, subtotal, discountAmount, weight, missing, currency: reg.currency, reg }
  }

  const soft = byCode('FP9-10') ?? pick('gorshki-myagkie', 1)[0]
  const cas = pick('kassety', 1)[0]
  const ic1 = byCode('IC-1')
  const big = DATA.products.find((x) => x.cat === 'gorshki-litye' && (num(x.raw.obem) ?? 0) >= 60)
  const soilBag = DATA.products.find((x) => x.cat === 'grunt' && num(x.raw.upak_l) === 300) ?? soil

  // 1) Отгруженный заказ
  {
    const o = await buildOrder('by', 5, [[soft, 4000], [cas, 300], [soilBag, 8]])
    const dm = o.reg.deliveryMethods?.[1]
    const delivery = roundMoney((dm?.baseCost ?? 0) + (dm?.perKg ?? 0) * o.weight)
    await payload.create({
      collection: 'orders',
      data: {
        status: 'shipped', region: 'by', customer: custBy.id,
        buyer: { type: 'legal', company: custBy.company, unp: '190000000', contactName: 'Ольга Петрова', phone: '+375 29 000-00-00', email: 'demo@amina.test' },
        items: o.items, subtotal: o.subtotal, customerDiscount: 5, discountAmount: o.discountAmount, deliveryCost: delivery,
        total: roundMoney(o.subtotal - o.discountAmount + delivery), currency: o.currency,
        deliveryMethod: dm?.title, paymentMethod: 'Безналичный расчёт', comment: 'Нужна отгрузка до 15 марта.',
      } as never,
      overrideAccess: true,
    })
  }

  // 2) Заказ с запросом скидки сверх стандартной
  {
    const o = await buildOrder('by', 5, [[ic1, 20000], [soil, 4]])
    await payload.create({
      collection: 'orders',
      data: {
        status: 'awaiting_approval', region: 'by', customer: custBy.id,
        buyer: { type: 'legal', company: custBy.company, unp: '190000000', contactName: 'Ольга Петрова', phone: '+375 29 000-00-00', email: 'demo@amina.test' },
        items: o.items, subtotal: o.subtotal, customerDiscount: 5, discountAmount: o.discountAmount, deliveryCost: 0,
        total: roundMoney(o.subtotal - o.discountAmount), currency: o.currency,
        deliveryMethod: 'Самовывоз, Гродно', paymentMethod: 'Безналичный расчёт',
        approval: { requestedDiscount: 7, reason: 'Годовой контракт: 40 000 горшков, поставка двумя партиями. Конкурент предлагает цену на 8% ниже.' },
        comment: 'Просим дополнительную скидку за объём.',
      } as never,
      overrideAccess: true,
    })
  }

  // 3) Заказ из России с позицией «по запросу»
  {
    const o = await buildOrder('ru', 0, [[big, 200], [byCode('IC-35b'), 300]])
    await payload.create({
      collection: 'orders',
      data: {
        status: 'awaiting_price', region: 'ru', customer: custRu.id,
        buyer: { type: 'legal', company: custRu.company, contactName: 'Андрей Соколов', phone: '+7 900 000-00-00', email: 'demo.ru@amina.test' },
        items: o.items, subtotal: o.subtotal, customerDiscount: 0, discountAmount: 0, deliveryCost: 0,
        total: o.subtotal, currency: o.currency, deliveryMethod: 'Самовывоз, Подольск', paymentMethod: 'Безналичный расчёт',
      } as never,
      overrideAccess: true,
    })
  }

  // Заявки
  await payload.create({
    collection: 'requests',
    data: {
      type: 'calculator', status: 'new', region: 'by', subject: 'Калькулятор: горшки 1 л, площадка 500 м²',
      contact: { name: 'Сергей', company: 'КФХ «Ягодное» (демо)', phone: '+375 33 000-00-00' },
      items: ic1 ? [{ product: productId.get(ic1.id), name: ic1.name, qty: 4166, unit: 'шт', note: '11,1 шт./м² · шаг 30 см' }] : [],
      calc: { method: 'Горшки, рядами', area: 500, plants: 4166, currency: 'BYN' },
      message: 'Хотим перейти на литые горшки, нужен расчёт на сезон.', source: '/calculator',
    } as never,
    overrideAccess: true,
  })
  if (big) {
    await payload.create({
      collection: 'requests',
      data: {
        type: 'quote', status: 'new', region: 'kz', subject: `Запрос цены: ${big.name}`,
        contact: { name: 'Айгерим', company: 'Садовый центр (демо)', phone: '+7 701 000-00-00' },
        items: [{ product: productId.get(big.id), name: big.name, qty: 150, unit: 'шт' }], source: `/product/${big.id}`,
      } as never,
      overrideAccess: true,
    })
  }
  await payload.create({
    collection: 'requests',
    data: {
      type: 'custom', status: 'in_progress', region: 'ru', subject: 'Изготовление: крышки для ящиков, тираж 5 000',
      contact: { name: 'Павел', company: 'Агрохолдинг (демо)', phone: '+7 900 111-11-11' },
      message: 'Есть образец крышки, нужно литьё из ПП. Сроки — к апрелю.',
    } as never,
    overrideAccess: true,
  })
  log('заказы: 3, заявки: 3')

  // Проверка механизма видимости
  const pub = await payload.find({ collection: 'products', where: { name: { like: 'Термоэтикетки' } }, overrideAccess: false, depth: 0 })
  log('служебные товары доступны анонимно через API:', pub.totalDocs === 0 ? 'нет ✓' : `ДА (${pub.totalDocs}) ✗`)

  console.log('\nГотово. Сотрудники (пароль amina2026):')
  for (const s of STAFF) console.log(`  ${s.email.padEnd(24)} ${s.name}`)
  console.log('Клиент в кабинете: demo@amina.test / demo2026')
  process.exit(0)
}

// CLI `payload run` импортирует файл и завершает процесс — поэтому ждём явно.
await main().catch((e) => {
  console.error(e)
  process.exit(1)
})

