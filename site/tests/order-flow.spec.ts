import fs from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const catalog = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8')) as { products: { slug: string; sku: string | null; minOrder: number; price: number | null }[] }
const moqProduct = catalog.products.find((p) => p.sku === 'IC35B')!

/** Оформление: кратность партии и выбор способа оплаты в самом заказе. */
async function demo(page: Page) {
  await page.goto('/login')
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })
}

test('количество округляется до кратности партии: в карточке, в корзине и в заказе', async ({ page }) => {
  await page.goto('/product/' + moqProduct.slug)
  const input = page.locator('.buybox input[aria-label="Количество"]')
  const step = Number(await input.inputValue())
  expect(step).toBeGreaterThan(1)
  await input.fill(String(step + 1))
  await input.press('Enter')
  await expect(input).toHaveValue(String(step * 2))
  await input.fill(String(step * 3 - 1))
  await input.blur()
  await expect(input).toHaveValue(String(step * 3))

  // Старая корзина с некратным количеством поправляется при открытии
  const slug = moqProduct.slug
  await page.evaluate(([s, q]) => localStorage.setItem('amina-cart', JSON.stringify([{ s, q }])), [slug, step + 3] as const)
  await page.goto('/cart')
  await expect(page.locator('.qty input').first()).toHaveValue(String(step * 2))
  const cart = JSON.parse((await page.evaluate(() => localStorage.getItem('amina-cart')))!)
  expect(cart[0].q % step).toBe(0)
})


test('предоплата: заказ ждёт оплаты счёта и только потом собирается', async ({ page }) => {
  test.setTimeout(90_000)
  await demo(page)
  await addOne(page)
  await page.goto('/checkout')
  await page.locator('label', { hasText: 'Зелёный питомник' }).first().click()
  // У юрлица есть отсрочка по договору, но в этом заказе выбираем предоплату
  await page.locator('label:has(input[name=payment])', { hasText: 'Предоплата по счёту' }).click()
  await expect(page.locator('.pay-box')).toContainText('Сборка начнётся после поступления оплаты')
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await page.waitForURL(/\/account\/order\?id=/)
  const status = page.locator('.dash-head .st').first()
  await expect(status).toHaveText(/Ждёт оплаты/, { timeout: 20_000 })
  await expect(page.getByText('Счёт выставлен, ждём оплату')).toBeVisible()
  // Без оплаты в сборку не уходит
  await page.waitForTimeout(3000)
  await expect(status).toHaveText(/Ждёт оплаты/)
  await page.getByRole('button', { name: /Провести оплату/ }).click()
  await expect(status).toHaveText(/Собирается/)
})

test('отсрочка без договора: запрос прямо в заказе, заказ ждёт одобрения без предоплаты', async ({ page }) => {
  test.setTimeout(90_000)
  await demo(page)
  await addOne(page)
  await page.goto('/checkout')
  await page.locator('label', { hasText: 'Ягодная долина' }).first().click()
  await page.locator('label:has(input[name=payment])', { hasText: 'Отсрочка платежа' }).click()
  await expect(page.locator('#t-days')).toBeVisible()
  // Лимит меньше суммы заказа не пропускаем
  await page.fill('#t-limit', '1')
  await page.getByRole('button', { name: 'Оформить и запросить отсрочку' }).click()
  await expect(page.locator('#t-limit-err')).toBeVisible()
  await page.fill('#t-limit', '50000')
  await page.locator('#t-days').click()
  await page.getByRole('option', { name: '45 дней' }).click()
  await expect(page.locator('#t-days')).toHaveText(/45 дней/)
  await page.getByRole('button', { name: 'Оформить и запросить отсрочку' }).click()
  await page.waitForURL(/\/account\/order\?id=/)
  await expect(page.getByText('Заказ ждёт одобрения отсрочки')).toBeVisible()
  await expect(page.getByRole('button', { name: /Провести оплату/ })).toHaveCount(0)
  // Одобрили отсрочку — заказ подтверждён и собирается, счёт с отсрочкой 45 дней
  await expect(page.locator('.dash-head .st').first()).toHaveText(/Собирается/, { timeout: 40_000 })
  await expect(page.getByText('Отсрочка 45 дней после отгрузки')).toBeVisible()
  await page.goto('/account/companies')
  await expect(page.locator('a, div', { hasText: 'Ягодная долина' }).filter({ hasText: 'Отсрочка 45 дней' }).first()).toBeVisible()
})

async function addOne(page: Page) {
  await page.goto('/catalog/gorshki-litye')
  await page.locator('.pgrid button', { hasText: 'В корзину' }).first().click()
}
