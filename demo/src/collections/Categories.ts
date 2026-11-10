import type { CollectionConfig } from 'payload'
import { contentEditors, isStaff } from '../access'
import { REGION_CODES, REGION_OPTIONS } from '../lib/constants'
import { invalidateCategoryTree, publicCategoryIds } from '../lib/category-tree'
import { slugFrom } from '../lib/hooks'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Категория', plural: 'Категории' },
  admin: {
    useAsTitle: 'title',
    group: 'Каталог',
    defaultColumns: ['title', 'parent', 'visibleIn', 'isInternal', 'sort'],
    description:
      'Если скрыть категорию в стране или отметить её служебной, вместе с ней скрываются все вложенные категории и их товары.',
  },
  access: {
    // Наружу — только категории, видимые хотя бы в одной стране с учётом всех родителей.
    // Проверять флаг только у самой категории недостаточно: подкатегория служебного раздела
    // утекла бы через API — ровно так сейчас открыты «03 Этикетки» на aminaplast.ru (Н1).
    read: async ({ req }) => {
      if (isStaff(req)) return true
      const ids = await publicCategoryIds(req.payload)
      return { id: { in: ids.length ? ids : [-1] } }
    },
    create: contentEditors,
    update: contentEditors,
    delete: contentEditors,
  },
  hooks: {
    afterChange: [() => invalidateCategoryTree()],
    afterDelete: [() => invalidateCategoryTree()],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    {
      name: 'slug',
      type: 'text',
      label: 'Адрес страницы',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Часть ссылки после /catalog/. Заполняется из названия автоматически.' },
      hooks: { beforeValidate: [slugFrom('title')] },
    },
    { name: 'parent', type: 'relationship', relationTo: 'categories', label: 'Входит в категорию', admin: { description: 'Пусто — категория верхнего уровня, она показывается в меню каталога.' } },
    { name: 'description', type: 'textarea', label: 'Короткое описание' },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Обложка' },
    {
      name: 'visibleIn',
      type: 'select',
      label: 'Показывать на сайтах',
      hasMany: true,
      defaultValue: [...REGION_CODES],
      options: REGION_OPTIONS,
      admin: { position: 'sidebar', description: 'Уберите страну, чтобы скрыть на её сайте категорию со всем содержимым.' },
    },
    {
      name: 'isInternal',
      type: 'checkbox',
      label: 'Служебная, не показывать на сайтах',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Для внутренних разделов: снабжение, логистика, разработка. Ни категория, ни её содержимое не появятся ни на одном сайте и в поиске.',
      },
    },
    { name: 'sort', type: 'number', label: 'Порядок', defaultValue: 100, admin: { position: 'sidebar', description: 'Чем меньше число, тем выше в списке.' } },
  ],
}
