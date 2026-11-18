import fs from 'node:fs'
import { expect, test } from '@playwright/test'

/**
 * Поиск из шапки и CMS: маркетолог собирает подборку, публикует — она на главной, в шапке и в каталоге.
 * Правки живут в браузере маркетолога: у другого посетителя сайт прежний.
 */

test('поиск: «Все результаты» открывает выдачу по запросу, а не каталог', async ({ page }) => {
  await page.goto('/')
  const box = page.getByRole('combobox', { name: 'Поиск по каталогу' })
  await box.click()
  await box.fill('кассета')
  await page.getByRole('button', { name: /Все результаты по «кассета»/ }).click()
  await expect(page).toHaveURL(/\/search\?q=/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('«кассета»')
  await expect(box).toHaveValue('кассета')
  await expect(page.locator('.search-head')).toContainText(/Нашли \d+ товар/)
  const all = await page.locator('.pgrid .pcard').count()
  expect(all).toBeGreaterThan(5)
  // Раздел в выдаче сужает список и даёт перейти в раздел целиком
  await page.locator('.search-facets button').nth(1).click()
  expect(await page.locator('.pgrid .pcard').count()).toBeLessThan(all)
  await expect(page.getByRole('link', { name: 'открыть весь раздел' })).toHaveAttribute('href', /\/catalog\//)
  // Enter в поле поиска ведёт туда же
  await box.fill('агроткань')
  await box.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('«агроткань»')
  // Пустая выдача: подсказки и заявка менеджеру
  await box.fill('йцукен')
  await box.press('Enter')
  await expect(page.locator('.search-empty')).toContainText('ничего не нашлось')
})

test('исходные подборки: опубликованные на главной и в каталоге, черновик скрыт', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.coll-feature')).toContainText('Всё для клубники')
  await expect(page.locator('.colls-section .coll-tile')).toHaveCount(3)
  await expect(page.locator('.colls-section')).toContainText('Теплица и парник')
  await expect(page.locator('.colls-section')).not.toContainText('Хвойный питомник')
  await page.goto('/catalog')
  await expect(page.locator('.cat-section .coll-tile')).toHaveCount(4)
  await page.goto('/')
  await page.locator('.coll-feature').click()
  await expect(page).toHaveURL(/collection\?c=vsyo-dlya-klubniki/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Всё для клубники')
  await expect(page.locator('.pgrid .pcard')).toHaveCount(12)
  // Черновик по прямой ссылке не открывается, только предпросмотром
  await page.goto('/collection?c=hvojnyj-pitomnik')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Подборка больше не действует')
  await page.goto('/collection?c=hvojnyj-pitomnik&preview=1')
  await expect(page.locator('.coll-preview')).toContainText('Черновик')
})

test('маркетолог собирает подборку и публикует: она на главной и в каталоге; у других сайт прежний', async ({ page, browser }) => {
  await page.goto('/admin')
  await page.getByRole('link', { name: 'Новая подборка' }).click()
  await page.getByLabel('Название').fill('Всё для томатов')
  await expect(page.getByLabel('Адрес страницы')).toHaveValue('vsyo-dlya-tomatov')
  await page.getByLabel('Подзаголовок').fill('Кассеты и горшки для рассады томатов')
  await page.getByLabel('Найти товар').fill('кассета 54')
  await page.locator('.adm-results li').first().getByRole('button', { name: 'Добавить' }).click()
  await page.getByLabel('Найти товар').fill('горшок литой')
  await page.getByRole('button', { name: /Добавить все/ }).click()
  const n = await page.locator('.adm-items li').count()
  expect(n).toBeGreaterThan(3)

  // Без товаров опубликовать нельзя — проверяем, что с товарами можно
  await page.getByRole('button', { name: 'Опубликовать' }).click()
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(page.locator('.toast').first()).toContainText('уже на сайте')
  await expect(page).toHaveURL(/admin\/collection\?id=/)

  await page.goto('/')
  await expect(page.locator('.coll-feature')).toContainText('Всё для томатов')
  await expect(page.locator('.colls-section .coll-tile').first()).toContainText('Всё для клубники')
  await page.locator('.coll-feature').click()
  await page.waitForURL(/\/collection\?c=/, { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Всё для томатов')
  await expect(page.locator('.found b')).toHaveText(String(n))
  await page.goto('/catalog')
  await expect(page.locator('.cat-section').first()).toContainText('Всё для томатов')

  // Другой посетитель (свой браузер) правок не видит
  const other = await browser.newPage()
  await other.goto('/')
  await expect(other.locator('.coll-feature')).toContainText('Всё для клубники')
  await expect(other.locator('body')).not.toContainText('Всё для томатов')
  await other.close()

  // Снять с публикации — пропадает с сайта
  await page.goto('/admin')
  await page.getByRole('link', { name: 'Всё для томатов' }).click()
  await page.getByRole('button', { name: 'Черновик' }).click()
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await page.goto('/')
  await expect(page.locator('body')).not.toContainText('Всё для томатов')
})

test('баннеры: скрытый баннер пропадает с главной, сброс возвращает исходный вид', async ({ page }) => {
  await page.goto('/')
  const before = await page.locator('.banner').count()
  expect(before).toBeGreaterThan(1)
  await page.goto('/admin/banners')
  await page.locator('.adm-banners li').first().locator('.adm-switch').click()
  await page.goto('/')
  await expect(page.locator('.banner')).toHaveCount(before - 1)

  await page.goto('/admin')
  await page.getByRole('button', { name: 'Сбросить все правки' }).click()
  await page.getByRole('button', { name: 'Вернуть' }).click()
  await page.goto('/')
  await expect(page.locator('.banner')).toHaveCount(before)
})

test('порядок подборок — перетаскиванием: первая отмеченная «на главной» становится крупной', async ({ page }) => {
  await page.goto('/admin')
  const titles = page.locator('.adm-row-title a')
  await expect(titles.first()).toHaveText('Всё для клубники')
  const grip = await page.locator('.adm-row').nth(2).locator('.adm-grip').boundingBox()
  const top = await page.locator('.adm-row').nth(0).boundingBox()
  await page.mouse.move(grip!.x + grip!.width / 2, grip!.y + grip!.height / 2)
  await page.mouse.down()
  await page.mouse.move(grip!.x + grip!.width / 2, top!.y + 4, { steps: 12 })
  await page.mouse.up()
  await expect(titles.first()).toHaveText('Старт сезона рассады')
  await expect(page).toHaveURL(/\/admin$/)
  // С клавиатуры: ручка в фокусе, стрелка вниз
  await page.locator('.adm-row').nth(0).locator('.adm-grip').focus()
  await page.keyboard.press('ArrowDown')
  await expect(titles.nth(1)).toHaveText('Старт сезона рассады')
  await page.goto('/')
  await expect(page.locator('.coll-feature .coll-title')).toHaveText('Всё для клубники')
})

test('цвет — свойство товара: снятая в CMS отметка убирает выбор цвета у этого товара, у соседнего остаётся', async ({ page }) => {
  const catalog = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8')) as { products: { slug: string; name: string; sku: string | null; kind: string; material?: string }[] }
  const [a, b] = catalog.products.filter((p) => p.kind === 'gorshki-litye' && p.material && p.sku)
  await page.goto('/product/' + a.slug)
  await expect(page.locator('.swatches')).toBeVisible()
  await page.goto('/admin/colors')
  await page.locator('.adm-search input').fill(a.sku!)
  const row = page.locator('.adm-colored li', { hasText: a.name }).first()
  await expect(row.locator('.adm-switch')).toContainText('В цвете')
  await row.locator('.adm-switch').click()
  await expect(row.locator('.adm-switch')).toContainText('Только чёрный')
  await expect(row).toContainText('изменено вручную')
  await page.goto('/product/' + a.slug)
  await expect(page.locator('.buybox')).toBeVisible()
  await expect(page.locator('.swatches')).toHaveCount(0)
  await page.goto('/product/' + b.slug)
  await expect(page.getByRole('radio', { name: 'Терракотовый' })).toBeVisible()
})
