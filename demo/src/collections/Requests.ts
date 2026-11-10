import type { CollectionConfig } from 'payload'
import { nobody, ownCustomerOnly } from '../access'
import { REGION_OPTIONS, REQUEST_STATUSES, REQUEST_TYPES } from '../lib/constants'
import { autoNumber } from '../lib/hooks'

/**
 * Заявки: расчёты из калькулятора, запросы цены, изготовление на заказ, обратный звонок.
 * Сейчас заявки калькулятора уходят письмом через formsubmit.co (США) и нигде не учитываются (Н3).
 */
export const Requests: CollectionConfig = {
  slug: 'requests',
  labels: { singular: 'Заявка', plural: 'Заявки' },
  admin: {
    useAsTitle: 'number',
    // Не часть CMS: хранилище для заявок с сайта и истории в личном кабинете.
    hidden: true,
  },
  access: { read: ownCustomerOnly, create: nobody, update: nobody, delete: nobody },
  hooks: { beforeChange: [autoNumber('requests', 'ЗАП')] },
  fields: [
    { name: 'number', type: 'text', label: 'Номер', unique: true, index: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'type', type: 'select', label: 'Тип', required: true, options: REQUEST_TYPES, admin: { position: 'sidebar' } },
    { name: 'status', type: 'select', label: 'Статус', required: true, defaultValue: 'new', options: REQUEST_STATUSES, admin: { position: 'sidebar' } },
    { name: 'region', type: 'select', label: 'Страна', required: true, options: REGION_OPTIONS, admin: { position: 'sidebar' } },
    { name: 'customer', type: 'relationship', relationTo: 'customers', label: 'Клиент (кабинет)', admin: { position: 'sidebar' } },
    { name: 'subject', type: 'text', label: 'Тема', required: true },
    {
      name: 'contact',
      type: 'group',
      label: 'Контакт',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', label: 'Имя' },
            { name: 'company', type: 'text', label: 'Организация' },
            { name: 'phone', type: 'text', label: 'Телефон' },
            { name: 'email', type: 'email', label: 'E-mail' },
          ],
        },
      ],
    },
    { name: 'message', type: 'textarea', label: 'Сообщение' },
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
            { name: 'qty', type: 'number', label: 'Кол-во', admin: { width: '15%' } },
            { name: 'unit', type: 'text', label: 'Ед.', admin: { width: '10%' } },
            { name: 'note', type: 'text', label: 'Как посчитано', admin: { width: '35%' } },
          ],
        },
        { name: 'name', type: 'text', label: 'Название' },
      ],
    },
    {
      name: 'calc',
      type: 'group',
      label: 'Параметры расчёта',
      admin: { condition: (data) => data?.type === 'calculator' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'crop', type: 'text', label: 'Культура' },
            { name: 'method', type: 'text', label: 'Технология' },
            { name: 'area', type: 'number', label: 'Площадь, га' },
            { name: 'plants', type: 'number', label: 'Растений' },
            { name: 'estimate', type: 'number', label: 'Оценка суммы' },
            { name: 'currency', type: 'text', label: 'Валюта' },
          ],
        },
      ],
    },
    { name: 'source', type: 'text', label: 'Страница-источник', admin: { readOnly: true } },
  ],
}
