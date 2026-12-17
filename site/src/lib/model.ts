/**
 * Модель данных кабинета: пользователь → организации → заказы → счета и оплаты.
 * Организации платят по счёту. Отсрочку на сайте не предлагаем и не показываем как возможность
 * (решение 16.11: «зачем провоцировать»): её разово согласует менеджер по конкретному заказу и выставляет
 * вручную в учётной системе — на сайте видно только у такого заказа: срок оплаты и просрочку, если она есть.
 */
import { SITE } from './site'
import { roundMoney } from './pricing'

export const DAY = 86_400_000

/** Как человек покупает: для себя (частное лицо) или для организации/ИП. Это подсказка по умолчанию — покупателя выбирают в каждом заказе */
export type Buyer = 'person' | 'business'
export const BUYER_LABEL: Record<Buyer, string> = { person: 'Частное лицо', business: 'Организация или ИП' }
/** Вход по коду: email или телефон (хотя бы одно). pass — от старых сохранений с паролем, не используется */
/** activeBuyer — для кого сейчас покупает (выбор в шапке): 'person' или id организации. Влияет на цены в каталоге и оформление, не на кабинет */
export type User = { id: string; email: string; pass: string; name: string; phone: string; position?: string; buyer?: Buyer; activeBuyer?: string; addresses?: Address[]; createdAt: number; demo?: boolean }

/** Адрес доставки; lat/lon — точка на карте (адреса выбирают на карте), по ней считается расстояние от склада */
export type Address = { id: string; label: string; address: string; lat?: number; lon?: number }

/**
 * Участник организации. Владелец — тот, кто добавил её на сайт (Company.userId): он приглашает и убирает
 * участников и правит реквизиты. У участников те же права на заказы: оформляют, видят все заказы организации.
 * Приглашают по номеру телефона (вход на сайт — тоже по номеру): если человек ещё не зарегистрирован,
 * доступ появится, как только он войдёт с этим номером.
 */
/**
 * Участник организации — по номеру телефона. name — имя из запроса доступа или от прежнего владельца; при приглашении
 * его не спрашиваем (пусто): человек сам указывает имя у себя. На экране — имя из аккаунта с этим номером, без него — «Участник»
 */
export type Member = { phone: string; name: string; addedAt: number }
/** Запрос доступа от того, кто пытался добавить уже добавленную организацию */
export type AccessRequest = { userId: string; name: string; phone: string; at: number }

/** Номер без формата: «+375 29 123-45-67», «80291234567» и «291234567» — один и тот же */
export const phoneKey = (p: string) => p.replace(/\D/g, '').slice(-9)
export const samePhone = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && phoneKey(a).length === 9 && phoneKey(a) === phoneKey(b)

export type Company = {
  id: string
  userId: string
  form: string
  name: string
  taxId: string
  address: string
  bankAccount?: string
  bankName?: string
  bic?: string
  addresses: Address[]
  status: 'checking' | 'active'
  /** Индивидуальная скидка по договору, % */
  discount: number
  contract?: string
  manager: { name: string; phone: string }
  members: Member[]
  accessRequests: AccessRequest[]
  createdAt: number
  next?: { at: number; step: 'verify' }
}

/**
 * Строка заказа. name — рабочее название с сайта, print — наименование для печати в счёте (по сертификату, из 1С):
 * цвета одной модели в счёте — одна и та же позиция. color — название цвета у цветного варианта.
 * check — строку проверяет менеджер (под заказ или цветной меньше паллеты), поэтому счёт не выставляется сам.
 */
export type OrderLine = { s: string; name: string; sku: string | null; qty: number; unit: string; price: number; total: number; color?: string; print?: string; check?: boolean }

export type OrderStatus = 'review' | 'invoiced' | 'assembling' | 'shipped' | 'done' | 'cancelled'

export type OrderEvent = { at: number; text: string; who?: string; tone?: 'good' | 'warn' | 'info' }

/** Покупатель-частное лицо: заказ без юрлица */
export type Person = { name: string; phone: string }

/** Как платит покупатель: юрлицо — по счёту; частное лицо — ЕРИП, картой или наличными при самовывозе, наложенный платёж */
export type PayMethod = 'invoice' | 'erip' | 'card' | 'cod'
export const PAY_METHOD: Record<PayMethod, string> = { invoice: 'По счёту, безналичный расчёт', erip: 'ЕРИП', card: 'Картой или наличными при самовывозе', cod: 'Наложенный платёж Европочты' }

export type Order = {
  id: string
  number: string
  /** Кто оформил: владелец или участник организации */
  userId: string
  /** Юрлицо; пусто — заказ частного лица (person) */
  companyId: string
  person?: Person
  payMethod?: PayMethod
  createdAt: number
  status: OrderStatus
  lines: OrderLine[]
  subtotal: number
  discountPct: number
  discount: number
  /** Доставка. cost — за наш счёт 0, иначе оценка оплаты перевозчику при получении: в счёт и total не входит */
  delivery: { code: string; title: string; cost: number; address?: string; pickup?: boolean; payer?: 'us' | 'client'; days?: string }
  /** К оплате по счёту: товары минус скидка, без доставки */
  total: number
  weight: number
  /** deferral — отсрочку по этому заказу согласовал и выставил менеджер; клиент её не выбирает */
  payment: 'prepay' | 'deferral'
  deferralDays?: number
  po?: string
  comment?: string
  wantedDate?: string
  invoice?: { number: string; issuedAt: number; dueAt?: number; amount: number }
  payments: { at: number; amount: number; doc: string }[]
  shippedAt?: number
  ttn?: string
  events: OrderEvent[]
  next?: { at: number; step: 'confirm' | 'ship' }
}

export type RequestItem = { s: string; name: string; qty: number; unit: string; note?: string }
/** Файл заявки: метаданные здесь, сам файл — в IndexedDB браузера (lib/client/files.ts) */
export type ReqFile = { id: string; name: string; size: number; type: string }
export type ReqEvent = { at: number; text: string; who?: string }
export type Req = {
  id: string
  number: string
  userId?: string
  kind: 'calculator' | 'pick' | 'custom' | 'feedback'
  subject: string
  contact: { name: string; phone: string; email?: string; company?: string }
  message?: string
  items: RequestItem[]
  files?: ReqFile[]
  events?: ReqEvent[]
  status: 'new' | 'in_progress' | 'offer_sent'
  createdAt: number
  next?: { at: number }
}

export type DB = {
  /** 3 — сайт только для Беларуси: без стран у юрлиц, заказов и заявок */
  v: 3
  users: User[]
  session: string | null
  companies: Company[]
  orders: Order[]
  requests: Req[]
  seq: { order: number; invoice: number; request: number }
}

// ---------- Подписи ----------
export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: 'new' | 'warn' | 'good' | 'info' | 'muted' }> = {
  review: { label: 'Проверяем наличие', tone: 'new' },
  invoiced: { label: 'Ждёт оплаты', tone: 'warn' },
  assembling: { label: 'Собирается', tone: 'info' },
  shipped: { label: 'Отгружен', tone: 'good' },
  done: { label: 'Выполнен', tone: 'muted' },
  cancelled: { label: 'Отменён', tone: 'muted' },
}

/** Подписи заявок */
export const REQ_KIND: Record<Req['kind'], string> = { calculator: 'Расчёт калькулятора', pick: 'Подбор товара', custom: 'Изготовление на заказ', feedback: 'Обращение' }
export const REQ_STATUS: Record<Req['status'], { label: string; tone: 'new' | 'info' | 'good' }> = {
  new: { label: 'Новая', tone: 'new' },
  in_progress: { label: 'Менеджер готовит ответ', tone: 'info' },
  offer_sent: { label: 'Предложение отправлено', tone: 'good' },
}

/**
 * Полоса прогресса заказа: четыре шага, у шага меняется подпись по состоянию —
 * «Ждёт оплаты» → «Оплачен», «Собирается» → «Отгружен», «Получение» → «Получен».
 * later — шаг не держит заказ: оплата при получении или с отсрочкой (заказ идёт дальше, оплата потом).
 * С отсрочкой после отгрузки товар у покупателя, ждём только оплату: «Получен», а оплата — текущий шаг (late — срок прошёл).
 */
export type OrderStep = { key: 'placed' | 'pay' | 'ship' | 'receive'; label: string; state: 'done' | 'now' | 'later' | 'todo'; late?: boolean }

export function orderSteps(o: Order): OrderStep[] {
  const s = o.status
  const paid = paidOf(o) >= o.total - 0.005
  const atReceipt = o.payMethod === 'card' || o.payMethod === 'cod'
  const dueAt = o.invoice?.dueAt
  const due = dueAt ? new Date(dueAt).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) : ''
  const deferredShipped = o.payment === 'deferral' && s === 'shipped' && !paid
  const pay: OrderStep =
    paid && s !== 'review'
      ? { key: 'pay', label: 'Оплачен', state: 'done' }
      : s === 'review'
        ? { key: 'pay', label: atReceipt ? 'Оплата при получении' : 'Оплата', state: 'todo' }
        : atReceipt
          ? { key: 'pay', label: 'Оплата при получении', state: 'later' }
          : deferredShipped
            ? dueAt && dueAt < Date.now()
              ? { key: 'pay', label: 'Оплата просрочена', state: 'now', late: true }
              : { key: 'pay', label: due ? `Оплата до ${due}` : 'Ждёт оплаты', state: 'now' }
            : o.payment === 'deferral'
              ? { key: 'pay', label: 'Оплата с отсрочкой', state: 'later' }
            : { key: 'pay', label: 'Ждёт оплаты', state: s === 'invoiced' ? 'now' : 'later' }
  const sent = s === 'shipped' || s === 'done'
  return [
    { key: 'placed', label: s === 'review' ? 'Оформление' : 'Оформлен', state: s === 'review' ? 'now' : 'done' },
    pay,
    { key: 'ship', label: sent ? (o.delivery.pickup ? 'Собран' : 'Отгружен') : s === 'assembling' ? 'Собирается' : 'Сборка', state: sent ? 'done' : s === 'assembling' ? 'now' : 'todo' },
    s === 'done' || deferredShipped ? { key: 'receive', label: 'Получен', state: 'done' } : { key: 'receive', label: 'Получение', state: s === 'shipped' ? 'now' : 'todo' },
  ]
}

export const companyTitle = (c: Pick<Company, 'form' | 'name'>) => (c.form === 'ИП' ? `ИП ${c.name}` : `${c.form} «${c.name}»`)

/** Покупатель заказа одной строкой: юрлицо или частное лицо */
export const buyerTitle = (o: Order, c?: Company) => (c ? companyTitle(c) : o.person ? `${o.person.name}, частное лицо` : 'Частное лицо')

// ---------- Доступ к организации ----------
export const isOwner = (c: Company, uid: string | null | undefined) => !!uid && c.userId === uid
export const isMember = (c: Company, u: Pick<User, 'id' | 'phone'>) => c.userId === u.id || c.members.some((m) => samePhone(m.phone, u.phone))
/** Организации, к которым у пользователя есть доступ: свои и те, куда его пригласили */
/** Организации пользователя (без дублей по УНП) */
export const companiesOf = (companies: Company[], u: Pick<User, 'id' | 'phone'> | null | undefined) => {
  if (!u) return []
  const seen = new Set<string>()
  const out: Company[] = []
  for (const c of companies) {
    if (!isMember(c, u) || seen.has(c.taxId)) continue
    seen.add(c.taxId)
    out.push(c)
  }
  return out
}

// ---------- Деньги по заказу ----------
export const paidOf = (o: Order) => roundMoney(o.payments.reduce((s, p) => s + p.amount, 0))
export const remainingOf = (o: Order) => Math.max(0, roundMoney(o.total - paidOf(o)))

export type PayState = 'none' | 'awaiting' | 'partial' | 'paid' | 'overdue' | 'due'
export function payStateOf(o: Order, now: number): PayState {
  if (o.status === 'cancelled') return 'none'
  const rem = remainingOf(o)
  if (rem <= 0 && o.payments.length) return 'paid'
  if (!o.invoice) return 'none'
  // Отсрочка: пока заказ не отгружен, платить нечего; счёт на предоплату уже показан статусом заказа
  if (o.payment === 'deferral' && !o.shippedAt) return 'none'
  if (o.status === 'invoiced' && !o.payments.length) return 'none'
  if (o.invoice.dueAt && o.invoice.dueAt < now && rem > 0) return 'overdue'
  if (o.payments.length) return 'partial'
  return o.payment === 'deferral' && o.shippedAt ? 'due' : 'awaiting'
}

export const PAY_STATE: Record<PayState, { label: string; tone: string }> = {
  none: { label: '—', tone: 'muted' },
  awaiting: { label: 'Ждёт оплаты', tone: 'warn' },
  due: { label: 'Отсрочка', tone: 'info' },
  partial: { label: 'Оплачен частично', tone: 'warn' },
  paid: { label: 'Оплачен', tone: 'good' },
  overdue: { label: 'Просрочен', tone: 'bad' },
}

// ---------- Дебиторка по юрлицу ----------
/** Просроченные счета организации: отгружено с отсрочкой, срок оплаты прошёл, есть остаток */
export const overdueOrdersOf = (companyId: string, orders: Order[], now: number) =>
  orders.filter((o) => o.companyId === companyId && o.status !== 'cancelled' && o.shippedAt && o.invoice?.dueAt && o.invoice.dueAt < now && remainingOf(o) > 0)

/** Взаиморасчёты организации: без лимитов и «доступно» — только факты по счетам */
export type Finance = {
  /** Отгружено с отсрочкой, ещё не оплачено */
  debt: number
  /** Из них срок оплаты прошёл */
  overdue: number
  overdueDays: number
  /** Выставленные счета на предоплату, ещё не оплаченные */
  toPay: number
  nextDue: { at: number; amount: number; order: Order } | null
}

export function financeOf(c: Company, orders: Order[], now: number): Finance {
  const mine = orders.filter((o) => o.companyId === c.id && o.status !== 'cancelled')
  let debt = 0
  let overdue = 0
  let overdueDays = 0
  let toPay = 0
  let nextDue: Finance['nextDue'] = null
  for (const o of mine) {
    const rem = remainingOf(o)
    if (rem <= 0) continue
    if (o.shippedAt && o.payment === 'deferral') {
      debt += rem
      if (o.invoice?.dueAt && o.invoice.dueAt < now) {
        overdue += rem
        overdueDays = Math.max(overdueDays, Math.floor((now - o.invoice.dueAt) / DAY))
      } else if (o.invoice?.dueAt && (!nextDue || o.invoice.dueAt < nextDue.at)) nextDue = { at: o.invoice.dueAt, amount: rem, order: o }
    } else if (o.status === 'invoiced') {
      toPay += rem
      if (o.invoice?.dueAt && (!nextDue || o.invoice.dueAt < nextDue.at)) nextDue = { at: o.invoice.dueAt, amount: rem, order: o }
    }
  }
  return { debt: roundMoney(debt), overdue: roundMoney(overdue), overdueDays, toPay: roundMoney(toPay), nextDue }
}

export const validTaxId = (v: string) => /^\d+$/.test(v) && SITE.taxIdLengths.includes(v.length)
