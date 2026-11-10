import type { Access, FieldAccess, PayloadRequest } from 'payload'

type Role = 'admin' | 'marketing'
type AnyUser = { id: number | string; collection?: string; roles?: Role[] | null }

const user = (req: PayloadRequest) => req.user as unknown as AnyUser | null | undefined

export const isStaff = (req: PayloadRequest): boolean => user(req)?.collection === 'users'
export const isCustomer = (req: PayloadRequest): boolean => user(req)?.collection === 'customers'

/** Администратор проходит любую проверку ролей. */
export const hasRole = (req: PayloadRequest, ...roles: Role[]): boolean => {
  const u = user(req)
  if (!u || u.collection !== 'users') return false
  const r = u.roles || []
  return r.includes('admin') || roles.some((x) => r.includes(x))
}

export const anyone: Access = () => true
export const staffOnly: Access = ({ req }) => isStaff(req)
export const adminOnly: Access = ({ req }) => hasRole(req)
export const contentEditors: Access = ({ req }) => hasRole(req, 'marketing')

/** Только сам клиент и только свои документы (поле customer). Сотрудникам в CMS они не показываются. */
export const ownCustomerOnly: Access = ({ req }) => {
  const u = user(req)
  if (u && u.collection === 'customers') return { customer: { equals: u.id } }
  return false
}


/** Только просмотр: в админке нельзя создать, изменить или удалить. Сайт пишет через Local API с overrideAccess. */
export const nobody: Access = () => false
export const fieldReadOnly: FieldAccess = () => false
