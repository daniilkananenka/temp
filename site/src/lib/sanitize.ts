/**
 * Проверка данных кабинета, прочитанных из localStorage.
 *
 * Сохранение в браузере живёт дольше версии сайта и может быть любым: старая схема, юрлица России
 * и Казахстана из времён, когда сайт обслуживал три страны, недописанные или испорченные руками объекты.
 * Здесь всё, что не проходит проверку, отбрасывается целиком, а не чинится по месту:
 * лучше потерять запись, чем уронить страницу или посчитать долг по чужой валюте.
 *
 * Правила:
 * - юрлицо: только Беларусь (УНП из 9 цифр); если у записи есть страна и она не «by» — запись удаляется;
 * - заказ: только по оставшимся юрлицам и только в BYN (поле region, если есть, должно быть «by»);
 * - заявка: только «by», если страна указана;
 * - поля стран (country, region, kpp) из сохранённых записей вычищаются;
 * - демо-кабинет из старой схемы (v2, с юрлицом из России) удаляется и при входе собирается заново;
 * - из демо-кабинета убирается снятый с демо заказ «запрошена дополнительная скидка» (он ничего не показывал).
 */
import type { Address, Company, DB, Order, OrderEvent, OrderLine, Req, ReqEvent, ReqFile, RequestItem, User } from './model'
import { SITE } from './site'

export const DB_VERSION = 3
export const DEMO_USER_ID = 'demo-user'
export const DEMO_LOADING = '__demo_loading__'

export const emptyDB = (): DB => ({ v: DB_VERSION, users: [], session: null, companies: [], orders: [], requests: [], seq: { order: 220, invoice: 220, request: 40 } })

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): v is string => typeof v === 'string'
const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const optStr = (v: unknown) => (str(v) ? v : undefined)
const optNum = (v: unknown) => (num(v) ? v : undefined)
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === 'string' && (list as readonly string[]).includes(v)
/** Разумные границы для денег и количеств: отсекают Infinity, 1e300 и отрицательные суммы */
const money = (v: unknown): v is number => num(v) && v >= 0 && v < 1e10
const list = <T>(v: unknown, parse: (x: unknown) => T | null): T[] => (Array.isArray(v) ? v.map(parse).filter((x): x is T => x !== null) : [])

/** Запись из другой страны: явная страна, отличная от Беларуси */
const foreign = (o: Obj, field: 'country' | 'region') => field in o && o[field] !== 'by'

const TAX_ID = new RegExp(`^\\d{${SITE.taxIdLengths.join(',')}}$`)

function parseUser(v: unknown): User | null {
  if (!isObj(v)) return null
  // Вход по коду: нужен e-mail или телефон, пароля может не быть
  if (!nonEmpty(v.id) || !str(v.email) || !str(v.name) || !str(v.phone) || !num(v.createdAt)) return null
  if (!v.email.trim() && !v.phone.trim()) return null
  const buyer = v.buyer === 'person' || v.buyer === 'business' ? v.buyer : undefined
  const activeBuyer = str(v.activeBuyer) && v.activeBuyer.length <= 40 ? v.activeBuyer : undefined
  const addresses = Array.isArray(v.addresses) ? list(v.addresses, parseAddress) : undefined
  return { id: v.id, email: v.email, pass: str(v.pass) ? v.pass : '', name: v.name, phone: v.phone, position: optStr(v.position), buyer, activeBuyer, ...(addresses?.length ? { addresses } : {}), createdAt: v.createdAt, demo: v.demo === true ? true : undefined }
}

function parseAddress(v: unknown): Address | null {
  if (!isObj(v) || !nonEmpty(v.id) || !str(v.label) || !nonEmpty(v.address)) return null
  const geo = num(v.lat) && num(v.lon) && Math.abs(v.lat) <= 90 && Math.abs(v.lon) <= 180 ? { lat: v.lat, lon: v.lon } : {}
  return { id: v.id, label: v.label, address: v.address, ...geo }
}

/** phoneOf — номер пользователя по e-mail или id: старые сохранения хранили участников по почте */
function parseCompany(v: unknown, phoneOf: (by: { email?: string; userId?: string }) => string | undefined = () => undefined): Company | null {
  if (!isObj(v) || foreign(v, 'country')) return null
  if (!nonEmpty(v.id) || !nonEmpty(v.userId) || !nonEmpty(v.form) || !nonEmpty(v.name) || !str(v.taxId) || !TAX_ID.test(v.taxId) || !str(v.address) || !num(v.createdAt)) return null
  if (!oneOf(v.status, ['checking', 'active'] as const)) return null
  const discount = num(v.discount) && v.discount >= 0 && v.discount < 100 ? v.discount : 0
  const m = isObj(v.manager) && str(v.manager.name) && str(v.manager.phone) ? { name: v.manager.name, phone: v.manager.phone } : { name: 'Менеджер Amina', phone: SITE.phones[0].display }
  const n = v.next
  const next = isObj(n) && num(n.at) && n.step === 'verify' ? { at: n.at, step: 'verify' as const } : undefined
  // Участники — по номеру телефона. В сохранениях до 18.11 — по e-mail: берём номер аккаунта с этой почтой, без аккаунта участник отпадает
  const members = list(v.members, (m) => {
    if (!isObj(m) || !str(m.name) || !num(m.addedAt)) return null
    const phone = nonEmpty(m.phone) ? m.phone : nonEmpty(m.email) ? phoneOf({ email: m.email.toLowerCase() }) : undefined
    return phone ? { phone, name: m.name, addedAt: m.addedAt } : null
  })
  const accessRequests = list(v.accessRequests, (r) => {
    if (!isObj(r) || !nonEmpty(r.userId) || !str(r.name) || !num(r.at)) return null
    const phone = nonEmpty(r.phone) ? r.phone : phoneOf({ userId: r.userId })
    return phone ? { userId: r.userId, name: r.name, phone, at: r.at } : null
  })
  return {
    id: v.id,
    userId: v.userId,
    form: v.form,
    name: v.name,
    taxId: v.taxId,
    address: v.address,
    bankAccount: optStr(v.bankAccount),
    bankName: optStr(v.bankName),
    bic: optStr(v.bic),
    addresses: list(v.addresses, parseAddress),
    status: v.status,
    discount,
    contract: optStr(v.contract),
    manager: m,
    members,
    accessRequests,
    createdAt: v.createdAt,
    next,
  }
}

function parseLine(v: unknown): OrderLine | null {
  if (!isObj(v) || !nonEmpty(v.s) || !str(v.name) || !(v.sku === null || str(v.sku)) || !num(v.qty) || v.qty <= 0 || !str(v.unit) || !money(v.price) || !money(v.total)) return null
  return { s: v.s, name: v.name, sku: v.sku, qty: v.qty, unit: v.unit, price: v.price, total: v.total, color: optStr(v.color), print: optStr(v.print), check: v.check === true ? true : undefined }
}

function parseEvent(v: unknown): OrderEvent | null {
  if (!isObj(v) || !num(v.at) || !str(v.text)) return null
  return { at: v.at, text: v.text, who: optStr(v.who), tone: oneOf(v.tone, ['good', 'warn', 'info'] as const) ? v.tone : undefined }
}

// approval — от старой версии с согласованием отсрочки: такой заказ возвращается в обычную проверку менеджером
const ORDER_STATUSES = ['review', 'approval', 'invoiced', 'assembling', 'shipped', 'done', 'cancelled'] as const

function parseOrder(v: unknown, companyIds: Set<string>): Order | null {
  if (!isObj(v) || foreign(v, 'region')) return null
  // Заказ частного лица — без юрлица, но с именем и телефоном покупателя
  const p = v.person
  const person = isObj(p) && nonEmpty(p.name) && str(p.phone) ? { name: p.name, phone: p.phone } : undefined
  if (!nonEmpty(v.id) || !nonEmpty(v.number) || !nonEmpty(v.userId) || !str(v.companyId) || !num(v.createdAt)) return null
  if (v.companyId ? !companyIds.has(v.companyId) : !person) return null
  if (!oneOf(v.status, ORDER_STATUSES) || !oneOf(v.payment, ['prepay', 'deferral'] as const)) return null
  if (!money(v.subtotal) || !num(v.discountPct) || !money(v.discount) || !money(v.total) || !num(v.weight)) return null
  const lines = list(v.lines, parseLine)
  if (!lines.length || !Array.isArray(v.lines) || lines.length !== v.lines.length) return null
  const d = v.delivery
  if (!isObj(d) || !str(d.code) || !str(d.title) || !money(d.cost)) return null
  const inv = v.invoice
  let invoice: Order['invoice']
  if (inv !== undefined && inv !== null) {
    if (!isObj(inv) || !nonEmpty(inv.number) || !num(inv.issuedAt) || !money(inv.amount)) return null
    invoice = { number: inv.number, issuedAt: inv.issuedAt, dueAt: optNum(inv.dueAt), amount: inv.amount }
  }
  const payments = list(v.payments, (p) => (isObj(p) && num(p.at) && money(p.amount) && str(p.doc) ? { at: p.at, amount: p.amount, doc: p.doc } : null))
  const n = v.next
  const wasApproval = v.status === 'approval'
  const next = wasApproval ? { at: Date.now(), step: 'confirm' as const } : isObj(n) && num(n.at) && oneOf(n.step, ['confirm', 'ship'] as const) ? { at: n.at, step: n.step } : undefined
  return {
    id: v.id,
    number: v.number,
    userId: v.userId,
    companyId: v.companyId,
    person: v.companyId ? undefined : person,
    payMethod: oneOf(v.payMethod, ['invoice', 'erip', 'card', 'cod'] as const) ? v.payMethod : undefined,
    createdAt: v.createdAt,
    status: v.status === 'approval' ? 'review' : v.status,
    lines,
    subtotal: v.subtotal,
    discountPct: v.discountPct,
    discount: v.discount,
    delivery: { code: d.code, title: d.title, cost: d.cost, address: optStr(d.address), pickup: d.pickup === true ? true : undefined, payer: oneOf(d.payer, ['us', 'client'] as const) ? d.payer : undefined, days: optStr(d.days) },
    total: v.total,
    weight: v.weight,
    payment: v.payment,
    deferralDays: optNum(v.deferralDays),
    po: optStr(v.po),
    comment: optStr(v.comment),
    wantedDate: optStr(v.wantedDate),
    invoice,
    payments,
    shippedAt: optNum(v.shippedAt),
    ttn: optStr(v.ttn),
    events: list(v.events, parseEvent),
    next,
  }
}

function parseRequestItem(v: unknown): RequestItem | null {
  if (!isObj(v) || !nonEmpty(v.s) || !str(v.name) || !num(v.qty) || v.qty <= 0 || !str(v.unit)) return null
  return { s: v.s, name: v.name, qty: v.qty, unit: v.unit, note: optStr(v.note) }
}

function parseReqFile(v: unknown): ReqFile | null {
  if (!isObj(v) || !nonEmpty(v.id) || !str(v.name) || !num(v.size) || v.size < 0 || !str(v.type)) return null
  return { id: v.id, name: v.name, size: v.size, type: v.type }
}

function parseReqEvent(v: unknown): ReqEvent | null {
  if (!isObj(v) || !num(v.at) || !str(v.text)) return null
  return { at: v.at, text: v.text, who: optStr(v.who) }
}

function parseRequest(v: unknown): Req | null {
  if (!isObj(v) || foreign(v, 'region')) return null
  if (!nonEmpty(v.id) || !nonEmpty(v.number) || !str(v.subject) || !num(v.createdAt)) return null
  if (!oneOf(v.kind, ['calculator', 'pick', 'custom', 'feedback'] as const) || !oneOf(v.status, ['new', 'in_progress', 'offer_sent'] as const)) return null
  const c = v.contact
  if (!isObj(c) || !str(c.name) || !str(c.phone)) return null
  return {
    id: v.id,
    number: v.number,
    userId: optStr(v.userId),
    kind: v.kind,
    subject: v.subject,
    contact: { name: c.name, phone: c.phone, email: optStr(c.email), company: optStr(c.company) },
    message: optStr(v.message),
    items: list(v.items, parseRequestItem),
    files: Array.isArray(v.files) ? list(v.files, parseReqFile) : undefined,
    events: Array.isArray(v.events) ? list(v.events, parseReqEvent) : undefined,
    status: v.status,
    createdAt: v.createdAt,
    next: isObj(v.next) && num(v.next.at) ? { at: v.next.at } : undefined,
  }
}

const uniqueBy = <T extends { id: string }>(xs: T[]) => {
  const seen = new Set<string>()
  return xs.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)))
}

/**
 * Приводит сохранение из браузера к текущей схеме. Никогда не бросает исключений:
 * на любой вход возвращает корректную DB (в худшем случае пустую).
 */
export function sanitizeDB(raw: unknown): DB {
  try {
    if (!isObj(raw) || (raw.v !== 2 && raw.v !== DB_VERSION)) return emptyDB()
    const base = emptyDB()
    let users = uniqueBy(list(raw.users, parseUser))
    // Старая схема: демо-кабинет собран с юрлицом из России — убираем его, при входе соберётся заново
    // И сохранение до 18.11: у организаций были условия «по договору» с лимитом — демо пересобирается с новой логикой отсрочки
    const oldTerms = Array.isArray(raw.companies) && raw.companies.some((c) => isObj(c) && 'terms' in c)
    const staleDemo = raw.v === 2 || oldTerms ? new Set(users.filter((u) => u.demo || u.id === DEMO_USER_ID || u.id.startsWith('demo-')).map((u) => u.id)) : new Set<string>()
    users = users.filter((u) => !staleDemo.has(u.id))
    const userIds = new Set(users.map((u) => u.id))
    const phoneOf = ({ email, userId }: { email?: string; userId?: string }) => users.find((u) => (userId ? u.id === userId : !!email && u.email.toLowerCase() === email))?.phone.trim() || undefined
    const companies = uniqueBy(list(raw.companies, (c) => parseCompany(c, phoneOf))).filter((c) => !staleDemo.has(c.userId))
    const companyIds = new Set(companies.map((c) => c.id))
    const orders = uniqueBy(list(raw.orders, (o) => parseOrder(o, companyIds)))
      .filter((o) => !staleDemo.has(o.userId))
    const requests = uniqueBy(list(raw.requests, parseRequest)).filter((r) => !r.userId || !staleDemo.has(r.userId))
    // Сессия: существующий пользователь или служебная метка «демо загружается» (в неё же переводим сессию удалённого демо)
    const session = str(raw.session) && (userIds.has(raw.session) || raw.session === DEMO_LOADING) ? raw.session : str(raw.session) && staleDemo.has(raw.session) ? DEMO_LOADING : null
    const seq = isObj(raw.seq) ? raw.seq : {}
    const seqOf = (k: 'order' | 'invoice' | 'request') => (num(seq[k]) && seq[k] >= 0 && seq[k] < 1e7 ? Math.floor(seq[k] as number) : base.seq[k])
    return { v: DB_VERSION, users, session, companies, orders, requests, seq: { order: seqOf('order'), invoice: seqOf('invoice'), request: seqOf('request') } }
  } catch {
    return emptyDB()
  }
}
