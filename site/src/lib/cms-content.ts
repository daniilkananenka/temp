/**
 * Разделы CMS кроме подборок и баннеров: главная (промо первого экрана, бегущая строка, место карусели),
 * акции и новости, контакты, тексты страниц, тарифы доставки, цвета горшков и наличие товаров.
 *
 * Как и подборки, в демо правки живут в браузере (lib/client/cms.ts). null в сохранении — раздел
 * не трогали, показываем исходные данные отсюда. Модуль общий для сервера и браузера.
 */
import type { Accent, Cover } from './cms'

// ---------- Главная ----------

/** Промо на первом экране: акция, новинка или подборка — вместо статичной картинки с горшками */
export type HeroPromo = {
  on: boolean
  eyebrow: string
  title: string
  text: string
  cta: string
  link: string
  cover: Cover | null
  accent: Accent
}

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
export type HomeSettings = { hero: HeroPromo; ticker: Ticker; bannersPlace: BannersPlace; novelties: string[] }

/** Исходные новинки: позиции, которые Amina сама отмечает «Новинка» в каталоге, и новая серия кашпо */
export const DEFAULT_NOVELTIES = [
  'vedro-dlya-srezki-d26sm-h194sm-obem-8l-tverdyj-litoj-novinka',
  'kasseta-12-yacheek-250-ml-695x166x110mm-klubnika-lite-novink',
  'gorshok-vysokij-12h12h20sm-obem-2l-formovannyj-frp-12-novink',
  'stella-5l-komplekt-kashpo-dlya-cvetov-so-vstavkoj-stella-5-baz-bazaltovyj',
]

export const DEFAULT_HOME: HomeSettings = {
  hero: {
    on: true,
    eyebrow: 'Новинка сезона',
    title: 'Цветные литые горшки',
    text: 'Терракотовый, зелёный, синий и ещё четыре цвета. От одной паллеты — в производство под ваш заказ',
    cta: 'Выбрать горшки',
    link: '/catalog/gorshki-litye',
    cover: { kind: 'product', img: '38349bb9a0be' },
    accent: 'clay',
  },
  ticker: { on: true, text: 'До 30 ноября — скидка 11% на удобрения и грунты для осенней посадки', link: '/news' },
  bannersPlace: 'middle',
  novelties: DEFAULT_NOVELTIES,
}

// ---------- Акции и новости ----------

export type PostKind = 'promo' | 'news'
export const POST_KIND: Record<PostKind, string> = { promo: 'Акция', news: 'Новость' }

export type Post = {
  id: string
  /** Адрес: /news/item?p=<slug> */
  slug: string
  kind: PostKind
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
export type ContactGroup = { id: string; title: string; phones: ContactPhone[]; emails: string[] }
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
    { id: 'g-sales', title: 'Отдел продаж', phones: [{ number: '+375 29 286-86-81', note: 'Наталия' }, { number: '+375 29 286-80-60', note: '' }, { number: '+375 33 310-03-96', note: 'Анастасия, Viber' }], emails: ['zakaz@amina.by', 'sale01@amina.by', 'sale02@amina.by'] },
    { id: 'g-log', title: 'Логистика и доставка', phones: [{ number: '+375 29 236-86-81', note: '' }], emails: [] },
    { id: 'g-buh', title: 'Бухгалтерия', phones: [{ number: '+375 29 272-77-38', note: '' }], emails: ['buh@amina.by'] },
    { id: 'g-mkt', title: 'Маркетинг', phones: [], emails: ['pr@amina.by'] },
    { id: 'g-supply', title: 'Снабжение', phones: [{ number: '+375 29 276-68-64', note: '' }], emails: ['supply@amina.by'] },
    { id: 'g-hr', title: 'Отдел кадров', phones: [{ number: '+375 29 755-86-27', note: '' }], emails: ['hr@amina.by'] },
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
    { kind: 'youtube', url: 'https://youtube.com/@amina' },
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
    lead: 'Самовывоз из Гродно, доставка Amina по маршруту, Европочта или курьерская служба. Стоимость и срок видны при оформлении заказа, в счёт за товар доставка не входит',
    sections: [
      { id: 'd1', title: 'Как считается стоимость', text: 'Сайт считает доставку по весу заказа и тарифу способа. На шаге «Получение» видны все способы с ценой и сроком: выберите удобный.\n\nСчёт выставляется только за товар. Доставку перевозчику вы оплачиваете при получении, доставка Amina по маршруту — за наш счёт.' },
      { id: 'd2', title: 'Когда отгружаем', text: 'Заказ из наличия собираем на следующий рабочий день после оплаты. Цветные горшки и позиции под заказ — после подтверждения менеджером.\n\nМаршрут Amina идёт по графику: логист позвонит и согласует день и место получения.' },
      { id: 'd3', title: 'Получение', text: 'При получении проверьте количество мест и целостность упаковки. Если что-то не так, отметьте это в накладной перевозчика и напишите нам — разберёмся.' },
    ],
  },
  payment: {
    title: 'Оплата',
    lead: 'Организации и ИП платят по счёту из кабинета, частные лица — через ЕРИП, картой или наличными при самовывозе, наложенным платежом Европочты',
    sections: [
      { id: 'p1', title: 'Организации и ИП', text: 'Безналичный расчёт по счёту. Если всё в наличии, счёт формируется автоматически сразу после заказа и приходит в кабинет. Сборка начинается после поступления оплаты.' },
      { id: 'p2', title: 'Частные лица', text: '- ЕРИП: услуга «E-POS — оплата товаров и услуг», номер счёта придёт в кабинет;\n- картой или наличными при самовывозе со склада в Гродно;\n- наложенный платёж при получении в отделении Европочты — для Европочты это единственный способ оплаты.' },
      { id: 'p3', title: 'Когда видна оплата', text: 'Оплата отмечается автоматически по выписке банка, статус заказа меняется в кабинете. Уведомление приходит на почту.' },
    ],
  },
  how: {
    title: 'Как сделать заказ',
    lead: 'Шесть шагов от корзины до получения. Помощь менеджера не нужна, но он всегда на связи',
    sections: [
      { id: 'h1', title: 'Соберите корзину', text: 'В каталоге, готовых подборках, калькуляторе питомниковода или списком артикулов в «Быстром заказе». Количество — кратно упаковке, скидка за объём считается сразу.' },
      { id: 'h2', title: 'Войдите или зарегистрируйтесь', text: 'Нужны e-mail и телефон, это минута. В кабинете видны все заказы, счета и статусы.' },
      { id: 'h3', title: 'Выберите покупателя', text: 'Организация или ИП — по УНП, на них выставим счёт и накладные. Частное лицо — без реквизитов.' },
      { id: 'h4', title: 'Выберите получение', text: 'Самовывоз, доставка Amina по маршруту, Европочта или курьер. Цена и срок каждого способа видны сразу.' },
      { id: 'h5', title: 'Оплатите', text: 'Счёт на товар из наличия приходит в кабинет автоматически. Частные лица могут оплатить через ЕРИП или при получении.' },
      { id: 'h6', title: 'Получите заказ', text: 'Статусы «Собирается», «Отгружен» и номер накладной появятся в кабинете и придут на почту.' },
    ],
  },
}

// ---------- Доставка ----------

export type TariffKind = 'pickup' | 'route' | 'carrier' | 'post'
export const TARIFF_KIND: Record<TariffKind, string> = { pickup: 'Самовывоз', route: 'Доставка Amina по маршруту', carrier: 'Курьерская служба', post: 'Почта' }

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
  { id: 'route', kind: 'route', title: 'Доставка Amina по маршруту', note: 'Своим рейсом по районам Беларуси. Логист позвонит и согласует день и место встречи', days: '2–7 дней, по графику маршрута', base: 0, perKg: 0, perKm: 0, freeFrom: 0, minSum: 0, maxKg: 0, payer: 'us', cod: 'no', on: true },
  { id: 'autolight', kind: 'carrier', title: 'Автолайт Экспресс', note: 'До пункта выдачи или до двери, оплата перевозчику при получении', days: '1–2 дня', base: 8, perKg: 0.3, perKm: 0.04, freeFrom: 0, minSum: 0, maxKg: 1500, payer: 'client', cod: 'no', on: true },
  { id: 'europost', kind: 'post', title: 'Европочта', note: 'До отделения. Оплата только наложенным платежом при получении', days: '2–4 дня', base: 6, perKg: 0.5, perKm: 0, freeFrom: 0, minSum: 0, maxKg: 50, payer: 'client', cod: 'only', on: true },
]

/** byKm — цена зависит от места доставки, а оно ещё не указано: cost — минимальная, «от» */
export type Quote = { t: Tariff; cost: number; ok: boolean; reason?: string; byKm?: boolean }

/** Стоимость и доступность способа для заказа: вес, кг, и сумма товаров */
/** km — расстояние по дорогам от склада до места доставки; null — место ещё не указано */
export function quoteTariff(t: Tariff, weight: number, sum: number, fmt: (v: number) => string, buyer: 'company' | 'person' = 'person', km: number | null = null): Quote {
  // Только наложенный платёж — это оплата при получении, а организации платят по счёту
  if (t.cod === 'only' && buyer === 'company') return { t, cost: 0, ok: false, reason: 'только с наложенным платежом — для частных лиц' }
  if (t.maxKg && weight > t.maxKg) return { t, cost: 0, ok: false, reason: `до ${t.maxKg} кг, в заказе ≈ ${Math.round(weight)} кг` }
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
const ACCENTS: Accent[] = ['berry', 'blue', 'green', 'clay', 'amber', 'ink']
const link = (v: unknown) => {
  const s = str(v, 300)
  return s.startsWith('/') ? s : ''
}

export function parseCover(v: unknown): Cover | null {
  if (!isObj(v)) return null
  if (v.kind === 'product' && typeof v.img === 'string' && IMG_ID.test(v.img)) return { kind: 'product', img: v.img }
  if (v.kind === 'photo' && typeof v.file === 'string' && IMG_ID.test(v.file)) return { kind: 'photo', file: v.file }
  if (v.kind === 'image' && typeof v.src === 'string' && /^\/img\/news\/[a-z0-9-]+\.webp$/.test(v.src)) return { kind: 'image', src: v.src }
  return null
}

export function parseHome(v: unknown): HomeSettings | null {
  if (!isObj(v) || !isObj(v.hero) || !isObj(v.ticker)) return null
  const h = v.hero
  const t = v.ticker
  return {
    hero: {
      on: h.on === true,
      eyebrow: str(h.eyebrow, 40),
      title: str(h.title, 80),
      text: str(h.text, 220),
      cta: str(h.cta, 40),
      link: link(h.link) || '/catalog',
      cover: parseCover(h.cover),
      accent: ACCENTS.includes(h.accent as Accent) ? (h.accent as Accent) : 'clay',
    },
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
    kind: v.kind === 'promo' ? 'promo' : 'news',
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
        return [{ id: g.id.slice(0, 40), title: str(g.title, 60), phones, emails }]
      }).slice(0, 20)
    : []
  const socials = Array.isArray(v.socials)
    ? v.socials.flatMap((s): Social[] => (isObj(s) && SOCIAL_KINDS.includes(s.kind as SocialKind) && /^(https?:|viber:|tg:)/.test(str(s.url, 300)) ? [{ kind: s.kind as SocialKind, url: str(s.url, 300) }] : [])).slice(0, 12)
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
