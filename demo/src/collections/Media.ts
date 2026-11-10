import type { CollectionConfig } from 'payload'
import { anyone, contentEditors } from '../access'

/**
 * Медиатека. Каждое загруженное фото автоматически пережимается в WebP нужных размеров (Н11:
 * сейчас на сайтах только PNG/JPG, баннеры 600+ КБ уходят и на телефон).
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Файл', plural: 'Медиатека' },
  admin: {
    group: 'Контент',
    defaultColumns: ['filename', 'alt', 'filesize', 'updatedAt'],
    description: 'Все фото и картинки сайта. Большие файлы можно загружать как есть — сайт сам сделает лёгкие версии.',
  },
  access: { read: anyone, create: contentEditors, update: contentEditors, delete: contentEditors },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/*'],
    adminThumbnail: 'card',
    imageSizes: [
      {
        name: 'card',
        width: 520,
        height: 520,
        fit: 'inside',
        withoutEnlargement: true,
        formatOptions: { format: 'webp', options: { quality: 82 } },
      },
      {
        name: 'wide',
        width: 1600,
        fit: 'inside',
        withoutEnlargement: true,
        formatOptions: { format: 'webp', options: { quality: 80 } },
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Что на картинке',
      required: true,
      admin: { description: 'Короткое описание для поисковиков и незрячих посетителей, например «Горшок IC-35b, вид сбоку».' },
    },
  ],
}
