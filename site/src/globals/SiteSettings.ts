import type { GlobalConfig } from 'payload'
import { anyone, contentEditors } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Главная страница',
  admin: { group: 'Контент', description: 'Тексты и подборки главной страницы — общие для всех стран.' },
  access: { read: anyone, update: contentEditors },
  fields: [
    {
      type: 'collapsible',
      label: 'Первый экран',
      fields: [
        { name: 'heroEyebrow', type: 'text', label: 'Надзаголовок', admin: { description: 'Короткая строка мелким шрифтом над заголовком.' } },
        { name: 'heroTitle', type: 'textarea', label: 'Заголовок', required: true },
        { name: 'heroLead', type: 'textarea', label: 'Подзаголовок' },
        { name: 'heroProducts', type: 'relationship', relationTo: 'products', hasMany: true, maxRows: 3, label: 'Товары на первом экране (до 3)' },
      ],
    },
    {
      name: 'steps',
      type: 'array',
      label: 'Как мы работаем (шаги)',
      labels: { singular: 'Шаг', plural: 'Шаги' },
      maxRows: 5,
      fields: [
        { name: 'title', type: 'text', label: 'Шаг', required: true },
        { name: 'text', type: 'textarea', label: 'Пояснение' },
      ],
    },
    { name: 'featured', type: 'relationship', relationTo: 'products', hasMany: true, label: 'Популярные позиции', admin: { description: 'Если пусто — берутся товары с отметкой «Показывать на главной».' } },
  ],
}
