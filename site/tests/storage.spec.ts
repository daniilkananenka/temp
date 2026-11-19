import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { FOREIGN_NAMES, poisonedDB, staleDemoDB } from './fixtures'

/**
 * Сайт только для Беларуси. В браузере посетителя может лежать что угодно: юрлица России и Казахстана
 * из старой версии, испорченные записи, выбранная страна. Проверяем, что каждая страница открывается
 * без ошибок, ничего из этого не показывает, а сохранение в браузере после визита очищено.
 */
const catalog = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8')) as { products: { slug: string; price: number | null }[] }
const product = catalog.products.find((p) => p.price)!.slug

const PAGES = [
  '/',
  '/catalog',
  `/product/${product}`,
  '/calculator',
  '/cart',
  '/checkout',
  '/info/delivery',
  '/info/payment',
  '/info/how-to-order',
  '/contacts',
  '/news',
  '/news/item?p=akciya-1111-v-amina-skidka-11-na-sadovye-tovary-i-udobreniya',
  '/account',
  '/account/orders',
  '/account/finance',
  '/account/finance?company=c-ru',
  '/account/companies',
  '/account/companies/new',
  '/account/requests',
  '/account/profile',
  '/account/company?id=c-ok',
  '/account/company?id=c-ru',
  '/account/company?id=c-kz',
  '/account/order?id=o-ok',
  '/account/order?id=o-ru',
  '/account/order?id=o-mixed',
  '/account/doc?kind=invoice&id=o-ok',
  '/account/doc?kind=invoice&id=o-ru',
  '/account/doc?kind=act&company=c-ok',
  '/account/doc?kind=act&company=c-kz',
  '/search?q=кассета',
  '/collection?c=vsyo-dlya-golubiki',
  '/collection?c=ok-col',
  '/admin',
  '/admin/banners',
  '/admin/collection?id=c-cms-ok',
]

/** Испорченные правки CMS: мусор, подборки без полей, чужие картинки, ссылки баннеров наружу */
const poisonedCMS = {
  v: 1,
  collections: [
    null,
    42,
    { id: 'c-no-title', slug: 'x' },
    { id: 'c-bad-slug', slug: '../../etc', title: 'Плохой адрес' },
    { id: 'c-cms-ok', slug: 'ok-col', title: 'Целая подборка', items: ['net-takogo-tovara', 5, null], status: 'live', home: true, nav: true, accent: 'neon', cover: { kind: 'photo', file: '../x' }, from: 'вчера' },
    { id: 'c-cms-ok', slug: 'dubl', title: 'Дубликат id' },
  ],
  banners: [null, { id: 'b1', title: 'Наружу', link: 'https://evil.example', img: { kind: 'builtin', id: 'f666138b58f3' } }, { id: 'b2', img: { kind: 'file' } }],
}

/** Тексты, которых не должно быть на сайте для Беларуси */
const FORBIDDEN = [...FOREIGN_NAMES, '₽', '₸', 'RUB', 'KZT', 'Россия', 'Казахстан', 'aminaplast', 'ИНН', 'КПП']
/** Новости и акции перенесены с amina.by как есть: страна в тексте — это происхождение товара или география клиентов, а не чужая витрина */
const COUNTRY_OK_IN_NEWS = new Set(['Россия', 'Казахстан'])

/** Кладёт данные в localStorage сайта до загрузки страниц (один раз, а не на каждой навигации) */
async function seed(page: Page, items: Record<string, string>) {
  await page.goto('/robots.txt')
  await page.evaluate((it) => {
    localStorage.clear()
    for (const [k, v] of Object.entries(it)) localStorage.setItem(k, v)
  }, items)
}

/** Собирает необработанные исключения страницы */
function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

async function expectHealthy(page: Page, path: string, errors: string[]) {
  await page.goto(path, { waitUntil: 'load' })
  // Даём клиентскому коду прочитать сохранение и дорисовать кабинет
  await page.waitForTimeout(600)
  // Названия товаров не проверяем: страна производства в названии («Сетка затеняющая…, Россия») — не чужая витрина
  const text = await page.evaluate(() => {
    const body = document.body.cloneNode(true) as HTMLElement
    body.querySelectorAll('.pcard').forEach((el) => el.remove())
    document.body.append(body)
    body.style.cssText = 'position:absolute;left:-99999px;top:0'
    const t = body.innerText
    body.remove()
    return t
  })
  expect(text, `${path}: экран ошибки`).not.toMatch(/Application error|client-side exception|Unhandled Runtime Error/)
  for (const word of FORBIDDEN) {
    if (path.startsWith('/news/') && COUNTRY_OK_IN_NEWS.has(word)) continue
    expect(text, `${path}: на странице «${word}»`).not.toContain(word)
  }
  expect(errors, `${path}: исключения на странице`).toEqual([])
}

const storedDB = (page: Page) => page.evaluate(() => localStorage.getItem('amina-db'))

test('испорченное сохранение: все страницы открываются, чужих юрлиц не видно, кеш очищен', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = watchErrors(page)
  await seed(page, {
    'amina-db': JSON.stringify(poisonedDB()),
    'amina-cms': JSON.stringify(poisonedCMS),
    'amina-cart': JSON.stringify([{ s: product, q: 500 }, { s: product }, { s: 5, q: 1 }, null, 'x', { s: 'net-takogo-tovara', q: 3 }, { s: product, q: 'много' }]),
  })
  for (const path of PAGES) await expectHealthy(page, path, errors)

  // В браузере не осталось ни стран, ни чужих юрлиц
  const raw = (await storedDB(page))!
  const db = JSON.parse(raw)
  expect(db.v).toBe(3)
  expect(db.companies.map((c: { id: string }) => c.id)).toEqual(['c-ok'])
  expect(db.orders.map((o: { id: string }) => o.id)).toEqual(['o-ok'])
  for (const key of ['"country"', '"region"', '"kpp"']) expect(raw).not.toContain(key)
  for (const name of FOREIGN_NAMES) expect(raw).not.toContain(name)
  const cart = JSON.parse((await page.evaluate(() => localStorage.getItem('amina-cart')))!)
  expect(cart).toEqual([{ s: product, q: 500 }])
})

test('юрлицо видно в кабинете, чужие — нет', async ({ page }) => {
  const errors = watchErrors(page)
  await seed(page, { 'amina-db': JSON.stringify(poisonedDB()) })
  await page.goto('/account/companies', { waitUntil: 'networkidle' })
  await expect(page.getByText('Белый сад').first()).toBeVisible()
  await expect(page.getByText('Дубликат')).toHaveCount(0)
  await page.goto('/account/company?id=c-ru', { waitUntil: 'networkidle' })
  await expect(page.getByText('Росагро')).toHaveCount(0)
  expect(errors).toEqual([])
})

for (const [name, value] of [
  ['не JSON', '{не json'],
  ['null', 'null'],
  ['массив', '[1,2,3]'],
  ['строка', '"amina"'],
  ['поля не тех типов', JSON.stringify({ v: 3, users: 'u', session: 5, companies: { a: 1 }, orders: null, requests: 7, seq: [] })],
  ['чужая версия схемы', JSON.stringify({ ...poisonedDB(), v: 1 })],
] as const) {
  test(`битое сохранение (${name}): сайт работает с чистого листа`, async ({ page }) => {
    const errors = watchErrors(page)
    await seed(page, { 'amina-db': value, 'amina-cart': value })
    for (const path of ['/', '/account', '/cart', '/checkout', '/account/companies']) {
      await page.goto(path, { waitUntil: 'networkidle' })
      await page.waitForTimeout(300)
      expect(await page.locator('body').innerText()).not.toMatch(/Application error|client-side exception/)
    }
    expect(errors).toEqual([])
    // Битая запись не остаётся в браузере: либо удалена, либо заменена корректной
    const raw = await storedDB(page)
    if (raw !== null) expect(JSON.parse(raw).v).toBe(3)
  })
}

test('старый демо-кабинет с юрлицом из России пересобирается белорусским', async ({ page }) => {
  const errors = watchErrors(page)
  await seed(page, { 'amina-db': JSON.stringify(staleDemoDB()) })
  await page.goto('/account/companies', { waitUntil: 'networkidle' })
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })
  const db = JSON.parse((await storedDB(page))!)
  expect(db.companies.map((c: { taxId: string }) => c.taxId).every((t: string) => /^\d{9}$/.test(t))).toBe(true)
  expect(db.companies).toHaveLength(3)
  for (const path of ['/account', '/account/orders', '/account/finance', '/account/companies']) await expectHealthy(page, path, errors)
})

test('демо-вход: все юрлица и заказы белорусские', async ({ page }) => {
  test.setTimeout(120_000) // обходит каждый заказ демо-аккаунта
  const errors = watchErrors(page)
  await seed(page, {})
  await page.goto('/login', { waitUntil: 'networkidle' })
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })
  for (const path of ['/account', '/account/orders', '/account/finance', '/account/companies']) await expectHealthy(page, path, errors)
  const db = JSON.parse((await storedDB(page))!)
  expect(db.companies.map((c: { name: string }) => c.name)).toEqual(['Зелёный питомник', 'Ягодная долина', 'Сад-Профи'])
  for (const o of db.orders) await expectHealthy(page, `/account/order?id=${o.id}`, errors)
})

test('сайт закрыт от индексации', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toMatch(/User-Agent: \*\s+Disallow: \//i)
  await page.goto('/')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const firebase = JSON.parse(fs.readFileSync('firebase.json', 'utf8'))
  const all = firebase.hosting.headers.find((h: { source: string }) => h.source === '**')
  expect(all.headers).toContainEqual({ key: 'X-Robots-Tag', value: expect.stringContaining('noindex') })
})

test('свой аккаунт только с российским и казахстанским юрлицами: аккаунт остаётся, юрлиц и заказов нет, всё открывается', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = watchErrors(page)
  const db = poisonedDB()
  db.companies = db.companies.filter((c) => (c as { id?: string } | null)?.id !== 'c-ok')
  await seed(page, { 'amina-db': JSON.stringify(db), 'amina-cart': JSON.stringify([{ s: product, q: 500 }]) })
  for (const path of ['/account', '/account/orders', '/account/finance', '/account/companies', '/account/requests', '/checkout', '/account/order?id=o-ru', '/account/company?id=c-ru']) {
    await expectHealthy(page, path, errors)
  }
  const saved = JSON.parse((await storedDB(page))!)
  expect(saved.users.map((u: { id: string }) => u.id)).toEqual(['u1'])
  expect(saved.session).toBe('u1')
  expect(saved.companies).toEqual([])
  expect(saved.orders).toEqual([])
  // Кабинет предлагает добавить организацию, а оформление не пускает без него
  await page.goto('/account/companies', { waitUntil: 'load' })
  await expect(page.getByText(/Добавить организацию или ИП/).first()).toBeVisible()
})
