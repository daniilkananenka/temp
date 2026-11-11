/**
 * Испорченные сохранения для тестов: юрлица России и Казахстана (как от старой версии сайта на три страны),
 * записи без обязательных полей, неверные типы, ссылки на несуществующие объекты.
 */
const now = Date.UTC(2026, 10, 1)
const DAY = 86_400_000

export const user = { id: 'u1', email: 'test@example.by', pass: 'x', name: 'Тест Тестович', phone: '+375 29 000-00-00', createdAt: now - 30 * DAY }

const manager = { name: 'Ирина Ковалёва', phone: '+375 29 286-80-60' }

/** Корректное белорусское юрлицо, но с хвостами старой схемы (country, kpp) */
export const companyOk = {
  id: 'c-ok', userId: 'u1', country: 'by', kpp: '000', form: 'ООО', name: 'Белый сад', taxId: '191111111', address: 'г. Минск, ул. Тестовая, 1',
  addresses: [{ id: 'a1', label: 'Склад', address: 'г. Минск, ул. Складская, 2' }, { id: 7 }, null],
  status: 'active', terms: { kind: 'deferral', days: 30, limit: 5000 }, discount: 2, manager, createdAt: now - 20 * DAY,
}

/** Названия юрлиц, которых на сайте быть не должно ни в каком виде */
export const FOREIGN_NAMES = ['Росагро', 'Степь Казахстан', 'Без страны ИНН', 'Подольск', 'Алматы']

export const companyRu = { ...companyOk, id: 'c-ru', country: 'ru', name: 'Росагро', taxId: '7701234567', kpp: '770101001', address: '142100, г. Подольск, ул. Кирова, 5' }
export const companyKz = { ...companyOk, id: 'c-kz', country: 'kz', name: 'Степь Казахстан', taxId: '230440012345', address: 'г. Алматы, пр. Абая, 1' }
/** Российский ИНН без поля страны: отсекается по формату УНП */
export const companyNoCountry = { ...companyOk, id: 'c-nc', name: 'Без страны ИНН', taxId: '5001234567' }
delete (companyNoCountry as Record<string, unknown>).country

const garbageCompanies: unknown[] = [
  null,
  42,
  'юрлицо',
  [],
  {},
  { id: 'c-empty' },
  { ...companyOk, id: 'c-bad-terms', name: 'Плохие условия', terms: { kind: 'deferral', days: '30', limit: null } },
  { ...companyOk, id: 'c-bad-status', name: 'Плохой статус', status: 'deleted' },
  { ...companyOk, id: 'c-bad-name', name: 12345 },
  { ...companyOk, id: 'c-no-terms', terms: undefined },
  { ...companyOk, id: 'c-country-null', name: 'Страна null', country: null },
  // Дубликат id — должен остаться только первый
  { ...companyOk, name: 'Дубликат' },
]

const line = { s: 'gorshok', name: 'Горшок', sku: 'IC1', qty: 100, unit: 'шт', price: 0.3, total: 30 }

export const orderOk = {
  id: 'o-ok', number: 'AM-26-0500', userId: 'u1', companyId: 'c-ok', region: 'by', createdAt: now - 5 * DAY, status: 'shipped',
  lines: [line], subtotal: 30, discountPct: 2, discount: 0.6, delivery: { code: 'pickup', title: 'Самовывоз со склада в Гродно', cost: 0, pickup: true },
  total: 29.4, weight: 25, payment: 'deferral', deferralDays: 30,
  invoice: { number: 'СЧ-26-0500', issuedAt: now - 5 * DAY, dueAt: now + 25 * DAY, amount: 29.4 },
  payments: [{ at: now - DAY, amount: 10, doc: 'п/п № 1' }, { amount: 'много' }], shippedAt: now - 4 * DAY,
  events: [{ at: now - 5 * DAY, text: 'Заказ оформлен', who: 'Вы' }, { text: 'без даты' }],
}

const garbageOrders: unknown[] = [
  // Заказ российского юрлица в рублях
  { ...orderOk, id: 'o-ru', number: 'AM-26-0501', companyId: 'c-ru', region: 'ru', total: 26840, subtotal: 26840 },
  // Заказ казахстанского юрлица
  { ...orderOk, id: 'o-kz', number: 'AM-26-0502', companyId: 'c-kz', region: 'kz', total: 228100, subtotal: 228100 },
  // Белорусское юрлицо, но заказ помечен рублями
  { ...orderOk, id: 'o-mixed', number: 'AM-26-0503', region: 'ru' },
  // Ссылка на несуществующее юрлицо
  { ...orderOk, id: 'o-ghost', number: 'AM-26-0504', companyId: 'c-nope' },
  // Сломанные строки и суммы
  { ...orderOk, id: 'o-lines', number: 'AM-26-0505', lines: [{ s: 'x' }] },
  { ...orderOk, id: 'o-total', number: 'AM-26-0506', total: '29.4' },
  { ...orderOk, id: 'o-status', number: 'AM-26-0507', status: 'lost' },
  { ...orderOk, id: 'o-delivery', number: 'AM-26-0508', delivery: null },
  { ...orderOk, id: 'o-invoice', number: 'AM-26-0509', invoice: { number: 5 } },
  null,
  'заказ',
]

export const requestOk = { id: 'r-ok', number: 'ЗАП-26-0100', userId: 'u1', kind: 'quote', subject: 'Счёт на горшки', region: 'by', contact: { name: 'Тест', phone: '+375' }, items: [], status: 'new', createdAt: now - DAY }
const garbageRequests: unknown[] = [
  { ...requestOk, id: 'r-kz', number: 'ЗАП-26-0101', region: 'kz', subject: 'Степь Казахстан: расчёт' },
  { ...requestOk, id: 'r-ru', number: 'ЗАП-26-0102', region: 'ru', subject: 'Росагро: расчёт' },
  { ...requestOk, id: 'r-bad', contact: null },
  7,
]

/** Испорченное сохранение текущей версии схемы */
export const poisonedDB = (v = 3) => ({
  v,
  users: [user, { id: 'u-bad' }, null],
  session: 'u1',
  companies: [companyOk, companyRu, companyKz, companyNoCountry, ...garbageCompanies],
  orders: [orderOk, ...garbageOrders],
  requests: [requestOk, ...garbageRequests],
  seq: { order: 'abc', invoice: -5, request: 1e12 },
})

/** Старое сохранение (v2): демо-кабинет собран с юрлицом из России */
export const staleDemoDB = () => ({
  v: 2,
  users: [{ id: 'demo-user', email: 'o.petrova@zelpitomnik.by', pass: 'x', name: 'Ольга Петрова', phone: '+375', createdAt: now - 400 * DAY, demo: true }],
  session: 'demo-user',
  companies: [
    { ...companyOk, id: 'c-green', userId: 'demo-user', name: 'Зелёный питомник', taxId: '590123456' },
    { ...companyRu, id: 'c-sad', userId: 'demo-user', name: 'Сад-Профи' },
  ],
  orders: [{ ...orderOk, id: 'o-145', userId: 'demo-user', companyId: 'c-sad', region: 'ru' }],
  requests: [],
  seq: { order: 220, invoice: 220, request: 40 },
})
