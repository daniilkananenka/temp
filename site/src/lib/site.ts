/**
 * Сайт для Беларуси (amina.by): контакты, склад, юрлицо Amina, валюта и доставка.
 * Контакты, склад и юрлицо — со страниц amina.by (analysis/recon). Тарифы доставки — демо.
 */
export type Phone = { label: string; display: string; tel: string; kind: 'phone' | 'viber' | 'whatsapp' }
export type DeliveryMethod = { code: string; title: string; baseCost: number; perKg: number; note: string; pickup?: boolean }

export type Site = {
  name: string
  nameIn: string
  domain: string
  currency: string
  symbol: string
  digits: number
  phones: Phone[]
  emails: { label: string; email: string }[]
  warehouses: { title: string; city: string; address: string; hours: string; lat: number; lon: number }[]
  /** Розница: магазин на Wildberries (пока главная WB, без привязки к товарам) */
  wbUrl: string
  legalEntity: string
  legalDetails: string
  bank: string
  /** Налоговый номер юрлица (УНП) */
  taxIdLabel: string
  taxIdLengths: number[]
  forms: string[]
  paymentNote: string
  delivery: DeliveryMethod[]
}

export const SITE: Site = {
  name: 'Беларусь',
  nameIn: 'Беларуси',
  domain: 'amina.by',
  currency: 'BYN',
  symbol: 'р.',
  digits: 2,
  phones: [
    { label: 'Отдел продаж', display: '+375 29 286-80-60', tel: '+375292868060', kind: 'phone' },
    { label: 'Отдел продаж', display: '+375 29 286-86-81', tel: '+375292868681', kind: 'phone' },
    { label: 'Viber', display: '+375 33 310-03-96', tel: '+375333100396', kind: 'viber' },
  ],
  emails: [
    { label: 'Отдел продаж', email: 'sale01@amina.by' },
    { label: 'Заказы', email: 'zakaz@amina.by' },
  ],
  warehouses: [{ title: 'Склад и самовывоз', city: 'Гродно', address: 'г. Гродно, ул. Горького, 91', hours: 'Пн–Пт 8:30–17:00', lat: 53.71205, lon: 23.81518 }],
  wbUrl: 'https://www.wildberries.by/',
  legalEntity: 'ООО «ПНД-Групп»',
  legalDetails: '231741, Гродненская обл., Гродненский р-н, д. Новая Гожа, 16',
  bank: 'р/с BY00 DEMO 0000 0000 0000 0000 0000 · БИК DEMOBY2X',
  taxIdLabel: 'УНП',
  taxIdLengths: [9],
  forms: ['ООО', 'ЧУП', 'ОАО', 'ЗАО', 'ИП', 'КФХ'],
  paymentNote: 'Безналичный расчёт по счёту, в том числе через ЕРИП',
  delivery: [
    { code: 'pickup', title: 'Самовывоз со склада в Гродно', baseCost: 0, perKg: 0, note: 'ул. Горького, 91 · бесплатно', pickup: true },
    { code: 'autolight', title: 'Автолайт Экспресс', baseCost: 12, perKg: 0.4, note: 'по Беларуси, 1–2 дня' },
    { code: 'europost', title: 'Европочта', baseCost: 6, perKg: 0.6, note: 'до отделения или курьером' },
  ],
}

export const contactHref = (ph: Phone) => {
  const digits = ph.tel.replace(/\D/g, '')
  if (ph.kind === 'viber') return `viber://chat?number=%2B${digits}`
  if (ph.kind === 'whatsapp') return `https://wa.me/${digits}`
  return `tel:+${digits}`
}
