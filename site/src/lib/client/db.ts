'use client'

import type { IndexItem } from '../catalog'
import { DAY, type Company, type DB, type Order, type OrderEvent, type OrderLine, type Req, type Terms, type User, assessOrder, financeOf, overdueOrdersOf, remainingOf, WAIT_TERMS, type PaymentChoice } from '../model'
import { DEMO_LOADING, DEMO_USER_ID, emptyDB, sanitizeDB } from '../sanitize'
import { SITE } from '../site'
import { formatMoney, normalizeQty, roundMoney, unitPrice } from '../pricing'
import { track } from './analytics'
import { createStore } from './store'

/**
 * «Сервер» демо в браузере: учётные записи, юрлица, заказы, счета и оплаты.
 * Действия менеджера (подтверждение, счёт, отгрузка, согласование) имитируются по таймеру,
 * чтобы клиент увидел, как меняются статусы. В рабочей версии их делает Битрикс24/ERP.
 */
/** Сохранение проверяется при каждом чтении: юрлица других стран и битые записи отбрасываются (см. sanitize.ts) */
export const db = createStore<DB>('amina-db', emptyDB, sanitizeDB)

export const useDB = db.use
export const useSession = () => db.use((s) => (s.session ? s.users.find((u) => u.id === s.session) ?? null : null))

const uid = () => Math.random().toString(36).slice(2, 10)
const yy = () => String(new Date().getFullYear()).slice(2)
const pad = (n: number) => String(n).padStart(4, '0')
const hash = (s: string) => {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i)
  return (h >>> 0).toString(36)
}

/** Задержки имитации действий менеджера, мс */
export const SIM = { verify: 8_000, confirm: 12_000, approve: 20_000, ship: 25_000, terms: 20_000, request: 15_000, offer: 30_000 }

/** Следующий шаг для заказа в рабочем статусе: проверка наличия → подтверждение, согласование → решение, сборка → отгрузка */
const STALLED: Partial<Record<Order['status'], 'confirm' | 'approve' | 'ship'>> = { review: 'confirm', approval: 'approve', assembling: 'ship' }

const MANAGER = { name: 'Ирина Ковалёва', phone: '+375 29 286-80-60' }

// ---------- Учётные записи ----------
export function register(input: { email: string; pass: string; name: string; phone: string; position?: string }): string | null {
  const email = input.email.trim().toLowerCase()
  const s = db.get()
  if (s.users.some((u) => u.email === email)) return 'Аккаунт с этим e-mail уже есть. Войдите или восстановите пароль.'
  const user: User = { id: uid(), email, pass: hash(input.pass), name: input.name.trim(), phone: input.phone.trim(), position: input.position?.trim(), createdAt: Date.now() }
  db.set({ ...s, users: [...s.users, user], session: user.id })
  track('sign_up')
  return null
}

export function login(email: string, pass: string): string | null {
  const s = db.get()
  const e = email.trim().toLowerCase()
  if (e === DEMO_EMAIL && !s.users.some((u) => u.email === e)) {
    if (pass !== DEMO_PASS) return 'Неверный e-mail или пароль'
    return loginDemo()
  }
  const u = s.users.find((x) => x.email === e)
  if (!u || u.pass !== hash(pass)) return 'Неверный e-mail или пароль'
  db.set({ ...s, session: u.id })
  return null
}

/** Выход. Флаг нужен, чтобы кабинет не перекинул на страницу входа, пока идёт переход на главную. */
export let loggingOut = false
export const logout = () => {
  loggingOut = true
  db.set((s) => ({ ...s, session: null }))
  setTimeout(() => (loggingOut = false), 1500)
}

export function updateUser(patch: Partial<Pick<User, 'name' | 'phone' | 'position'>>) {
  db.set((s) => ({ ...s, users: s.users.map((u) => (u.id === s.session ? { ...u, ...patch } : u)) }))
}

// ---------- Юрлица ----------
export type CompanyInput = Pick<Company, 'form' | 'name' | 'taxId' | 'address' | 'bankAccount' | 'bankName' | 'bic'> & { delivery?: string }

export function addCompany(input: CompanyInput): Company {
  const now = Date.now()
  const s = db.get()
  const c: Company = {
    id: uid(),
    userId: s.session!,
    form: input.form,
    name: input.name.trim().replace(/^["«]|["»]$/g, ''),
    taxId: input.taxId.trim(),
    address: input.address.trim(),
    bankAccount: input.bankAccount?.trim() || undefined,
    bankName: input.bankName?.trim() || undefined,
    bic: input.bic?.trim() || undefined,
    addresses: input.delivery?.trim() ? [{ id: uid(), label: 'Основной адрес', address: input.delivery.trim() }] : [],
    status: 'checking',
    terms: { kind: 'prepay' },
    discount: 0,
    manager: MANAGER,
    createdAt: now,
    next: { at: now + SIM.verify, step: 'verify' },
  }
  db.set({ ...s, companies: [...s.companies, c] })
  track('company_added')
  return c
}

export function updateCompany(id: string, patch: Partial<Company>) {
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
}

export function removeCompany(id: string): string | null {
  const s = db.get()
  if (s.orders.some((o) => o.companyId === id)) return 'По юрлицу есть заказы, поэтому удалить его нельзя. Его можно просто не выбирать при оформлении'
  db.set({ ...s, companies: s.companies.filter((c) => c.id !== id) })
  return null
}

export function addAddress(companyId: string, label: string, address: string) {
  const a = { id: uid(), label: label.trim() || 'Адрес доставки', address: address.trim() }
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === companyId ? { ...c, addresses: [...c.addresses, a] } : c)) }))
  return a
}

export function removeAddress(companyId: string, addressId: string) {
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === companyId ? { ...c, addresses: c.addresses.filter((a) => a.id !== addressId) } : c)) }))
}

export function requestTerms(companyId: string, days: number, limit: number, comment?: string) {
  const now = Date.now()
  const c = db.get().companies.find((x) => x.id === companyId)
  // запросить можно сразу после добавления юрлица; если реквизиты ещё на проверке, ответ придёт после неё (см. tick)
  const verifying = c?.next?.step === 'verify'
  updateCompany(companyId, { termsRequest: { at: now, days, limit, comment, status: 'sent' }, ...(verifying ? {} : { next: { at: now + SIM.terms, step: 'approveTerms' as const } }) })
  track('terms_request', { days })
}

// ---------- Заказы ----------
export type PlaceOrderInput = {
  companyId: string
  lines: { item: IndexItem; qty: number }[]
  delivery: { code: string; title: string; cost: number; address?: string; pickup?: boolean }
  po?: string
  comment?: string
  wantedDate?: string
  /** Способ оплаты, выбранный в заказе */
  payment: PaymentChoice
  /** Запрос отсрочки, отправляемый вместе с заказом (если по договору отсрочки ещё нет) */
  termsRequest?: { days: number; limit: number; comment?: string }
}

export function priceLines(lines: { item: IndexItem; qty: number }[]) {
  const out: OrderLine[] = []
  let subtotal = 0
  let weight = 0
  for (const { item, qty: asked } of lines) {
    if (!item.p) continue
    // Последняя защита: в заказ уходит только количество, кратное партии
    const qty = normalizeQty(asked, item.m, item.st)
    const price = unitPrice(item.p, qty)
    const total = roundMoney(price * qty)
    subtotal += total
    weight += item.w * qty
    out.push({ s: item.s, name: item.n, sku: item.k, qty, unit: item.u, price, total })
  }
  return { lines: out, subtotal: roundMoney(subtotal), weight: Math.round(weight) }
}

export function placeOrder(input: PlaceOrderInput): Order {
  const now = Date.now()
  const before = db.get().companies.find((x) => x.id === input.companyId)!
  // Отсрочки по договору ещё нет — запрос уходит вместе с заказом, заказ будет ждать одобрения
  if (input.payment === 'deferral' && before.terms.kind !== 'deferral' && before.termsRequest?.status !== 'sent' && input.termsRequest) {
    requestTerms(before.id, input.termsRequest.days, input.termsRequest.limit, input.termsRequest.comment)
  }
  const s = db.get()
  const c = s.companies.find((x) => x.id === input.companyId)!
  const priced = priceLines(input.lines)
  const discount = roundMoney((priced.subtotal * c.discount) / 100)
  const total = roundMoney(priced.subtotal - discount + input.delivery.cost)
  const fin = financeOf(c, s.orders, now)
  const a = assessOrder(c, total, fin, (v) => formatMoney(v), input.payment)
  const events: OrderEvent[] = [{ at: now, text: 'Заказ оформлен на сайте и передан менеджеру', who: 'Вы' }]
  if (a.reason === WAIT_TERMS) events.push({ at: now + 1, text: `Запрошена отсрочка ${c.termsRequest?.days ?? ''} дней: заказ подтвердят после её одобрения`, tone: 'info' })
  else if (a.status === 'approval') events.push({ at: now + 1, text: `Отправлен на согласование: ${a.reason?.toLowerCase()}`, tone: 'warn' })
  const o: Order = {
    id: uid(),
    number: `AM-${yy()}-${pad(s.seq.order)}`,
    userId: s.session!,
    companyId: c.id,
    createdAt: now,
    status: a.status,
    lines: priced.lines,
    subtotal: priced.subtotal,
    discountPct: c.discount,
    discount,
    delivery: input.delivery,
    total,
    weight: priced.weight,
    payment: a.payment,
    deferralDays: a.payment === 'deferral' ? (c.terms.kind === 'deferral' ? c.terms.days : c.termsRequest?.days) : undefined,
    po: input.po?.trim() || undefined,
    comment: input.comment?.trim() || undefined,
    wantedDate: input.wantedDate || undefined,
    approvalReason: a.reason,
    payments: [],
    events,
    next: { at: now + (a.status === 'approval' ? SIM.approve : SIM.confirm), step: a.status === 'approval' ? 'approve' : 'confirm' },
  }
  db.set({ ...s, orders: [o, ...s.orders], seq: { ...s.seq, order: s.seq.order + 1 } })
  track('order_placed', { value: total, currency: SITE.currency, payment: a.payment })
  return o
}

export function cancelOrder(id: string) {
  const now = Date.now()
  mutateOrder(id, (o) => ({ ...o, status: 'cancelled', next: undefined, events: [...o.events, { at: now, text: 'Заказ отменён', who: 'Вы' }] }))
}

/** Демо: имитация поступления оплаты от банка (в жизни её проводит бухгалтерия в ERP). */
export function simulatePayment(id: string) {
  const now = Date.now()
  const companyId = db.get().orders.find((o) => o.id === id)?.companyId
  mutateOrder(id, (o) => {
    const amount = remainingOf(o)
    if (amount <= 0) return o
    const payments = [...o.payments, { at: now, amount, doc: `п/п № ${Math.floor(100 + Math.random() * 900)}` }]
    const events = [...o.events, { at: now, text: `Поступила оплата ${formatMoney(amount)}`, who: 'Банк', tone: 'good' as const }]
    if (o.status === 'invoiced') {
      return { ...o, payments, status: 'assembling', events: [...events, { at: now + 1, text: 'Заказ передан на склад для сборки', who: 'Склад Гродно' }], next: { at: now + SIM.ship, step: 'ship' } }
    }
    if (o.status === 'shipped') return { ...o, payments, status: 'done', events: [...events, { at: now + 1, text: 'Заказ закрыт', tone: 'good' as const }] }
    return { ...o, payments, events }
  })
  if (companyId) restartApprovals(companyId, now)
}

/** Демо: погасить всю просрочку юрлица одним платежом по каждому просроченному счёту. */
export function payOverdue(companyId: string) {
  const now = Date.now()
  for (const o of overdueOrdersOf(companyId, db.get().orders, now)) simulatePayment(o.id)
}

function mutateOrder(id: string, fn: (o: Order) => Order) {
  db.set((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? fn(o) : o)) }))
}

/**
 * Демо: после погашения просрочки заказы юрлица, ждущие согласования, получают новый отсчёт.
 * Иначе их таймер давно истёк бы, и согласование пришло бы мгновенно, без паузы «руководитель смотрит заказ».
 */
function restartApprovals(companyId: string, now: number) {
  db.set((s) => {
    if (overdueOrdersOf(companyId, s.orders, now).length) return s
    return { ...s, orders: s.orders.map((o) => (o.companyId === companyId && o.next?.step === 'approve' && o.next.at < now + SIM.approve ? { ...o, next: { ...o.next, at: now + SIM.approve } } : o)) }
  })
}

// ---------- Заявки ----------
export function addRequest(r: Omit<Req, 'id' | 'number' | 'status' | 'createdAt' | 'userId'>): Req {
  const now = Date.now()
  const s = db.get()
  const files = r.files?.length ? ` · файлов: ${r.files.length}` : ''
  const req: Req = { ...r, id: uid(), number: `ЗАП-${yy()}-${pad(s.seq.request)}`, userId: s.session ?? undefined, status: 'new', createdAt: now, events: [{ at: now, text: `Заявка отправлена${files}`, who: 'Вы' }], next: { at: now + SIM.request } }
  db.set({ ...s, requests: [req, ...s.requests], seq: { ...s.seq, request: s.seq.request + 1 } })
  track('lead_submit', { kind: r.kind })
  return req
}

// ---------- Имитация менеджера ----------
/** Применяет запланированные действия, время которых наступило. Возвращает, есть ли ещё ожидающие. */
export function tick(now = Date.now()): boolean {
  const s = db.get()
  let changed = false
  let pending = false

  const companies = s.companies.map((c) => {
    if (!c.next) return c
    if (c.next.at > now) {
      pending = true
      return c
    }
    changed = true
    if (c.next.step === 'verify') return { ...c, status: 'active' as const, next: c.termsRequest?.status === 'sent' ? { at: now + SIM.terms, step: 'approveTerms' as const } : undefined }
    if (c.next.step === 'approveTerms' && c.termsRequest) {
      const terms: Terms = { kind: 'deferral', days: c.termsRequest.days, limit: c.termsRequest.limit }
      return { ...c, terms, termsRequest: { ...c.termsRequest, status: 'approved' as const }, contract: c.contract ?? `${Math.floor(10 + Math.random() * 80)}/${new Date().getFullYear()}`, next: undefined }
    }
    return { ...c, next: undefined }
  })

  let invoiceSeq = s.seq.invoice
  const orders = s.orders.map((o) => {
    if (!o.next) {
      // Заказ в рабочем статусе без следующего шага застрял бы навсегда (так было у части демо-заказов) — назначаем шаг
      const step = STALLED[o.status]
      if (!step) return o
      changed = true
      pending = true
      return { ...o, next: { at: now + SIM[step], step } }
    }
    if (o.next.at > now) {
      pending = true
      return o
    }
    const c = companies.find((x) => x.id === o.companyId)
    const mgr = c?.manager.name ?? 'Менеджер'
    const at = o.next.at
    const ev = (text: string, tone?: OrderEvent['tone'], who = mgr): OrderEvent => ({ at, text, who, tone })
    const newInvoice = (dueAt?: number) => ({ number: `СЧ-${yy()}-${pad(invoiceSeq++)}`, issuedAt: at, dueAt, amount: o.total })

    if (o.next.step === 'approve') {
      // Заказ на отсрочке ждёт, пока юрлицу одобрят отсрочку
      if (o.payment === 'deferral' && c && c.terms.kind !== 'deferral') {
        pending = true
        return o
      }
      // Кредитный контроль: пока есть просрочка, согласования нет
      if (c && financeOf(c, s.orders.filter((x) => x.id !== o.id), now).overdue > 0) {
        pending = true
        return o
      }
      changed = true
      const days = c?.terms.kind === 'deferral' ? c.terms.days : o.deferralDays
      const text = o.approvalReason === WAIT_TERMS ? `Отсрочка ${days} дней одобрена, заказ подтверждён, счёт выставлен` : 'Отгрузка с отсрочкой согласована, счёт выставлен'
      return { ...o, status: 'assembling' as const, deferralDays: days, invoice: newInvoice(), events: [...o.events, ev(text, 'good')], next: { at: now + SIM.ship, step: 'ship' as const } }
    }
    if (o.next.step === 'confirm') {
      changed = true
      if (o.payment === 'prepay') {
        return { ...o, status: 'invoiced' as const, invoice: newInvoice(at + 3 * DAY), events: [...o.events, ev('Наличие подтверждено, выставлен счёт на оплату', 'info')], next: undefined }
      }
      return { ...o, status: 'assembling' as const, invoice: newInvoice(), events: [...o.events, ev(`Заказ подтверждён: отгрузка с отсрочкой ${o.deferralDays} дней`, 'good')], next: { at: at + SIM.ship, step: 'ship' as const } }
    }
    if (o.next.step === 'ship') {
      changed = true
      const due = o.payment === 'deferral' ? at + (o.deferralDays ?? 30) * DAY : o.invoice?.dueAt
      const paidUp = remainingOf(o) <= 0
      const text = o.delivery.pickup ? 'Заказ собран и ждёт на складе' : `Отгружен перевозчиком «${o.delivery.title}»`
      return {
        ...o,
        status: paidUp ? ('done' as const) : ('shipped' as const),
        shippedAt: at,
        ttn: String(Math.floor(1_000_000 + Math.random() * 8_999_999)),
        invoice: o.invoice ? { ...o.invoice, dueAt: due } : o.invoice,
        events: [...o.events, ev(text, 'good', 'Склад'), ...(o.payment === 'deferral' ? [ev(`Срок оплаты: ${new Date(due!).toLocaleDateString('ru-RU')}`, 'info', 'Бухгалтерия')] : [])],
        next: undefined,
      }
    }
    return o
  })

  // Заявка: новая → менеджер готовит ответ → предложение отправлено
  const requests = s.requests.map((r) => {
    if (!r.next) {
      if (r.status === 'offer_sent') return r
      // Заявка без следующего шага застряла бы (так было со «Менеджер готовит ответ») — назначаем шаг
      changed = true
      pending = true
      return { ...r, next: { at: now + (r.status === 'new' ? SIM.request : SIM.offer) } }
    }
    if (r.next.at > now) {
      pending = true
      return r
    }
    changed = true
    const who = MANAGER.name
    if (r.status === 'new') {
      pending = true
      return { ...r, status: 'in_progress' as const, events: [...(r.events ?? []), { at: now, text: 'Менеджер взял заявку в работу', who }], next: { at: now + SIM.offer } }
    }
    const to = r.contact.email ? ` на ${r.contact.email}` : ''
    return { ...r, status: 'offer_sent' as const, events: [...(r.events ?? []), { at: now, text: `Предложение отправлено${to}`, who }], next: undefined }
  })

  if (changed) db.set({ ...s, companies, orders, requests, seq: { ...s.seq, invoice: invoiceSeq } })
  return pending
}

// ---------- Демо-аккаунт ----------
export const DEMO_EMAIL = 'o.petrova@zelpitomnik.by'
const DEMO_ID = DEMO_USER_ID
/** Старые сохранения в браузере хранят демо-пользователя под прежней почтой — узнаём его и по id */
const isDemoUser = (u: User) => u.id === DEMO_ID || u.email === DEMO_EMAIL
export const DEMO_PASS = 'demo2026'

/** Вход в готовый демо-кабинет одним нажатием. Данные пересоздаются, если их ещё нет. */
export function loginDemo(): null {
  const s = db.get()
  const existing = s.users.find((u) => u.email === DEMO_EMAIL)
  if (existing) {
    db.set({ ...s, session: existing.id })
    return null
  }
  pendingDemo = true
  db.set({ ...s, session: DEMO_LOADING })
  return null
}

let pendingDemo = false
/** Вызывается кабинетом, когда индекс каталога загружен: собирает демо-данные из реальных позиций и цен. */
export function ensureDemoSeeded(idx: Map<string, IndexItem>) {
  const s = db.get()
  if (s.session !== DEMO_LOADING && !pendingDemo) return
  pendingDemo = false
  const seeded = buildDemo(idx, Date.now())
  const others = s.users.filter((u) => !isDemoUser(u))
  db.set({
    ...s,
    users: [...others, seeded.user],
    session: seeded.user.id,
    companies: [...s.companies.filter((c) => c.userId !== seeded.user.id), ...seeded.companies],
    orders: [...seeded.orders, ...s.orders.filter((o) => o.userId !== seeded.user.id)],
    requests: [...seeded.requests, ...s.requests],
  })
}

/** Сбросить демо-кабинет к исходному состоянию. */
export function resetDemo() {
  const s = db.get()
  const demo = s.users.find(isDemoUser)
  db.set({
    ...s,
    users: s.users.filter((u) => !isDemoUser(u)),
    companies: s.companies.filter((c) => c.userId !== demo?.id),
    orders: s.orders.filter((o) => o.userId !== demo?.id),
    requests: s.requests.filter((r) => r.userId !== demo?.id),
    session: DEMO_LOADING,
  })
  pendingDemo = true
}

function buildDemo(idx: Map<string, IndexItem>, now: number) {
  const userId = DEMO_ID
  const user: User = { id: userId, email: DEMO_EMAIL, pass: hash(DEMO_PASS), name: 'Ольга Петрова', phone: '+375 29 000-00-00', position: 'Закупщик', createdAt: now - 400 * DAY, demo: true }
  const items = [...idx.values()].filter((i) => i.p)
  const nk = (k: string | null) => (k ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const bySku = (sku: string) => items.find((i) => nk(i.k) === nk(sku))
  const byCat = (cat: string, n = 0) => items.filter((i) => i.c === cat)[n]

  const green: Company = {
    id: 'c-green', userId, form: 'ООО', name: 'Зелёный питомник', taxId: '590123456', address: '230005, г. Гродно, ул. Советская, 1',
    bankAccount: 'BY20 BAPB 3012 0000 0000 0000 0000', bankName: 'ОАО «Белагропромбанк»', bic: 'BAPBBY2X',
    addresses: [
      { id: 'a1', label: 'Питомник', address: 'Гродненский р-н, д. Коптёвка, ул. Садовая, 12' },
      { id: 'a2', label: 'Склад в городе', address: 'г. Гродно, ул. Индустриальная, 8' },
    ],
    status: 'active', terms: { kind: 'deferral', days: 30, limit: 15000 }, discount: 5, contract: '47/2025 от 14.01.2025', manager: MANAGER, createdAt: now - 400 * DAY,
  }
  const berry: Company = {
    id: 'c-berry', userId, form: 'КФХ', name: 'Ягодная долина', taxId: '591234567', address: 'Лидский р-н, аг. Ягодное, 3',
    addresses: [{ id: 'a3', label: 'Хозяйство', address: 'Лидский р-н, аг. Ягодное, 3' }],
    status: 'active', terms: { kind: 'prepay' }, discount: 0, manager: MANAGER, createdAt: now - 60 * DAY,
  }
  const sad: Company = {
    id: 'c-sadprofi', userId, form: 'ЧУП', name: 'Сад-Профи', taxId: '192345678', address: '220089, г. Минск, ул. Железнодорожная, 33',
    bankAccount: 'BY86 ALFA 3012 0000 0000 0000 0000', bankName: 'ЗАО «Альфа-Банк»', bic: 'ALFABY2X',
    addresses: [{ id: 'a4', label: 'Садовый центр', address: 'Минский р-н, д. Боровляны, ул. Лесная, 5' }],
    status: 'active', terms: { kind: 'deferral', days: 14, limit: 12000 }, discount: 3, contract: '112/2026 от 03.03.2026', manager: MANAGER, createdAt: now - 200 * DAY,
  }

  let n = 141
  let inv = 141
  const mk = (
    c: Company,
    daysAgo: number,
    raw: [IndexItem | undefined, number][],
    o: Partial<Order> & { shippedDaysAgo?: number; paidShare?: number; paidDaysAgo?: number },
  ): Order => {
    const created = now - daysAgo * DAY
    const priced = priceLines(raw.filter((x) => x[0]).map(([item, qty]) => ({ item: item!, qty })))
    const discount = roundMoney((priced.subtotal * c.discount) / 100)
    const delivery = o.delivery ?? { code: 'pickup', title: SITE.delivery[0].title, cost: 0, pickup: true }
    const total = roundMoney(priced.subtotal - discount + delivery.cost)
    const payment = c.terms.kind === 'deferral' ? 'deferral' : 'prepay'
    const days = c.terms.kind === 'deferral' ? c.terms.days : 3
    const shippedAt = o.shippedDaysAgo != null ? now - o.shippedDaysAgo * DAY : undefined
    const invoice = { number: `СЧ-${yy()}-${pad(inv++)}`, issuedAt: created + DAY / 4, amount: total, dueAt: payment === 'deferral' ? (shippedAt ? shippedAt + days * DAY : undefined) : created + 3 * DAY }
    const paidAmt = o.paidShare ? roundMoney(total * o.paidShare) : 0
    const payments = paidAmt ? [{ at: now - (o.paidDaysAgo ?? 0) * DAY, amount: paidAmt, doc: `п/п № ${300 + n}` }] : []
    const events: OrderEvent[] = [
      { at: created, text: 'Заказ оформлен на сайте и передан менеджеру', who: 'Ольга Петрова' },
      { at: created + DAY / 4, text: payment === 'deferral' ? `Заказ подтверждён: отгрузка с отсрочкой ${days} дней` : 'Наличие подтверждено, выставлен счёт на оплату', who: c.manager.name, tone: 'info' },
    ]
    if (payment === 'prepay' && paidAmt) events.push({ at: payments[0].at, text: `Поступила оплата ${formatMoney(paidAmt)}`, who: 'Банк', tone: 'good' })
    if (shippedAt) events.push({ at: shippedAt, text: delivery.pickup ? 'Заказ собран и выдан со склада' : `Отгружен перевозчиком «${delivery.title}»`, who: 'Склад', tone: 'good' })
    if (payment === 'deferral' && paidAmt) events.push({ at: payments[0].at, text: `Поступила оплата ${formatMoney(paidAmt)}`, who: 'Банк', tone: 'good' })
    return {
      id: `o-${n}`, number: `AM-${yy()}-${pad(n++)}`, userId, companyId: c.id, createdAt: created, status: 'review', lines: priced.lines,
      subtotal: priced.subtotal, discountPct: c.discount, discount, delivery, total, weight: priced.weight, payment, deferralDays: payment === 'deferral' ? days : undefined,
      invoice: o.status === 'review' || o.status === 'approval' ? undefined : invoice, payments, shippedAt, ttn: shippedAt ? String(4_810_000 + n * 37) : undefined, events, ...o,
    }
  }

  const soft = bySku('FP9-10') ?? byCat('gorshki-myagkie')
  const soft2 = byCat('gorshki-myagkie', 3)
  const ic35 = bySku('IC35B')
  const ic1 = bySku('IC1') ?? byCat('gorshki-litye', 1)
  const cas = byCat('kassety')
  const cas2 = byCat('kassety', 2)
  const soil = byCat('grunt', 2)
  const fert = byCat('udobreniya', 5)
  const cover = byCat('agrotkan', 3)

  const autolight = { code: 'autolight', title: 'Автолайт Экспресс', cost: 64, address: green.addresses[0].address }

  const orders: Order[] = [
    // Выполнен и оплачен
    mk(green, 54, [[soft, 4000], [cas, 300], [soil, 8]], { status: 'done', shippedDaysAgo: 51, paidShare: 1, paidDaysAgo: 24, delivery: autolight }),
    // Отгружен, оплачен частично, срок прошёл → просрочка
    mk(green, 40, [[ic35, 350], [cover, 4]], { status: 'shipped', shippedDaysAgo: 37, paidShare: 0.45, paidDaysAgo: 10, po: 'ЗК-118' }),
    // Отгружен, срок оплаты впереди
    mk(green, 13, [[ic1, 2000], [fert, 6]], { status: 'shipped', shippedDaysAgo: 11, delivery: { ...autolight, cost: 52, address: green.addresses[1].address }, po: 'ЗК-131' }),
    // Минск: отгружен и оплачен
    mk(sad, 25, [[ic35, 700], [cas2, 500]], { status: 'done', shippedDaysAgo: 22, paidShare: 1, paidDaysAgo: 9 }),
    // Минск: собирается в счёт лимита, доставка Европочтой
    mk(sad, 1, [[soft2, 3000], [soil, 20]], { status: 'assembling', delivery: { code: 'europost', title: 'Европочта', cost: 38, address: sad.addresses[0].address } }),
    // Предоплата: счёт выставлен, ждёт оплаты
    mk(berry, 1, [[cas, 600], [soil, 10]], { status: 'invoiced' }),
  ]
  orders.sort((a, b) => b.createdAt - a.createdAt)

  const requests: Req[] = [
    {
      id: 'r-1', number: `ЗАП-${yy()}-0038`, userId, kind: 'calculator', subject: 'Расчёт под площадку 500 м², горшки 1 л',
      contact: { name: 'Ольга Петрова', phone: user.phone, company: 'ООО «Зелёный питомник»' }, message: 'Хотим перейти на литые горшки, нужен расчёт на сезон.',
      items: ic1 ? [{ s: ic1.s, name: ic1.n, qty: 4166, unit: 'шт', note: 'шаг 30 см' }] : [], status: 'offer_sent', createdAt: now - 9 * DAY,
    },
  ]
  return { user, companies: [green, berry, sad], orders, requests }
}
