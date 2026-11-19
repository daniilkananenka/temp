import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const catalog = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8')) as { products: { slug: string; sku: string | null; minOrder: number; price: number | null }[] }
const moqProduct = catalog.products.find((p) => p.sku === 'IC35B')!

/** Оформление: кратность партии и выбор способа оплаты в самом заказе. */
async function demo(page: Page) {
  await page.goto('/login', { waitUntil: 'networkidle' })
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })
}

test('количество — в коробках, кратно упаковке: в карточке, в корзине и в заказе', async ({ page }) => {
  await page.goto('/product/' + moqProduct.slug, { waitUntil: 'networkidle' })
  const input = page.locator('.buybox .qty input')
  const step = moqProduct.minOrder
  expect(step).toBeGreaterThan(1)
  // В поле — коробки, рядом — сколько это штук
  await expect(input).toHaveValue('1')
  await expect(page.locator('.buybox .qty-pack')).toContainText(`× ${step}`)
  await input.fill('3')
  await input.press('Enter')
  await expect(page.locator('.buybox .qty-pack')).toContainText(`= ${step * 3}`)
  await page.locator('.buybox button', { hasText: 'В корзину' }).click()
  let cart = JSON.parse((await page.evaluate(() => localStorage.getItem('amina-cart')))!)
  expect(cart[0].q).toBe(step * 3)

  // Старая корзина с некратным количеством поправляется при открытии: вверх до целой коробки
  await page.evaluate(([s, q]) => localStorage.setItem('amina-cart', JSON.stringify([{ s, q }])), [moqProduct.slug, step + 3] as const)
  await page.goto('/cart', { waitUntil: 'networkidle' })
  await expect(page.locator('.qty input').first()).toHaveValue('2')
  cart = JSON.parse((await page.evaluate(() => localStorage.getItem('amina-cart')))!)
  expect(cart[0].q).toBe(step * 2)
})

test('всё в наличии и предоплата: счёт формируется сразу, без менеджера; сборка — после оплаты', async ({ page }) => {
  test.setTimeout(90_000)
  await demo(page)
  await addOne(page)
  await page.goto('/checkout', { waitUntil: 'networkidle' })
  await page.getByRole('combobox', { name: 'Покупатель' }).click()
  await page.getByRole('option', { name: /Ягодная долина/ }).click()
  await expect(page.getByText('Всё в наличии: счёт сформируется сразу после заказа')).toBeVisible()
  // Отсрочки на сайте не предлагаем
  await expect(page.getByText(/отсрочк/i)).toHaveCount(0)
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await page.waitForURL(/\/account\/order\?id=/)
  const status = page.locator('.dash-head .st').first()
  await expect(status).toHaveText(/Ждёт оплаты/)
  await expect(page.locator('.progress li.now')).toHaveText('Ждёт оплаты')
  // Без оплаты в сборку не уходит
  await page.waitForTimeout(3000)
  await expect(status).toHaveText(/Ждёт оплаты/)
  await page.getByRole('button', { name: /Провести оплату/ }).click()
  await expect(status).toHaveText(/Собирается/)
})

test('цветной горшок меньше паллеты: +20% к цене, счёт не выставляется сам — менеджер проверит остатки', async ({ page }) => {
  test.setTimeout(90_000)
  await demo(page)
  await page.goto('/product/' + moqProduct.slug, { waitUntil: 'networkidle' })
  const price = (await page.locator('.line-total b').innerText()).trim()
  await page.getByRole('radio', { name: 'Терракотовый' }).click()
  await expect(page.locator('.colors')).toContainText('+20% к цене')
  await expect(page.locator('.line-total b')).not.toHaveText(price)
  await page.locator('.buybox button', { hasText: 'В корзину' }).click()
  await page.goto('/cart', { waitUntil: 'networkidle' })
  await expect(page.locator('.cart-row')).toContainText('Цвет: Терракотовый')
  await page.goto('/checkout', { waitUntil: 'networkidle' })
  await page.getByRole('combobox', { name: 'Покупатель' }).click()
  await page.getByRole('option', { name: /Ягодная долина/ }).click()
  await expect(page.getByText(/менеджер проверит наличие и выставит счёт/)).toBeVisible()
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await page.waitForURL(/\/account\/order\?id=/)
  await expect(page.locator('.dash-head .st').first()).toHaveText(/Проверяем наличие/)
  await expect(page.locator('table.data')).toContainText('Цвет: Терракотовый')
})

test('частное лицо: без юрлица, счёт в ЕРИП; адрес доставки только с карты, цена курьера — от места', async ({ page }) => {
  test.setTimeout(90_000)
  await demo(page)
  await addOne(page)
  await page.goto('/checkout', { waitUntil: 'networkidle' })
  await page.getByRole('combobox', { name: 'Покупатель' }).click()
  await page.getByRole('option', { name: /Частное лицо/ }).click()
  await expect(page.locator('#pname')).toHaveValue('Ольга Петрова')
  // Европочта — только наложенный платёж: других способов оплаты нет
  await page.locator('label:has(input[name=delivery])', { hasText: 'Европочта' }).click()
  await expect(page.locator('label:has(input[name=pm])', { hasText: 'Наложенный платёж' })).toBeVisible()
  await expect(page.locator('label:has(input[name=pm])', { hasText: 'ЕРИП' })).toHaveCount(0)
  // Отделение — только из списка на карте: текстом не вписать
  await expect(page.locator('input#naddr')).toHaveCount(0)
  await page.fill('.map-search input', 'Гродно')
  await page.locator('.po-list button').first().click()
  await expect(page.locator('.map-picked')).toContainText(/Отделение № \d+ · г\. Гродно/)
  // Курьер считает цену от места доставки: пока место не отмечено на карте — «от», адрес вписать текстом нельзя
  await page.locator('label:has(input[name=delivery])', { hasText: 'Автолайт' }).click()
  await expect(page.locator('label:has(input[name=delivery])', { hasText: 'Автолайт' })).toContainText('точно — после адреса')
  await expect(page.locator('.map-picked')).toContainText('Найдите адрес поиском или приблизьте карту и нажмите на дом')
  await expect(page.locator('input#naddr')).toHaveCount(0)
  // Самовывоз — оплата через ЕРИП; счёт только за товар
  await page.locator('label:has(input[name=delivery])', { hasText: 'Самовывоз' }).click()
  await page.locator('label:has(input[name=pm])', { hasText: 'ЕРИП' }).click()
  await expect(page.locator('.summary')).toContainText('К оплате по счёту')
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await page.waitForURL(/\/account\/order\?id=/)
  await expect(page.locator('.progress li.now')).toHaveText('Ждёт оплаты')
  await expect(page.getByText(/ЕРИП → «E-POS — оплата товаров и услуг»/)).toBeVisible()
  await expect(page.locator('.dash-head')).toContainText('частное лицо')
})

test('организация добавляется один раз: повторный УНП — запрос доступа у владельца', async ({ page }) => {
  test.setTimeout(90_000)
  await demo(page)
  // Владелец «Зелёного питомника» — демо-пользователь. Заходит новый человек из той же компании.
  // Пишем в базу со служебного адреса, где сайт не запущен: иначе демо в фоне успевает записать свою сессию поверх
  await page.goto('/data/index.json')
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('amina-db')!)
    db.users.push({ id: 'u-new', email: 'new@test.by', pass: 'x', name: 'Сергей Новый', phone: '+375 29 123-45-67', createdAt: Date.now() })
    db.session = 'u-new'
    localStorage.setItem('amina-db', JSON.stringify(db))
  })
  await page.goto('/account/companies/new', { waitUntil: 'networkidle' })
  // Одно поле, как в оформлении: УНП занятой организации — второй раз не добавить, но можно попросить доступ
  await page.locator('#co-q').fill('590123456')
  await expect(page.getByText(/уже зарегистрирована на сайте/)).toBeVisible()
  await page.getByRole('button', { name: 'Запросить доступ' }).click()
  await expect(page.getByText(/Запрос отправлен владельцу/)).toBeVisible()
})

/** Ждём загрузки скриптов: иначе в дев-режиме нажатие уходит раньше, чем кнопка заработает */
async function addOne(page: Page) {
  await page.goto('/catalog/gorshki-litye', { waitUntil: 'networkidle' })
  await page.locator('.pgrid button', { hasText: 'В корзину' }).first().click()
  await expect(page.getByText('Товар добавлен в корзину')).toBeVisible()
}
