import { expect, test } from '@playwright/test'

/** Общие элементы интерфейса: свой выпадающий список вместо нативного и карусель баннеров. */

test('выпадающий список: фото и цена в пунктах, выбор мышью и с клавиатуры, Esc закрывает', async ({ page }) => {
  await page.goto('/calculator')
  const pot = page.locator('#c-pot')
  await expect(page.locator('select')).toHaveCount(0)
  await pot.click()
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  await expect(list.locator('.select-group').first()).toBeVisible()
  await expect(list.locator('[role=option] img').first()).toBeVisible()
  await expect(list.getByRole('option').first()).toContainText('/ шт')
  // Поиск внутри длинного списка
  await page.getByLabel('Найти в списке').fill('FD-10)')
  await list.getByRole('option').first().click()
  await expect(list).toBeHidden()
  await expect(pot).toContainText('FD-10)')
  await expect(pot).toBeFocused()
  // Клавиатура: открыть, вниз, Enter
  await pot.press('ArrowDown')
  await expect(list).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await expect(pot).not.toContainText('FD-10)')
  // Esc и клик мимо — закрывают без выбора
  const before = await pot.textContent()
  await pot.click()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await pot.click()
  await page.mouse.click(5, 5)
  await expect(list).toBeHidden()
  await expect(pot).toHaveText(before!)
})

test('выпадающий список: нажали на кнопке, отпустили над пунктом — ничего не выбрано', async ({ page }) => {
  await page.goto('/catalog/gorshki-i-kontejnery')
  const sort = page.getByRole('combobox', { name: 'Сортировка' })
  const box = await sort.boundingBox()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height + 60, { steps: 5 })
  await page.mouse.up()
  await expect(page).not.toHaveURL(/sort=/)
  await sort.click()
  await page.getByRole('option', { name: 'Сначала дешевле' }).click()
  await expect(page).toHaveURL(/sort=price/)
  await expect(sort).toHaveText(/Сначала дешевле/)
})

