import type { CollectionConfig } from 'payload'
import { nobody } from '../access'
import { REGION_OPTIONS } from '../lib/constants'

export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Клиент', plural: 'Клиенты (B2B)' },
  auth: { tokenExpiration: 60 * 60 * 24 * 7 },
  // Не часть CMS: учётные записи для входа в личный кабинет на сайте.
  admin: { hidden: true, useAsTitle: 'company' },
  access: {
    read: ({ req }) => {
      const u = req.user as { id?: number; collection?: string } | null
      if (u?.collection === 'customers' && u.id) return { id: { equals: u.id } }
      return false
    },
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'company', type: 'text', label: 'Организация', required: true },
        { name: 'unp', type: 'text', label: 'УНП / ИНН / БИН' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'contactName', type: 'text', label: 'Контактное лицо' },
        { name: 'phone', type: 'text', label: 'Телефон' },
      ],
    },
    { name: 'legalAddress', type: 'text', label: 'Юридический адрес' },
    {
      name: 'region',
      type: 'select',
      label: 'Страна',
      required: true,
      defaultValue: 'by',
      options: REGION_OPTIONS,
      admin: { position: 'sidebar' },
    },
    {
      name: 'discount',
      type: 'number',
      label: 'Индивидуальная скидка, %',
      min: 0,
      max: 40,
      defaultValue: 0,
      admin: { position: 'sidebar', description: 'Применяется автоматически ко всем заказам клиента.' },
    },
    {
      name: 'manager',
      type: 'group',
      label: 'Персональный менеджер',
      fields: [
        { name: 'name', type: 'text', label: 'Имя' },
        { name: 'phone', type: 'text', label: 'Телефон' },
        { name: 'email', type: 'email', label: 'E-mail' },
      ],
    },
  ],
}
