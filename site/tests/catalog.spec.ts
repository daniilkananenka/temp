import fs from 'node:fs'
import { expect, test } from '@playwright/test'

/**
 * Каталог сгруппирован по-своему (scripts/taxonomy.mjs): главное, чтобы товары совпадали с amina.by,
 * а навигация вела в нужный раздел без пролистывания всего дерева.
 */
type Cat = { slug: string; title: string; short: string; parent: string | null }
type Prod = { slug: string; cat: string; aminaCat: string; src: string }
const data = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8')) as { categories: Cat[]; products: Prod[] }
const live = JSON.parse(fs.readFileSync('seed-data/amina-by.json', 'utf8')) as { products: { url: string; price: number | null }[] }
const tops = data.categories.filter((c) => !c.parent)
const leaves = data.categories.filter((c) => c.parent)
const inTop = (t: Cat) => data.products.filter((p) => p.cat === t.slug || leaves.some((l) => l.parent === t.slug && l.slug === p.cat))

test.describe('раскладка товаров', () => {
  test('все товары amina.by с ценой на месте, без цены — нет; каждый ровно в одном подразделе', () => {
    expect(new Set(data.products.map((p) => p.src))).toEqual(new Set(live.products.filter((p) => p.price != null).map((p) => p.url)))
    expect(data.products.every((p) => typeof (p as unknown as { price: unknown }).price === 'number')).toBe(true)
    const leafSlugs = new Set(leaves.map((l) => l.slug))
    for (const p of data.products) expect(leafSlugs.has(p.cat), p.slug).toBe(true)
    expect(tops.reduce((s, t) => s + inTop(t).length, 0)).toBe(data.products.length)
  })

  test('нет пустых разделов и разделов-гигантов', () => {
    for (const c of data.categories) expect(data.products.some((p) => p.cat === c.slug || leaves.some((l) => l.parent === c.slug && l.slug === p.cat)), c.title).toBe(true)
    // Самый большой раздел — не больше трети каталога (на amina.by «Сопутствующие» были 63%)
    for (const t of tops) expect(inTop(t).length / data.products.length, t.title).toBeLessThan(1 / 3)
  })

  test('редиректы со старых адресов ведут в существующие разделы', () => {
    const fb = JSON.parse(fs.readFileSync('firebase.json', 'utf8'))
    const slugs = new Set(data.categories.map((c) => c.slug))
    expect(fb.hosting.redirects.length).toBeGreaterThan(0)
    for (const r of fb.hosting.redirects) {
      expect(r.type).toBe(301)
      // Убранные страницы сайта (например, «Отсрочка платежа») ведут на другие страницы, не в каталог
      if (!r.source.startsWith('/catalog')) {
        expect(r.destination.startsWith('/info/') || r.destination.startsWith('/catalog'), r.source).toBe(true)
        continue
      }
      expect(r.destination === '/catalog' || slugs.has(r.destination.replace('/catalog/', '')), r.source).toBe(true)
      expect(slugs.has(r.source.replace('/catalog/', '')), `${r.source} перекрывает новый раздел`).toBe(false)
    }
    // Каждый старый раздел товара либо остался тем же адресом, либо перенаправлен
    const redirected = new Set(fb.hosting.redirects.map((r: { source: string }) => r.source.replace('/catalog/', '')))
    for (const p of data.products) expect(slugs.has(p.aminaCat) || redirected.has(p.aminaCat), p.aminaCat).toBe(true)
  })
})

test('товаров без цены на сайте нет: ни «цены по запросу», ни формы запроса цены', async ({ page }) => {
  for (const path of ['/catalog/udobreniya', '/catalog/setka-zatenyayushaya', '/search?q=%D1%81%D0%B5%D1%82%D0%BA%D0%B0']) {
    await page.goto(path)
    await expect(page.locator('.pcard').first()).toBeVisible()
    await expect(page.locator('body')).not.toContainText(/по запросу|Запросить цену|Рассчитает менеджер/)
  }
})

test.describe('навигация', () => {
  test('вход в каталог: плитки разделов с подразделами, а не все товары', async ({ page }) => {
    await page.goto('/catalog')
    await expect(page.locator('.cat-card')).toHaveCount(tops.length)
    await expect(page.locator('.cat-card-subs a')).toHaveCount(leaves.length)
    await page.locator('.cat-card-subs a', { hasText: 'Удобрения' }).click()
    await expect(page).toHaveURL(/\/catalog\/udobreniya$/)
    await expect(page.locator('h1')).toHaveText('Удобрения')
  })

  test('в разделе слева только его ветка, остальные разделы одной строкой', async ({ page }) => {
    await page.goto('/catalog/gorshki-litye')
    const tree = page.locator('.cat-tree')
    await expect(tree.locator('.cat-top')).toHaveText(/Горшки и контейнеры/)
    await expect(tree.locator('a.child')).toHaveCount(leaves.filter((l) => l.parent === 'gorshki-i-kontejnery').length)
    await expect(tree.locator('a[aria-current="page"]')).toHaveText(/Литые/)
    await expect(tree.locator('.cat-others a')).toHaveCount(tops.length - 1)
    // Подразделов чужих веток в колонке нет
    await expect(tree.getByText('Удобрения', { exact: true })).toHaveCount(0)
  })

  test('меню каталога в шапке: открывается, ведёт в раздел, закрывается по Esc', async ({ page }) => {
    await page.goto('/')
    const panel = page.locator('#catalog-menu')
    await expect(panel).toBeHidden()
    await page.locator('.nav-catalog').click()
    await expect(panel).toBeVisible()
    await expect(panel.locator('.cmenu-col').filter({ has: page.locator('.cmenu-top') })).toHaveCount(tops.length)
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await page.locator('.nav-catalog').click()
    await panel.getByRole('link', { name: /Агроткань/ }).click()
    await expect(page).toHaveURL(/\/catalog\/agrotkan$/, { timeout: 20_000 })
    await expect(panel).toBeHidden()
  })

  test('на телефоне «Каталог» ведёт на страницу разделов', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.goto('/')
    // Шапка на телефоне — в один ряд, «Каталог» — в нижней панели
    await expect(page.locator('.nav-catalog')).toBeHidden()
    await page.locator('.tabbar a', { hasText: 'Каталог' }).click()
    await expect(page).toHaveURL(/\/catalog$/)
    await expect(page.locator('.cat-card').first()).toBeVisible()
    await page.close()
  })

  test('фильтр по материалу в разделе с формованными и литыми', async ({ page }) => {
    await page.goto('/catalog/kassety-poddony-ramki')
    const found = async () => Number(await page.locator('.toolbar b.mono').innerText())
    const all = await found()
    await page.getByRole('button', { name: 'Литые', exact: true }).click()
    const cast = await found()
    await page.getByRole('button', { name: 'Формованные', exact: true }).click()
    const formed = await found()
    expect(cast).toBeGreaterThan(0)
    expect(formed).toBeGreaterThan(0)
    expect(cast + formed).toBeLessThanOrEqual(all)
    await expect(page).toHaveURL(/material=/)
  })
})
