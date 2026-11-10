import type { CollectionConfig } from 'payload'
import { anyone, contentEditors } from '../access'
import { slugFrom, stampEditor } from '../lib/hooks'

const SERVER = process.env.NEXT_PUBLIC_SERVER_URL || ''

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Страница', plural: 'Страницы' },
  admin: {
    useAsTitle: 'title',
    group: 'Контент',
    description: 'Информационные страницы сайта: о компании, доставка и оплата, изготовление на заказ.',
    defaultColumns: ['title', 'slug', 'updatedAt', 'lastEditedBy'],
    preview: (doc) => (doc?.slug ? `${SERVER}/info/${doc.slug}` : null),
  },
  versions: { maxPerDoc: 15 },
  access: { read: anyone, create: contentEditors, update: contentEditors, delete: contentEditors },
  hooks: { beforeChange: [stampEditor] },
  fields: [
    { name: 'title', type: 'text', label: 'Заголовок', required: true },
    { name: 'lead', type: 'textarea', label: 'Подзаголовок' },
    { name: 'content', type: 'richText', label: 'Текст страницы' },
    {
      name: 'showRegionTerms',
      type: 'checkbox',
      label: 'Добавить блок «оплата и доставка» текущей страны',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'showCustomForm',
      type: 'checkbox',
      label: 'Добавить форму заявки на изготовление',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Адрес страницы',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Часть ссылки после /info/. Заполняется из названия автоматически.' },
      hooks: { beforeValidate: [slugFrom('title')] },
    },
    { name: 'lastEditedBy', type: 'relationship', relationTo: 'users', label: 'Кто правил последним', admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.lastEditedBy) } },
  ],
}
