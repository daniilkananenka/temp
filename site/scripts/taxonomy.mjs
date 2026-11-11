/**
 * Разделы каталога демо — своя группировка вместо дерева amina.by.
 *
 * На amina.by 63% товаров лежат в «Сопутствующих», горшки и кассеты разбиты на разделы по материалу
 * с одинаковыми подразделами, а кашпо разнесены по двум разделам. Здесь — 7 разделов по задаче покупателя;
 * материал и форма стали фильтрами внутри раздела. Товары те же: каждый товар amina.by лежит ровно в одном
 * подразделе (проверка: npm run check:catalog).
 *
 * from — разделы amina.by, товары которых попадают сюда. По этому же списку строится таблица редиректов
 * со старых адресов (redirects.md и redirects в firebase.json).
 * Где раздел по смыслу не изменился, слаг оставлен прежним — старый адрес продолжает работать без редиректа.
 */
export const TAXONOMY = [
  {
    slug: 'gorshki-i-kontejnery',
    title: 'Горшки и контейнеры',
    short: 'Горшки и контейнеры',
    description: 'Мягкие формованные горшки для рассады, литые контейнеры до 80 л для питомников и тканевые сумки для растений',
    children: [
      {
        slug: 'gorshki-myagkie',
        title: 'Горшки мягкие (формованные)',
        short: 'Мягкие (формованные)',
        description: 'Лёгкие формованные горшки для рассады и доращивания: меньше вес, дешевле логистика',
        from: ['gorshki-myagkie-formovannye', 'gorshki-myagkie-kvadratnye', 'gorshki-myagkie-kruglye-standartnye', 'gorshki-myagkie-kvadratno-kruglye', 'gorshki-myagkie-vysokie-roza'],
      },
      {
        slug: 'gorshki-litye',
        title: 'Горшки литые (твёрдые)',
        short: 'Литые (твёрдые)',
        description: 'Прочные литые горшки и контейнеры до 80 л для питомников и многократного использования',
        from: ['gorshki-litye-tverdye', 'gorshki-litye-kvadratnye', 'litye-litye-kruglye-standartnye', 'gorshki-litye-kvadratno-kruglye', 'gorshki-litye-vysokie-roza'],
      },
      { slug: 'sumki-dlya-rastenij', title: 'Сумки для растений', short: 'Сумки для растений', description: 'Тканевые контейнеры с ручками для выращивания и перевозки растений', from: ['sumki-dlya-rastenij'] },
    ],
  },
  {
    slug: 'kassety-poddony-ramki',
    title: 'Кассеты, поддоны и рамки',
    short: 'Кассеты и поддоны',
    description: 'Кассеты для рассады, поддоны, транспортные рамки и минипарники под ручную и механизированную посадку',
    children: [
      { slug: 'kassety-i-poddony', title: 'Кассеты и поддоны', short: 'Кассеты и поддоны', from: ['kassety-i-poddony-formovannye', 'kassety-dlya-rassady-litye', 'kassety-invitro'] },
      { slug: 'transportnye-ramki', title: 'Транспортные рамки', short: 'Транспортные рамки', from: ['transportnye-kassety-ramki-formovannye', 'transportnye-kassety-ramki-litye'] },
      { slug: 'miniparniki-formovannye', title: 'Минипарники', short: 'Минипарники', from: ['miniparniki-formovannye'] },
    ],
    from: ['kassety-dlya-rassady-transportnye-ramki-poddony'],
  },
  {
    slug: 'kashpo-i-vazony',
    title: 'Кашпо и вазоны',
    short: 'Кашпо и вазоны',
    description: 'Кашпо для цветов, садовые кашпо и балконные ящики, уличные вазоны',
    children: [
      { slug: 'kashpo', title: 'Кашпо для цветов', short: 'Кашпо для цветов', description: 'Декоративные кашпо, мягкие и литые кашпо, дренажные вставки и усы для подвеса', from: ['kashpo', 'dekorativnye-kashpo', 'kashpo-myagkie-formovannye', 'kashpo-tverdye-litye'] },
      { slug: 'sadovye-kashpo-balkonnye-yashiki', title: 'Садовые кашпо, балконные ящики', short: 'Садовые кашпо, ящики', from: ['sadovye-kashpo-balkonnye-yashiki'] },
      { slug: 'ulichnye-dekorativnye-vazony-dlya-cvetov', title: 'Уличные вазоны', short: 'Уличные вазоны', from: ['ulichnye-dekorativnye-vazony-dlya-cvetov'] },
    ],
    from: ['dekorativnye-gorshki-dlya-cvetov'],
  },
  {
    slug: 'grunty-i-udobreniya',
    title: 'Грунты и удобрения',
    short: 'Грунты и удобрения',
    description: 'Грунты и субстраты, удобрения пролонгированного действия, почвоулучшители и мульча',
    children: [
      { slug: 'grunt', title: 'Грунт', short: 'Грунт', from: ['grunt'] },
      { slug: 'udobreniya', title: 'Удобрения', short: 'Удобрения', from: ['udobreniya', 'sredstva-zashity-rastenij-szr'] },
      { slug: 'pochvouluchshiteli-mulcha', title: 'Почвоулучшители, мульча', short: 'Почвоулучшители, мульча', from: ['pochvouluchshiteli-mulcha'] },
    ],
  },
  {
    slug: 'ukryvnye-materialy',
    title: 'Укрывные материалы и сетки',
    short: 'Укрывные материалы',
    description: 'Агроткань от сорняков, спанбонд и затеняющая сетка',
    children: [
      { slug: 'agrotkan', title: 'Агроткань', short: 'Агроткань', from: ['agrotkan'] },
      { slug: 'spanbond', title: 'Спанбонд', short: 'Спанбонд', from: ['spanbond'] },
      { slug: 'setka-zatenyayushaya', title: 'Сетка затеняющая', short: 'Сетка затеняющая', from: ['setka-zatenyayushaya'] },
    ],
  },
  {
    slug: 'opory-i-upakovka-koma',
    title: 'Опоры, подвязка и упаковка кома',
    short: 'Опоры и упаковка кома',
    description: 'Для питомника: бамбуковые опоры, подвязка, сетка и мешковина для упаковки кома',
    children: [
      { slug: 'bambukovye-opory', title: 'Бамбуковые опоры', short: 'Бамбуковые опоры', from: ['bambukovye-opory'] },
      { slug: 'tovary-dlya-podvyazki', title: 'Товары для подвязки', short: 'Подвязка', from: ['tovary-dlya-podvyazki'] },
      { slug: 'setka-dlya-komov', title: 'Сетка для комов', short: 'Сетка для комов', from: ['setka-dlya-komov'] },
      { slug: 'meshkovina', title: 'Мешковина', short: 'Мешковина', from: ['meshkovina'] },
    ],
  },
  {
    slug: 'inventar',
    title: 'Инвентарь и защита',
    short: 'Инвентарь и защита',
    description: 'Тележки и навесное оборудование, крепление деревьев, инструмент, хозтовары и перчатки',
    children: [
      { slug: 'oborudovanie', title: 'Тележки и оборудование', short: 'Тележки и оборудование', from: ['oborudovanie'] },
      // Два инструмента на amina.by лежат прямо в «Сопутствующих», без подраздела
      { slug: 'instrument-i-hoztovary', title: 'Инструмент и хозтовары', short: 'Инструмент и хозтовары', from: ['hozyajstvennye-tovary', 'soputstvuyushie-tovary-osmokot-agrotkan-i-tp'] },
      { slug: 'sredstva-individualnoj-zashity', title: 'Средства защиты', short: 'Средства защиты', from: ['sredstva-individualnoj-zashity'] },
    ],
  },
]

/** Разделы amina.by, у которых нет одного нового раздела-наследника: ведут на общий каталог */
export const REDIRECT_TO_CATALOG = new Set(['soputstvuyushie-tovary-osmokot-agrotkan-i-tp', '06-soputstvuyushie-tovary-pod-zakaz', 'soputka-prochaya-pod-zakaz'])

/** Раздел amina.by → новый подраздел, куда попадают его товары */
export function buildMapping() {
  const map = new Map()
  for (const top of TAXONOMY) {
    for (const f of top.from ?? []) map.set(f, top.slug)
    for (const c of top.children) for (const f of c.from) map.set(f, c.slug)
  }
  return map
}

/** Материал по разделу amina.by: на сайте Amina это разделение было деревом, у нас — фильтр */
export function materialOf(aminaCat) {
  if (/formovann|myagk/.test(aminaCat)) return 'Формованные'
  if (/lity|tverd/.test(aminaCat)) return 'Литые'
  return undefined
}
