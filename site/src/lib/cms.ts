/**
 * Контент, которым управляет маркетинг (CMS, /admin): подборки товаров и баннеры на главной.
 *
 * Товары, цены и остатки сюда не входят: в рабочей версии они приходят из ERP.
 * Маркетинг решает, что и как показать: собирает подборку под задачу, сезон или тренд
 * («Всё для клубники», «Теплица и парник»), ставит её на главную, меняет баннеры.
 *
 * В демо правки хранятся в браузере (src/lib/client/cms.ts): у каждого посетителя своя копия.
 * Модуль общий для сервера и браузера: без каталога внутри, чтобы не тянуть его в бандл.
 */

import { parseColors, parseContacts, parseHome, parsePages, parsePost, parseStock, parseTariff, type ColorSettings, type Contacts, type HomeSettings, type PageKey, type PageText, type Post, type StockOverrides, type Tariff } from './cms-content'

export type Accent = 'berry' | 'blue' | 'green' | 'clay' | 'amber' | 'ink'

/** Цвет подборки: фон карточки, текст на нём и акцент (точка в шапке, кнопка). */
export const ACCENTS: Record<Accent, { label: string; bg: string; ink: string; dot: string }> = {
  berry: { label: 'Ягодный', bg: '#f8e4e6', ink: '#7a1f33', dot: '#c23a55' },
  blue: { label: 'Черничный', bg: '#e3e8f6', ink: '#283a7a', dot: '#4a5fb5' },
  green: { label: 'Зелёный', bg: '#e2f0e6', ink: '#154530', dot: '#2f8f5b' },
  clay: { label: 'Глиняный', bg: '#f6e6da', ink: '#7c3613', dot: '#b5582a' },
  amber: { label: 'Солнечный', bg: '#f8eecf', ink: '#6a4700', dot: '#c48a00' },
  ink: { label: 'Графит', bg: '#e4e8e5', ink: '#17201b', dot: '#4f5b54' },
}
export const ACCENT_LIST = Object.keys(ACCENTS) as Accent[]

/** Обложка: фото товара без фона на цветной подложке или своё фото на всю карточку. */
/** image — готовая картинка сайта (обложки перенесённых с amina.by записей: /img/news/…) */
export type Cover = { kind: 'product'; img: string } | { kind: 'photo'; file: string } | { kind: 'image'; src: string }

export type Collection = {
  id: string
  /** Адрес страницы: /collection?c=<slug> */
  slug: string
  title: string
  /** Подзаголовок: одна строка под названием */
  lead: string
  /** Текст на странице подборки */
  text: string
  accent: Accent
  cover: Cover | null
  /** Товары по порядку показа (slug товара) */
  items: string[]
  status: 'draft' | 'live'
  /** Срок показа, ГГГГ-ММ-ДД включительно; пусто — без ограничения */
  /** Показывать на главной */
  home: boolean
  updatedAt: number
}

export type BannerImage = { kind: 'builtin'; id: string } | { kind: 'file'; file: string }
/** Баннер карусели; from/to — срок показа ГГГГ-ММ-ДД, пусто — без ограничения */
export type Banner = { id: string; title: string; link: string; img: BannerImage; on: boolean }

/**
 * Сохранённые правки. null — маркетинг этот раздел не трогал, показываем исходный.
 * Исходные баннеры приходят из каталога (props), исходные подборки — DEFAULT_COLLECTIONS,
 * остальное — из cms-content.ts.
 */
export type CMS = {
  v: 1
  collections: Collection[] | null
  banners: Banner[] | null
  home: HomeSettings | null
  posts: Post[] | null
  contacts: Contacts | null
  pages: Partial<Record<PageKey, PageText>> | null
  tariffs: Tariff[] | null
  colors: ColorSettings | null
  stock: StockOverrides | null
}

export const emptyCMS = (): CMS => ({ v: 1, collections: null, banners: null, home: null, posts: null, contacts: null, pages: null, tariffs: null, colors: null, stock: null })

/** На главной: первая подборка крупно и до трёх карточек под ней */
export const HOME_LIMIT = 4

const T0 = Date.UTC(2026, 10, 10)

export const DEFAULT_COLLECTIONS: Collection[] = [
  {
    id: 'col-klubnika',
    slug: 'vsyo-dlya-klubniki',
    title: 'Всё для клубники',
    lead: 'Кассеты для рассады, мульчирующая ткань и питание для ягодных хозяйств',
    text: 'Литые кассеты для рассады клубники на 12 и 16 ячеек, застилочная агроткань и чёрный спанбонд под гряды, белый спанбонд от заморозков, субстрат и удобрения для укоренения. Соберите комплект на сезон одним заказом.',
    accent: 'berry',
    cover: { kind: 'product', img: '02046ded313e' },
    items: [
      'kasseta-12-yacheek-250-ml-695x166x110mm-klubnika-lite-novink',
      'kasseta-16-yacheek-135-ml-595x195x127147mm-klubnika-lite-ist',
      'kasseta-transportnaya-12-yach-d10-560h420-mm-lite',
      'gorshok-9x9x10sm-obem-055l-tverdyj-litoj',
      'agrotkan-zastilochnaya-105-m-100-m-100-gm2-rf',
      'agrotkan-zastilochnaya-160-m-100-m-100-gm2-rf',
      'spanbond-60-gm2-32-m-150-m-chernyj',
      'spanbond-30-gm2-32-m-300-m-belyj',
      'substrat-agrobalt-s-fr-0-10-mm-250-l',
      'udobrenie-bona-forte-professional-rassada-i-cherenkovanie-ka',
      'monokalijfosfat-20-kg',
      'setka-zatenyayushaya-50-55-3-m-50-m-55-gm2-rossiya',
    ],
    status: 'live',
    home: true,
    updatedAt: T0,
  },
  {
    id: 'col-teplica',
    slug: 'teplica-i-parnik',
    title: 'Теплица и парник',
    lead: 'Минипарники, поддоны, укрывной материал и подвязка',
    text: 'Минипарники с крышкой для проращивания, поддоны под кассеты, белый спанбонд для укрытия, затеняющая сетка от жары, бамбуковые поддержки, завязки и тапенер для подвязки.',
    accent: 'green',
    cover: { kind: 'product', img: '41c8286bb72d' },
    items: [
      'miniparnik-s-kryshkoj-na-1-vstavku-komplekt-bez-kassety-fgh',
      'miniparnik-s-kryshkoj-bez-vstavki-dlya-odnoj-minikassety',
      'mini-kasseta-6-yacheek-17813065-mm-017-l',
      'poddon-standart-530h315h30-mm',
      'poddon-glubokij-530h315h50-mm',
      'spanbond-30-gm2-32-m-300-m-belyj',
      'spanbond-60-gm2-32-m-150-m-belyj',
      'setka-zatenyayushaya-50-55-3-m-50-m-55-gm2-rossiya',
      'bambukovaya-podderzhka-120-sm-osn-o-12-14-mm-250-sht',
      'zavyazki-elastichnye-4-mm-120-m-zelenye-1-kg',
      'tapener-tb-f',
      'opora-dlya-rastenij-mishen',
    ],
    status: 'live',
    home: true,
    updatedAt: T0,
  },
  {
    id: 'col-rassada',
    slug: 'start-sezona-rassady',
    title: 'Старт сезона рассады',
    lead: 'Кассеты на 40–104 ячейки, поддоны, торфяной субстрат и удобрения',
    text: 'Всё, чтобы посеять и дорастить рассаду: кассеты разной ячейки и поддоны под них, торфяной субстрат, вермикулит и перлит для рыхлости, удобрение для укоренения и ящики для переноски.',
    accent: 'amber',
    cover: { kind: 'product', img: 'fb453b38576c' },
    items: [
      'kasseta-104-yachejki-52031560-mm-0046-l',
      'kasseta-84-yachejki-52031570-mm-0068-l',
      'kasseta-64-yachejki-41041050-mm-009-l',
      'kasseta-54-yachejki-530h310h50-mm-0085-l',
      'kasseta-40-yacheek-530h310h60-mm-011-l',
      'poddon-standart-530h315h30-mm',
      'substrat-torfyanoj-agrobalt-s-fr-0-10-mm-70-l',
      'substrat-torfyanoj-agrobalt-s-fr-0-10-mm-35-l',
      'vermikulit-vspuchennyj-vvf-1-meshok-66-l',
      'agroperlit-pesok-perlitovyj-vspuchennyj-m-100-100-l',
      'udobrenie-bona-forte-professional-rassada-i-cherenkovanie-ka',
      'yashik-400x300x110-mm',
    ],
    status: 'live',
    home: true,
    updatedAt: T0,
  },
  {
    id: 'col-golubika',
    slug: 'vsyo-dlya-golubiki',
    title: 'Всё для голубики',
    lead: 'Контейнеры от 10 до 35 л, кислый торф и мульча для посадок голубики',
    text: 'Голубике нужен кислый грунт и просторный контейнер. В подборке — литые контейнеры для доращивания, грунт «Для голубики» и верховой кислый торф, сосновая кора для мульчи, агроткань и удобрения.',
    accent: 'blue',
    cover: { kind: 'product', img: '2dcd0e779359' },
    items: [
      'kontejner-d44sm-h32sm-obem-35l-tverdyj-litoj',
      'kontejner-d40sm-h28sm-obem-25l-tverdyj-litoj',
      'gorshok-d38sm-h25sm-obem-20l-tverdyj-litoj',
      'gorshok-d32sm-h26sm-15l-litoj-ic-15',
      'gorshok-d29sm-h23sm-obem-10l-tverdyj-litoj',
      'grunt-agrobalt-dlya-golubiki-70-l',
      'torf-verhovoj-kislyj-agrobalt-b-fr-0-20-mm-70-l',
      'torf-verhovoj-kislyj-agrobalt-b-fr-20-40-mm-250-l',
      'kora-sosny-srednyaya-frakciya-20-50-mm-60l',
      'agrotkan-zastilochnaya-105-m-100-m-130-gm2-rf',
      'sulfat-kaliya-kalij-sernokislyj-09-kg',
      'udobrenie-prolongirovannogo-dejstviya-osmocote-5-generation',
    ],
    status: 'live',
    home: true,
    updatedAt: T0,
  },
  {
    id: 'col-hvoya',
    slug: 'hvojnyj-pitomnik',
    title: 'Хвойный питомник',
    lead: 'Горшки для черенков и доращивания, удобрения для хвойных и мульча',
    text: 'Литые горшки от 3 до 7,5 л для доращивания хвойных, удобрения против побурения хвои, кислый торф и кора лиственницы для мульчи.',
    accent: 'green',
    cover: { kind: 'product', img: '2c8732b90a37' },
    items: [
      'omu-hvojnoe-20-kg',
      'udobrenie-hvojnoe-m-bona-forte-kanistra-5-l',
      'udobrenie-ot-pobureniya-hvoi-zelenaya-igla-1-kg',
      'udobrenie-suhoe-granulirovannoe-prolongirovannoe-hvojnoe-s-b',
      'kora-listvennicy-srednyaya-20-50-mm-60l-rossiya',
      'gorshok-d19sm-h15sm-obem-3l-tverdyj-litoj',
      'gorshok-d22sm-h175sm-obem-5l-tverdyj-litoj',
      'gorshok-d26sm-h19sm-obem-75l-tverdyj-litoj',
      'torf-verhovoj-kislyj-agrobalt-b-fr-0-20-mm-70-l',
    ],
    status: 'draft',
    home: true,
    updatedAt: T0,
  },
]

export type CollectionState = 'draft' | 'live'

export const collectionState = (c: Collection): CollectionState => c.status

export const STATE_LABEL: Record<CollectionState, { label: string; tone: string }> = {
  draft: { label: 'Черновик', tone: 'chip' },
  live: { label: 'На сайте', tone: 'chip chip-green' },
}

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
}

/** Адрес из названия: «Всё для клубники» → vsyo-dlya-klubniki */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .split('')
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

// ---------- Проверка сохранения ----------
// Сохранение в браузере может быть старым, недописанным или испорченным руками:
// что не проходит проверку, отбрасываем, а не чиним — страница не должна падать.

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '')
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/
const IMG_ID = /^[a-z0-9-]{1,40}$/

function parseCover(v: unknown): Cover | null {
  if (!isObj(v)) return null
  if (v.kind === 'product' && typeof v.img === 'string' && IMG_ID.test(v.img)) return { kind: 'product', img: v.img }
  if (v.kind === 'photo' && typeof v.file === 'string' && IMG_ID.test(v.file)) return { kind: 'photo', file: v.file }
  if (v.kind === 'image' && typeof v.src === 'string' && /^\/img\/(news|blog)\/[a-z0-9-]+\.webp(\?v=\d+)?$/.test(v.src)) return { kind: 'image', src: v.src }
  return null
}

function parseCollection(v: unknown): Collection | null {
  if (!isObj(v)) return null
  const title = str(v.title, 80).trim()
  if (typeof v.id !== 'string' || !v.id || !title || typeof v.slug !== 'string' || !SLUG.test(v.slug)) return null
  const items = Array.isArray(v.items) ? Array.from(new Set(v.items.filter((s): s is string => typeof s === 'string' && SLUG.test(s)))).slice(0, 200) : []
  return {
    id: v.id.slice(0, 40),
    slug: v.slug,
    title,
    lead: str(v.lead, 200),
    text: str(v.text, 1500),
    accent: ACCENT_LIST.includes(v.accent as Accent) ? (v.accent as Accent) : 'green',
    cover: parseCover(v.cover),
    items,
    status: v.status === 'live' ? 'live' : 'draft',
    home: v.home === true,
    updatedAt: typeof v.updatedAt === 'number' && Number.isFinite(v.updatedAt) ? v.updatedAt : 0,
  }
}

function parseBanner(v: unknown): Banner | null {
  if (!isObj(v) || typeof v.id !== 'string' || !v.id) return null
  const img = isObj(v.img) ? v.img : null
  let image: BannerImage | null = null
  if (img?.kind === 'builtin' && typeof img.id === 'string' && IMG_ID.test(img.id)) image = { kind: 'builtin', id: img.id }
  if (img?.kind === 'file' && typeof img.file === 'string' && IMG_ID.test(img.file)) image = { kind: 'file', file: img.file }
  if (!image) return null
  const link = str(v.link, 300)
  return { id: v.id.slice(0, 40), title: str(v.title, 160), link: link.startsWith('/') ? link : '/', img: image, on: v.on !== false }
}

const uniqBy = <T>(list: T[], key: (x: T) => string) => {
  const seen = new Set<string>()
  return list.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)))
}

export function sanitizeCMS(v: unknown): CMS | null {
  if (!isObj(v) || v.v !== 1) return null
  const collections = Array.isArray(v.collections)
    ? uniqBy(uniqBy(v.collections.map(parseCollection).filter((c): c is Collection => c !== null), (c) => c.id), (c) => c.slug).slice(0, 50)
    : null
  const banners = Array.isArray(v.banners) ? uniqBy(v.banners.map(parseBanner).filter((b): b is Banner => b !== null), (b) => b.id).slice(0, 20) : null
  const posts = Array.isArray(v.posts) ? uniqBy(uniqBy(v.posts.map(parsePost).filter((p): p is Post => p !== null), (p) => p.id), (p) => p.slug).slice(0, 200) : null
  const tariffs = Array.isArray(v.tariffs) ? uniqBy(v.tariffs.map(parseTariff).filter((t): t is Tariff => t !== null), (t) => t.id).slice(0, 12) : null
  return {
    v: 1,
    collections,
    banners,
    home: parseHome(v.home),
    posts,
    contacts: parseContacts(v.contacts),
    pages: parsePages(v.pages),
    tariffs,
    colors: parseColors(v.colors),
    stock: parseStock(v.stock),
  }
}

/** Исходные баннеры из каталога в формате CMS */
export const bannersFromCatalog = (list: { id: string; title: string; link: string }[]): Banner[] =>
  list.map((b) => ({ id: b.id, title: b.title, link: b.link, img: { kind: 'builtin', id: b.id }, on: true }))
