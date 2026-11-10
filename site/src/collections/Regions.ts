import type { CollectionConfig } from 'payload'
import { adminOnly, anyone, contentEditors } from '../access'
import { REGION_OPTIONS } from '../lib/constants'

export const Regions: CollectionConfig = {
  slug: 'regions',
  labels: { singular: 'Страна / сайт', plural: 'Страны и сайты' },
  admin: {
    useAsTitle: 'name',
    group: 'Настройки',
    defaultColumns: ['name', 'domain', 'currency', 'legalEntity'],
    description:
      'Контакты, склады, оплата и доставка для каждого сайта: amina.by, aminaplast.ru и aminaplast.kz.',
  },
  access: { read: anyone, create: adminOnly, update: contentEditors, delete: adminOnly },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'code', type: 'select', label: 'Код', options: REGION_OPTIONS, required: true, unique: true, admin: { width: '30%' } },
        { name: 'name', type: 'text', label: 'Страна', required: true, admin: { width: '35%' } },
        { name: 'domain', type: 'text', label: 'Домен', required: true, admin: { width: '35%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'currency', type: 'text', label: 'Код валюты', required: true, admin: { width: '33%', description: 'Три латинские буквы: BYN, RUB или KZT.' } },
        { name: 'currencySymbol', type: 'text', label: 'Символ валюты', required: true, admin: { width: '33%', description: 'Как подписывать цены: р., ₽, ₸.' } },
        { name: 'fractionDigits', type: 'number', label: 'Знаков после запятой', defaultValue: 2, admin: { width: '33%', description: '2 — цена «10,80», 0 — «2 281».' } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Контакты',
      fields: [
        {
          name: 'phones',
          type: 'array',
          label: 'Телефоны',
          labels: { singular: 'Телефон', plural: 'Телефоны' },
          admin: {
            description:
              'Все номера показываются в подвале сайта, первый номер с типом «Звонок» — ещё и в шапке. «Номер на сайте» — как его увидит посетитель, «Номер для набора» — те же цифры без пробелов и скобок: +375292868060.',
          },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', label: 'Подпись' },
                { name: 'display', type: 'text', label: 'Номер на сайте', required: true },
                { name: 'tel', type: 'text', label: 'Номер для набора', required: true },
                {
                  name: 'kind',
                  type: 'select',
                  label: 'Тип',
                  defaultValue: 'phone',
                  options: [
                    { label: 'Звонок', value: 'phone' },
                    { label: 'Viber', value: 'viber' },
                    { label: 'WhatsApp', value: 'whatsapp' },
                    { label: 'Telegram', value: 'telegram' },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'emails',
          type: 'array',
          label: 'Почта',
          labels: { singular: 'Адрес', plural: 'Адреса' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', label: 'Отдел' },
                { name: 'email', type: 'email', label: 'E-mail', required: true },
              ],
            },
          ],
        },
        {
          name: 'warehouses',
          type: 'array',
          label: 'Склады и точки самовывоза',
          labels: { singular: 'Склад', plural: 'Склады' },
          fields: [
            { name: 'title', type: 'text', label: 'Название', required: true },
            { name: 'address', type: 'text', label: 'Адрес', required: true },
            { name: 'hours', type: 'text', label: 'Часы работы' },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Продавец',
      fields: [
        { name: 'legalEntity', type: 'text', label: 'Юридическое лицо' },
        { name: 'legalDetails', type: 'textarea', label: 'Реквизиты' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Оплата и доставка',
      fields: [
        {
          name: 'paymentMethods',
          type: 'array',
          label: 'Способы оплаты',
          labels: { singular: 'Способ оплаты', plural: 'Способы оплаты' },
          fields: [
            { name: 'title', type: 'text', label: 'Название', required: true },
            { name: 'note', type: 'text', label: 'Пояснение' },
          ],
        },
        {
          name: 'deliveryMethods',
          type: 'array',
          label: 'Способы доставки',
          labels: { singular: 'Способ доставки', plural: 'Способы доставки' },
          admin: { description: 'Покупатель видит предварительную стоимость: фиксированная часть + цена за кг × вес заказа. Для самовывоза оставьте нули.' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'code', type: 'text', label: 'Код (латиницей)', required: true },
                { name: 'title', type: 'text', label: 'Название', required: true },
                { name: 'baseCost', type: 'number', label: 'Фиксированная часть', defaultValue: 0 },
                { name: 'perKg', type: 'number', label: 'Цена за кг', defaultValue: 0 },
              ],
            },
            { name: 'note', type: 'text', label: 'Пояснение' },
          ],
        },
      ],
    },
    {
      name: 'seoDescription',
      type: 'textarea',
      label: 'SEO-описание сайта',
      admin: { description: 'Текст, который поисковики показывают под ссылкой на сайт. Лучше уложиться в 160 символов.' },
    },
  ],
}
