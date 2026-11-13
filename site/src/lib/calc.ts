/**
 * Расчёт «Калькулятора питомниковода». Формулы перенесены из калькулятора на aminaplast.ru/pitomnik/
 * (функции plotnost/raschet): плотность при шаге расстановки, шахматка, доля площадки,
 * уплотнение субстрата, норма осмокота, раскрой агроткани с нахлёстом и подворотом, крепёж по периметру и швам.
 */
export type CalcItem = {
  id: string
  name: string
  sku?: string | null
  /** Фото для выбора в калькуляторе */
  img?: string | null
  /** Цена за единицу, BYN */
  price: number
  unit: string
  minOrder: number
  volume?: number | null
  diameter?: number | null
  shape?: string | null
  cells?: number | null
  cellVolume?: number | null
  length?: number | null
  packL?: number | null
  packKg?: number | null
  packQty?: number | null
  rollWidth?: number | null
  rollLength?: number | null
}

export type CalcInput = {
  tara: 'pot' | 'cassette'
  pot?: CalcItem
  cassette?: CalcItem
  mode: 'area' | 'count'
  area: number
  count: number
  step: number
  stagger: boolean
  share: number
  soil?: CalcItem
  compaction: number
  fert?: CalcItem
  fertNorm: number
  cover?: CalcItem
  coverL: number
  coverW: number
  overlapCm: number
  tuckCm: number
  fastener?: CalcItem
  fastenerStep: number
}

export type CalcLine = {
  group: string
  item: CalcItem
  amount: number
  amountUnit: string
  amountDigits?: number
  cartQty: number
  detail: string
}

export type CalcResult = {
  units: number
  unitLabel: string
  platform: number
  perM2: number
  mixL: number
  lines: CalcLine[]
  inputs: [string, string][]
}

const fmt = (n: number, d = 0) => (Number.isFinite(n) ? n.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: d }) : '—')

/** Горшков на 1 м² чистой площади при заданном шаге (см). В шахматку — на 15% плотнее. */
export function perM2(stepCm: number, stagger: boolean) {
  if (!(stepCm > 0)) return 0
  const n = 10000 / (stepCm * stepCm)
  return stagger ? n / (Math.sqrt(3) / 2) : n
}

export function calculate(v: CalcInput): CalcResult | null {
  const lines: CalcLine[] = []
  let units = 0
  let platform = 0
  let density = 0
  let volPerUnit = 0
  let unitLabel = 'горшков'

  if (v.tara === 'cassette') {
    const k = v.cassette
    if (!k?.cells || !k.length || !k.diameter) return null
    const casPerM2 = 10000 / (k.length * k.diameter)
    const per = casPerM2 * v.share
    const kass = v.mode === 'area' ? Math.floor(v.area * per) : Math.round(v.count)
    platform = v.mode === 'area' ? v.area : per > 0 ? kass / per : 0
    units = kass * k.cells
    density = casPerM2
    unitLabel = 'ячеек'
    volPerUnit = k.cellVolume ?? 0
    lines.push({
      group: 'Кассеты',
      item: k,
      amount: kass,
      amountUnit: 'шт',
      cartQty: kass,
      detail: `${fmt(casPerM2, 1)} кас./м² · ${fmt(units)} ячеек · площадка ${fmt(platform, 1)} м²`,
    })
  } else {
    const p = v.pot
    if (!p) return null
    const stagger = v.stagger && p.shape !== 'square'
    density = perM2(v.step, stagger)
    const per = density * v.share
    units = v.mode === 'area' ? Math.floor(v.area * per) : Math.round(v.count)
    platform = v.mode === 'area' ? v.area : per > 0 ? units / per : 0
    volPerUnit = p.volume ?? 0
    lines.push({
      group: 'Горшки',
      item: p,
      amount: units,
      amountUnit: 'шт',
      cartQty: units,
      detail: `${fmt(density, 1)} шт./м² чистой площади · площадка ${fmt(platform, 1)} м²`,
    })
  }
  if (!(units > 0)) return null

  const mixL = units * volPerUnit * v.compaction

  if (v.soil?.packL) {
    const packs = Math.ceil(mixL / v.soil.packL)
    lines.push({
      group: 'Субстрат',
      item: v.soil,
      amount: mixL / 1000,
      amountUnit: 'м³',
      amountDigits: 2,
      cartQty: packs,
      detail: `${fmt(packs)} уп. по ${fmt(v.soil.packL)} л · уплотнение ×${fmt(v.compaction, 2)}`,
    })
  }
  if (v.fert?.packKg) {
    const kg = (mixL * v.fertNorm) / 1000
    const packs = Math.max(1, Math.ceil(kg / v.fert.packKg))
    lines.push({
      group: 'Удобрение длительного действия',
      item: v.fert,
      amount: kg,
      amountUnit: 'кг',
      amountDigits: 1,
      cartQty: packs,
      detail: `${fmt(packs)} уп. по ${fmt(v.fert.packKg, 1)} кг · ${fmt(v.fertNorm, 1)} г на 1 л субстрата`,
    })
  }
  if (v.cover?.rollWidth && v.cover.rollLength && v.coverL > 0 && v.coverW > 0) {
    const t = v.cover
    const dl = Math.max(v.coverL, v.coverW)
    const sh = Math.min(v.coverL, v.coverW)
    const nah = v.overlapCm / 100
    const zap = v.tuckCm / 100
    const width = sh + 2 * zap
    const stripLen = dl + 2 * zap
    const strips = t.rollWidth! >= width ? 1 : Math.ceil((width - nah) / (t.rollWidth! - nah))
    const run = strips * stripLen
    const perRoll = Math.floor(t.rollLength! / stripLen)
    const rolls = perRoll >= 1 ? Math.ceil(strips / perRoll) : Math.ceil(run / t.rollLength!)
    lines.push({
      group: 'Агроткань под площадку',
      item: t,
      amount: run * t.rollWidth!,
      amountUnit: 'м²',
      cartQty: rolls,
      detail: `${fmt(rolls)} рул. · ${fmt(strips)} полос по ${fmt(stripLen, 1)} м${perRoll < 1 ? ' · полосы со стыком' : ''}`,
    })
    if (v.fastener && v.fastenerStep > 0) {
      const perimeter = 2 * (dl + sh)
      const seams = (strips - 1) * dl
      const pcs = Math.ceil((perimeter + seams) / v.fastenerStep)
      const pack = v.fastener.packQty ?? 1
      const packs = pack > 1 ? Math.ceil(pcs / pack) : pcs
      lines.push({
        group: 'Крепёж агроткани',
        item: v.fastener,
        amount: pcs,
        amountUnit: 'шт',
        cartQty: packs,
        detail: pack > 1 ? `${fmt(packs)} уп. по ${pack} шт · шаг ${fmt(v.fastenerStep, 1)} м по краям и швам` : `шаг ${fmt(v.fastenerStep, 1)} м по краям и швам`,
      })
    }
  }

  const inputs: [string, string][] =
    v.tara === 'cassette'
      ? [
          ['Кассета', v.cassette!.name],
          ['Доля площадки под кассетами', fmt(v.share, 2)],
          ['Площадь площадки', `${fmt(platform, 1)} м²`],
          ['Ячеек всего', `${fmt(units)} шт`],
          ['Объём смеси', `${fmt(mixL / 1000, 2)} м³`],
        ]
      : [
          ['Горшок', v.pot!.name],
          ['Шаг расстановки', `${fmt(v.step, 1)} см, ${v.stagger && v.pot!.shape !== 'square' ? 'в шахматку' : 'рядами'}`],
          ['Доля площадки под горшками', fmt(v.share, 2)],
          ['Площадь площадки', `${fmt(platform, 1)} м²`],
          ['Объём смеси', `${fmt(mixL / 1000, 2)} м³`],
        ]
  return { units, unitLabel, platform, perM2: density, mixL, lines, inputs }
}
