import type { CollectionConfig } from 'payload'
import { nobody, ownCustomerOnly } from '../access'
import { ORDER_STATUSES, REGION_OPTIONS } from '../lib/constants'
import { autoNumber } from '../lib/hooks'

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Заказ', plural: 'Заказы' },
  admin: {
    useAsTitle: 'number',
    // Не часть CMS: хранилище для корзины и личного кабинета на сайте.
    hidden: true,
  },
  access: {
    read: ownCustomerOnly,
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  hooks: {
    beforeChange: [autoNumber('orders', 'AM')],
  },
  fields: [
    { name: 'number', type: 'text', label: 'Номер', unique: true, index: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'status', type: 'select', label: 'Статус', required: true, defaultValue: 'new', options: ORDER_STATUSES, admin: { position: 'sidebar' } },
    { name: 'region', type: 'select', label: 'Страна', required: true, options: REGION_OPTIONS, admin: { position: 'sidebar' } },
    { name: 'customer', type: 'relationship', relationTo: 'customers', label: 'Клиент (кабинет)', admin: { position: 'sidebar' } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Состав',
          fields: [
            {
              name: 'items',
              type: 'array',
              label: 'Позиции',
              labels: { singular: 'Позиция', plural: 'Позиции' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'product', type: 'relationship', relationTo: 'products', label: 'Товар', admin: { width: '40%' } },
                    { name: 'qty', type: 'number', label: 'Кол-во', required: true, min: 1, admin: { width: '15%' } },
                    { name: 'unit', type: 'text', label: 'Ед.', admin: { width: '10%' } },
                    { name: 'unitPrice', type: 'number', label: 'Цена', admin: { width: '15%', description: 'Пусто — по запросу' } },
                    { name: 'lineTotal', type: 'number', label: 'Сумма', admin: { width: '20%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', label: 'Название на момент заказа', admin: { width: '70%' } },
                    { name: 'sku', type: 'text', label: 'Артикул', admin: { width: '30%' } },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'subtotal', type: 'number', label: 'Товары' },
                { name: 'customerDiscount', type: 'number', label: 'Скидка клиента, %' },
                { name: 'discountAmount', type: 'number', label: 'Скидка, сумма' },
                { name: 'deliveryCost', type: 'number', label: 'Доставка (предв.)' },
                { name: 'total', type: 'number', label: 'Итого' },
                { name: 'currency', type: 'text', label: 'Валюта' },
              ],
            },
          ],
        },
        {
          label: 'Покупатель',
          fields: [
            {
              name: 'buyer',
              type: 'group',
              label: false,
              fields: [
                {
                  name: 'type',
                  type: 'select',
                  label: 'Тип',
                  defaultValue: 'legal',
                  options: [
                    { label: 'Юрлицо / ИП', value: 'legal' },
                    { label: 'Физлицо', value: 'person' },
                  ],
                },
                { type: 'row', fields: [{ name: 'company', type: 'text', label: 'Организация / ФИО' }, { name: 'unp', type: 'text', label: 'УНП / ИНН / БИН' }] },
                { type: 'row', fields: [{ name: 'contactName', type: 'text', label: 'Контактное лицо' }, { name: 'phone', type: 'text', label: 'Телефон' }, { name: 'email', type: 'email', label: 'E-mail' }] },
                { name: 'address', type: 'text', label: 'Адрес доставки' },
              ],
            },
          ],
        },
        {
          label: 'Доставка и оплата',
          fields: [
            { type: 'row', fields: [{ name: 'deliveryMethod', type: 'text', label: 'Доставка' }, { name: 'paymentMethod', type: 'text', label: 'Оплата' }] },
            { name: 'comment', type: 'textarea', label: 'Комментарий клиента' },
          ],
        },
        {
          label: 'Запрошенная скидка',
          fields: [
            {
              name: 'approval',
              type: 'group',
              label: false,
              fields: [
                { name: 'requestedDiscount', type: 'number', label: 'Запрошенная доп. скидка, %' },
                { name: 'reason', type: 'textarea', label: 'Обоснование клиента' },
              ],
            },
          ],
        },
      ],
    },
  ],
}
