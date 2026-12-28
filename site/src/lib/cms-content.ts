/**
 * Разделы CMS кроме подборок и баннеров: главная (товары первого экрана, бегущая строка, место карусели),
 * акции и новости, контакты, тексты страниц, тарифы доставки, цвета горшков и наличие товаров.
 *
 * Как и подборки, в демо правки живут в браузере (lib/client/cms.ts). null в сохранении — раздел
 * не трогали, показываем исходные данные отсюда. Модуль общий для сервера и браузера.
 */
import type { Cover } from './cms'

// ---------- Главная ----------

/**
 * Товары на первом экране главной (до четырёх): крупное фото без фона и цветная надпись — сразу понятно, что это.
 * Кликаются: ведут на товар или на выбранную страницу (акция, подборка).
 * badge — выделенная часть надписи («−11%», «Новинка»); пусто у товара со скидкой — подставим процент. tone — цвет.
 */
export type ShowcaseTone = 'clay' | 'green' | 'sun' | 'ink'
export const SHOWCASE_TONES: Record<ShowcaseTone, string> = { clay: 'Терракотовый', green: 'Зелёный', sun: 'Жёлтый', ink: 'Тёмный' }
export type ShowcaseItem = { slug: string; badge: string; title: string; tone: ShowcaseTone; link: string }
export const SHOWCASE_MAX = 4

/** Показ — только переключателем «вкл/выкл»: сроков по датам нет (на демо их не проверить) */
export type Ticker = { on: boolean; text: string; link: string }

/** Где на главной лента баннеров */
export type BannersPlace = 'top' | 'middle' | 'bottom'
export const BANNERS_PLACE: Record<BannersPlace, string> = {
  top: 'Сразу под первым экраном',
  middle: 'После подборок и разделов',
  bottom: 'Внизу, перед контактами',
}

/** novelties — товары блока «Новинки» на главной, в порядке показа */
export type HomeSettings = { showcase: ShowcaseItem[]; ticker: Ticker; bannersPlace: BannersPlace; novelties: string[] }

/** Исходные новинки: позиции, которые Amina сама отмечает «Новинка» в каталоге, и новая серия кашпо */
export const DEFAULT_NOVELTIES = [
  'vedro-dlya-srezki-d26sm-h194sm-obem-8l-tverdyj-litoj-novinka',
  'kasseta-12-yacheek-250-ml-695x166x110mm-klubnika-lite-novink',
  'gorshok-vysokij-12h12h20sm-obem-2l-formovannyj-frp-12-novink',
  'stella-5l-komplekt-kashpo-dlya-cvetov-so-vstavkoj-stella-5-baz-bazaltovyj',
]

export const DEFAULT_HOME: HomeSettings = {
  showcase: [
    { slug: 'kasseta-16-yacheek-135-ml-595x195x127147mm-klubnika-lite-ist', badge: 'Эксклюзив', title: 'Кассеты для клубники', tone: 'green', link: '' },
    { slug: 'gorshok-cvetochnyj-violetta-3-o430-mm-27-l-korichnevyj', badge: 'Новинка', title: 'Садовые горшки', tone: 'sun', link: '' },
    { slug: 'omu-osennee-3-kg', badge: '', title: 'Удобрения на осень', tone: 'clay', link: '/news' },
    { slug: 'gorshok-d9sm-h70mm-obem-03l-formovannyj', badge: '0,2–80 л', title: 'Горшки для рассады', tone: 'ink', link: '/catalog/gorshki-i-kontejnery' },
  ],
  ticker: { on: true, text: 'До 30 ноября скидка 11% на удобрения и грунты для осенней посадки', link: '/catalog/grunty-i-udobreniya' },
  bannersPlace: 'middle',
  novelties: DEFAULT_NOVELTIES,
}

// ---------- Акции и новости ----------

export type PostKind = 'article' | 'news' | 'promo'
export const POST_KIND: Record<PostKind, string> = { article: 'Статья', news: 'Новость', promo: 'Акция' }

export type Post = {
  id: string
  /** Адрес: /news/item?p=<slug> */
  slug: string
  kind: PostKind
  /** Тематика для фильтра и бейджа в блоге */
  topic?: string
  /** Время чтения в минутах */
  readMin?: number
  title: string
  /** Дата публикации, ГГГГ-ММ-ДД */
  date: string
  /** Срок акции текстом: «до 30 ноября». Само по дате ничего не скрывается — запись снимают переключателем */
  term: string
  lead: string
  /** Текст: абзацы через пустую строку, строки с «- » — список */
  body: string
  cover: Cover | null
  /** Кнопка в конце записи: подборка, раздел или товар */
  link: string
  linkLabel: string
  /** Товары под записью */
  items: string[]
  seoTitle: string
  seoDescription: string
  status: 'draft' | 'live'
  updatedAt: number
}

const T0 = Date.UTC(2026, 10, 12)

/** Исходные записи — перенесены с amina.by (scripts/scrape-news.mjs → public/data/news.json), грузятся по требованию: в код страниц не попадают */
export const NEWS_URL = '/data/news.json'

export const postHref = (p: Pick<Post, 'slug'>) => `/news/item?p=${p.slug}`

// ---------- Контакты ----------

export type ContactPhone = { number: string; note: string }
export type ContactGroup = { id: string; title: string; desc?: string; phones: ContactPhone[]; emails: string[] }
export type SocialKind = 'telegram' | 'viber' | 'whatsapp' | 'max' | 'instagram' | 'youtube' | 'vk'
export const SOCIAL_LABEL: Record<SocialKind, string> = { telegram: 'Telegram', viber: 'Viber', whatsapp: 'WhatsApp', max: 'Max', instagram: 'Instagram', youtube: 'YouTube', vk: 'ВКонтакте' }
export const SOCIAL_KINDS = Object.keys(SOCIAL_LABEL) as SocialKind[]
export type Social = { kind: SocialKind; url: string }

export type Contacts = {
  /** Номер в шапке и на кнопке «Позвонить» */
  mainPhone: string
  groups: ContactGroup[]
  address: string
  hours: string
  mapUrl: string
  /** Почта для спорных вопросов и отзывов */
  feedbackEmail: string
  legal: string
  socials: Social[]
}

export const DEFAULT_CONTACTS: Contacts = {
  mainPhone: '+375 29 286-80-60',
  groups: [
    { id: 'g-sales', title: 'Отдел продаж', desc: 'Для уточнения информации о товарах и заказах', phones: [{ number: '+375 29 286-86-81', note: 'Наталия' }], emails: ['zakaz@amina.by'] },
    { id: 'g-log', title: 'Логистика', desc: 'По вопросам отгрузки и доставки товаров', phones: [{ number: '+375 29 236-86-81', note: '' }], emails: [] },
    { id: 'g-buh', title: 'Бухгалтерия', desc: 'По вопросам счетов и оплаты', phones: [{ number: '+375 29 272-77-38', note: '' }], emails: ['buh@amina.by'] },
  ],
  address: 'г. Гродно, ул. Горького, 91 (4-я северная проходная)',
  hours: 'Пн–Пт 8:30–17:00, Сб–Вс выходной',
  mapUrl: 'https://yandex.by/maps/?text=Гродно,%20улица%20Горького,%2091',
  feedbackEmail: 'office@amina.by',
  legal:
    'ООО «ПНД-Групп»\nЮридический адрес: 231741, Гродненская обл., Гродненский р-н, д. Новая Гожа, 16\nПочтовый адрес: 230005, г. Гродно, ул. Горького, 91\nСвидетельство о гос. регистрации № 590777499\nЗапись в Торговом реестре № 562043',
  socials: [
    { kind: 'viber', url: 'viber://chat?number=%2B375333100396' },
    { kind: 'telegram', url: 'https://t.me/amina_corp' },
    { kind: 'instagram', url: 'https://instagram.com/amina_international' },
    { kind: 'youtube', url: 'https://www.youtube.com/@aminatrade' },
    { kind: 'vk', url: 'https://vk.com/id830299657' },
  ],
}

/** Ссылка для звонка: только цифры и плюс */
export const telHref = (n: string) => `tel:+${n.replace(/\D/g, '')}`

// ---------- Тексты страниц ----------

export type PageKey = 'delivery' | 'payment' | 'how'
export type PageSection = { id: string; title: string; text: string }
export type PageText = { title: string; lead: string; sections: PageSection[] }
export const PAGE_KEYS: PageKey[] = ['delivery', 'payment', 'how']
export const PAGE_HREF: Record<PageKey, string> = { delivery: '/info/delivery', payment: '/info/payment', how: '/info/how-to-order' }

export const DEFAULT_PAGES: Record<PageKey, PageText> = {
  delivery: {
    title: 'Доставка',
    lead: '',
    sections: [
      { id: 'd1', title: 'Как считается стоимость', text: 'Сайт считает доставку по весу заказа и тарифу способа. На шаге «Получение» видны все способы с ценой и сроком: выберите удобный.\n\nСчёт выставляется только за товар. Доставку перевозчику вы оплачиваете при получении, доставка в точку выдачи — за наш счёт.' },
      { id: 'd2', title: 'Когда отгружаем', text: 'Заказ начинаем формировать на следующий рабочий день после оплаты.\n\nМаршрут Amina идёт по графику: логист позвонит и согласует день и место получения.' },
      { id: 'd3', title: 'Получение', text: 'При получении проверьте количество мест и целостность упаковки. Если что-то не так, отметьте это в накладной перевозчика и напишите нам — разберёмся.' },
    ],
  },
  payment: {
    title: 'Оплата',
    lead: 'Организации и ИП платят по счёту из кабинета, частные лица — через ЕРИП, картой или наличными при самовывозе, наложенным платежом Европочты',
    sections: [
      { id: 'p1', title: 'Организации и ИП', text: 'Безналичный расчёт по счёту. Если всё в наличии, счёт формируется автоматически сразу после заказа и приходит в кабинет. Сборка начинается после поступления оплаты.' },
      { id: 'p2', title: 'Частные лица', text: '- ЕРИП: услуга «E-POS — оплата товаров и услуг», номер счёта придёт в кабинет;\n- картой или наличными при самовывозе со склада в Гродно;\n- наложенный платёж при получении в отделении Европочты — для Европочты это единственный способ оплаты.' },
      { id: 'p3', title: 'Когда видна оплата', text: 'Оплата отмечается автоматически по выписке банка, статус заказа меняется в кабинете.' },
    ],
  },
  how: {
    title: 'Как сделать заказ',
    lead: 'Шесть шагов от корзины до получения. Помощь менеджера не нужна, но он всегда на связи',
    sections: [
      { id: 'h1', title: 'Соберите корзину', text: 'В каталоге, готовых подборках или калькуляторе питомниковода. Количество — кратно упаковке, скидка за объём считается сразу.' },
      { id: 'h2', title: 'Подтвердите номер', text: 'Прямо при оформлении: номер телефона и код из SMS, без пароля и анкеты. Кабинет с заказами, счетами и статусами создастся сам.' },
      { id: 'h3', title: 'Выберите покупателя', text: 'Организацию или ИП найдём по УНП или названию — на неё выставим счёт и накладные. Частное лицо — без реквизитов.' },
      { id: 'h4', title: 'Выберите получение', text: 'Самовывоз, доставка в точку выдачи, Европочта или Автолайт Экспресс. Цена и срок каждого способа видны сразу.' },
      { id: 'h5', title: 'Оплатите', text: 'Счёт на товар из наличия приходит в кабинет автоматически. Частные лица могут оплатить через ЕРИП или при получении.' },
      { id: 'h6', title: 'Получите заказ', text: 'Статусы «Собирается», «Отгружен» и номер накладной появятся в кабинете.' },
    ],
  },
}

// ---------- Доставка ----------

export type TariffKind = 'pickup' | 'route' | 'carrier' | 'post'
export const TARIFF_KIND: Record<TariffKind, string> = { pickup: 'Самовывоз', route: 'Доставка в точку выдачи', carrier: 'Автолайт Экспресс', post: 'Почта' }

export type CodMode = 'no' | 'yes' | 'only'
export const COD_LABEL: Record<CodMode, string> = { no: 'Без наложенного платежа', yes: 'Можно оплатить при получении', only: 'Только наложенный платёж' }

export type Tariff = {
  id: string
  kind: TariffKind
  title: string
  note: string
  /** Срок, текстом: «1–2 дня» */
  days: string
  /** Цена: база + за каждый кг + за каждый км от склада в Гродно, BYN */
  base: number
  perKg: number
  /** За км по дорогам от склада; 0 — цена не зависит от места доставки */
  perKm: number
  /** Бесплатно от суммы товаров; 0 — не бывает бесплатно */
  freeFrom: number
  /** Минимальная сумма товаров; 0 — без минимума */
  minSum: number
  /** Максимальный вес заказа, кг; 0 — без ограничения */
  maxKg: number
  /** Кто платит: мы (за наш счёт) или клиент перевозчику при получении */
  payer: 'us' | 'client'
  /** Оплата товара при получении (наложенный платёж): нет / можно / только так (Европочта) */
  cod: CodMode
  on: boolean
}

export const DEFAULT_TARIFFS: Tariff[] = [
  { id: 'pickup', kind: 'pickup', title: 'Самовывоз со склада в Гродно', note: 'ул. Горького, 91, 4-я северная проходная. Оплата картой или наличными на месте', days: 'на следующий рабочий день', base: 0, perKg: 0, perKm: 0, freeFrom: 0, minSum: 0, maxKg: 0, payer: 'us', cod: 'no', on: true },
  { id: 'route', kind: 'route', title: 'Доставка в точку выдачи', note: 'Своим рейсом по районам Беларуси. Логист позвонит и согласует день и место встречи', days: '2–7 дней, по графику маршрута', base: 0, perKg: 0, perKm: 0, freeFrom: 0, minSum: 0, maxKg: 0, payer: 'us', cod: 'no', on: true },
  { id: 'autolight', kind: 'carrier', title: 'Автолайт Экспресс', note: 'До пункта выдачи или до двери, оплата перевозчику при получении', days: '1–2 дня', base: 8, perKg: 0.3, perKm: 0.04, freeFrom: 0, minSum: 0, maxKg: 0, payer: 'client', cod: 'no', on: true },
  { id: 'europost', kind: 'post', title: 'Европочта', note: 'До отделения. Оплата только наложенным платежом при получении', days: '2–4 дня', base: 6, perKg: 0.5, perKm: 0, freeFrom: 0, minSum: 0, maxKg: 50, payer: 'client', cod: 'only', on: true },
]

/** byKm — цена зависит от места доставки, а оно ещё не указано: cost — минимальная, «от» */
export type Quote = { t: Tariff; cost: number; ok: boolean; reason?: string; byKm?: boolean }

/** Стоимость и доступность способа для заказа: вес, кг, и сумма товаров */
/** km — расстояние по дорогам от склада до места доставки; null — место ещё не указано */
export function quoteTariff(t: Tariff, weight: number, sum: number, fmt: (v: number) => string, buyer: 'company' | 'person' = 'person', km: number | null = null): Quote {
  // Только наложенный платёж — это оплата при получении, а организации платят по счёту
  if (t.cod === 'only' && buyer === 'company') return { t, cost: 0, ok: false, reason: 'только с наложенным платежом — для частных лиц' }
  if (t.maxKg && weight > t.maxKg) return { t, cost: 0, ok: false, reason: `до ${t.maxKg} кг, в заказе ≈ ${Math.round(weight).toLocaleString('ru-RU')} кг` }
  if (t.minSum && sum < t.minSum) return { t, cost: 0, ok: false, reason: `от ${fmt(t.minSum)} товаров, не хватает ${fmt(t.minSum - sum)}` }
  if (t.payer === 'us' || (t.freeFrom && sum >= t.freeFrom)) return { t, cost: 0, ok: true }
  const byKm = t.perKm > 0 && km == null
  return { t, cost: Math.round((t.base + t.perKg * weight + t.perKm * (km ?? 0)) * 100) / 100, ok: true, ...(byKm ? { byKm } : {}) }
}

// ---------- Цвета ----------

export type ColorOpt = { id: string; name: string; hex: string; on: boolean }
export type ColorSettings = {
  on: boolean
  /** Наценка за цветной вариант, % */
  markup: number
  /** Палитра — готовый набор цветов: отмеченный «в цвете» товар получает его целиком */
  colors: ColorOpt[]
  /**
   * Цвет — свойство товара. Здесь только ручные правки поверх исходной отметки каталога:
   * slug → цвета товара из палитры ([] — товар не выпускается в цвете). Нет записи — как в каталоге, вся палитра.
   */
  products: Record<string, string[]>
}

/** Базовый цвет: без наценки, всегда в наличии */
export const BASE_COLOR = 'black'

export const DEFAULT_COLORS: ColorSettings = {
  on: true,
  markup: 20,
  products: {},
  colors: [
    { id: BASE_COLOR, name: 'Чёрный', hex: '#1d1f1e', on: true },
    { id: 'terra', name: 'Терракотовый', hex: '#b5582a', on: true },
    { id: 'green', name: 'Зелёный', hex: '#2f8f5b', on: true },
    { id: 'blue', name: 'Синий', hex: '#2f55b5', on: true },
    { id: 'red', name: 'Красный', hex: '#c23a3a', on: true },
    { id: 'yellow', name: 'Жёлтый', hex: '#e2b31b', on: true },
    { id: 'white', name: 'Белый', hex: '#f4f4f1', on: true },
  ],
}

// ---------- Наличие ----------

export type StockState = 'in' | 'order'
/** Ручные отметки наличия по товарам поверх правила «своё — в наличии, сопутствующее — под заказ» */
export type StockOverrides = Record<string, StockState>

// ---------- Проверка сохранения ----------

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown, lo = 0, hi = 1e7) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : 0)
const DATE = /^\d{4}-\d{2}-\d{2}$/
const date = (v: unknown) => (typeof v === 'string' && DATE.test(v) ? v : '')
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/
const IMG_ID = /^[a-z0-9-]{1,40}$/
const link = (v: unknown) => {
  const s = str(v, 300)
  return s.startsWith('/') ? s : ''
}

export function parseCover(v: unknown): Cover | null {
  if (!isObj(v)) return null
  if (v.kind === 'product' && typeof v.img === 'string' && IMG_ID.test(v.img)) return { kind: 'product', img: v.img }
  if (v.kind === 'photo' && typeof v.file === 'string' && IMG_ID.test(v.file)) return { kind: 'photo', file: v.file }
  if (v.kind === 'image' && typeof v.src === 'string' && /^\/img\/(news|blog)\/[a-z0-9-]+\.webp(\?v=\d+)?$/.test(v.src)) return { kind: 'image', src: v.src }
  return null
}

const TONES = Object.keys(SHOWCASE_TONES) as ShowcaseTone[]
function parseShowcase(v: unknown): ShowcaseItem[] {
  if (!Array.isArray(v)) return DEFAULT_HOME.showcase
  const seen = new Set<string>()
  const out: ShowcaseItem[] = []
  for (const x of v) {
    if (!isObj(x) || typeof x.slug !== 'string' || !SLUG.test(x.slug) || seen.has(x.slug)) continue
    seen.add(x.slug)
    out.push({ slug: x.slug, badge: str(x.badge, 16), title: str(x.title, 40), tone: TONES.includes(x.tone as ShowcaseTone) ? (x.tone as ShowcaseTone) : 'clay', link: link(x.link) })
    if (out.length >= SHOWCASE_MAX) break
  }
  return out
}

export function parseHome(v: unknown): HomeSettings | null {
  if (!isObj(v) || !isObj(v.ticker)) return null
  const t = v.ticker
  return {
    showcase: parseShowcase(v.showcase),
    ticker: { on: t.on === true, text: str(t.text, 160), link: link(t.link) },
    bannersPlace: v.bannersPlace === 'top' || v.bannersPlace === 'bottom' ? v.bannersPlace : 'middle',
    novelties: Array.isArray(v.novelties) ? [...new Set(v.novelties.filter((s): s is string => typeof s === 'string' && SLUG.test(s)))].slice(0, 12) : DEFAULT_NOVELTIES,
  }
}

export function parsePost(v: unknown): Post | null {
  if (!isObj(v)) return null
  const title = str(v.title, 140).trim()
  if (typeof v.id !== 'string' || !v.id || !title || typeof v.slug !== 'string' || !SLUG.test(v.slug)) return null
  return {
    id: v.id.slice(0, 40),
    slug: v.slug,
    kind: v.kind === 'promo' ? 'promo' : v.kind === 'article' ? 'article' : 'news',
    ...(str(v.topic, 40).trim() ? { topic: str(v.topic, 40).trim() } : {}),
    ...(typeof v.readMin === 'number' && Number.isFinite(v.readMin) && v.readMin >= 1 && v.readMin <= 60 ? { readMin: Math.round(v.readMin) } : {}),
    title,
    date: date(v.date) || '2026-01-01',
    term: str(v.term, 60) || (date(v.until) ? `до ${date(v.until).split('-').reverse().join('.')}` : ''),
    lead: str(v.lead, 300),
    body: str(v.body, 6000),
    cover: parseCover(v.cover),
    link: link(v.link),
    linkLabel: str(v.linkLabel, 60),
    items: Array.isArray(v.items) ? Array.from(new Set(v.items.filter((s): s is string => typeof s === 'string' && SLUG.test(s)))).slice(0, 60) : [],
    seoTitle: str(v.seoTitle, 120),
    seoDescription: str(v.seoDescription, 300),
    status: v.status === 'live' ? 'live' : 'draft',
    updatedAt: num(v.updatedAt, 0, 1e15),
  }
}

export function parseContacts(v: unknown): Contacts | null {
  if (!isObj(v)) return null
  const groups = Array.isArray(v.groups)
    ? v.groups.flatMap((g): ContactGroup[] => {
        if (!isObj(g) || typeof g.id !== 'string' || !g.id) return []
        const phones = Array.isArray(g.phones) ? g.phones.flatMap((p) => (isObj(p) && str(p.number, 40).trim() ? [{ number: str(p.number, 40), note: str(p.note, 60) }] : [])).slice(0, 10) : []
        const emails = Array.isArray(g.emails) ? g.emails.filter((e): e is string => typeof e === 'string' && e.includes('@')).map((e) => e.slice(0, 80)).slice(0, 10) : []
        const desc = str(g.desc, 160).trim()
        return [{ id: g.id.slice(0, 40), title: str(g.title, 60), ...(desc ? { desc } : {}), phones, emails }]
      }).slice(0, 20)
    : []
  const socials = Array.isArray(v.socials)
    ? v.socials
        .flatMap((s): Social[] => {
          if (!isObj(s) || !SOCIAL_KINDS.includes(s.kind as SocialKind)) return []
          let url = str(s.url, 300)
          if (!/^(https?:|viber:|tg:)/.test(url)) return []
          if (s.kind === 'youtube' && /^https?:\/\/(www\.)?youtube\.com\/@amina\/?$/i.test(url)) {
            url = 'https://www.youtube.com/@aminatrade'
          }
          return [{ kind: s.kind as SocialKind, url }]
        })
        .slice(0, 12)
    : []
  const map = str(v.mapUrl, 400)
  return {
    mainPhone: str(v.mainPhone, 40) || DEFAULT_CONTACTS.mainPhone,
    groups,
    address: str(v.address, 200),
    hours: str(v.hours, 120),
    mapUrl: /^https?:/.test(map) ? map : '',
    feedbackEmail: str(v.feedbackEmail, 80).includes('@') ? str(v.feedbackEmail, 80) : DEFAULT_CONTACTS.feedbackEmail,
    legal: str(v.legal, 1000),
    socials,
  }
}

function parsePage(v: unknown): PageText | null {
  if (!isObj(v)) return null
  const sections = Array.isArray(v.sections)
    ? v.sections.flatMap((s): PageSection[] => (isObj(s) && typeof s.id === 'string' && s.id ? [{ id: s.id.slice(0, 40), title: str(s.title, 120), text: str(s.text, 4000) }] : [])).slice(0, 20)
    : []
  return { title: str(v.title, 80) || 'Страница', lead: str(v.lead, 400), sections }
}

export function parsePages(v: unknown): Partial<Record<PageKey, PageText>> | null {
  if (!isObj(v)) return null
  const out: Partial<Record<PageKey, PageText>> = {}
  for (const k of PAGE_KEYS) {
    const p = parsePage(v[k])
    if (p) out[k] = p
  }
  return out
}

export function parseTariff(v: unknown): Tariff | null {
  if (!isObj(v) || typeof v.id !== 'string' || !v.id || !str(v.title, 80).trim()) return null
  const kinds: TariffKind[] = ['pickup', 'route', 'carrier', 'post']
  const kind = kinds.includes(v.kind as TariffKind) ? (v.kind as TariffKind) : 'carrier'
  return {
    id: v.id.slice(0, 40),
    kind,
    title: str(v.title, 80),
    note: str(v.note, 240),
    days: str(v.days, 60),
    base: num(v.base, 0, 1e5),
    perKg: num(v.perKg, 0, 1e3),
    perKm: num(v.perKm, 0, 1e3),
    freeFrom: num(v.freeFrom, 0, 1e7),
    minSum: num(v.minSum, 0, 1e7),
    maxKg: num(v.maxKg, 0, 1e6),
    payer: v.payer === 'us' ? 'us' : 'client',
    cod: v.cod === 'only' ? 'only' : v.cod === true || v.cod === 'yes' ? 'yes' : 'no',
    on: v.on !== false,
  }
}

export function parseColors(v: unknown): ColorSettings | null {
  if (!isObj(v)) return null
  const colors = Array.isArray(v.colors)
    ? v.colors.flatMap((c): ColorOpt[] => (isObj(c) && typeof c.id === 'string' && /^[a-z0-9-]{1,24}$/.test(c.id) && str(c.name, 30).trim() && /^#[0-9a-f]{6}$/i.test(str(c.hex, 7)) ? [{ id: c.id, name: str(c.name, 30), hex: str(c.hex, 7), on: c.on !== false }] : []))
    : []
  // Базовый цвет есть всегда: без него горшок нельзя заказать по обычной цене
  if (!colors.some((c) => c.id === BASE_COLOR)) colors.unshift(DEFAULT_COLORS.colors[0])
  return {
    on: v.on !== false,
    markup: num(v.markup, 0, 200),
    colors: colors.slice(0, 20),
    products: parseColorProducts(v.products),
  }
}

function parseColorProducts(v: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  if (!isObj(v)) return out
  for (const [k, ids] of Object.entries(v).slice(0, 2000)) if (SLUG.test(k) && Array.isArray(ids)) out[k] = ids.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,24}$/.test(x)).slice(0, 20)
  return out
}

/** Цвета товара: исходная отметка каталога + правка в CMS. null — товар только базового цвета */
export function productColors(c: ColorSettings, slug: string, colored: boolean): ColorOpt[] | null {
  if (!c.on) return null
  const own = c.products[slug]
  if (!own && !colored) return null
  const list = c.colors.filter((x) => x.on && (x.id === BASE_COLOR || !own || own.includes(x.id)))
  return list.some((x) => x.id !== BASE_COLOR) ? list : null
}

export function parseStock(v: unknown): StockOverrides | null {
  if (!isObj(v)) return null
  const out: StockOverrides = {}
  for (const [k, s] of Object.entries(v).slice(0, 2000)) if (SLUG.test(k) && (s === 'in' || s === 'order')) out[k] = s
  return out
}

/** Сегодня в формате ГГГГ-ММ-ДД, по местному времени */
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** В сроке показа: пустые границы не ограничивают */
