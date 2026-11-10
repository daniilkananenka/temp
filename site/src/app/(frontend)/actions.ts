'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Product, Region } from '@/payload-types'
import { CART_COOKIE, CUSTOMER_COOKIE, REGION_CODES, REGION_COOKIE, type RegionCode } from '@/lib/constants'
import { roundMoney, unitPrice, unitWeightKg } from '@/lib/pricing'
import {
  getCustomer,
  getPayloadClient,
  getPricing,
  getRegion,
  getRegionCode,
  priceIn,
  readCart,
  regionProductWhere,
  type CartLine,
} from '@/lib/site'

const MONTH = 60 * 60 * 24 * 30
const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? '').trim().slice(0, max)

async function writeCart(lines: CartLine[]) {
  ;(await cookies()).set(CART_COOKIE, JSON.stringify(lines.slice(0, 80).map((l) => [l.id, l.qty])), {
    path: '/',
    maxAge: MONTH,
    sameSite: 'lax',
    httpOnly: true,
  })
}

async function visibleProducts(ids: number[]) {
  if (!ids.length) return [] as Product[]
  const payload = await getPayloadClient()
  const region = await getRegionCode()
  const where = await regionProductWhere(region, [{ id: { in: ids } }])
  const res = await payload.find({ collection: 'products', where, limit: ids.length, depth: 0, pagination: false })
  return res.docs as Product[]
}

// ---------- Регион ----------
export async function setRegionAction(code: string) {
  if (!(REGION_CODES as readonly string[]).includes(code)) return
  ;(await cookies()).set(REGION_COOKIE, code, { path: '/', maxAge: MONTH * 12, sameSite: 'lax' })
  revalidatePath('/', 'layout')
}

// ---------- Корзина ----------
export async function addToCartAction(items: { id: number; qty: number }[]) {
  const products = await visibleProducts(items.map((i) => i.id))
  const cart = await readCart()
  let added = 0
  for (const it of items) {
    const p = products.find((x) => x.id === it.id)
    if (!p || !(it.qty > 0)) continue
    const qty = Math.min(1_000_000, Math.max(Math.floor(it.qty), p.minOrder ?? 1))
    const ex = cart.find((c) => c.id === p.id)
    if (ex) ex.qty = Math.min(1_000_000, ex.qty + qty)
    else cart.push({ id: p.id, qty })
    added++
  }
  await writeCart(cart)
  revalidatePath('/', 'layout')
  return { ok: added > 0, count: cart.length }
}

export async function updateCartQtyAction(id: number, qty: number) {
  const cart = await readCart()
  const next = qty > 0 ? cart.map((c) => (c.id === id ? { ...c, qty: Math.floor(qty) } : c)) : cart.filter((c) => c.id !== id)
  await writeCart(next)
  revalidatePath('/', 'layout')
}

export async function clearCartAction() {
  await writeCart([])
  revalidatePath('/', 'layout')
}

// ---------- Кабинет клиента ----------
export type FormState = { ok?: boolean; error?: string; number?: string } | undefined

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email', 120).toLowerCase()
  const password = str(fd, 'password', 120)
  if (!email || !password) return { error: 'Введите e-mail и пароль.' }
  const payload = await getPayloadClient()
  try {
    const res = await payload.login({ collection: 'customers', data: { email, password } })
    if (!res.token) return { error: 'Не удалось войти.' }
    ;(await cookies()).set(CUSTOMER_COOKIE, res.token, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7 })
  } catch {
    return { error: 'Неверный e-mail или пароль. Для демо: demo@amina.test / demo2026.' }
  }
  revalidatePath('/', 'layout')
  redirect('/account')
}

export async function logoutAction() {
  ;(await cookies()).delete(CUSTOMER_COOKIE)
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function reorderAction(orderId: number) {
  const customer = await getCustomer()
  if (!customer) redirect('/account')
  const payload = await getPayloadClient()
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, overrideAccess: false, user: { ...customer, collection: 'customers' } as never })
  const items = (order.items ?? [])
    .map((i) => ({ id: typeof i.product === 'object' ? (i.product as Product)?.id : (i.product as number), qty: i.qty }))
    .filter((i) => i.id)
  await addToCartAction(items as { id: number; qty: number }[])
  redirect('/cart')
}


// ---------- Оформление заказа ----------
export async function placeOrderAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const cart = await readCart()
  if (!cart.length) return { error: 'Корзина пуста.' }
  const region = await getRegion()
  const code = region.code as RegionCode
  const digits = region.fractionDigits ?? 2
  const { tiers, managerLimit } = await getPricing()
  const customer = await getCustomer()

  const buyerType = str(fd, 'buyerType') === 'person' ? 'person' : 'legal'
  const company = str(fd, 'company')
  const contactName = str(fd, 'contactName')
  const phone = str(fd, 'phone', 40)
  const email = str(fd, 'email', 120)
  if (!company || !phone) return { error: 'Укажите организацию (или ФИО) и телефон — менеджер свяжется для подтверждения.' }

  const products = await visibleProducts(cart.map((c) => c.id))
  const items = []
  let subtotal = 0
  let weight = 0
  let missingPrice = false
  for (const line of cart) {
    const p = products.find((x) => x.id === line.id)
    if (!p) continue
    const qty = Math.max(line.qty, p.minOrder ?? 1)
    const up = unitPrice(priceIn(p, code), qty, tiers, 0, digits)
    const lineTotal = up == null ? null : roundMoney(up * qty, digits)
    if (lineTotal == null) missingPrice = true
    else subtotal += lineTotal
    weight += unitWeightKg(p as never) * qty
    items.push({ product: p.id, name: p.name, sku: p.sku, qty, unit: p.unit, unitPrice: up, lineTotal })
  }
  if (!items.length) return { error: 'Товары из корзины недоступны в выбранной стране.' }
  subtotal = roundMoney(subtotal, digits)

  const methods = (region.deliveryMethods ?? []) as NonNullable<Region['deliveryMethods']>
  const dm = methods.find((m) => m.code === str(fd, 'delivery')) ?? methods[0]
  const deliveryCost = dm ? roundMoney((dm.baseCost ?? 0) + (dm.perKg ?? 0) * weight, digits) : 0
  const payment = str(fd, 'payment') || region.paymentMethods?.[0]?.title || ''

  const baseDiscount = customer?.discount ?? 0
  const requested = Math.min(30, Math.max(0, Number(str(fd, 'requestedDiscount', 5)) || 0))
  const reason = str(fd, 'discountReason', 800)
  const needsApproval = requested > managerLimit
  const autoExtra = !needsApproval ? requested : 0
  const discountPct = Math.min(40, baseDiscount + autoExtra)
  const discountAmount = roundMoney((subtotal * discountPct) / 100, digits)
  const total = roundMoney(subtotal - discountAmount + deliveryCost, digits)

  const status = needsApproval ? 'awaiting_approval' : missingPrice ? 'awaiting_price' : 'new'

  const payload = await getPayloadClient()
  const order = await payload.create({
    collection: 'orders',
    overrideAccess: true,
    data: {
      status,
      region: code,
      customer: customer?.id,
      buyer: { type: buyerType, company, unp: str(fd, 'unp', 40), contactName, phone, email, address: str(fd, 'address') },
      items,
      subtotal,
      customerDiscount: discountPct,
      discountAmount,
      deliveryCost,
      total,
      currency: region.currency,
      deliveryMethod: dm?.title,
      paymentMethod: payment,
      comment: str(fd, 'comment', 1500),
      approval: needsApproval ? { requestedDiscount: requested, reason } : undefined,
    } as never,
  })
  await writeCart([])
  revalidatePath('/', 'layout')
  redirect(`/checkout/success?n=${encodeURIComponent(order.number ?? '')}&s=${status}`)
}

// ---------- Заявки: калькулятор, запрос цены, изготовление, звонок ----------
export async function submitRequestAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const type = str(fd, 'type')
  if (!['calculator', 'quote', 'custom', 'callback'].includes(type)) return { error: 'Неизвестный тип заявки.' }
  const customer = await getCustomer()
  const name = str(fd, 'name') || customer?.contactName || ''
  const phone = str(fd, 'phone', 40) || customer?.phone || ''
  const email = str(fd, 'email', 120) || customer?.email || ''
  if (!phone && !email) return { error: 'Оставьте телефон или e-mail, чтобы менеджер мог ответить.' }
  if (str(fd, 'consent') !== 'on' && !customer) return { error: 'Нужно согласие на обработку контактов для ответа на заявку.' }

  const region = await getRegionCode()
  let items: { product?: number; name: string; qty?: number; unit?: string; note?: string }[] = []
  let calc: Record<string, unknown> | undefined
  try {
    items = JSON.parse(str(fd, 'items', 20000) || '[]')
    calc = JSON.parse(str(fd, 'calc', 4000) || 'null') ?? undefined
  } catch {
    return { error: 'Не удалось прочитать расчёт, попробуйте ещё раз.' }
  }
  // Сверяем товары с каталогом: в заявку попадают только реальные видимые позиции.
  const known = await visibleProducts(items.map((i) => Number(i.product)).filter(Boolean))
  items = items
    .filter((i) => known.some((k) => k.id === Number(i.product)))
    .map((i) => ({ product: Number(i.product), name: known.find((k) => k.id === Number(i.product))!.name, qty: Number(i.qty) || undefined, unit: i.unit, note: String(i.note ?? '').slice(0, 200) }))

  const payload = await getPayloadClient()
  const doc = await payload.create({
    collection: 'requests',
    overrideAccess: true,
    data: {
      type,
      status: 'new',
      region,
      customer: customer?.id,
      subject: str(fd, 'subject', 200) || 'Заявка с сайта',
      contact: { name, company: str(fd, 'company') || customer?.company, phone, email },
      message: str(fd, 'message', 3000),
      items,
      calc,
      source: str(fd, 'source', 200),
    } as never,
  })
  revalidatePath('/account')
  return { ok: true, number: doc.number ?? '' }
}
