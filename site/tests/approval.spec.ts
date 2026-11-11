import { expect, test } from '@playwright/test'

/**
 * Кредитный контроль: заказ с отсрочкой на юрлицо с просрочкой принимается, но не согласуется,
 * пока просрочка не погашена. Клиенту показываем, что и где оплатить, а не бессмысленный отсчёт.
 */
test('просрочка: заказ ждёт погашения, кнопка ведёт к оплате всей просрочки, после оплаты идёт согласование', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/login')
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })

  // Новый заказ на «Зелёный питомник» (у него просрочен счёт по AM-…-0142)
  await page.goto('/catalog/gorshki-litye')
  await page.locator('.pgrid button', { hasText: 'В корзину' }).first().click()
  await page.goto('/checkout')
  await page.locator('label', { hasText: 'Зелёный питомник' }).first().click()
  await expect(page.getByText('Заказ уйдёт на согласование')).toBeVisible()
  await page.getByRole('button', { name: 'Отправить на согласование' }).click()
  await page.waitForURL(/\/account\/order\?id=/)

  // Вместо отсчёта — что погасить и куда идти
  await expect(page.getByText(/Согласование начнётся после погашения просрочки/)).toBeVisible()
  await expect(page.locator('.alert-demo')).toHaveCount(0)
  const orderUrl = page.url().replace('&placed=1', '')
  await page.getByRole('link', { name: 'Погасить просрочку' }).click()
  await expect(page).toHaveURL(/\/account\/finance\?company=c-green/)

  // Во взаиморасчётах — вся просрочка и заказ, который её ждёт
  const panel = page.locator('.overdue-panel')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.overdue-list li')).not.toHaveCount(0)
  await expect(panel.getByText(/Ждут согласования/)).toBeVisible()
  await panel.getByRole('button', { name: /Провести оплату просрочки/ }).click()
  await expect(panel).toHaveCount(0)

  // После погашения — обычный отсчёт согласования, а затем заказ уходит в работу
  await page.goto(orderUrl)
  await expect(page.locator('.alert-demo')).toContainText('руководитель отдела продаж согласует заказ')
  await expect(page.getByText(/Согласование начнётся после погашения/)).toHaveCount(0)
  await expect(page.locator('.dash-head .st').first()).toHaveText(/Собирается/, { timeout: 30_000 })
  expect(errors).toEqual([])
})

test('демо-заказы в работе не застревают: сборка заканчивается отгрузкой, согласование ждёт погашения просрочки', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/login')
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })

  // Заказ «Собирается» получает шаг «отгрузка» и уходит дальше
  await page.goto('/account/order?id=o-145')
  await expect(page.locator('.dash-head .st').first()).toHaveText(/Собирается/)
  await expect(page.locator('.alert-demo')).toContainText('склад отгрузит заказ')
  await expect(page.locator('.dash-head .st').first()).toHaveText(/Отгружен|Выполнен/, { timeout: 40_000 })

  // Заказ «На согласовании» у юрлица с просрочкой показывает, что погасить
  await page.goto('/account/order?id=o-147')
  await expect(page.getByText(/Согласование начнётся после погашения просрочки/)).toBeVisible()
  expect(errors).toEqual([])
})

test('заявка не застревает в «Менеджер готовит ответ»: доходит до отправленного предложения', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/login')
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })
  // Застрявшая заявка, как в старых сохранениях: статус «готовит ответ», следующий шаг не назначен
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('amina-db')!)
    db.requests.unshift({ id: 'r-stuck', number: 'ЗАП-26-0099', userId: db.session, kind: 'custom', subject: 'Изготовление на заказ', contact: { name: 'Ольга', phone: '+375', email: 'o@example.by' }, items: [], status: 'in_progress', createdAt: Date.now() })
    localStorage.setItem('amina-db', JSON.stringify(db))
  })
  await page.goto('/account/requests')
  const card = page.locator('.req-card', { hasText: 'ЗАП-26-0099' })
  await expect(card).toContainText('Менеджер готовит ответ')
  await expect(card).toContainText('Предложение отправлено', { timeout: 45_000 })
  await expect(card).toContainText('на o@example.by')
  expect(errors).toEqual([])
})
