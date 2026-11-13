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

test('баннеры на главной листаются стрелками и точками', async ({ page }) => {
  await page.goto('/')
  const track = page.locator('.banner-track')
  await track.scrollIntoViewIfNeeded()
  const dots = page.locator('.banner-dots button')
  expect(await dots.count()).toBeGreaterThan(1)
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true')
  await page.locator('.banner-car').hover()
  await page.getByRole('button', { name: 'Следующий баннер' }).click()
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(100)
  await dots.nth(0).click()
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true')
  // С первого назад — на последний
  await page.getByRole('button', { name: 'Предыдущий баннер' }).click()
  await expect(dots.last()).toHaveAttribute('aria-current', 'true')
  // С последнего вперёд — лента едет дальше вправо (на копию первого), а не отматывает всё влево, и встаёт на первый
  const last = await track.evaluate((t) => {
    const s = t.children
    return (s[s.length - 2] as HTMLElement).offsetLeft - (s[0] as HTMLElement).offsetLeft
  })
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(last - 2)
  await track.evaluate((t) => {
    ;(window as unknown as { minLeft: number }).minLeft = t.scrollLeft
    t.addEventListener('scroll', () => {
      const w = window as unknown as { minLeft: number }
      if (t.scrollLeft > 0) w.minLeft = Math.min(w.minLeft, t.scrollLeft)
    })
  })
  await page.getByRole('button', { name: 'Следующий баннер' }).click()
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true')
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeLessThan(2)
  // До прыжка на начало лента ни разу не уезжала левее последнего баннера
  expect(await page.evaluate(() => (window as unknown as { minLeft: number }).minLeft)).toBeGreaterThanOrEqual(last - 2)
})
