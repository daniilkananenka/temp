import type { CollectionConfig } from 'payload'
import { contentEditors, isStaff } from '../access'
import { REGION_CODES, REGION_OPTIONS, UNITS } from '../lib/constants'
import { publicCategoryIds } from '../lib/category-tree'
import { slugFrom, stampEditor } from '../lib/hooks'

const SERVER = process.env.NEXT_PUBLIC_SERVER_URL || ''

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Товар', plural: 'Товары' },
  admin: {
    useAsTitle: 'name',
    group: 'Каталог',
    defaultColumns: ['name', 'sku', 'category', 'visibleIn', 'updatedAt'],
    listSearchableFields: ['name', 'sku'],
    pagination: { defaultLimit: 25 },
    preview: (doc) => (doc?.slug ? `${SERVER}/product/${doc.slug}` : null),
    description: 'Изменения появляются на сайте сразу после сохранения. Прошлые версии карточки можно посмотреть и вернуть во вкладке «Версии».',
  },
  defaultSort: 'name',
  versions: { maxPerDoc: 25 },
  access: {
    // Наружу отдаём только товары из публичных категорий — служебные позиции не утекут через API (Н1).
    read: async ({ req }) => {
      if (isStaff(req)) return true
      const ids = await publicCategoryIds(req.payload)
      return { category: { in: ids.length ? ids : [-1] } }
    },
    create: contentEditors,
    update: contentEditors,
    delete: contentEditors,
  },
  hooks: { beforeChange: [stampEditor] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Основное',
          fields: [
            { name: 'name', type: 'text', label: 'Название', required: true },
            {
              type: 'row',
              fields: [
                { name: 'sku', type: 'text', label: 'Артикул', index: true, admin: { width: '40%' } },
                {
                  name: 'category',
                  type: 'relationship',
                  relationTo: 'categories',
                  label: 'Категория',
                  required: true,
                  admin: { width: '60%' },
                },
              ],
            },
            {
              name: 'images',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              label: 'Фотографии',
              admin: { description: 'Первое фото показывается в каталоге. Уменьшать файлы заранее не нужно — сайт сам подготовит лёгкие версии.' },
            },
            { name: 'description', type: 'richText', label: 'Описание' },
          ],
        },
        {
          label: 'Упаковка',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'unit', type: 'select', label: 'Единица', options: UNITS, defaultValue: 'шт', admin: { width: '33%' } },
                { name: 'minOrder', type: 'number', label: 'Минимальный заказ', min: 1, defaultValue: 1, admin: { width: '33%' } },
                { name: 'palletQty', type: 'number', label: 'Штук на паллете', min: 0, admin: { width: '33%' } },
              ],
            },
          ],
        },
        {
          label: 'Характеристики',
          fields: [
            {
              name: 'specs',
              type: 'array',
              label: 'Таблица характеристик',
              labels: { singular: 'Параметр', plural: 'Параметры' },
              admin: { description: 'Показывается покупателю в карточке товара: слева название параметра, справа значение.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', label: 'Название', required: true, admin: { width: '50%' } },
                    { name: 'value', type: 'text', label: 'Значение', required: true, admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'tech',
              type: 'group',
              label: 'Параметры для фильтров и калькулятора',
              admin: { description: 'Покупатель не видит их списком: по ним работают фильтры каталога и калькулятор. Заполняйте только то, что относится к товару.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'volume', type: 'number', label: 'Объём, л' },
                    { name: 'diameter', type: 'number', label: 'Диаметр/ширина, см' },
                    { name: 'height', type: 'number', label: 'Высота, см' },
                    {
                      name: 'shape',
                      type: 'select',
                      label: 'Форма',
                      options: [
                        { label: 'Круглый', value: 'round' },
                        { label: 'Квадратный', value: 'square' },
                        { label: 'Высокий', value: 'tall' },
                      ],
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'cells', type: 'number', label: 'Ячеек в кассете' },
                    { name: 'cellVolume', type: 'number', label: 'Объём ячейки, л' },
                    { name: 'length', type: 'number', label: 'Длина кассеты, см' },
                    { name: 'packQty', type: 'number', label: 'Штук в упаковке' },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'packKg', type: 'number', label: 'Фасовка, кг' },
                    { name: 'packL', type: 'number', label: 'Фасовка, л' },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'rollWidth', type: 'number', label: 'Ширина рулона, м' },
                    { name: 'rollLength', type: 'number', label: 'Длина рулона, м' },
                    { name: 'density', type: 'number', label: 'Плотность, г/м²' },
                    { name: 'gtin', type: 'text', label: 'GTIN (штрихкод)' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Адрес страницы',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Часть ссылки после /product/. Заполняется из названия автоматически.' },
      hooks: { beforeValidate: [slugFrom('name')] },
    },
    {
      name: 'visibleIn',
      type: 'select',
      label: 'Продаётся в странах',
      hasMany: true,
      defaultValue: [...REGION_CODES],
      options: REGION_OPTIONS,
      admin: { position: 'sidebar', description: 'На сайтах каких стран показывать товар. Если категория товара в стране скрыта, товар там тоже не появится.' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Показывать на главной',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'В блоке «Популярные позиции», если там не выбраны товары вручную.' },
    },
    {
      name: 'sourceUrl',
      type: 'text',
      label: 'Карточка на нынешнем сайте',
      admin: { position: 'sidebar', readOnly: true, description: 'Откуда перенесён товар — для сверки.' },
    },
    {
      name: 'lastEditedBy',
      type: 'relationship',
      relationTo: 'users',
      label: 'Кто правил последним',
      admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.lastEditedBy) },
    },
    // Цены и наличие в CMS не редактируются: в боевой версии они приходят из учётной системы.
    // В демо значения заполнены сидом и в админке не показываются.
    { name: 'priceBy', type: 'number', min: 0, admin: { hidden: true } },
    { name: 'priceRu', type: 'number', min: 0, admin: { hidden: true } },
    { name: 'priceKz', type: 'number', min: 0, admin: { hidden: true } },
    {
      name: 'availability',
      type: 'select',
      defaultValue: 'in_stock',
      options: [
        { label: 'В наличии', value: 'in_stock' },
        { label: 'Под заказ', value: 'to_order' },
      ],
      admin: { hidden: true },
    },
    {
      name: 'priceSource',
      type: 'select',
      defaultValue: 'demo',
      options: [
        { label: 'Реальная цена с сайта', value: 'site' },
        { label: 'Демо-цена (иллюстрация)', value: 'demo' },
      ],
      admin: { hidden: true },
    },
  ],
}
