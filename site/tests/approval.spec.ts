import { expect, test } from '@playwright/test'

/**
 * Отсрочку клиент нигде не выбирает и не видит как возможность: её вручную согласует менеджер по конкретному заказу.
 * На сайте она видна только у такого заказа — срок оплаты и просрочка, если она есть.
 */
test('отсрочка — только у заказа, где её дал менеджер: в оформлении и кабинете её нет, у заказа виден срок и просрочка', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/login')
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })

  // Кабинет и оформление: ни лимитов, ни «по договору», ни выбора отсрочки
  await expect(page.locator('main')).not.toContainText(/Доступно \d|лимит|По договору/)
  await page.goto('/catalog/gorshki-litye', { waitUntil: 'networkidle' })
  await page.locator('.pgrid button', { hasText: 'В корзину' }).first().click()
  await expect(page.getByText('Товар добавлен в корзину')).toBeVisible()
  await page.goto('/checkout', { waitUntil: 'networkidle' })
  // Покупатель — выбранный в шапке, сменить можно выпадающим списком
  await expect(page.getByRole('combobox', { name: 'Покупатель' })).toContainText('Зелёный питомник')
  await expect(page.getByText('По счёту, безналичный расчёт')).toBeVisible()
  await expect(page.locator('main')).not.toContainText(/отсрочк|Доступно \d|лимит|на согласовани/i)
  await expect(page.locator('input[name=payment]')).toHaveCount(0)
  // Просрочка по другому заказу новый заказ не держит: счёт формируется сразу
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await page.waitForURL(/\/account\/order\?id=/)
  await expect(page.locator('.progress')).toContainText('Ждёт оплаты')

  // Заказ с отсрочкой от менеджера: срок прошёл — видна просрочка
  const db = await page.evaluate(() => JSON.parse(localStorage.getItem('amina-db')!))
  const deferred = db.orders.filter((o: { payment: string }) => o.payment === 'deferral')
  expect(deferred).toHaveLength(1)
  await page.goto(`/account/order?id=${deferred[0].id}`, { waitUntil: 'networkidle' })
  await expect(page.locator('.progress li.late')).toHaveText('Оплата просрочена')
  await expect(page.getByText(/просрочка \d+ дн\./)).toBeVisible()
  await expect(page.getByText(/Отсрочка 30 дней после отгрузки — согласована менеджером/)).toBeVisible()
  await expect(page.locator('.dash-head')).toContainText('Просрочен')
  // Оплата закрывает просрочку
  await page.getByRole('button', { name: /Провести оплату/ }).click()
  await expect(page.locator('.progress li.late')).toHaveCount(0)
  await expect(page.locator('.progress')).toContainText('Оплачен')
  await expect(page.locator('.dash-head')).toContainText('Оплачен')
  expect(errors).toEqual([])
})

test('демо-заказ «Собирается» не застревает: сборка заканчивается отгрузкой', async ({ page }) => {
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
  const row = page.locator('.rrow', { hasText: 'ЗАП-26-0099' })
  await expect(row).toContainText('Менеджер готовит ответ')
  await expect(row).toContainText('Предложение отправлено', { timeout: 45_000 })
  await row.click()
  await expect(page.locator('.alert-ok')).toContainText('на o@example.by')
  expect(errors).toEqual([])
})
