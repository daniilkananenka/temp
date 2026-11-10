import type { CollectionConfig } from 'payload'
import { adminOnly, hasRole, isStaff, staffOnly } from '../access'
import { STAFF_ROLES } from '../lib/constants'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Сотрудник', plural: 'Сотрудники' },
  auth: { tokenExpiration: 60 * 60 * 12 },
  admin: {
    useAsTitle: 'name',
    group: 'Доступ',
    defaultColumns: ['name', 'email', 'roles'],
    description:
      'У каждого сотрудника свой вход: в карточках видно, кто правил последним, а доступ ушедшего сотрудника закрывается без смены паролей остальным.',
  },
  access: {
    admin: ({ req }) => isStaff(req),
    read: staffOnly,
    create: adminOnly,
    update: ({ req, id }) => hasRole(req) || (isStaff(req) && req.user?.id === id),
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', label: 'Имя', required: true },
    {
      name: 'roles',
      type: 'select',
      label: 'Роли',
      hasMany: true,
      required: true,
      defaultValue: ['marketing'],
      options: STAFF_ROLES,
      saveToJWT: true,
      access: { update: ({ req }) => hasRole(req) },
      admin: { description: 'Контент-менеджер — каталог, баннеры, страницы, калькулятор. Администратор — ещё страны и сотрудники.' },
    },
  ],
}
