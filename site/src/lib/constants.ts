export const REGION_CODES = ['by', 'ru', 'kz'] as const
export type RegionCode = (typeof REGION_CODES)[number]

export const REGION_OPTIONS = [
  { label: 'Беларусь (amina.by)', value: 'by' },
  { label: 'Россия (aminaplast.ru)', value: 'ru' },
  { label: 'Казахстан (aminaplast.kz)', value: 'kz' },
]

/** Поле цены товара для каждого региона — у каждой страны свой прайс, а не пересчёт по курсу (Н2). */
export const PRICE_FIELD: Record<RegionCode, 'priceBy' | 'priceRu' | 'priceKz'> = {
  by: 'priceBy',
  ru: 'priceRu',
  kz: 'priceKz',
}

export const ORDER_STATUSES = [
  { label: 'Новый', value: 'new' },
  { label: 'Ждёт расчёта цены', value: 'awaiting_price' },
  { label: 'На согласовании', value: 'awaiting_approval' },
  { label: 'Подтверждён', value: 'confirmed' },
  { label: 'Счёт выставлен', value: 'invoiced' },
  { label: 'Оплачен', value: 'paid' },
  { label: 'Отгружен', value: 'shipped' },
  { label: 'Выполнен', value: 'done' },
  { label: 'Отменён', value: 'cancelled' },
]

export const REQUEST_TYPES = [
  { label: 'Расчёт из калькулятора', value: 'calculator' },
  { label: 'Запрос цены', value: 'quote' },
  { label: 'Изготовление на заказ', value: 'custom' },
  { label: 'Обратный звонок', value: 'callback' },
]

export const REQUEST_STATUSES = [
  { label: 'Новая', value: 'new' },
  { label: 'В работе', value: 'in_progress' },
  { label: 'Отправлено предложение', value: 'offer_sent' },
  { label: 'Переведена в заказ', value: 'converted' },
  { label: 'Закрыта', value: 'closed' },
]

export const STAFF_ROLES = [
  { label: 'Администратор', value: 'admin' },
  { label: 'Контент-менеджер', value: 'marketing' },
]

export const UNITS = [
  { label: 'шт', value: 'шт' },
  { label: 'упак', value: 'упак' },
  { label: 'рулон', value: 'рулон' },
  { label: 'компл', value: 'компл' },
]

export const CUSTOMER_COOKIE = 'amina-customer'
export const REGION_COOKIE = 'amina-region'
export const CART_COOKIE = 'amina-cart'
