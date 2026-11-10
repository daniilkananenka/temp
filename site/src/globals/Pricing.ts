import type { GlobalConfig } from 'payload'
import { anyone, nobody } from '../access'

export const Pricing: GlobalConfig = {
  slug: 'pricing',
  label: 'Ценовые правила',
  // Не часть CMS: скидки от объёма приходят из учётной системы, здесь — значения для демо.
  admin: { hidden: true },
  access: { read: anyone, update: nobody },
  fields: [
    {
      name: 'tiers',
      type: 'array',
      label: 'Скидка от количества',
      labels: { singular: 'Порог', plural: 'Пороги' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'minQty', type: 'number', label: 'От, шт', required: true },
            { name: 'discount', type: 'number', label: 'Скидка, %', required: true },
          ],
        },
      ],
    },
    {
      name: 'managerLimit',
      type: 'number',
      label: 'Доп. скидка без согласования, %',
      admin: { hidden: true },
      defaultValue: 3,
    },
  ],
}
