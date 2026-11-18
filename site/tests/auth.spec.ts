import { expect, test, type Page } from '@playwright/test'

/** Вход без пароля: код на e-mail или телефон, новичок выбирает — частное лицо или организация/ИП. */

/** Код «приходит» уведомлением на экране — берём его оттуда */
async function codeFromNotice(page: Page) {
  const notice = page.locator('.code-notice')
  await expect(notice).toBeVisible()
  return (await notice.locator('b.mono').innerText()).trim()
}

test('частное лицо по телефону: код, анкета, кабинет без организаций и взаиморасчётов', async ({ page }) => {
  await page.goto('/register')
  await page.fill('#contact', '8 029 123 45 67')
  await page.click('text=Получить код')
  await expect(page.getByText('Отправили SMS на')).toBeVisible()
  const code = await codeFromNotice(page)
  // Неверный код — ошибка и счётчик попыток
  await page.fill('.code-input', code === '000000' ? '111111' : '000000')
  await expect(page.getByText(/Неверный код. Осталось попыток: 4/)).toBeVisible()
  await page.fill('.code-input', code)
  await expect(page.getByRole('heading', { name: 'Вы у нас впервые' })).toBeVisible()
  await expect(page.getByText('+375 29 123-45-67')).toBeVisible()
  await page.click('.buyer-opt:has-text("Частное лицо")')
  await expect(page.getByLabel(/E-mail/)).not.toHaveAttribute('required', '')
  await page.fill('#a-name', 'Анна Садовая')
  await page.click('button:has-text("Готово")')
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByText('Вы покупаете как частное лицо')).toBeVisible()
  await expect(page.locator('.dash-nav')).not.toContainText('Взаиморасчёты')
  await expect(page.locator('.dash-user')).toContainText('Частное лицо')

  // Выход и повторный вход тем же номером в другом формате — без анкеты, сразу в кабинет
  await page.goto('/account/profile')
  await page.click('.dash-main button:has-text("Выйти")')
  await page.goto('/login')
  await page.fill('#contact', '+375291234567')
  await page.click('text=Получить код')
  await page.fill('.code-input', await codeFromNotice(page))
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.locator('.dash-user')).toContainText('Анна Садовая')
})

test('организация по e-mail: после кода — реквизиты, оформление начинается с организации', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#contact', 'Zakup@Ferma.by')
  await page.click('text=Получить код')
  await expect(page.getByText('Отправили письмо на')).toBeVisible()
  // Нажатие на уведомление только подставляет код, подтверждает человек сам
  await page.locator('.code-notice').click()
  await expect(page.locator('.code-input')).toHaveValue(/^\d{6}$/)
  await expect(page.getByRole('heading', { name: 'Введите код' })).toBeVisible()
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Вы у нас впервые' })).toBeVisible()
  await page.click('.buyer-opt:has-text("Организация или ИП")')
  await page.fill('#a-name', 'Пётр Фермер')
  await page.fill('#a-phone', '+375 33 765-43-21')
  await page.click('text=Дальше: реквизиты организации')
  await expect(page).toHaveURL(/companies\/new\?onboarding=1/)
  await expect(page.getByRole('heading', { name: 'На какую организацию будете заказывать?' })).toBeVisible()
  await expect(page.locator('#cf-email')).toHaveCount(0)
  const db = await page.evaluate(() => JSON.parse(localStorage.getItem('amina-db')!))
  expect(db.users.at(-1)).toMatchObject({ email: 'zakup@ferma.by', phone: '+375 33 765-43-21', buyer: 'business', pass: '' })
})

test('вход по коду: неверный формат и повторная отправка не чаще раза в минуту', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#contact', '12345')
  await page.click('text=Получить код')
  await expect(page.getByText(/мобильный номер Беларуси/)).toBeVisible()
  await page.fill('#contact', 'test@example.by')
  await page.click('text=Получить код')
  await expect(page.getByText(/Отправить снова через \d+ с/)).toBeVisible()
  await page.click('text=Изменить e-mail')
  await expect(page.locator('#contact')).toBeVisible()
})
