import { childrenOf, productsIn, topCategories, type Category } from './catalog'

/** Куда может вести баннер: разделы каталога и страницы сайта. Подборки добавляет сама CMS. Только для сервера. */
export const linkTargets = [
  { group: 'Страницы', items: [
    { href: '/catalog', label: 'Каталог' },
    { href: '/calculator', label: 'Калькулятор питомниковода' },
    { href: '/quick-order', label: 'Быстрый заказ по артикулам' },
    { href: '/news', label: 'Акции и новости' },
    { href: '/news?tab=promo', label: 'Акции' },
    { href: '/info/delivery', label: 'Доставка' },
    { href: '/info/payment', label: 'Оплата' },
    { href: '/info/how-to-order', label: 'Как сделать заказ' },
    { href: '/contacts', label: 'Контакты' },
    { href: '/info/custom', label: 'Изготовление на заказ' },
    { href: '/info/about', label: 'О производстве' },
  ] },
  { group: 'Разделы каталога', items: topCategories.flatMap((t) => [
    { href: `/catalog/${t.slug}`, label: t.title },
    ...childrenOf(t.slug).map((c) => ({ href: `/catalog/${c.slug}`, label: `— ${c.title}` })),
  ]) },
]

export type LinkTargets = typeof linkTargets

/** Разделы каталога со списком товаров — чтобы добавить раздел в подборку целиком. */
const section = (c: Category, sub: boolean) => ({ slug: c.slug, title: sub ? `— ${c.short}` : c.title, items: productsIn(c.slug).map((p) => p.slug) })
export const sectionItems = topCategories.flatMap((t) => [section(t, false), ...childrenOf(t.slug).map((c) => section(c, true))])

export type SectionItems = typeof sectionItems
