/**
 * Модель данных кабинета: пользователь → юрлица → заказы → счета и оплаты.
 * Условия оплаты (предоплата или отсрочка с лимитом) живут у юрлица, потому что договор
 * заключается с юрлицом. Дебиторка считается по каждому юрлицу отдельно.
 */
import { SITE } from './site'
import { roundMoney } from './pricing'

export const DAY = 86_400_000

export type User = { id: string; email: string; pass: string; name: string; phone: string; position?: string; createdAt: number; demo?: boolean }

export type Terms = { kind: 'prepay' } | { kind: 'deferral'; days: number; limit: number }

export type Address = { id: string; label: string; address: string }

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
  terms: Terms
  /** Индивидуальная скидка по договору, % */
  discount: number
  contract?: string
  manager: { name: string; phone: string }
  termsRequest?: { at: number; days: number; limit: number; comment?: string; status: 'sent' | 'approved' }
  createdAt: number
  next?: { at: number; step: 'verify' | 'approveTerms' }
}

export type OrderLine = { s: string; name: string; sku: string | null; qty: number; unit: string; price: number; total: number }

export type OrderStatus = 'review' | 'approval' | 'invoiced' | 'assembling' | 'shipped' | 'done' | 'cancelled'

export type OrderEvent = { at: number; text: string; who?: string; tone?: 'good' | 'warn' | 'info' }

export type Order = {
  id: string
  number: string
  userId: string
  companyId: string
  createdAt: number
  status: OrderStatus
  lines: OrderLine[]
  subtotal: number
  discountPct: number
  discount: number
  delivery: { code: string; title: string; cost: number; address?: string; pickup?: boolean }
  total: number
  weight: number
  payment: 'prepay' | 'deferral'
  deferralDays?: number
  po?: string
  comment?: string
  wantedDate?: string
  approvalReason?: string
  invoice?: { number: string; issuedAt: number; dueAt?: number; amount: number }
  payments: { at: number; amount: number; doc: string }[]
  shippedAt?: number
  ttn?: string
  events: OrderEvent[]
  next?: { at: number; step: 'confirm' | 'approve' | 'ship' }
}

export type RequestItem = { s: string; name: string; qty: number; unit: string; note?: string }
/** Файл заявки: метаданные здесь, сам файл — в IndexedDB браузера (lib/client/files.ts) */
export type ReqFile = { id: string; name: string; size: number; type: string }
export type ReqEvent = { at: number; text: string; who?: string }
export type Req = {
  id: string
  number: string
  userId?: string
  kind: 'calculator' | 'pick' | 'custom'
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
  approval: { label: 'На согласовании', tone: 'warn' },
  invoiced: { label: 'Ждёт оплаты', tone: 'warn' },
  assembling: { label: 'Собирается', tone: 'info' },
  shipped: { label: 'Отгружен', tone: 'good' },
  done: { label: 'Выполнен', tone: 'muted' },
  cancelled: { label: 'Отменён', tone: 'muted' },
}

/** Подписи заявок */
export const REQ_KIND: Record<Req['kind'], string> = { calculator: 'Расчёт калькулятора', pick: 'Подбор товара', custom: 'Изготовление на заказ' }
export const REQ_STATUS: Record<Req['status'], { label: string; tone: 'new' | 'info' | 'good' }> = {
  new: { label: 'Новая', tone: 'new' },
  in_progress: { label: 'Менеджер готовит ответ', tone: 'info' },
  offer_sent: { label: 'Предложение отправлено', tone: 'good' },
}

/** Шаги для полосы прогресса заказа. */
export const ORDER_STEPS = [
  { key: 'placed', label: 'Оформлен' },
  { key: 'confirmed', label: 'Подтверждён' },
  { key: 'assembling', label: 'Собирается' },
  { key: 'shipped', label: 'Отгружен' },
  { key: 'paid', label: 'Оплачен' },
] as const

export function orderStepIndex(o: Order) {
  const paid = paidOf(o) >= o.total - 0.005
  if (o.status === 'done') return 5
  if (o.status === 'shipped') return paid ? 5 : 4
  if (o.status === 'assembling') return 3
  if (o.status === 'invoiced') return 2
  return 1
}

/** Сроки отсрочки, которые можно запросить */
export const TERMS_DAYS = [14, 30, 45, 60].map((d) => ({ value: String(d), label: `${d} дней` }))
export const termsLabel = (t: Terms) => (t.kind === 'prepay' ? 'Предоплата по счёту' : `Отсрочка ${t.days} дней`)

export const companyTitle = (c: Pick<Company, 'form' | 'name'>) => (c.form === 'ИП' ? `ИП ${c.name}` : `${c.form} «${c.name}»`)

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
/** Просроченные счета юрлица: отгружено, срок оплаты прошёл, есть остаток. Пока они есть, заказы с отсрочкой не согласуют. */
export const overdueOrdersOf = (companyId: string, orders: Order[], now: number) =>
  orders.filter((o) => o.companyId === companyId && o.status !== 'cancelled' && o.shippedAt && o.invoice?.dueAt && o.invoice.dueAt < now && remainingOf(o) > 0)

export type Finance = {
  limit: number
  /** Отгружено, но не оплачено */
  debt: number
  /** Из них просрочено */
  overdue: number
  overdueDays: number
  /** Подтверждённые заказы с отсрочкой, ещё не отгруженные — занимают лимит */
  reserved: number
  available: number
  /** Выставленные счета на предоплату, ещё не оплаченные */
  toPay: number
  nextDue: { at: number; amount: number; order: Order } | null
}

export function financeOf(c: Company, orders: Order[], now: number): Finance {
  const mine = orders.filter((o) => o.companyId === c.id && o.status !== 'cancelled')
  let debt = 0
  let overdue = 0
  let overdueDays = 0
  let reserved = 0
  let toPay = 0
  let nextDue: Finance['nextDue'] = null
  for (const o of mine) {
    const rem = remainingOf(o)
    if (rem <= 0) continue
    if (o.shippedAt) {
      debt += rem
      if (o.invoice?.dueAt && o.invoice.dueAt < now) {
        overdue += rem
        overdueDays = Math.max(overdueDays, Math.floor((now - o.invoice.dueAt) / DAY))
      } else if (o.invoice?.dueAt && (!nextDue || o.invoice.dueAt < nextDue.at)) nextDue = { at: o.invoice.dueAt, amount: rem, order: o }
    } else if (o.payment === 'deferral' && (o.status === 'assembling' || o.status === 'review' || o.status === 'approval')) {
      reserved += o.total
    } else if (o.status === 'invoiced') {
      toPay += rem
      if (o.invoice?.dueAt && (!nextDue || o.invoice.dueAt < nextDue.at)) nextDue = { at: o.invoice.dueAt, amount: rem, order: o }
    }
  }
  const limit = c.terms.kind === 'deferral' ? c.terms.limit : 0
  return {
    limit,
    debt: roundMoney(debt),
    overdue: roundMoney(overdue),
    overdueDays,
    reserved: roundMoney(reserved),
    available: roundMoney(Math.max(0, limit - debt - reserved)),
    toPay: roundMoney(toPay),
    nextDue,
  }
}

/**
 * Что будет с заказом при оформлении. Способ оплаты выбирают в заказе:
 * - предоплата: менеджер подтверждает наличие и выставляет счёт, сборка — после оплаты;
 * - отсрочка по договору: кредитный контроль — просрочка или превышение лимита не блокируют заказ, а отправляют его на согласование;
 * - отсрочка без договора: запрос отсрочки отправляется вместе с заказом, заказ ждёт её одобрения, предоплата не нужна.
 */
export type Assessment = { payment: 'prepay' | 'deferral'; status: 'review' | 'approval'; tone: 'good' | 'warn' | 'info'; title: string; text: string; reason?: string }
export type PaymentChoice = 'prepay' | 'deferral'

/** Причина ожидания у заказа, который ждёт одобрения отсрочки */
export const WAIT_TERMS = 'Ждёт одобрения отсрочки'

/** Способ оплаты по умолчанию: отсрочка, если она есть по договору, иначе предоплата */
export const defaultPayment = (c: Company): PaymentChoice => (c.terms.kind === 'deferral' ? 'deferral' : 'prepay')

export function assessOrder(c: Company, total: number, fin: Finance, fmt: (v: number) => string, payment: PaymentChoice = defaultPayment(c)): Assessment {
  if (payment === 'prepay') {
    return {
      payment: 'prepay',
      status: 'review',
      tone: 'info',
      title: 'Предоплата по счёту',
      text: c.status === 'checking' ? 'Менеджер проверит реквизиты и выставит счёт. Сборка начнётся после поступления оплаты' : 'Менеджер подтвердит наличие и выставит счёт. Сборка начнётся после поступления оплаты',
    }
  }
  if (c.terms.kind !== 'deferral') {
    const sent = c.termsRequest?.status === 'sent'
    return {
      payment: 'deferral',
      status: 'approval',
      tone: 'info',
      reason: WAIT_TERMS,
      title: 'Заказ подтвердят после одобрения отсрочки',
      text: sent
        ? `Запрос отсрочки ${c.termsRequest!.days} дней уже на рассмотрении. Предоплата не нужна: заказ подтвердят, как только отсрочку одобрят`
        : 'Запрос отсрочки уйдёт вместе с заказом. Предоплата не нужна: заказ подтвердят, как только менеджер одобрит отсрочку',
    }
  }
  const t = c.terms
  if (fin.overdue > 0) {
    const reason = `Просроченная задолженность ${fmt(fin.overdue)}`
    return { payment: 'deferral', status: 'approval', tone: 'warn', reason, title: 'Заказ уйдёт на согласование', text: `Заказ примем, но отгрузку с отсрочкой согласуют только после погашения просрочки: ${fmt(fin.overdue)}` }
  }
  if (total > fin.available) {
    const reason = `Сумма превышает доступный лимит на ${fmt(total - fin.available)}`
    return { payment: 'deferral', status: 'approval', tone: 'warn', reason, title: 'Заказ уйдёт на согласование', text: `Руководитель отдела продаж согласует отгрузку сверх лимита или предложит частичную предоплату. Не хватает лимита: ${fmt(total - fin.available)}` }
  }
  return { payment: 'deferral', status: 'review', tone: 'good', title: `Отсрочка ${t.days} дней`, text: `Оплатить нужно в течение ${t.days} дней после отгрузки. После заказа в лимите останется ${fmt(fin.available - total)}` }
}

export const validTaxId = (v: string) => /^\d+$/.test(v) && SITE.taxIdLengths.includes(v.length)
