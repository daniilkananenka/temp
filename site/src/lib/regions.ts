/**
 * Три страны — три сайта (amina.by, aminaplast.ru, aminaplast.kz) из одной сборки.
 * Контакты, склады и юрлица Amina — со страниц текущих сайтов (analysis/recon).
 * Тарифы доставки — демо.
 */
export const REGION_CODES = ['by', 'ru', 'kz'] as const
export type RegionCode = (typeof REGION_CODES)[number]

export type Phone = { label: string; display: string; tel: string; kind: 'phone' | 'viber' | 'whatsapp' }
export type DeliveryMethod = { code: string; title: string; baseCost: number; perKg: number; note: string; pickup?: boolean }

export type Region = {
  code: RegionCode
  name: string
  nameIn: string
  domain: string
  currency: string
  symbol: string
  digits: number
  phones: Phone[]
  emails: { label: string; email: string }[]
  warehouses: { title: string; city: string; address: string; hours: string }[]
  legalEntity: string
  legalDetails: string
  bank: string
  /** Как называется налоговый номер юрлица в стране */
  taxIdLabel: string
  taxIdLengths: number[]
  forms: string[]
  paymentNote: string
  delivery: DeliveryMethod[]
}

export const REGIONS: Record<RegionCode, Region> = {
  by: {
    code: 'by',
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
    warehouses: [{ title: 'Склад и самовывоз', city: 'Гродно', address: 'г. Гродно, ул. Горького, 91', hours: 'Пн–Пт 8:30–17:00' }],
    legalEntity: 'ООО «ПНД-Групп»',
    legalDetails: '231741, Гродненская обл., Гродненский р-н, д. Новая Гожа, 16',
    bank: 'р/с BY00 DEMO 0000 0000 0000 0000 0000 · БИК DEMOBY2X (демо-реквизиты)',
    taxIdLabel: 'УНП',
    taxIdLengths: [9],
    forms: ['ООО', 'ЧУП', 'ОАО', 'ЗАО', 'ИП', 'КФХ'],
    paymentNote: 'Безналичный расчёт по счёту, в том числе через ЕРИП',
    delivery: [
      { code: 'pickup', title: 'Самовывоз со склада в Гродно', baseCost: 0, perKg: 0, note: 'ул. Горького, 91 · бесплатно', pickup: true },
      { code: 'autolight', title: 'Автолайт Экспресс', baseCost: 12, perKg: 0.4, note: 'по Беларуси, 1–2 дня' },
      { code: 'europost', title: 'Европочта', baseCost: 6, perKg: 0.6, note: 'до отделения или курьером' },
    ],
  },
  ru: {
    code: 'ru',
    name: 'Россия',
    nameIn: 'России',
    domain: 'aminaplast.ru',
    currency: 'RUB',
    symbol: '₽',
    digits: 2,
    phones: [
      { label: 'Бесплатно по России', display: '8 800 7777-305', tel: '+78007777305', kind: 'phone' },
      { label: 'Отдел продаж', display: '+7 995 888-08-70', tel: '+79958880870', kind: 'phone' },
    ],
    emails: [{ label: 'Отдел продаж', email: 'sale01@aminaplast.ru' }],
    warehouses: [
      { title: 'Склад Подольск', city: 'Подольск', address: 'г. Подольск, м-н Ново-Сырово, ул. 8 Марта, 2', hours: 'Пн–Пт 9:00–17:30' },
      { title: 'Склад Краснодар', city: 'Краснодар', address: 'Динской р-н, пос. Янтарный, ул. Новая, 1/1', hours: 'Пн–Пт 9:00–17:30' },
    ],
    legalEntity: 'ООО «Аминатрейд»',
    legalDetails: 'ИНН 6732109776',
    bank: 'р/с 40702 810 0 0000 0000000 · БИК 040000000 (демо-реквизиты)',
    taxIdLabel: 'ИНН',
    taxIdLengths: [10, 12],
    forms: ['ООО', 'АО', 'ИП', 'КФХ'],
    paymentNote: 'Безналичный расчёт по счёту для юрлиц и ИП',
    delivery: [
      { code: 'pickup-podolsk', title: 'Самовывоз, Подольск', baseCost: 0, perKg: 0, note: 'м-н Ново-Сырово · бесплатно', pickup: true },
      { code: 'pickup-krd', title: 'Самовывоз, Краснодар', baseCost: 0, perKg: 0, note: 'пос. Янтарный · бесплатно', pickup: true },
      { code: 'tk', title: 'Транспортная компания', baseCost: 450, perKg: 14, note: 'до терминала ТК в вашем городе' },
    ],
  },
  kz: {
    code: 'kz',
    name: 'Казахстан',
    nameIn: 'Казахстана',
    domain: 'aminaplast.kz',
    currency: 'KZT',
    symbol: '₸',
    digits: 0,
    phones: [
      { label: 'Отдел продаж', display: '+7 777 747-36-36', tel: '+77777473636', kind: 'phone' },
      { label: 'Опт', display: '+7 777 747-36-55', tel: '+77777473655', kind: 'phone' },
      { label: 'WhatsApp', display: '+7 777 747-38-55', tel: '+77777473855', kind: 'whatsapp' },
    ],
    emails: [{ label: 'Опт', email: 'opt@aminaplast.kz' }],
    warehouses: [{ title: 'Склад Алматы', city: 'Алматы', address: 'г. Алматы, Ташкентский тракт, 18/8', hours: 'Пн–Пт 9:00–18:00' }],
    legalEntity: 'ТОО «Amina Sauda»',
    legalDetails: 'БИН 230440044528',
    bank: 'ИИК KZ00 000D EMO0 0000 0000 · БИК DEMOKZKA (демо-реквизиты)',
    taxIdLabel: 'БИН/ИИН',
    taxIdLengths: [12],
    forms: ['ТОО', 'АО', 'ИП', 'КХ'],
    paymentNote: 'Безналичный расчёт по счёту',
    delivery: [
      { code: 'pickup', title: 'Самовывоз, Алматы', baseCost: 0, perKg: 0, note: 'Ташкентский тракт, 18/8 · бесплатно', pickup: true },
      { code: 'tk', title: 'Доставка по Казахстану', baseCost: 2500, perKg: 80, note: 'транспортной компанией' },
    ],
  },
}

export const REGION_LIST = REGION_CODES.map((c) => REGIONS[c])

export const contactHref = (ph: Phone) => {
  const digits = ph.tel.replace(/\D/g, '')
  if (ph.kind === 'viber') return `viber://chat?number=%2B${digits}`
  if (ph.kind === 'whatsapp') return `https://wa.me/${digits}`
  return `tel:+${digits}`
}
