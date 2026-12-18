'use client'

import type { IndexItem } from '../catalog'
import { DAY, type Company, type DB, type Order, type OrderEvent, type OrderLine, type PayMethod, type Person, type Req, type User, type Buyer, phoneKey, remainingOf, samePhone } from '../model'
import { DEMO_LOADING, DEMO_USER_ID, emptyDB, sanitizeDB } from '../sanitize'
import { SITE } from '../site'
import { formatMoney, normalizeQty, roundMoney, unitPrice, withMarkup } from '../pricing'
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

/** Задержки имитации действий менеджера, мс */
export const SIM = { verify: 8_000, confirm: 12_000, ship: 25_000, request: 15_000, offer: 30_000, access: 15_000 }

/** Следующий шаг для заказа в рабочем статусе: проверка наличия → подтверждение, сборка → отгрузка */
const STALLED: Partial<Record<Order['status'], 'confirm' | 'ship'>> = { review: 'confirm', assembling: 'ship' }

const MANAGER = { name: 'Ирина Ковалёва', phone: '+375 29 286-80-60' }

// ---------- Учётные записи: вход по коду, без пароля ----------
/**
 * Вход и регистрация — одноразовым кодом в SMS на телефон. Пароля нет: нечего забыть и нечего украсть
 * из чужой утечки. Код — 6 цифр, живёт 10 минут, 5 попыток, повторная отправка не чаще раза в минуту.
 * В рабочей версии код создаёт и проверяет сервер (хранит только хеш), отправка — почтовый сервис и SMS-шлюз.
 * В демо код «приходит» уведомлением на экране.
 */
export const CODE = { len: 6, ttl: 10 * 60_000, resend: 60_000, tries: 5 }

export type Contact = { kind: 'email' | 'phone'; value: string }

/** E-mail или белорусский мобильный (+375 / 80 / 375, коды 25, 29, 33, 44) — в единую запись */
export function parseContact(raw: string): Contact | null {
  const v = raw.trim()
  if (v.includes('@')) {
    const e = v.toLowerCase()
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? { kind: 'email', value: e } : null
  }
  let d = v.replace(/\D/g, '')
  if (d.startsWith('80') && d.length === 11) d = '375' + d.slice(2)
  if (d.length === 9) d = '375' + d
  if (!/^375(25|29|33|44)\d{7}$/.test(d)) return null
  return { kind: 'phone', value: `+375 ${d.slice(3, 5)} ${d.slice(5, 8)}-${d.slice(8, 10)}-${d.slice(10)}` }
}
const findUser = (c: Contact) => db.get().users.find((u) => (c.kind === 'email' ? u.email === c.value : !!u.phone && phoneKey(u.phone) === phoneKey(c.value)))

/** Куда отправлен код: «o.pe•••@zelpitomnik.by», «+375 29 •••-•0-12» */
export const maskContact = (c: Contact) =>
  c.kind === 'email' ? c.value.replace(/^(.{2})[^@]*/, '$1•••') : c.value.replace(/(\d{3})-(\d)(\d)-(\d{2})$/, '•••-•$3-$4')

type Pending = { contact: Contact; code: string; sentAt: number; tries: number }
let pending: Pending | null = null

/** Отправить код. Возвращает код (в демо его показывает уведомление) или ошибку */
export function sendCode(c: Contact, now = Date.now()): { code: string; wait?: never } | { wait: number; code?: never } {
  if (pending && pending.contact.value === c.value && now - pending.sentAt < CODE.resend) return { wait: Math.ceil((CODE.resend - (now - pending.sentAt)) / 1000) }
  const code = String(Math.floor(Math.random() * 10 ** CODE.len)).padStart(CODE.len, '0')
  pending = { contact: c, code, sentAt: now, tries: 0 }
  return { code }
}

export type CodeResult = { ok: false; error: string } | { ok: true; known: true } | { ok: true; known: false; contact: Contact }

/** Проверить код. Знакомый номер — сразу вход; новый — аккаунт создаёт signUp, без анкеты */
export function checkCode(c: Contact, code: string, now = Date.now()): CodeResult {
  if (!pending || pending.contact.value !== c.value) return { ok: false, error: 'Запросите код ещё раз' }
  if (now - pending.sentAt > CODE.ttl) return { ok: false, error: 'Код устарел. Отправьте новый' }
  if (pending.tries >= CODE.tries) return { ok: false, error: 'Слишком много попыток. Отправьте новый код' }
  if (code.trim() !== pending.code) {
    pending.tries++
    const left = CODE.tries - pending.tries
    return { ok: false, error: left > 0 ? `Неверный код. Осталось попыток: ${left}` : 'Слишком много попыток. Отправьте новый код' }
  }
  pending = null
  if (c.kind === 'phone' && phoneKey(c.value) === phoneKey(DEMO_PHONE) && !findUser(c)) {
    loginDemo()
    return { ok: true, known: true }
  }
  const u = findUser(c)
  if (!u) return { ok: true, known: false, contact: c }
  db.set((s) => ({ ...s, session: u.id }))
  return { ok: true, known: true }
}

/**
 * Новый аккаунт сразу после подтверждённого номера — без анкеты. Имя и организацию (по УНП или названию)
 * спрашиваем при первом оформлении заказа; потом по тому же номеру входят в готовый кабинет
 */
export function signUp(contact: Contact) {
  const user: User = { id: uid(), email: '', pass: '', name: '', phone: contact.value, createdAt: Date.now() }
  db.set((s) => ({ ...s, users: [...s.users, user], session: user.id }))
}

/**
 * Выход. Сначала уходим на главную (go — переход), сессию стираем, когда главная уже открылась: иначе кабинет
 * успевает показать пустые заглушки. Флаг — чтобы кабинет не перекинул на страницу входа, пока идёт переход.
 */
export let loggingOut = false
export const logout = (go?: () => void) => {
  loggingOut = true
  let done = false
  const clear = () => {
    if (done) return
    done = true
    removeEventListener('pagehide', clear)
    db.set((s) => ({ ...s, session: null }))
    setTimeout(() => (loggingOut = false), 1500)
  }
  if (!go) return clear()
  // Ушли со страницы раньше, чем открылась главная (закрыли вкладку, ввели адрес) — всё равно выходим
  addEventListener('pagehide', clear)
  go()
  const start = Date.now()
  const wait = () => (done ? undefined : location.pathname === '/' || Date.now() - start > 3000 ? clear() : requestAnimationFrame(wait))
  requestAnimationFrame(wait)
}

export function updateUser(patch: Partial<Pick<User, 'name' | 'phone' | 'position' | 'email' | 'buyer' | 'activeBuyer'>>) {
  db.set((s) => ({ ...s, users: s.users.map((u) => (u.id === s.session ? { ...u, ...patch } : u)) }))
}

export function addUserAddress(address: string, point?: { lat: number; lon: number }) {
  const clean = address.trim()
  if (!clean) return null
  const s = db.get()
  const u = s.users.find((x) => x.id === s.session)
  if (!u) return null
  const current = u.addresses ?? []
  if (current.some((a) => a.address.trim().toLowerCase() === clean.toLowerCase())) return null
  if (current.length >= 10) return null
  const a = { id: uid(), label: `Адрес ${current.length + 1}`, address: clean, ...(point ? { lat: point.lat, lon: point.lon } : {}) }
  db.set({ ...s, users: s.users.map((x) => (x.id === u.id ? { ...x, addresses: [...current, a] } : x)) })
  return a
}

export function removeUserAddress(addressId: string) {
  db.set((s) => ({
    ...s,
    users: s.users.map((u) => (u.id === s.session ? { ...u, addresses: (u.addresses ?? []).filter((a) => a.id !== addressId) } : u)),
  }))
}

// ---------- Юрлица ----------
/** deliveries — адреса доставки, их можно указать сразу несколько (питомник, склад…) */
export type CompanyInput = Pick<Company, 'form' | 'name' | 'taxId' | 'address' | 'bankAccount' | 'bankName' | 'bic'> & { deliveries?: { label: string; address: string; point?: { lat: number; lon: number } }[] }

/** Организация с таким УНП уже есть на сайте: добавить её второй раз нельзя, только запросить доступ у владельца */
export const findCompanyByTaxId = (taxId: string) => db.get().companies.find((c) => c.taxId === taxId.trim())

export function addCompany(input: CompanyInput): Company {
  const now = Date.now()
  const s = db.get()
  const taxId = input.taxId.trim()
  const existing = s.companies.find((c) => c.taxId === taxId)
  if (existing) return existing
  const c: Company = {
    id: uid(),
    userId: s.session!,
    form: input.form,
    name: input.name.trim().replace(/^["«]|["»]$/g, ''),
    taxId,
    address: input.address.trim(),
    bankAccount: input.bankAccount?.trim() || undefined,
    bankName: input.bankName?.trim() || undefined,
    bic: input.bic?.trim() || undefined,
    addresses: (input.deliveries ?? []).filter((a) => a.address.trim()).map((a, i) => ({ id: uid(), label: a.label.trim() || (i ? `Адрес ${i + 1}` : 'Основной адрес'), address: a.address.trim(), ...(a.point ? { lat: a.point.lat, lon: a.point.lon } : {}) })),
    status: 'checking',
    discount: 0,
    manager: MANAGER,
    members: [],
    accessRequests: [],
    createdAt: now,
    next: { at: now + SIM.verify, step: 'verify' },
  }
  db.set({ ...s, companies: [...s.companies, c] })
  return c
}

// ---------- Участники организации ----------
const me = () => {
  const s = db.get()
  return s.users.find((u) => u.id === s.session)
}

/** Запросить доступ к уже добавленной организации. В демо владелец «одобряет» сам через ~15 с. */
export function requestAccess(companyId: string) {
  const u = me()
  if (!u) return
  const now = Date.now()
  db.set((s) => ({
    ...s,
    companies: s.companies.map((c) => (c.id === companyId && !c.accessRequests.some((r) => r.userId === u.id) ? { ...c, accessRequests: [...c.accessRequests, { userId: u.id, name: u.name || u.phone, phone: u.phone, at: now }] } : c)),
  }))
}

/** Владелец пригласил участника по номеру телефона: доступ появится сразу или после первого входа с этим номером */
/** Пригласить по номеру. Имя не спрашиваем — его укажет сам сотрудник в своём кабинете */
export function inviteMember(companyId: string, phone: string): string | null {
  const p = parseContact(phone)
  if (p?.kind !== 'phone') return 'Укажите мобильный номер сотрудника: +375 29 123-45-67'
  const s = db.get()
  const c = s.companies.find((x) => x.id === companyId)
  if (!c) return 'Организация не найдена'
  const owner = s.users.find((u) => u.id === c.userId)
  if (samePhone(owner?.phone, p.value) || c.members.some((m) => samePhone(m.phone, p.value))) return 'У этого человека уже есть доступ'
  const member = { phone: p.value, name: '', addedAt: Date.now() }
  updateCompany(companyId, { members: [...c.members, member], accessRequests: c.accessRequests.filter((r) => !samePhone(r.phone, p.value)) })
  return null
}

export function removeMember(companyId: string, phone: string) {
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === companyId ? { ...c, members: c.members.filter((m) => !samePhone(m.phone, phone)) } : c)) }))
}

export function approveAccess(companyId: string, userId: string) {
  const c = db.get().companies.find((x) => x.id === companyId)
  const r = c?.accessRequests.find((x) => x.userId === userId)
  if (!c || !r) return
  updateCompany(companyId, { members: [...c.members.filter((m) => !samePhone(m.phone, r.phone)), { phone: r.phone, name: r.name, addedAt: Date.now() }], accessRequests: c.accessRequests.filter((x) => x.userId !== userId) })
}

export function declineAccess(companyId: string, userId: string) {
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === companyId ? { ...c, accessRequests: c.accessRequests.filter((r) => r.userId !== userId) } : c)) }))
}

/** Передать организацию: новый владелец — участник; прежний остаётся участником */
export function transferOwnership(companyId: string, phone: string): string | null {
  const s = db.get()
  const c = s.companies.find((x) => x.id === companyId)
  if (!c) return 'Организация не найдена'
  let to = s.users.find((u) => samePhone(u.phone, phone))
  const from = s.users.find((u) => u.id === c.userId)
  const member = c.members.find((m) => samePhone(m.phone, phone))
  if (!to && member) {
    to = { id: uid(), email: '', pass: '', name: member.name || member.phone, phone: member.phone, createdAt: Date.now() }
    db.set((cur) => ({ ...cur, users: [...cur.users, to!] }))
  }
  if (!to) return 'Участник не найден'
  const members = [...c.members.filter((m) => !samePhone(m.phone, phone)), ...(from ? [{ phone: from.phone, name: from.name || from.phone, addedAt: Date.now() }] : [])]
  updateCompany(companyId, { userId: to.id, members })
  return null
}

/** Покинуть организацию: участник выходит сам; единственный владелец может уйти, если нет других участников */
export function leaveCompany(companyId: string): string | null {
  const s = db.get()
  const u = s.users.find((x) => x.id === s.session)
  const c = s.companies.find((x) => x.id === companyId)
  if (!u || !c) return 'Организация не найдена'
  if (c.userId === u.id) {
    if (c.members.length > 0) return 'Сначала передайте права владельца другому участнику'
    const hasOrders = s.orders.some((o) => o.companyId === companyId)
    db.set({
      ...s,
      companies: hasOrders
        ? s.companies.map((x) => (x.id === companyId ? { ...x, userId: '__archived__' } : x))
        : s.companies.filter((x) => x.id !== companyId),
      users: s.users.map((x) => (x.id === u.id && x.activeBuyer === companyId ? { ...x, activeBuyer: 'person' } : x)),
    })
    return null
  }
  db.set({
    ...s,
    companies: s.companies.map((x) => (x.id === companyId ? { ...x, members: x.members.filter((m) => !samePhone(m.phone, u.phone)) } : x)),
    users: s.users.map((x) => (x.id === u.id && x.activeBuyer === companyId ? { ...x, activeBuyer: 'person' } : x)),
  })
  return null
}

export function updateCompany(id: string, patch: Partial<Company>) {
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
}

export function removeCompany(id: string): string | null {
  const s = db.get()
  if (s.orders.some((o) => o.companyId === id)) return 'По организации есть заказы, поэтому удалить её нельзя. Её можно просто не выбирать при оформлении'
  db.set({ ...s, companies: s.companies.filter((c) => c.id !== id) })
  return null
}

export function addAddress(companyId: string, label: string, address: string, point?: { lat: number; lon: number }) {
  const a = { id: uid(), label: label.trim() || 'Адрес доставки', address: address.trim(), ...(point ? { lat: point.lat, lon: point.lon } : {}) }
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === companyId ? { ...c, addresses: [...c.addresses, a] } : c)) }))
  return a
}

export function removeAddress(companyId: string, addressId: string) {
  db.set((s) => ({ ...s, companies: s.companies.map((c) => (c.id === companyId ? { ...c, addresses: c.addresses.filter((a) => a.id !== addressId) } : c)) }))
}

// ---------- Заказы ----------
/** Позиция для заказа: цвет и наценка — у цветного варианта; check — строку проверит менеджер */
export type LineInput = { item: IndexItem; qty: number; color?: string; markup?: number; check?: boolean }

export type PlaceOrderInput = {
  /** Юрлицо; пусто — заказ частного лица */
  companyId: string
  person?: Person
  payMethod: PayMethod
  lines: LineInput[]
  delivery: Order['delivery']
  po?: string
  comment?: string
  wantedDate?: string
}

/**
 * Наименование для печати в счёте. В рабочей версии — из 1С (по сертификату), сайт хранит связь
 * «товар сайта → позиция 1С». В демо — название товара без цвета: цветные варианты одной модели
 * в счёте одна и та же позиция.
 */
export const printName = (item: IndexItem) => item.n

export function priceLines(lines: LineInput[]) {
  const out: OrderLine[] = []
  let subtotal = 0
  let weight = 0
  for (const { item, qty: asked, color, markup, check } of lines) {
    // Последняя защита: в заказ уходит только количество, кратное партии
    const qty = normalizeQty(asked, item.m, item.st)
    const price = unitPrice(color ? withMarkup(item.p, markup ?? 0) : item.p, qty, item.st)
    const total = roundMoney(price * qty)
    subtotal += total
    weight += item.w * qty
    out.push({ s: item.s, name: item.n, sku: item.k, qty, unit: item.u, price, total, print: printName(item), ...(color ? { color } : {}), ...(check ? { check: true } : {}) })
  }
  return { lines: out, subtotal: roundMoney(subtotal), weight: Math.round(weight) }
}

const newInvoiceNumber = (seq: number) => `СЧ-${yy()}-${pad(seq)}`

/** Заказ частного лица: без юрлица, оплата через ЕРИП, при самовывозе или наложенным платежом */
function placePersonOrder(input: PlaceOrderInput): Order {
  const now = Date.now()
  const s = db.get()
  const priced = priceLines(input.lines)
  const total = priced.subtotal
  const check = priced.lines.some((l) => l.check)
  const events: OrderEvent[] = [{ at: now, text: 'Заказ оформлен на сайте', who: 'Вы' }]
  // ЕРИП и всё в наличии: счёт в ЕРИП формируется сразу, без менеджера
  const autoInvoice = input.payMethod === 'erip' && !check
  let invoiceSeq = s.seq.invoice
  if (autoInvoice) events.push({ at: now + 1, text: 'Счёт в ЕРИП сформирован автоматически', who: 'Сайт', tone: 'info' })
  const o: Order = {
    id: uid(),
    number: `AM-${yy()}-${pad(s.seq.order)}`,
    userId: s.session!,
    companyId: '',
    person: input.person,
    payMethod: input.payMethod,
    createdAt: now,
    status: autoInvoice ? 'invoiced' : 'review',
    lines: priced.lines,
    subtotal: priced.subtotal,
    discountPct: 0,
    discount: 0,
    delivery: input.delivery,
    total,
    weight: priced.weight,
    payment: 'prepay',
    comment: input.comment?.trim() || undefined,
    wantedDate: input.wantedDate || undefined,
    invoice: autoInvoice ? { number: newInvoiceNumber(invoiceSeq++), issuedAt: now, dueAt: now + 3 * DAY, amount: total } : undefined,
    payments: [],
    events,
    next: autoInvoice ? undefined : { at: now + SIM.confirm, step: 'confirm' },
  }
  db.set({ ...s, orders: [o, ...s.orders], seq: { ...s.seq, order: s.seq.order + 1, invoice: invoiceSeq } })
  return o
}

export function placeOrder(input: PlaceOrderInput): Order {
  if (!input.companyId) return placePersonOrder(input)
  const now = Date.now()
  const s = db.get()
  const c = s.companies.find((x) => x.id === input.companyId)!
  const priced = priceLines(input.lines)
  const discount = roundMoney((priced.subtotal * c.discount) / 100)
  // Доставка в счёт не входит: за наш счёт или оплачивается перевозчику при получении
  const total = roundMoney(priced.subtotal - discount)
  /**
   * Организации платят по счёту. Счёт без менеджера: реквизиты проверены и всё в наличии — формируется сразу.
   * Под заказ, цветные меньше паллеты или реквизиты на проверке — сначала смотрит менеджер.
   */
  const autoInvoice = c.status === 'active' && !priced.lines.some((l) => l.check)
  let invoiceSeq = s.seq.invoice
  const events: OrderEvent[] = [{ at: now, text: autoInvoice ? 'Заказ оформлен на сайте' : 'Заказ оформлен на сайте и передан менеджеру', who: 'Вы' }]
  if (autoInvoice) events.push({ at: now + 1, text: 'Всё в наличии: счёт на оплату сформирован автоматически', who: 'Сайт', tone: 'info' })
  else if (priced.lines.some((l) => l.check)) events.push({ at: now + 1, text: 'Есть позиции под заказ или цветные меньше паллеты: менеджер проверит наличие и выставит счёт', tone: 'info' })
  const o: Order = {
    id: uid(),
    number: `AM-${yy()}-${pad(s.seq.order)}`,
    userId: s.session!,
    companyId: c.id,
    payMethod: 'invoice',
    createdAt: now,
    status: autoInvoice ? 'invoiced' : 'review',
    lines: priced.lines,
    subtotal: priced.subtotal,
    discountPct: c.discount,
    discount,
    delivery: input.delivery,
    total,
    weight: priced.weight,
    payment: 'prepay',
    po: input.po?.trim() || undefined,
    comment: input.comment?.trim() || undefined,
    wantedDate: input.wantedDate || undefined,
    invoice: autoInvoice ? { number: newInvoiceNumber(invoiceSeq++), issuedAt: now, dueAt: now + 3 * DAY, amount: total } : undefined,
    payments: [],
    events,
    next: autoInvoice ? undefined : { at: now + SIM.confirm, step: 'confirm' },
  }
  db.set({ ...s, orders: [o, ...s.orders], seq: { ...s.seq, order: s.seq.order + 1, invoice: invoiceSeq } })
  return o
}

export function cancelOrder(id: string) {
  const now = Date.now()
  mutateOrder(id, (o) => ({ ...o, status: 'cancelled', next: undefined, events: [...o.events, { at: now, text: 'Заказ отменён', who: 'Вы' }] }))
}

/** Демо: сформировать счёт по заказу досрочно (например, если заказ ещё на проверке). */
export function ensureOrderInvoice(id: string): Order | undefined {
  const now = Date.now()
  let result: Order | undefined
  db.set((s) => {
    const cur = s.orders.find((o) => o.id === id)
    if (!cur) return s
    if (cur.invoice) {
      result = cur
      return s
    }
    let invoiceSeq = s.seq.invoice
    const invoice = { number: newInvoiceNumber(invoiceSeq++), issuedAt: now, dueAt: now + 3 * DAY, amount: cur.total }
    const nextStatus = cur.status === 'review' ? ('invoiced' as const) : cur.status
    const nextStep = cur.next?.step === 'confirm' ? undefined : cur.next
    const updated: Order = {
      ...cur,
      status: nextStatus,
      invoice,
      next: nextStep,
      events: [...cur.events, { at: now, text: `Счёт ${invoice.number} сформирован`, who: 'Сайт', tone: 'info' as const }],
    }
    result = updated
    return {
      ...s,
      orders: s.orders.map((o) => (o.id === id ? updated : o)),
      seq: { ...s.seq, invoice: invoiceSeq },
    }
  })
  return result
}

/** Демо: имитация поступления оплаты от банка (в жизни её проводит бухгалтерия в ERP). */
export function simulatePayment(id: string) {
  const now = Date.now()
  db.set((s) => {
    let invoiceSeq = s.seq.invoice
    const orders = s.orders.map((o) => {
      if (o.id !== id) return o
      const amount = remainingOf(o)
      if (amount <= 0) return o
      const invoice = o.invoice ?? { number: newInvoiceNumber(invoiceSeq++), issuedAt: now, dueAt: now + 3 * DAY, amount: o.total }
      const payments = [...o.payments, { at: now, amount, doc: `п/п № ${Math.floor(100 + Math.random() * 900)}` }]
      const events = [...o.events, { at: now, text: `Поступила оплата ${formatMoney(amount)}`, who: 'Банк', tone: 'good' as const }]
      if (o.status === 'review' || o.status === 'invoiced') {
        return {
          ...o,
          invoice,
          payments,
          status: 'assembling' as const,
          events: [...events, { at: now + 1, text: 'Заказ передан на склад для сборки', who: 'Склад Гродно' }],
          next: { at: now + SIM.ship, step: 'ship' as const },
        }
      }
      if (o.status === 'shipped') return { ...o, invoice, payments, status: 'done' as const, events: [...events, { at: now + 1, text: 'Заказ закрыт', tone: 'good' as const }] }
      return { ...o, invoice, payments, events }
    })
    return { ...s, orders, seq: { ...s.seq, invoice: invoiceSeq } }
  })
}

function mutateOrder(id: string, fn: (o: Order) => Order) {
  db.set((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? fn(o) : o)) }))
}

// ---------- Заявки ----------
export function addRequest(r: Omit<Req, 'id' | 'number' | 'status' | 'createdAt' | 'userId'>): Req {
  const now = Date.now()
  const s = db.get()
  const files = r.files?.length ? ` · файлов: ${r.files.length}` : ''
  const req: Req = { ...r, id: uid(), number: `ЗАП-${yy()}-${pad(s.seq.request)}`, userId: s.session ?? undefined, status: 'new', createdAt: now, events: [{ at: now, text: `Заявка отправлена${files}`, who: 'Вы' }], next: { at: now + SIM.request } }
  db.set({ ...s, requests: [req, ...s.requests], seq: { ...s.seq, request: s.seq.request + 1 } })
  return req
}

// ---------- Имитация менеджера ----------
/** Применяет запланированные действия, время которых наступило. Возвращает, есть ли ещё ожидающие. */
export function tick(now = Date.now()): boolean {
  const s = db.get()
  let changed = false
  let pending = false

  const companies = s.companies.map((c) => {
    // Демо: запрос доступа к чужой организации владелец «одобряет» через ~15 с
    if (c.accessRequests.length && c.userId !== s.session) {
      const due = c.accessRequests.filter((r) => r.at + SIM.access <= now)
      if (c.accessRequests.length > due.length) pending = true
      if (due.length) {
        changed = true
        c = { ...c, members: [...c.members, ...due.map((r) => ({ phone: r.phone, name: r.name, addedAt: now }))], accessRequests: c.accessRequests.filter((r) => r.at + SIM.access > now) }
      }
    }
    if (!c.next) return c
    if (c.next.at > now) {
      pending = true
      return c
    }
    changed = true
    if (c.next.step === 'verify') return { ...c, status: 'active' as const, next: undefined }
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

    if (o.next.step === 'confirm') {
      changed = true
      // Частное лицо платит при получении (картой, наличными или наложенным платежом): после подтверждения сразу собираем
      if (o.payMethod === 'card' || o.payMethod === 'cod') {
        return { ...o, status: 'assembling' as const, events: [...o.events, ev('Заказ подтверждён и передан на склад, оплата при получении', 'good')], next: { at: at + SIM.ship, step: 'ship' as const } }
      }
      if (o.payMethod === 'erip') {
        return { ...o, status: 'invoiced' as const, invoice: newInvoice(at + 3 * DAY), events: [...o.events, ev('Наличие подтверждено, счёт в ЕРИП выставлен', 'info')], next: undefined }
      }
      if (o.payment === 'prepay') {
        return { ...o, status: 'invoiced' as const, invoice: newInvoice(at + 3 * DAY), events: [...o.events, ev('Наличие подтверждено, выставлен счёт на оплату', 'info')], next: undefined }
      }
      return { ...o, status: 'assembling' as const, invoice: newInvoice(), events: [...o.events, ev(`Заказ подтверждён: отгрузка с отсрочкой ${o.deferralDays} дней`, 'good')], next: { at: at + SIM.ship, step: 'ship' as const } }
    }
    if (o.next.step === 'ship') {
      changed = true
      const due = o.payment === 'deferral' ? at + (o.deferralDays ?? 30) * DAY : o.invoice?.dueAt
      const atReceipt = o.payMethod === 'card' || o.payMethod === 'cod'
      const paidUp = atReceipt || remainingOf(o) <= 0
      const text = o.delivery.pickup ? 'Заказ собран и ждёт на складе' : `Отгружен: ${o.delivery.title}`
      const payments = atReceipt ? [...o.payments, { at, amount: remainingOf(o), doc: o.payMethod === 'cod' ? 'наложенный платёж' : 'оплата на складе' }] : o.payments
      return {
        ...o,
        payments,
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
/** Номер демо-пользователя: вход по нему открывает демо-кабинет */
export const DEMO_PHONE = '+375 29 000-00-00'
const DEMO_ID = DEMO_USER_ID
/** Старые сохранения в браузере хранят демо-пользователя под прежней почтой — узнаём его и по id */
/** Демо-пользователь и его «коллеги» (участники и владельцы организаций демо-кабинета) */
const isDemoUser = (u: User) => u.id === DEMO_ID || u.email === DEMO_EMAIL || u.id.startsWith('demo-')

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
  const demoIds = new Set(seeded.users.map((u) => u.id))
  const demoCompanies = new Set(seeded.companies.map((c) => c.id))
  db.set({
    ...s,
    users: [...others, ...seeded.users],
    session: seeded.user.id,
    companies: [...s.companies.filter((c) => !demoIds.has(c.userId) && !demoCompanies.has(c.id) && !seeded.companies.some((x) => x.taxId === c.taxId)), ...seeded.companies],
    orders: [...seeded.orders, ...s.orders.filter((o) => !demoIds.has(o.userId) && !demoCompanies.has(o.companyId))],
    requests: [...seeded.requests, ...s.requests],
  })
}

/** Сбросить демо-кабинет к исходному состоянию. */
export function resetDemo() {
  const s = db.get()
  const demo = new Set(s.users.filter(isDemoUser).map((u) => u.id))
  const companies = s.companies.filter((c) => !demo.has(c.userId))
  const kept = new Set(companies.map((c) => c.id))
  db.set({
    ...s,
    users: s.users.filter((u) => !isDemoUser(u)),
    companies,
    orders: s.orders.filter((o) => !demo.has(o.userId) && (!o.companyId || kept.has(o.companyId))),
    requests: s.requests.filter((r) => !r.userId || !demo.has(r.userId)),
    session: DEMO_LOADING,
  })
  pendingDemo = true
}

function buildDemo(idx: Map<string, IndexItem>, now: number) {
  const userId = DEMO_ID
  const user: User = {
    id: userId,
    email: DEMO_EMAIL,
    pass: '',
    name: 'Ольга Петрова',
    phone: DEMO_PHONE,
    position: 'Закупщик',
    buyer: 'business',
    addresses: [
      { id: 'ua1', label: 'Дом', address: 'г. Минск, ул. Ленина, д. 22', lat: 53.8965, lon: 27.5608 },
      { id: 'ua2', label: 'Дача', address: 'г. Гродно, ул. Советская, д. 14', lat: 53.6834, lon: 23.8295 },
    ],
    createdAt: now - 400 * DAY,
    demo: true,
  }
  // Коллеги из организаций демо-кабинета: агроном оформляет заказы «Зелёного питомника», у «Сад-Профи» свой владелец
  const lock = ''
  const igor: User = { id: 'demo-igor', email: 'i.melnik@zelpitomnik.by', pass: lock, name: 'Игорь Мельник', phone: '+375 29 111-22-33', position: 'Агроном', createdAt: now - 300 * DAY, demo: true }
  const andrey: User = { id: 'demo-andrey', email: 'a.kovalchuk@sadprofi.by', pass: lock, name: 'Андрей Ковальчук', phone: '+375 29 444-55-66', position: 'Директор', createdAt: now - 250 * DAY, demo: true }
  const sergey: User = { id: 'demo-sergey', email: 's.lis@zelpitomnik.by', pass: lock, name: 'Сергей Лис', phone: '+375 29 777-88-99', position: 'Снабженец', createdAt: now - 2 * DAY, demo: true }
  const items = [...idx.values()]
  const nk = (k: string | null) => (k ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const bySku = (sku: string) => items.find((i) => nk(i.k) === nk(sku))
  const byCat = (cat: string, n = 0) => items.filter((i) => i.c === cat)[n]

  const green: Company = {
    id: 'c-green', userId, form: 'ООО', name: 'Зелёный питомник', taxId: '590123456', address: '230005, г. Гродно, ул. Советская, 1',
    bankAccount: 'BY20 BAPB 3012 0000 0000 0000 0000', bankName: 'ОАО «Белагропромбанк»', bic: 'BAPBBY2X',
    addresses: [
      { id: 'a1', label: 'Питомник', address: 'Гродненский р-н, д. Коптёвка, ул. Садовая, 12', lat: 53.6061, lon: 23.8742 },
      { id: 'a2', label: 'Склад в городе', address: 'г. Гродно, ул. Индустриальная, 8', lat: 53.6562, lon: 23.8559 },
    ],
    status: 'active', discount: 5, contract: '47/2025 от 14.01.2025', manager: MANAGER, createdAt: now - 400 * DAY,
    members: [
      { phone: igor.phone, name: igor.name, addedAt: now - 300 * DAY },
      // Приглашён по номеру, ещё не заходил на сайт
      { phone: '+375 29 555-12-34', name: '', addedAt: now - 3 * DAY },
    ],
    accessRequests: [{ userId: sergey.id, name: sergey.name, phone: sergey.phone, at: now - DAY }],
  }
  const berry: Company = {
    id: 'c-berry', userId, form: 'КФХ', name: 'Ягодная долина', taxId: '591234567', address: 'Лидский р-н, аг. Ягодное, 3',
    addresses: [{ id: 'a3', label: 'Хозяйство', address: 'Лидский р-н, аг. Ягодное, 3', lat: 53.8881, lon: 25.2997 }],
    status: 'active', discount: 0, manager: MANAGER, createdAt: now - 60 * DAY, members: [], accessRequests: [],
  }
  const sad: Company = {
    id: 'c-sadprofi', userId: andrey.id, form: 'ЧУП', name: 'Сад-Профи', taxId: '192345678', address: '220089, г. Минск, ул. Железнодорожная, 33',
    bankAccount: 'BY86 ALFA 3012 0000 0000 0000 0000', bankName: 'ЗАО «Альфа-Банк»', bic: 'ALFABY2X',
    addresses: [{ id: 'a4', label: 'Садовый центр', address: 'Минский р-н, д. Боровляны, ул. Лесная, 5', lat: 53.9978, lon: 27.6744 }],
    status: 'active', discount: 3, contract: '112/2026 от 03.03.2026', manager: MANAGER, createdAt: now - 200 * DAY,
    members: [{ phone: user.phone, name: user.name, addedAt: now - 200 * DAY }], accessRequests: [],
  }

  let n = 141
  let inv = 141
  const mk = (
    c: Company,
    daysAgo: number,
    raw: [IndexItem | undefined, number][],
    // deferral — дни отсрочки, которую менеджер вручную согласовал по этому заказу
    o: Partial<Order> & { shippedDaysAgo?: number; paidShare?: number; paidDaysAgo?: number; by?: User; deferral?: number },
  ): Order => {
    const { by: _by, shippedDaysAgo: _s, paidShare: _p, paidDaysAgo: _d, deferral: _f, ...rest } = o
    void _by, void _s, void _p, void _d, void _f
    const created = now - daysAgo * DAY
    const priced = priceLines(raw.filter((x) => x[0]).map(([item, qty]) => ({ item: item!, qty })))
    const discount = roundMoney((priced.subtotal * c.discount) / 100)
    const delivery = o.delivery ?? { code: 'pickup', title: SITE.delivery[0].title, cost: 0, pickup: true }
    const total = roundMoney(priced.subtotal - discount)
    const by = o.by ?? user
    const payment = o.deferral ? 'deferral' : 'prepay'
    const days = o.deferral ?? 3
    const shippedAt = o.shippedDaysAgo != null ? now - o.shippedDaysAgo * DAY : undefined
    const invoice = { number: `СЧ-${yy()}-${pad(inv++)}`, issuedAt: created + DAY / 4, amount: total, dueAt: payment === 'deferral' ? (shippedAt ? shippedAt + days * DAY : undefined) : created + 3 * DAY }
    const paidAmt = o.paidShare ? roundMoney(total * o.paidShare) : 0
    const payments = paidAmt ? [{ at: now - (o.paidDaysAgo ?? 0) * DAY, amount: paidAmt, doc: `п/п № ${300 + n}` }] : []
    const events: OrderEvent[] = [
      { at: created, text: 'Заказ оформлен на сайте и передан менеджеру', who: by.name },
      ...(payment === 'deferral'
        ? [{ at: created + DAY / 5, text: `Согласована отсрочка оплаты: ${days} дней после отгрузки`, who: c.manager.name, tone: 'info' as const }]
        : []),
      { at: created + DAY / 4, text: payment === 'deferral' ? 'Заказ подтверждён, счёт выставлен' : 'Наличие подтверждено, выставлен счёт на оплату', who: c.manager.name, tone: 'info' },
    ]
    if (payment === 'prepay' && paidAmt) events.push({ at: payments[0].at, text: `Поступила оплата ${formatMoney(paidAmt)}`, who: 'Банк', tone: 'good' })
    if (shippedAt) events.push({ at: shippedAt, text: delivery.pickup ? 'Заказ собран и выдан со склада' : `Отгружен перевозчиком «${delivery.title}»`, who: 'Склад', tone: 'good' })
    if (payment === 'deferral' && paidAmt) events.push({ at: payments[0].at, text: `Поступила оплата ${formatMoney(paidAmt)}`, who: 'Банк', tone: 'good' })
    return {
      id: `o-${n}`, number: `AM-${yy()}-${pad(n++)}`, userId: by.id, companyId: c.id, payMethod: 'invoice', createdAt: created, status: 'review', lines: priced.lines,
      subtotal: priced.subtotal, discountPct: c.discount, discount, delivery, total, weight: priced.weight, payment, deferralDays: payment === 'deferral' ? days : undefined,
      invoice: o.status === 'review' ? undefined : invoice, payments, shippedAt, ttn: shippedAt ? String(4_810_000 + n * 37) : undefined, events, ...rest,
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

  const autolight = { code: 'autolight', title: 'Автолайт Экспресс', cost: 64, address: green.addresses[0].address, payer: 'client' as const, days: '1–2 дня' }

  const orders: Order[] = [
    // Выполнен и оплачен
    mk(green, 54, [[soft, 4000], [cas, 300], [soil, 8]], { status: 'done', shippedDaysAgo: 51, paidShare: 1, paidDaysAgo: 24, delivery: autolight }),
    // Единственный заказ с отсрочкой: её вручную согласовал менеджер. Оплачен частично, срок прошёл → просрочка
    mk(green, 40, [[ic35, 350], [cover, 4]], { status: 'shipped', shippedDaysAgo: 37, paidShare: 0.45, paidDaysAgo: 10, po: 'ЗК-118', deferral: 30 }),
    // Оплачен по счёту и доставлен по маршруту
    mk(green, 13, [[ic1, 2000], [fert, 6]], { status: 'done', shippedDaysAgo: 9, paidShare: 1, paidDaysAgo: 11, delivery: { code: 'route', title: 'Доставка Amina по маршруту', cost: 0, address: green.addresses[1].address, payer: 'us', days: '2–7 дней' }, po: 'ЗК-131', by: igor }),
    // Минск: отгружен и оплачен
    mk(sad, 25, [[ic35, 700], [cas2, 500]], { status: 'done', shippedDaysAgo: 22, paidShare: 1, paidDaysAgo: 9 }),
    // Минск: оплачен, собирается, доставка по маршруту
    mk(sad, 1, [[soft2, 3000], [soil, 20]], { status: 'assembling', paidShare: 1, paidDaysAgo: 0.5, delivery: { code: 'route', title: 'Доставка по маршруту', cost: 0, address: sad.addresses[0].address, payer: 'us', days: '2–7 дней' }, by: andrey }),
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
  return { user, users: [user, igor, andrey, sergey], companies: [green, berry, sad], orders, requests }
}
