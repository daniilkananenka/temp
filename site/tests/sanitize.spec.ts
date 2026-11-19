import { expect, test } from '@playwright/test'
import { companiesOf, financeOf, payStateOf, remainingOf } from '../src/lib/model'
import { DB_VERSION, DEMO_LOADING, emptyDB, sanitizeDB } from '../src/lib/sanitize'
import { companyOk, FOREIGN_NAMES, orderOk, poisonedDB, requestOk, staleDemoDB, user } from './fixtures'

/** Unit-проверки очистки сохранения из браузера: браузер не нужен */
test.describe('sanitizeDB', () => {
  test('на мусорный вход отдаёт пустую базу и не бросает исключений', () => {
    for (const raw of [undefined, null, 0, 1, '', 'db', true, [], [1, 2], {}, { v: 1 }, { v: '3' }, { v: 99, users: [] }]) {
      expect(sanitizeDB(raw)).toEqual(emptyDB())
    }
  })

  test('оставляет только белорусское юрлицо и его заказы', () => {
    const db = sanitizeDB(poisonedDB())
    expect(db.v).toBe(DB_VERSION)
    expect(db.users.map((u) => u.id)).toEqual(['u1'])
    expect(db.session).toBe('u1')
    expect(db.companies.map((c) => c.id)).toEqual(['c-ok'])
    expect(db.orders.map((o) => o.id)).toEqual(['o-ok'])
    expect(db.requests.map((r) => r.id)).toEqual(['r-ok'])
  })

  test('в результате нет полей стран и следов юрлиц других стран', () => {
    const json = JSON.stringify(sanitizeDB(poisonedDB()))
    for (const key of ['"country"', '"region"', '"kpp"']) expect(json).not.toContain(key)
    for (const name of FOREIGN_NAMES) expect(json).not.toContain(name)
  })

  test('чистит вложенные списки, а не выбрасывает запись целиком', () => {
    const db = sanitizeDB(poisonedDB())
    const c = db.companies[0]
    expect(c.addresses).toEqual([companyOk.addresses[0]])
    expect('terms' in c).toBe(false)
    const o = db.orders[0]
    expect(o.payments).toEqual([orderOk.payments[0]])
    expect(o.events).toEqual([orderOk.events[0]])
  })

  test('счётчики номеров приводятся к разумным значениям', () => {
    expect(sanitizeDB(poisonedDB()).seq).toEqual(emptyDB().seq)
  })

  test('сессия на несуществующего пользователя сбрасывается', () => {
    expect(sanitizeDB({ ...poisonedDB(), session: 'ghost' }).session).toBeNull()
    expect(sanitizeDB({ ...poisonedDB(), session: { id: 'u1' } }).session).toBeNull()
  })

  test('повторная очистка ничего не меняет', () => {
    const once = sanitizeDB(poisonedDB())
    expect(sanitizeDB(JSON.parse(JSON.stringify(once)))).toEqual(once)
  })

  test('корректные данные проходят без потерь', () => {
    const clean = { v: DB_VERSION, users: [user], session: 'u1', companies: [], orders: [], requests: [], seq: { order: 300, invoice: 301, request: 50 } }
    const c = { ...companyOk, addresses: [companyOk.addresses[0]], members: [], accessRequests: [] } as Record<string, unknown>
    delete c.country
    delete c.kpp
    const o = { ...orderOk, payments: [orderOk.payments[0]], events: [orderOk.events[0]] } as Record<string, unknown>
    delete o.region
    const r = { ...requestOk } as Record<string, unknown>
    delete r.region
    const db = sanitizeDB({ ...clean, companies: [c], orders: [o], requests: [r] })
    expect(JSON.parse(JSON.stringify(db))).toEqual({ ...clean, companies: [c], orders: [o], requests: [r] })
  })

  test('участники организации по e-mail (до 18.11) переводятся на номер телефона их аккаунта', () => {
    const colleague = { ...user, id: 'u2', email: 'kollega@example.by', name: 'Коллега', phone: '+375 33 111-22-33' }
    const c = {
      ...companyOk,
      members: [
        { email: 'Kollega@example.by', name: 'Коллега', addedAt: 1 },
        // Приглашён по почте, но так и не зарегистрировался — номера нет, участник отпадает
        { email: 'nobody@example.by', name: 'Никто', addedAt: 2 },
        { phone: '+375 29 555-12-34', name: 'По номеру', addedAt: 3 },
      ],
      accessRequests: [{ userId: 'u2', name: 'Коллега', email: 'kollega@example.by', at: 4 }],
    }
    const db = sanitizeDB({ v: DB_VERSION, users: [user, colleague], session: 'u1', companies: [c], orders: [], requests: [], seq: {} })
    expect(db.companies[0].members).toEqual([
      { phone: '+375 33 111-22-33', name: 'Коллега', addedAt: 1 },
      { phone: '+375 29 555-12-34', name: 'По номеру', addedAt: 3 },
    ])
    expect(db.companies[0].accessRequests).toEqual([{ userId: 'u2', name: 'Коллега', phone: '+375 33 111-22-33', at: 4 }])
    // Доступ — по номеру в любом формате
    expect(companiesOf(db.companies, { id: 'u9', phone: '80331112233' }).map((x) => x.id)).toEqual(['c-ok'])
  })

  test('старый демо-кабинет (v2) удаляется целиком, сессия ждёт пересборки демо', () => {
    const db = sanitizeDB(staleDemoDB())
    expect(db.users).toEqual([])
    expect(db.companies).toEqual([])
    expect(db.orders).toEqual([])
    expect(db.session).toBe(DEMO_LOADING)
  })

  test('сохранение до 18.11 (условия «по договору» у организаций): демо пересобирается, заказы «на согласовании» возвращаются в проверку', () => {
    const old = { ...orderOk, approvalReason: 'Просроченная задолженность', status: 'approval', next: { at: 1, step: 'approve' } }
    const demoUser = { ...user, id: 'demo-user', demo: true }
    const withTerms = { ...companyOk, terms: { kind: 'deferral', days: 30, limit: 5000 } }
    const db = sanitizeDB({ ...poisonedDB(), users: [user, demoUser], companies: [withTerms, { ...withTerms, id: 'c-demo', userId: 'demo-user' }], orders: [{ ...old, id: 'o-147', userId: 'demo-user', companyId: 'c-demo' }, { ...old, id: 'o-mine' }] })
    expect(db.orders.map((o) => o.id)).toEqual(['o-mine'])
    expect(db.orders[0].status).toBe('review')
    expect(db.orders[0].next?.step).toBe('confirm')
    expect(db.companies.map((c) => c.id)).toEqual(['c-ok'])
    expect('terms' in db.companies[0]).toBe(false)
  })

  test('данные обычного пользователя из v2 переносятся с очисткой', () => {
    const db = sanitizeDB(poisonedDB(2))
    expect(db.v).toBe(DB_VERSION)
    expect(db.companies.map((c) => c.id)).toEqual(['c-ok'])
    expect(db.orders.map((o) => o.id)).toEqual(['o-ok'])
  })

  test('случайный мусор: никогда не бросает, а расчёты по результату работают', () => {
    // Детерминированный генератор, чтобы падение воспроизводилось
    let seed = 42
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
    const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]
    const junk = (depth: number): unknown => {
      const leaf = pick<unknown>([null, undefined, 0, -1, 1e308, 'ru', 'by', 'kz', '', true, 'deferral', 'prepay', 'active', 'c-ok', 'u1'])
      if (depth <= 0) return leaf
      const kind = rnd()
      if (kind < 0.3) return leaf
      if (kind < 0.55) return Array.from({ length: Math.floor(rnd() * 4) }, () => junk(depth - 1))
      const keys = ['id', 'userId', 'companyId', 'country', 'region', 'terms', 'kind', 'days', 'limit', 'status', 'taxId', 'lines', 'total', 'name', 'form', 'createdAt', 'manager', 'delivery']
      return Object.fromEntries(Array.from({ length: Math.floor(rnd() * 8) }, () => [pick(keys), junk(depth - 1)]))
    }
    for (let i = 0; i < 2000; i++) {
      const base = poisonedDB(pick([2, 3]))
      const raw = { ...base, companies: [...base.companies, junk(3)], orders: [...base.orders, junk(3), { ...orderOk, id: `o-j${i}`, lines: junk(2) }], users: [...base.users, junk(2)] }
      const db = sanitizeDB(raw)
      const now = Date.now()
      for (const c of db.companies) {
        expect(c.taxId).toMatch(/^\d{9}$/)
        financeOf(c, db.orders, now)
      }
      for (const o of db.orders) {
        expect(db.companies.some((c) => c.id === o.companyId)).toBe(true)
        payStateOf(o, now)
        remainingOf(o)
      }
    }
  })
})
