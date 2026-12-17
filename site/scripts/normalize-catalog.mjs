/**
 * Нормализация названий, характеристик и расчёт оптимального масштаба фото для карточек.
 * Запуск: node scripts/normalize-catalog.mjs
 */
import fs from 'node:fs'
import sharp from 'sharp'

const CATALOG_PATH = 'src/data/catalog.json'
const IMG_SCALE_PATH = 'src/data/img-scale.json'

const data = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'))

const fmt = (n) => String(Number(n)).replace('.', ',')
const toNum = (s) => {
  const n = Number(String(s).replace(',', '.').trim())
  return Number.isFinite(n) ? n : undefined
}
const cleanTypography = (s) =>
  s
    .replace(/\u00a0/g, ' ')
    .replace(/"([^"]+)"/g, '«$1»')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*,+/g, ',')
    .replace(/,\s*$/g, '')
    .trim()

const titleCaseWord = (w) => {
  const low = w.toLowerCase()
  return low.charAt(0).toUpperCase() + low.slice(1)
}

const COLOR_MAP = {
  базальтовый: 'базальтовый',
  бежевый: 'бежевый',
  'светло-голубой': 'светло-голубой',
  'светло-серый': 'светло-серый',
  'тёмно-серый': 'тёмно-серый',
  'темно-серый': 'тёмно-серый',
  оливковый: 'оливковый',
  белый: 'белый',
  терракот: 'терракотовый',
  терракотовый: 'терракотовый',
  коричневый: 'коричневый',
  'слоновая кость': 'слоновая кость',
  'молочно-кофейный': 'молочно-кофейный',
  чёрный: 'чёрный',
  черный: 'чёрный',
  зелёный: 'зелёный',
  зеленый: 'зелёный',
  бордовый: 'бордовый',
  антрацит: 'антрацит',
  кремовый: 'кремовый',
  графит: 'графит',
}

function normalizeColor(raw) {
  const low = raw.trim().toLowerCase()
  return COLOR_MAP[low] ?? low
}

const cyrWord = (w) => new RegExp(`(?<![А-ЯЁа-яёA-Za-z0-9])${w}(?![А-ЯЁа-яёA-Za-z0-9])`, 'g')

function normalizeName(p) {
  let n = p.name.replace(/\s+/g, ' ').trim()
  const t = p.tech || {}

  // 1. Горшки и контейнеры: «Горшок мягкий, 0,5 л, ⌀10,5×9 см»
  if (p.kind === 'gorshki-myagkie' || p.kind === 'gorshki-litye') {
    const isContainer = /контейнер/i.test(n)
    const isTall = /высок/i.test(n) || t.shape === 'tall'
    const isSquare = t.shape === 'square' || /^\s*горшок\s+(?:высокий\s+)?\d+(?:[.,]\d+)?[хx*×]\d+/i.test(n)
    const matLabel = p.kind === 'gorshki-litye' ? 'литой' : 'мягкий'

    const volStr = t.volume ? `${fmt(t.volume)} л` : null
    let dimStr = null
    if (isSquare && t.diameter && t.height) {
      dimStr = `${fmt(t.diameter)}×${fmt(t.diameter)}×${fmt(t.height)} см`
    } else if (t.diameter && t.height) {
      dimStr = `⌀${fmt(t.diameter)}×${fmt(t.height)} см`
    } else if (t.diameter) {
      dimStr = `⌀${fmt(t.diameter)} см`
    }

    const head = `${isContainer ? 'Контейнер' : 'Горшок'}${isTall && !isContainer ? ' высокий' : ''} ${matLabel}`
    return [head, volStr, dimStr].filter(Boolean).join(', ')
  }

  // 2. Кашпо, садовые горшки, уличные вазоны
  if (p.kind === 'kashpo') {
    const series = n.match(/^["«]([А-ЯЁA-Z-]+)["»],\s*([^,]+),\s*[^(]*\([^)]*\)\s*(?:\(([A-Z0-9-]+)\))?\s*(.+)?$/i)
    if (series) {
      const brand = titleCaseWord(series[1])
      const vol = series[2].replace(/\s*л/i, '').trim().replace('.', ',')
      const color = series[4] ? normalizeColor(series[4]) : null
      return [`Кашпо «${brand}»`, `${vol} л`, color].filter(Boolean).join(', ')
    }

    if (p.cat === 'ulichnye-dekorativnye-vazony-dlya-cvetov') {
      const isDecor = /декор/i.test(n)
      let base = n
        .replace(/(?<![А-ЯЁа-яёA-Za-z0-9])В[ДУПГК][ЦРП]?-\d+[А-ЯA-Z]*(?![А-ЯЁа-яёA-Za-z0-9])/gi, '')
        .replace(/\s*декор\.?/gi, '')
        .replace(/,?\s*объ[её]м\s+субстрата\s+\d+(?:[.,]\d+)?\s*л/gi, '')
        .replace(/,?\s*\d{3,4}[xх*]\d{3,4}(?:[xх*]\d{3,4})?\s*мм/gi, '')
        .replace(/,?\s*d\s*\d+\s*мм(?:,\s*h\s*\d+\s*мм)?/gi, '')
        .trim()
      if (isDecor && !/декоративн/i.test(base)) base = `${base} декоративный`
      const parts = [cleanTypography(base)]
      if (t.volume) parts.push(`${fmt(t.volume)} л`)
      if (t.diameter && t.height) parts.push(`${t.length ? `${fmt(t.length)}×` : '⌀'}${fmt(t.diameter)}×${fmt(t.height)} см`)
      return parts.join(', ')
    }

    n = n
      .replace(/"([^"]+)"/g, (_, inner) => `«${inner}»`)
      .replace(/\s*№\s*\d+\s*,?/g, ',')
      .replace(/Ø\s*(\d+)\s*мм/gi, (_, mm) => `⌀${fmt(Number(mm) / 10)} см`)
      .replace(/L\s*=\s*(\d+)\s*мм/gi, (_, mm) => `${fmt(Number(mm) / 10)} см`)
      .replace(/\s*-\s*(\d+(?:[.,]\d+)?\s*л)/gi, ', $1')
      .replace(/(\d)л(?![А-ЯЁа-яё])/gi, '$1 л')
      .replace(/\s+\(([^)]+)\)$/g, (_, c) => `, ${normalizeColor(c)}`)
    return cleanTypography(n)
  }

  // 3. Кассеты, минипарники, транспортные рамки
  if (p.kind === 'kassety') {
    n = n
      .replace(/\b(?:FCOVER-GH1|F-TRAY-GH1|FGH-1|IST-16)\b/g, '')
      .replace(/\((?:FGH-2|IST-16)\)/g, '')
      .replace(/,?\s*\(?комплект\s+без\s+кассеты\)?/gi, '')
      .replace(cyrWord('КЛУБНИКА'), '«Клубника»')
      .replace(cyrWord('НИЗКАЯ'), 'низкая')
      .replace(cyrWord('ЕЛЬ'), '«Ель»')
      .replace(/(\d+)\s*яч\.?(?=\s|,|$)/gi, (_, c) => {
        const num = Number(c)
        const mod10 = num % 10
        const mod100 = num % 100
        const word = mod10 === 1 && mod100 !== 11 ? 'ячейка' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'ячейки' : 'ячеек'
        return `${num} ${word}`
      })
      .replace(/(\d+)[xх*](\d+)[xх*](\d+)(?:\/(\d+))?\s*мм/gi, (_, a, b, c, c2) => {
        const s = `${fmt(Number(a) / 10)}×${fmt(Number(b) / 10)}×${fmt(Number(c) / 10)}`
        return c2 ? `${s}–${fmt(Number(c2) / 10)} см` : `${s} см`
      })
      .replace(/(\d+)[xх*](\d+)\s*мм/gi, (_, a, b) => `${fmt(Number(a) / 10)}×${fmt(Number(b) / 10)} см`)
      .replace(/(?<![А-ЯЁа-яёA-Za-z0-9])[dд]\s*(\d+(?:[.,]\d+)?)\s*(?:cm|см)?(?=\s|,|$)/gi, (_, d) => `⌀${d.replace('.', ',')} см`)
      .replace(/Мини кассета/i, 'Мини-кассета')
      .replace(/\(литье\)|(?<![А-ЯЁа-яё])литая(?![А-ЯЁа-яё])/gi, '')
    if (/^Кассета/i.test(n) && p.material === 'Литые') {
      n = n.replace(/^Кассета(?:\s+транспортная)?/i, (m) => `${m} литая`)
    }
    return cleanTypography(n)
  }

  // 4. Агроткань, спанбонд, сетка затеняющая — без страны
  if (p.kind === 'agrotkan' || p.cat === 'setka-zatenyayushaya') {
    n = n
      .replace(/(\d+(?:[.,]\d+)?)\s*м\s*[×xх]\s*(\d+(?:[.,]\d+)?)\s*м/gi, (_, w, l) => `${w.replace('.', ',')}×${l.replace('.', ',')} м`)
      .replace(/г\/м2/gi, 'г/м²')
      .replace(/,?\s*(?<![А-ЯЁа-яё])(?:РФ|Россия|Чехия)(?![А-ЯЁа-яё])/g, '')
      .replace(/(\d+)-(\d+)%/g, '$1–$2%')
      .replace(/(\d+\s*г\/м²)\s+(белая|черная|чёрная)/gi, '$1, $2')
      .replace(cyrWord('черный'), 'чёрный')
      .replace(cyrWord('черная'), 'чёрная')
    return cleanTypography(n)
  }

  // 5. Бамбуковые опоры
  if (p.cat === 'bambukovye-opory') {
    n = n
      .replace(/U\s*-\s*образная/gi, 'U-образная')
      .replace(/\s*для вьющихся растений/gi, '')
      .replace(/(?<!\d)0+(\d+)\s*см/g, '$1 см')
      .replace(/осн\.\s*Ø\s*0*(\d+)-0*(\d+)\s*мм/gi, 'Ø $1–$2 мм')
      .replace(/\(Ø\s*(\d+)[–-](\d+)\s*мм\)/gi, 'Ø $1–$2 мм')
      .replace(/\((\d+)\s*шт\.?\/уп\.?\)/gi, '($1 шт)')
    return cleanTypography(n)
  }

  // 6. Сетка для упаковки кома
  if (p.cat === 'setka-dlya-komov') {
    n = n
      .replace(/для упаковки кома/gi, 'для кома')
      .replace(/(?<![А-ЯЁа-яё])d\s*(\d+)\s*мм/gi, (_, mm) => `⌀${fmt(Number(mm) / 10)} см`)
      .replace(/\(\d+\s*шт\.?\/уп\.?\)/gi, '')
    return cleanTypography(n)
  }

  // 7. Сумки для растений — без кода Т100 и (20 шт/уп)
  if (p.cat === 'sumki-dlya-rastenij') {
    n = n
      .replace(/(?<![А-ЯЁа-яёA-Za-z0-9])[TТ]\d+(?:[.,]\d+)?(?![А-ЯЁа-яёA-Za-z0-9])/gi, '')
      .replace(/\((\d+)[xх*](\d+)(?:[xх*](\d+))?\)/g, (_, a, b, c) => (c ? `${a}×${b}×${c} см` : `${a}×${b} см`))
      .replace(/(\d+)\*(\d+)\*(\d+)/g, '$1×$2×$3 см')
      .replace(/г\/м2/gi, 'г/м²')
      .replace(/\(\d+\s*шт\.?\/уп\.?\)/gi, '')
    return cleanTypography(n)
  }

  // 8. Грунты и почвоулучшители — без производителя и страны
  if (p.kind === 'grunt' || p.cat === 'pochvouluchshiteli-mulcha') {
    n = n
      .replace(/\s*Агробалт(?:-[А-ЯA-Z]+)?/gi, '')
      .replace(/\s*фр\.\s*/gi, ', ')
      .replace(/,?\s*(?:Россия|Росссия|Беларусь|\(РБ\))/gi, '')
      .replace(/,?\s*мешок\s*/gi, ', ')
      .replace(/\s*фракция\s*/gi, ' ')
      .replace(/,\s*(М-?\d+|ВВФ-\d+)/gi, '')
      .replace(/\(песок перлитовый вспученный\)/gi, '')
      .replace(/(\d)-(\d+)\s*мм/g, '$1–$2 мм')
      .replace(/(\d+(?:[.,]\d+)?)\s*л\s+блок/gi, '$1 л (блок)')
      .replace(/(\d+(?:[.,]\d+)?\s*(?:л|кг))(?![А-ЯЁа-яё])/gi, ', $1')
      .replace(/,\s*,/g, ',')
      .replace(cyrWord('Кислый'), 'кислый')
      .replace(cyrWord('Верховой'), 'верховой')
      .replace(cyrWord('Нейтрализованный'), 'нейтрализованный')
      .replace(cyrWord('Цветочный'), 'цветочный')
    return cleanTypography(n)
  }

  // 9. Удобрения — без бренда Bona Forte, тары и капса
  if (p.kind === 'udobreniya') {
    n = n
      .replace(/\bBona\s+Forte\b/gi, '')
      .replace(/\bProfessional\b/gi, '')
      .replace(/,?\s*(?:канистра|пакет|ведро|баллон)\s*/gi, ', ')
      .replace(/\s*с биодоступным кремнием/gi, '')
      .replace(/\s*пролонгированного действия/gi, '')
      .replace(/\s*сухое\s+гранулированное\s+пролонгированное/gi, '')
      .replace(/\s*гранулированное\s+пролонгированное/gi, '')
      .replace(/\s*гранулированное/gi, '')
      .replace(/\((\d+)-(\d+)\s*м\)/gi, '($1–$2 мес.)')
      .replace(cyrWord('ВЕСНА-ЛЕТО'), 'весна-лето')
      .replace(cyrWord('ПЕРЕЗАГРУЗКА'), '«Перезагрузка»')
      .replace(/РАССАДА И ЧЕРЕНКОВАНИЕ/g, '«Рассада и черенкование»')
      .replace(cyrWord('РОСТ'), '«Рост»')
      .replace(cyrWord('СТАРТ'), '«Старт»')
      .replace(cyrWord('ФИНИШ'), '«Финиш»')
      .replace(cyrWord('МХА'), 'мха')
      .replace(/(\d+(?:[.,]\d+)?\s*(?:л|кг|мл|г))(?![А-ЯЁа-яё])/gi, ', $1')
      .replace(/,\s*,/g, ',')
    return cleanTypography(n)
  }

  // 10. Оборудование, инвентарь, крепёж, СИЗ, подвязка, мешковина
  n = n
    .replace(/(?<![А-ЯЁа-яёA-Za-z0-9])(?:ARS\s+KR-1000L|ARS\s+120EU|TB-F|КДС|Танк\s+V\d+)(?![А-ЯЁа-яёA-Za-z0-9])/gi, '')
    .replace(cyrWord('Субрадикс'), '')
    .replace(/Евро\s+тролль/gi, 'Евро-тролль')
    .replace(/,?\s*размер\s*/gi, ', ')
    .replace(/(\d{3,4})[xх*](\d{3,4})[xх*](\d{2,4})/g, (_, a, b, c) => `${fmt(Number(a) / 10)}×${fmt(Number(b) / 10)}×${fmt(Number(c) / 10)} см`)
    .replace(/(\d+)x(\d+)x(\d+)\s*мм/gi, (_, a, b, c) => `${fmt(Number(a) / 10)}×${fmt(Number(b) / 10)}×${fmt(Number(c) / 10)} см`)
    .replace(/(\d+(?:[.,]\d+)?)\s*м\s*[×xх]\s*(\d+(?:[.,]\d+)?)\s*м/gi, (_, w, l) => `${w.replace('.', ',')}×${l.replace('.', ',')} м`)
    .replace(/г\/м2/gi, 'г/м²')
    .replace(/\s*-\s*мешковина/gi, ' — мешковина')
    .replace(/(\d+)[xх](\d+)\s*нитей/gi, '$1×$2 нитей')
    .replace(/\(\d+\s*шт\.?(?:\/уп\.?)?\)/gi, '')
    .replace(/(\d+)[xх](\d+)\s*см/gi, '$1×$2 см')
    .replace(/\.?\s*(?:р-|№)\s*(\d+)/gi, ', р. $1')
    .replace(/(\d)л(?![А-ЯЁа-яё])/gi, '$1 л')
    .replace(/(\d)кг(?![А-ЯЁа-яё])/gi, '$1 кг')
    .replace(/(\d)мл(?![А-ЯЁа-яё])/gi, '$1 мл')
    .replace(/(\d)м(?![А-ЯЁа-яё])/gi, '$1 м')
    .replace(/(\d)мм(?![А-ЯЁа-яё])/gi, '$1 мм')
    .replace(cyrWord('зеленые'), 'зелёные')
    .replace(cyrWord('зеленая'), 'зелёная')
    .replace(cyrWord('зеленый'), 'зелёный')
    .replace(cyrWord('черный'), 'чёрный')
    .replace(cyrWord('темно-серый'), 'тёмно-серый')
  return cleanTypography(n)
}

function normalizeSpecsAndTech(p) {
  const t = { ...(p.tech || {}) }
  const oldMap = new Map(p.specs)

  if (p.kind === 'udobreniya' || p.kind === 'grunt' || p.cat === 'pochvouluchshiteli-mulcha') {
    if (!t.packL && !t.packKg) {
      const mL = p.name.match(/(\d+(?:[.,]\d+)?)\s*л(?![А-ЯЁа-яё])/i)
      const mKg = p.name.match(/(\d+(?:[.,]\d+)?)\s*кг(?![А-ЯЁа-яё])/i)
      const mMl = p.name.match(/(\d+(?:[.,]\d+)?)\s*мл(?![А-ЯЁа-яё])/i)
      if (mL) t.packL = toNum(mL[1])
      else if (mKg) t.packKg = toNum(mKg[1])
      else if (mMl) t.packL = +(toNum(mMl[1]) / 1000).toFixed(3)
    }
  }

  if (p.cat === 'sadovye-kashpo-balkonnye-yashiki') {
    const mVol = p.name.match(/(\d+(?:[.,]\d+)?)\s*л(?![А-ЯЁа-яё])/i)
    const mDia = p.name.match(/Ø\s*(\d+(?:[.,]\d+)?)\s*мм/i)
    const mLen = p.name.match(/L\s*=\s*(\d+(?:[.,]\d+)?)\s*мм/i)
    if (!t.volume && mVol) t.volume = toNum(mVol[1])
    if (!t.diameter && mDia) t.diameter = Number(mDia[1]) / 10
    if (!t.length && mLen) t.length = Number(mLen[1]) / 10
  }

  if (p.cat === 'ulichnye-dekorativnye-vazony-dlya-cvetov') {
    const mVol = p.name.match(/(\d+(?:[.,]\d+)?)\s*л(?![А-ЯЁа-яё])/i)
    const m3 = p.name.match(/(\d{3,4})[xх*](\d{3,4})[xх*](\d{3,4})\s*мм/i)
    const mDH = p.name.match(/d\s*(\d+)\s*мм,\s*h\s*(\d+)\s*мм/i)
    if (!t.volume && mVol) t.volume = toNum(mVol[1])
    if (m3) {
      t.length = Number(m3[1]) / 10
      t.diameter = Number(m3[2]) / 10
      t.height = Number(m3[3]) / 10
    } else if (mDH) {
      t.diameter = Number(mDH[1]) / 10
      t.height = Number(mDH[2]) / 10
    }
  }

  if (p.kind === 'kassety' && !t.diameter) {
    const mD = p.name.match(/(?<![А-ЯЁа-яё])[dд]\s*(\d+(?:[.,]\d+)?)(?=\s|,|$)/i)
    if (mD) t.diameter = toNum(mD[1])
    const mDims = p.name.match(/(\d{3})[xх*](\d{3})\s*мм/i)
    if (mDims) {
      t.length = Number(mDims[1]) / 10
      if (!t.diameter) t.diameter = Number(mDims[2]) / 10
    }
  }

  if (p.kind === 'agrotkan' || p.cat === 'setka-zatenyayushaya') {
    const mRoll = p.name.match(/(\d+(?:[.,]\d+)?)\s*м?\s*[×xх]\s*(\d+(?:[.,]\d+)?)\s*м/i)
    if (mRoll) {
      if (!t.rollWidth) t.rollWidth = toNum(mRoll[1])
      if (!t.rollLength) t.rollLength = toNum(mRoll[2])
    }
    const mDens = p.name.match(/(\d+)\s*г\/м/i)
    if (mDens && !t.density) t.density = Number(mDens[1])
  }

  if (p.cat === 'sumki-dlya-rastenij') {
    const m3 = p.name.match(/\((\d+)[xх*](\d+)[xх*](\d+)\)/) || p.name.match(/(\d+)[xх*](\d+)[xх*](\d+)/)
    const m2 = p.name.match(/\((\d+)[xх*](\d+)\)/)
    if (m3) {
      t.length = Number(m3[1])
      t.diameter = Number(m3[2])
      t.height = Number(m3[3])
    } else if (m2) {
      t.diameter = Number(m2[1])
      t.height = Number(m2[2])
    }
    const mDens = p.name.match(/(\d+)\s*г\/м/i)
    if (mDens) t.density = Number(mDens[1])
  }

  if (p.cat === 'bambukovye-opory') {
    const mH = p.name.match(/\b0*(\d{2,3})\s*см/i)
    if (mH) t.length = Number(mH[1])
    delete t.height
  }

  if (p.cat === 'setka-dlya-komov') {
    const mD = p.name.match(/(?<![А-ЯЁа-яё])d\s*(\d+)\s*мм/i)
    if (mD) t.diameter = Number(mD[1]) / 10
  }

  if (p.kind === 'krepezh') {
    const m2 = p.name.match(/(\d+)[xх](\d+)\s*см/i)
    const m1 = p.name.match(/(\d+)\s*см/i)
    if (m2) {
      t.length = Number(m2[1])
      t.diameter = Number(m2[2])
    } else if (m1) {
      t.length = Number(m1[1])
    }
    delete t.height
  }

  if (p.kind === 'grunt' || p.kind === 'agrotkan' || p.cat === 'setka-zatenyayushaya' || p.cat === 'pochvouluchshiteli-mulcha') {
    delete t.height
  }

  const out = []
  const add = (k, v) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') out.push([k, String(v).trim()])
  }

  if (p.material) {
    add('Исполнение', p.material === 'Литые' ? 'Литой (твёрдый)' : 'Формованный (мягкий)')
  }

  if (t.cells) add('Ячеек, шт.', t.cells)
  if (t.cellVolume) add('Объём ячейки, л', fmt(t.cellVolume))
  if (t.volume) add('Объём, л', fmt(t.volume))
  else if (t.packL) add('Объём, л', fmt(t.packL))
  if (t.packKg) add('Вес фасовки, кг', fmt(t.packKg))

  if (t.rollWidth && t.rollLength) {
    add('Ширина рулона, м', fmt(t.rollWidth))
    add('Длина рулона, м', fmt(t.rollLength))
  }
  if (t.density) add('Плотность, г/м²', t.density)

  if (p.kind === 'gorshki-myagkie' || p.kind === 'gorshki-litye' || p.kind === 'kashpo') {
    const isSquareLike = t.shape === 'square' || /^\s*горшок\s+(?:высокий\s+)?\d+(?:[.,]\d+)?[хx*×]\d+/i.test(p.name)
    if (isSquareLike && t.diameter) {
      add('Длина, см', fmt(t.diameter))
      add('Ширина, см', fmt(t.diameter))
    } else if (t.length && t.diameter) {
      add('Длина, см', fmt(t.length))
      add('Ширина, см', fmt(t.diameter))
    } else if (t.diameter) {
      add('Диаметр, см', fmt(t.diameter))
    } else if (t.length) {
      add('Длина, см', fmt(t.length))
    }
    if (t.height) add('Высота, см', fmt(t.height))
  } else if (p.kind === 'kassety') {
    if (t.length) add('Длина, см', fmt(t.length))
    if (t.diameter) add(t.length ? 'Ширина, см' : 'Диаметр ячейки, см', fmt(t.diameter))
    if (t.height) add('Высота, см', fmt(t.height))
  } else if (p.cat === 'bambukovye-opory') {
    if (t.length) add('Высота, см', fmt(t.length))
    const mBase = p.name.match(/Ø\s*0*(\d+)-0*(\d+)\s*мм/i)
    if (mBase) add('Диаметр основания, мм', `${Number(mBase[1])}–${Number(mBase[2])}`)
  } else if (p.cat === 'sumki-dlya-rastenij') {
    if (t.length) add('Длина, см', fmt(t.length))
    if (t.diameter) add('Ширина, см', fmt(t.diameter))
    if (t.height) add('Высота, см', fmt(t.height))
  } else if (p.cat === 'setka-dlya-komov' && t.diameter) {
    add('Диаметр, см', fmt(t.diameter))
  } else if (p.kind === 'krepezh') {
    if (t.length) add('Длина, см', fmt(t.length))
    if (t.diameter) add('Ширина, см', fmt(t.diameter))
  }

  const pallet = oldMap.get('На паллете, шт.') ?? oldMap.get('Кол-во на паллете, шт.')
  if (pallet) add('На паллете, шт.', pallet.replace(/[^\d]/g, ''))

  return { tech: t, specs: out }
}

for (const p of data.products) {
  const { tech, specs } = normalizeSpecsAndTech(p)
  p.name = normalizeName(p)
  p.tech = tech
  p.specs = specs
}

fs.writeFileSync(CATALOG_PATH, JSON.stringify(data, null, 2) + '\n')

const imgs = [...new Set(data.products.map((p) => p.img).filter(Boolean))]
const scaleMap = {}
for (const id of imgs) {
  const trimmed = await sharp(`public/img/p/${id}-480.webp`).trim({ threshold: 16 }).toBuffer({ resolveWithObject: true })
  const fillW = trimmed.info.width / 480
  const fillH = trimmed.info.height / 480
  const fill = Math.max(fillW, fillH)
  const cx = (-trimmed.info.trimOffsetLeft + trimmed.info.width / 2) / 480
  const cy = (-trimmed.info.trimOffsetTop + trimmed.info.height / 2) / 480
  const s = fill < 0.85 ? Math.min(1.85, +(0.88 / fill).toFixed(2)) : 1
  const x = Math.abs(0.5 - cx) > 0.006 ? +((0.5 - cx) * 100).toFixed(1) : 0
  const y = Math.abs(0.5 - cy) > 0.006 ? +((0.5 - cy) * 100).toFixed(1) : 0
  if (s > 1.03 || x !== 0 || y !== 0) scaleMap[id] = [s, x, y]
}
fs.writeFileSync(IMG_SCALE_PATH, JSON.stringify(scaleMap, null, 2) + '\n')

console.log(`Normalized ${data.products.length} products and calculated center/scale for ${Object.keys(scaleMap).length}/${imgs.length} images.`)
