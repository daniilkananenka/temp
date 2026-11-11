import { expect, test } from '@playwright/test'

/** Изготовление на заказ: файлы к заявке и просмотр заявки целиком. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

test('заявка на изготовление с файлами: файлы видны и открываются в заявке', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/login')
  await page.click('.demo-btn')
  await expect(page.getByText('Зелёный питомник').first()).toBeVisible({ timeout: 15_000 })

  await page.goto('/info/custom')
  await page.locator('input[type=file]').setInputFiles([
    { name: 'чертёж.png', mimeType: 'image/png', buffer: PNG },
    { name: 'ТЗ.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 demo') },
    { name: 'смета.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('PK demo') },
  ])
  await expect(page.locator('.files-list li')).toHaveCount(3)
  // Перетаскивание в зону: файл добавляется в тот же список
  const dt = await page.evaluateHandle(() => {
    const d = new DataTransfer()
    d.items.add(new File(['образец'], 'фото образца.jpg', { type: 'image/jpeg' }))
    return d
  })
  const zone = page.locator('.dropzone')
  await zone.dispatchEvent('dragenter', { dataTransfer: dt })
  await expect(zone).toHaveClass(/drag/)
  await expect(zone).toContainText('Отпустите, чтобы прикрепить')
  await zone.dispatchEvent('drop', { dataTransfer: dt })
  await expect(zone).not.toHaveClass(/drag/)
  await expect(page.locator('.files-list li')).toHaveCount(4)
  await page.getByRole('button', { name: 'Убрать фото образца.jpg' }).click()
  await expect(page.locator('.files-list li')).toHaveCount(3)
  // Лишний файл убирается из списка
  await page.locator('input[type=file]').setInputFiles([{ name: 'лишний.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }])
  await page.getByRole('button', { name: 'Убрать лишний.txt' }).click()
  await expect(page.locator('.files-list li')).toHaveCount(3)
  await page.fill('#custom-message', 'Кашпо 5 л с логотипом, 2000 шт, к марту')
  await page.getByRole('button', { name: 'Отправить заявку' }).click()
  await expect(page.locator('.files-list li')).toHaveCount(0)

  await page.goto('/account/requests')
  const row = page.locator('.rrow').first()
  await expect(row).toContainText('Изготовление на заказ')
  await expect(row).toContainText('файлов: 3')
  await row.click()
  await expect(page).toHaveURL(/\/account\/request\?id=/)
  await expect(page.locator('.req-message')).toHaveText('Кашпо 5 л с логотипом, 2000 шт, к марту')
  const files = page.locator('.req-file')
  await expect(files).toHaveCount(3)
  await expect(files.filter({ hasText: 'чертёж.png' }).locator('img')).toBeVisible()
  await expect(files.filter({ hasText: 'ТЗ.pdf' }).getByRole('link', { name: 'Скачать' })).toHaveAttribute('href', /^blob:/)
  // «Открыть» — только для того, что браузер покажет сам: картинки и PDF
  await expect(files.filter({ hasText: 'ТЗ.pdf' }).getByRole('link', { name: 'Открыть' })).toBeVisible()
  await expect(files.filter({ hasText: 'чертёж.png' }).getByRole('link', { name: 'Открыть', exact: true })).toBeVisible()
  await expect(files.filter({ hasText: 'смета.docx' }).getByRole('link', { name: 'Открыть', exact: true })).toHaveCount(0)
  await expect(files.filter({ hasText: 'смета.docx' }).getByRole('link', { name: 'Скачать' })).toBeVisible()
  await expect(page.locator('.feed')).toContainText('Заявка отправлена · файлов: 3')
})
