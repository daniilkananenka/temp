import type { GlobalConfig } from 'payload'
import { anyone, contentEditors } from '../access'

/**
 * Настройки «Калькулятора питомниковода». Формулы перенесены из калькулятора на aminaplast.ru/pitomnik/,
 * но каталог теперь берётся из базы, а заявка попадает в систему, а не на formsubmit.co (Н3).
 */
export const CalculatorSettings: GlobalConfig = {
  slug: 'calculator',
  label: 'Калькулятор питомниковода',
  admin: {
    group: 'Каталог',
    description:
      'Значения, с которыми калькулятор открывается, и товары, которые он предлагает первыми. Остальные варианты берутся из каталога: скрытый товар калькулятор не предложит.',
  },
  access: { read: anyone, update: contentEditors },
  fields: [
    {
      type: 'collapsible',
      label: 'Площадка',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'floorShare', type: 'number', label: 'Доля площадки под горшками', defaultValue: 0.75, min: 0.1, max: 1, admin: { step: 0.05, description: 'Без проходов: 0,75 — это 75% площади.' } },
            { name: 'defaultArea', type: 'number', label: 'Площадь по умолчанию, м²', defaultValue: 500 },
            { name: 'defaultCount', type: 'number', label: 'Количество по умолчанию, шт', defaultValue: 20000 },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Субстрат и удобрение',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'compaction', type: 'number', label: 'Запас субстрата на усадку', defaultValue: 1.15, admin: { step: 0.05, description: '1,15 — это на 15% больше объёма горшков.' } },
            { name: 'fertilizerNorm', type: 'number', label: 'Норма удобрения, г на 1 л субстрата', defaultValue: 3, admin: { step: 0.1 } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'soilProduct', type: 'relationship', relationTo: 'products', label: 'Субстрат по умолчанию' },
            { name: 'fertilizerProduct', type: 'relationship', relationTo: 'products', label: 'Удобрение по умолчанию' },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Агроткань и крепёж',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'overlapCm', type: 'number', label: 'Нахлёст полос, см', defaultValue: 15 },
            { name: 'tuckCm', type: 'number', label: 'Подворот с каждой стороны, см', defaultValue: 20 },
            { name: 'fastenerStep', type: 'number', label: 'Шаг крепежа, м', defaultValue: 1, admin: { step: 0.1 } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'coverProduct', type: 'relationship', relationTo: 'products', label: 'Агроткань по умолчанию' },
            { name: 'fastenerProduct', type: 'relationship', relationTo: 'products', label: 'Крепёж по умолчанию' },
          ],
        },
      ],
    },
    {
      name: 'disclaimer',
      type: 'textarea',
      label: 'Пояснение под результатом',
      admin: { description: 'Покупатель видит этот текст под расчётом.' },
      defaultValue:
        'Расчёт предварительный. Менеджер проверит наличие, подберёт аналоги и пришлёт счёт с учётом вашей скидки.',
    },
  ],
}
