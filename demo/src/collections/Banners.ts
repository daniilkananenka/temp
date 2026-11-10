import type { CollectionConfig } from 'payload'
import { anyone, contentEditors } from '../access'
import { REGION_CODES, REGION_OPTIONS } from '../lib/constants'

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Баннер', plural: 'Баннеры' },
  admin: {
    useAsTitle: 'title',
    group: 'Контент',
    defaultColumns: ['title', 'active', 'visibleIn', 'sort'],
    description: 'Слайдер «Акции и новинки» на главной. Один баннер можно показать в нескольких странах.',
  },
  access: { read: anyone, create: contentEditors, update: contentEditors, delete: contentEditors },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true, admin: { description: 'Видно в админке; его же зачитывает экранный диктор незрячим посетителям.' } },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Картинка', required: true, admin: { description: 'Рекомендуемый размер — 1920 × 540 пикселей.' } },
    { name: 'link', type: 'text', label: 'Ссылка', admin: { description: 'Куда ведёт клик по баннеру, например /catalog/kassety' } },
    { name: 'active', type: 'checkbox', label: 'Показывать', defaultValue: true, admin: { position: 'sidebar' } },
    {
      name: 'visibleIn',
      type: 'select',
      label: 'Показывать в странах',
      hasMany: true,
      defaultValue: [...REGION_CODES],
      options: REGION_OPTIONS,
      admin: { position: 'sidebar' },
    },
    { name: 'sort', type: 'number', label: 'Порядок', defaultValue: 100, admin: { position: 'sidebar', description: 'Чем меньше число, тем раньше в слайдере.' } },
  ],
}
