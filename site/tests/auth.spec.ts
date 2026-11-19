import { expect, test, type Page } from '@playwright/test'

/**
 * Вход без пароля только по номеру телефона. Новый номер — кабинет создаётся сразу, без анкеты;
 * имя и организацию (по УНП или названию) спрашиваем при первом оформлении заказа.
 */

/** Код «приходит» уведомлением на экране — берём его оттуда */
async function codeFromNotice(page: Page) {
  const notice = page.locator('.code-notice')
  await expect(notice).toBeVisible()
  return (await notice.locator('b.mono').innerText()).trim()
}

test('новый номер: код — и сразу кабинет, без анкеты; повторный вход тем же номером', async ({ page }) => {
  await page.goto('/register')
  await page.fill('#contact', '8 029 123 45 67')
  await page.click('text=Получить код')
  await expect(page.getByText('Отправили SMS на')).toBeVisible()
  const code = await codeFromNotice(page)
  // Неверный код — ошибка и счётчик попыток
  await page.fill('.code-input', code === '000000' ? '111111' : '000000')
  await expect(page.getByText(/Неверный код. Осталось попыток: 4/)).toBeVisible()
  await page.fill('.code-input', code)
  await expect(page).toHaveURL(/\/account$/)
  // Имени ещё нет — показываем номер
  await expect(page.locator('.dash-user')).toContainText('+375 29 123-45-67')
  const db = await page.evaluate(() => JSON.parse(localStorage.getItem('amina-db')!))
  expect(db.users.at(-1)).toMatchObject({ email: '', name: '', phone: '+375 29 123-45-67', pass: '' })

  // Выход и повторный вход тем же номером в другом формате — в тот же кабинет
  await page.goto('/account/profile')
  await page.click('.dash-main button:has-text("Выйти")')
  await page.goto('/login')
  await page.fill('#contact', '+375291234567')
  await page.click('text=Получить код')
  await page.fill('.code-input', await codeFromNotice(page))
  await expect(page).toHaveURL(/\/account$/)
  const again = await page.evaluate(() => JSON.parse(localStorage.getItem('amina-db')!))
  expect(again.users).toHaveLength(db.users.length)
})

test('из корзины: номер и код прямо в оформлении, без страницы входа; организация по УНП, занятую выбрать нельзя', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/catalog/gorshki-litye', { waitUntil: 'networkidle' })
  await page.locator('.pgrid button', { hasText: 'В корзину' }).first().click()
  await expect(page.getByText('Товар добавлен в корзину')).toBeVisible()
  await page.goto('/checkout')
  await expect(page).toHaveURL(/\/checkout$/)
  // Пока номер не подтверждён — заказ не оформить
  await expect(page.getByRole('button', { name: 'Оформить заказ' })).toBeDisabled()
  await page.fill('#il-phone', '+375 33 765-43-21')
  await page.click('button:has-text("Получить код")')
  // Нажатие на SMS-уведомление подставляет код и подтверждает номер
  await page.locator('.code-notice').click()
  await expect(page.locator('#co-q')).toBeVisible()
  await expect(page).toHaveURL(/\/checkout$/)

  // Организация демо-кабинета уже на сайте — оформить на неё нельзя, ни по УНП, ни из поиска
  await page.fill('#co-q', '590123456')
  await expect(page.getByText(/«Зелёный питомник» уже зарегистрирована на сайте/)).toBeVisible()
  await page.fill('#co-q', 'питомник')
  // Поиск идёт в ЕГР; если он недоступен — в демо-реестр, это может занять несколько секунд
  await expect(page.locator('.lookup-hits button:has-text("Зелёный питомник")')).toBeDisabled({ timeout: 15_000 })

  // Без организации и имени заказ не уходит
  await page.locator('label.opt:has-text("Самовывоз")').first().click()
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await expect(page.getByText('Как к вам обращаться?')).toBeVisible()
  await page.fill('#uname', 'Пётр Фермер')
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await expect(page.getByText('Найдите организацию по УНП или названию')).toBeVisible()

  // Свободная — подставляется по полному УНП, ничего вручную
  await page.fill('#co-q', '193476520')
  await expect(page.locator('.lookup-picked')).toContainText('ООО «Новый сад»', { timeout: 15_000 })
  await page.getByRole('button', { name: 'Оформить заказ' }).click()
  await expect(page).toHaveURL(/\/account\/order\?id=.+&placed=1/)
  const db = await page.evaluate(() => JSON.parse(localStorage.getItem('amina-db')!))
  const me = db.users.find((u: { id: string }) => u.id === db.session)
  expect(me).toMatchObject({ name: 'Пётр Фермер', phone: '+375 33 765-43-21' })
  expect(db.companies.find((c: { taxId: string }) => c.taxId === '193476520')).toMatchObject({ userId: me.id, name: 'Новый сад', status: 'checking' })
})

test('уже зарегистрированный номер в оформлении: входит в свой кабинет, покупатель — его организация', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/login?demo=1')
  await expect(page).toHaveURL(/\/account$/, { timeout: 30_000 })
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('amina-db')!)
    d.session = null
    localStorage.setItem('amina-db', JSON.stringify(d))
  })
  await page.goto('/catalog/gorshki-litye', { waitUntil: 'networkidle' })
  await page.locator('.pgrid button', { hasText: 'В корзину' }).first().click()
  await page.goto('/checkout')
  await page.fill('#il-phone', '+375 29 000-00-00')
  await page.click('button:has-text("Получить код")')
  await page.locator('.code-notice').click()
  await expect(page.getByLabel('Покупатель')).toContainText('«Зелёный питомник»')
  await expect(page.locator('#co-q')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Оформить заказ' })).toBeEnabled()
})

test('вход по коду: только телефон, повторная отправка не чаще раза в минуту', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#contact', 'test@example.by')
  await page.click('text=Получить код')
  await expect(page.getByText(/мобильный номер Беларуси/)).toBeVisible()
  await page.fill('#contact', '12345')
  await page.click('text=Получить код')
  await expect(page.getByText(/мобильный номер Беларуси/)).toBeVisible()
  await page.fill('#contact', '+375 44 222-33-44')
  await page.click('text=Получить код')
  await page.click('text=Изменить номер')
  await page.fill('#contact', '+375 44 222-33-44')
  await page.click('text=Получить код')
  await expect(page.getByText(/Новый код можно запросить через \d+ с/)).toBeVisible()
})

test('приглашение в организацию по номеру: приглашённый входит этим номером и сразу видит организацию', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/login?demo=1')
  await expect(page).toHaveURL(/\/account$/, { timeout: 30_000 })
  await page.goto('/account/company?id=c-berry')
  await page.getByRole('button', { name: '+ пригласить' }).click()
  // Имя не спрашиваем — до первого входа сотрудник в списке «Участник», имя он укажет сам
  await expect(page.locator('#m-name')).toHaveCount(0)
  await page.fill('#m-phone', 'mariya@example.by')
  await page.getByRole('button', { name: 'Пригласить' }).click()
  await expect(page.getByText(/мобильный номер сотрудника/)).toBeVisible()
  await page.fill('#m-phone', '8 044 321 00 99')
  await page.getByRole('button', { name: 'Пригласить' }).click()
  await expect(page.locator('.members')).toContainText('+375 44 321-00-99')
  await expect(page.locator('.members')).toContainText('приглашён, ещё не заходил на сайт')
  await expect(page.locator('.members li').last()).toContainText('Участник')

  // Выходим и входим приглашённым номером — организация уже в кабинете
  await page.goto('/account/profile')
  await page.click('.dash-main button:has-text("Выйти")')
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/login')
  await page.fill('#contact', '+375443210099')
  await page.click('text=Получить код')
  await page.fill('.code-input', await codeFromNotice(page))
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.locator('main')).toContainText('«Ягодная долина»')
})
