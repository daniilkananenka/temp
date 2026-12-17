import { paidOf, type Order } from './model'

/** Статус заказа одной фразой (Figma комм. 2050235924) */
export function orderStatusLabel(o: Order): { label: string; tone: 'warn' | 'info' | 'good' | 'muted' } {
  const paid = paidOf(o) >= o.total - 0.005
  if (o.status === 'cancelled') return { label: 'Отменён', tone: 'muted' }
  if (o.status === 'done') return { label: 'Выполнен', tone: 'good' }
  if (o.status === 'shipped') return { label: o.delivery.pickup ? 'Готов к выдаче' : 'В пути', tone: 'good' }
  if (o.status === 'assembling') return { label: 'В сборке', tone: 'info' }
  if (o.status === 'invoiced' && !paid) return { label: 'Ожидает оплаты', tone: 'warn' }
  if (o.status === 'invoiced' && paid) return { label: 'Оплачен', tone: 'info' }
  return { label: 'На проверке', tone: 'info' }
}

/** Нужна ли кнопка «Оплатить»: не оплачен, по предоплате (ЕРИП или счёт) и не завершён/отменён (комм. 2050246758) */
export function orderNeedsPayment(o: Order): boolean {
  if (o.status === 'cancelled' || o.status === 'done') return false
  const paid = paidOf(o) >= o.total - 0.005
  if (paid) return false
  return o.payMethod === 'erip' || o.payMethod === 'invoice'
}

export const fmtOrderDate = (ts: number) =>
  new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
