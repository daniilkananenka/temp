'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { calculate, type CalcBreakdownRow, type CalcItem, type CalcLine } from '@/lib/calc'
import { addToCart } from '@/lib/client/cart'
import { fmtQty, formatMoney, normalizeQty, tierDiscount } from '@/lib/pricing'
import { shortUnit } from './cart-controls'
import { Icon } from './Icon'
import { SkuCopy } from './SkuCopy'
import { toast } from './Toaster'
import { ProductImage, useClosingPresence } from './ui'

type Defaults = {
  floorShare: number
  defaultArea: number
  defaultCount: number
  compaction: number
  fertilizerNorm: number
  overlapCm: number
  tuckCm: number
  fastenerStep: number
  soilId?: string
  fertId?: string
  coverId?: string
  fastenerId?: string
}

type Props = {
  softPots: CalcItem[]
  hardPots: CalcItem[]
  cassettes: CalcItem[]
  soils: CalcItem[]
  ferts: CalcItem[]
  covers: CalcItem[]
  fasteners: CalcItem[]
  defaults: Defaults
}

type PickerConfig = {
  title: string
  placeholder: string
  items: CalcItem[]
  selectedId?: string
  potTabs?: boolean
  onSelect: (id: string) => void
}

type PricedLine = CalcLine & {
  qty: number
  unitPrice: number
  baseUnitPrice: number
  sum: number
  discountSum: number
  fullBreakdown: CalcBreakdownRow[]
}

const numVal = (s: string) => {
  const v = Number(String(s).replace(',', '.'))
  return Number.isFinite(v) ? v : 0
}

/** Короткие характеристики карточки без артикулов (комм. 2050720264) */
function itemSpecs(item: CalcItem): string[] {
  const parts: string[] = []
  if (item.dims) parts.push(item.dims)
  else if (item.length && item.diameter) parts.push(`${String(item.length).replace('.', ',')}×${String(item.diameter).replace('.', ',')} см`)
  else if (item.rollWidth && item.rollLength) parts.push(`${String(item.rollWidth).replace('.', ',')}×${String(item.rollLength).replace('.', ',')} м`)

  if (item.cells) parts.push(`${item.cells} яч.`)
  else if (item.volLabel) parts.push(item.volLabel)
  else if (item.volume) parts.push(`${String(item.volume).replace('.', ',')} л`)
  else if (item.packL) parts.push(`${String(item.packL).replace('.', ',')} л`)
  else if (item.packKg) parts.push(`${String(item.packKg).replace('.', ',')} кг`)

  return parts.slice(0, 3)
}

function ItemSpecRow({ item }: { item: CalcItem }) {
  const specs = itemSpecs(item)
  if (!specs.length) return null
  return (
    <div className="ux-calc-specs">
      {specs.map((s, i) => (
        <span key={`${s}-${i}`} className="ux-calc-spec-pill">
          {s}
        </span>
      ))}
    </div>
  )
}

function NumField({
  id,
  label,
  value,
  onChange,
  hint,
  step = 1,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  step?: number
}) {
  return (
    <div className="ux-calc-field">
      <label htmlFor={id} className="ux-calc-label">
        {label}
      </label>
      <input
        id={id}
        className="ux-field-input ux-calc-input"
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <span className="ux-calc-hint">{hint}</span>}
    </div>
  )
}

function ItemPickCard({
  item,
  placeholder,
  onClick,
}: {
  item?: CalcItem
  placeholder: string
  onClick: () => void
}) {
  return (
    <button type="button" className="ux-calc-pick" onClick={onClick}>
      <span className="ux-calc-pick-img">
        {item ? (
          <ProductImage img={item.img ?? null} alt="" cat={item.cat ?? 'gorshki-litye'} sizes="64px" />
        ) : (
          <Icon name="box" size={22} />
        )}
      </span>
      <span className="ux-calc-pick-body">
        <span className="ux-calc-pick-name">{item ? item.name : placeholder}</span>
        {item && <ItemSpecRow item={item} />}
      </span>
      <Icon name="chev" size={16} className="ux-cat-row-chev" />
    </button>
  )
}

function SectionCheckbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="ux-checkbox-label ux-calc-check" aria-label={label}>
      <input type="checkbox" className="ux-checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="ux-checkbox-box" aria-hidden="true">
        {checked && <Icon name="check" size={13} />}
      </span>
    </label>
  )
}

/**
 * Полноэкранный поиск-выбор товара для калькулятора (комм. 2050718035 и 2050720264):
 * открывается поверх экрана как WB-поиск, без артикулов.
 */
function CalcPickerOverlay({ config, onClose }: { config: PickerConfig; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [mat, setMat] = useState<'all' | 'soft' | 'hard'>('all')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase().replace(/,/g, '.')
    return config.items.filter((item) => {
      if (config.potTabs && mat !== 'all') {
        if (mat === 'soft' && item.cat !== 'gorshki-myagkie') return false
        if (mat === 'hard' && item.cat !== 'gorshki-litye') return false
      }
      if (!query) return true
      const hay = [item.name, item.dims, item.volLabel, item.material, item.cells ? `${item.cells} ячеек` : '']
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .replace(/,/g, '.')
      return query.split(/\s+/).every((part) => hay.includes(part))
    })
  }, [config.items, config.potTabs, mat, q])

  return (
    <div
      className="ux-calc-picker-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ux-search-overlay ux-calc-picker-overlay" role="dialog" aria-modal="true" aria-label={config.title}>
        <div className="ux-so-bar">
          <button type="button" className="ux-circle-btn" aria-label="Назад" onClick={onClose}>
            <Icon name="back" size={18} />
          </button>
          <div className="ux-so-input-wrap">
            <Icon name="search" size={17} className="ux-so-ic" />
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={config.placeholder}
              autoComplete="off"
            />
            {q && (
              <button type="button" className="ux-so-clear" aria-label="Очистить" onClick={() => setQ('')}>
                <Icon name="close" size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="ux-so-body">
          {config.potTabs && (
            <div className="ux-sheet-card ux-calc-picker-tabs-sheet">
              <div className="ux-calc-pills" role="group" aria-label="Тип горшка">
                <button type="button" className={`ux-calc-pill${mat === 'all' ? ' on' : ''}`} onClick={() => setMat('all')}>
                  Все
                </button>
                <button type="button" className={`ux-calc-pill${mat === 'soft' ? ' on' : ''}`} onClick={() => setMat('soft')}>
                  Мягкие
                </button>
                <button type="button" className={`ux-calc-pill${mat === 'hard' ? ' on' : ''}`} onClick={() => setMat('hard')}>
                  Литые
                </button>
              </div>
            </div>
          )}

          <div className="ux-sheet-card ux-calc-picker-list-sheet">
            {filtered.length > 0 ? (
              <div className="ux-calc-picker-list">
                {filtered.map((item) => {
                  const selected = item.id === config.selectedId
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`ux-calc-picker-row${selected ? ' on' : ''}`}
                      onClick={() => {
                        config.onSelect(item.id)
                        onClose()
                      }}
                    >
                      <span className="ux-calc-pick-img">
                        <ProductImage img={item.img ?? null} alt="" cat={item.cat ?? 'gorshki-litye'} sizes="60px" />
                      </span>
                      <span className="ux-calc-pick-body">
                        <span className="ux-calc-pick-name">{item.name}</span>
                        <ItemSpecRow item={item} />
                        <span className="ux-calc-picker-price">
                          {formatMoney(item.price)} / {shortUnit(item.unit)}
                          {item.step && item.step > 1 ? ` · уп. ${fmtQty(item.step)} ${shortUnit(item.unit)}` : ''}
                        </span>
                      </span>
                      {selected && <Icon name="check" size={18} className="ux-buyer-tick" />}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="ux-so-empty">
                <span className="ux-empty-ic">
                  <Icon name="search" size={26} />
                </span>
                <h2 className="ux-empty-title">Ничего не нашлось по запросу</h2>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Calculator(props: Props) {
  const d = props.defaults
  const router = useRouter()
  const allPots = useMemo(() => [...props.softPots, ...props.hardPots], [props.softPots, props.hardPots])
  const firstPot =
    allPots.find((p) => p.shape === 'round' && p.volume && p.volume >= 1) ??
    allPots.find((p) => p.volume && p.volume >= 1) ??
    allPots[0]

  const [screen, setScreen] = useState<'form' | 'result'>('form')
  const [taraOn, setTaraOn] = useState(true)
  const [tara, setTara] = useState<'pot' | 'cassette'>('pot')
  const [potId, setPotId] = useState(firstPot?.id)
  const [casId, setCasId] = useState(props.cassettes[0]?.id)
  const [mode, setMode] = useState<'area' | 'count'>('area')
  const [area, setArea] = useState(String(d.defaultArea))
  const [count, setCount] = useState(String(d.defaultCount))
  const [countK, setCountK] = useState('1000')
  const [step, setStep] = useState(String(Math.ceil((firstPot?.diameter ?? 15) + 2)))
  const [stagger, setStagger] = useState(false)
  const [share, setShare] = useState(String(d.floorShare))

  const [soilOn, setSoilOn] = useState(true)
  const [soilId, setSoilId] = useState(d.soilId ?? props.soils[0]?.id)
  const [compaction, setCompaction] = useState(String(d.compaction))

  const [fertOn, setFertOn] = useState(true)
  const [fertId, setFertId] = useState(d.fertId ?? props.ferts[0]?.id)
  const [fertNorm, setFertNorm] = useState(String(d.fertilizerNorm))

  const [coverOn, setCoverOn] = useState(false)
  const [coverId, setCoverId] = useState(d.coverId ?? props.covers[0]?.id)
  const [coverL, setCoverL] = useState('50')
  const [coverW, setCoverW] = useState('10')
  const [overlap, setOverlap] = useState(String(d.overlapCm))
  const [tuck, setTuck] = useState(String(d.tuckCm))
  const [fastenerId, setFastenerId] = useState(d.fastenerId ?? props.fasteners[0]?.id)
  const [fStep, setFStep] = useState(String(d.fastenerStep))

  const [picker, setPicker] = useState<PickerConfig | null>(null)
  const [infoLine, setInfoLine] = useState<PricedLine | null>(null)
  const { shown: shownInfo, closing: infoClosing } = useClosingPresence(infoLine, 160)

  const pot = allPots.find((p) => p.id === potId)
  const cassette = props.cassettes.find((c) => c.id === casId)
  const soil = props.soils.find((x) => x.id === soilId)
  const fert = props.ferts.find((x) => x.id === fertId)
  const cover = props.covers.find((x) => x.id === coverId)
  const fastener = props.fasteners.find((x) => x.id === fastenerId)

  const res = useMemo(
    () =>
      calculate({
        taraOn,
        tara,
        pot,
        cassette,
        mode,
        area: numVal(area),
        count: tara === 'pot' ? numVal(count) : numVal(countK),
        step: numVal(step),
        stagger,
        share: Math.min(1, Math.max(0.05, numVal(share))),
        soil: taraOn && soilOn ? soil : undefined,
        compaction: numVal(compaction) || 1,
        fert: taraOn && fertOn ? fert : undefined,
        fertNorm: numVal(fertNorm),
        cover: coverOn ? cover : undefined,
        coverL: numVal(coverL),
        coverW: numVal(coverW),
        overlapCm: numVal(overlap),
        tuckCm: numVal(tuck),
        fastener: coverOn ? fastener : undefined,
        fastenerStep: numVal(fStep),
      }),
    [taraOn, tara, pot, cassette, mode, area, count, countK, step, stagger, share, soilOn, soil, compaction, fertOn, fert, fertNorm, coverOn, cover, coverL, coverW, overlap, tuck, fastener, fStep],
  )

  const priced: PricedLine[] = useMemo(() => {
    return (res?.lines ?? []).map((l) => {
      const boxStep = l.item.step || l.item.minOrder || 1
      const minOrder = l.item.minOrder || 1
      const qty = normalizeQty(l.cartQty, minOrder, boxStep)
      const discPct = tierDiscount(qty, minOrder)
      const unitPrice = Math.round(l.item.price * (1 - discPct / 100) * 100) / 100
      const baseUnitPrice = l.item.oldPrice ?? l.item.price
      const sum = unitPrice * qty
      const discountSum = Math.max(0, (baseUnitPrice - unitPrice) * qty)
      const fullBreakdown: CalcBreakdownRow[] = [...l.breakdown]
      if (qty !== l.cartQty && boxStep > 1) {
        fullBreakdown.push({
          label: `Округление до кратности коробки (${boxStep.toLocaleString('ru-RU')} ${l.item.unit}.)`,
          value: `${qty.toLocaleString('ru-RU')} ${l.item.unit}.`,
          accent: true,
        })
      } else if (qty !== l.cartQty) {
        fullBreakdown.push({
          label: `Минимальный заказ (${minOrder.toLocaleString('ru-RU')} ${l.item.unit}.)`,
          value: `${qty.toLocaleString('ru-RU')} ${l.item.unit}.`,
          accent: true,
        })
      }
      if (discPct > 0) {
        fullBreakdown.push({
          label: 'Скидка от объёма',
          value: `−${discPct}%`,
        })
      }
      return { ...l, qty, unitPrice, baseUnitPrice, sum, discountSum, fullBreakdown }
    })
  }, [res])

  const total = priced.reduce((s, l) => s + l.sum, 0)
  const totalDiscount = priced.reduce((s, l) => s + l.discountSum, 0)

  const choosePot = (id: string) => {
    setPotId(id)
    const p = allPots.find((x) => x.id === id)
    if (p?.diameter) setStep(String(Math.ceil(p.diameter + 2)))
    if (p?.shape === 'square') setStagger(false)
  }

  const enableCover = (on: boolean) => {
    setCoverOn(on)
    if (on && res?.platform) {
      const w = 10
      setCoverW(String(w))
      setCoverL(String(Math.max(1, Math.round(res.platform / w))))
    }
  }

  const openResult = () => {
    if (!priced.length) return
    setScreen('result')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  const addAllToCart = () => {
    if (!priced.length) return
    addToCart(priced.map((l) => ({ s: l.item.id, q: l.qty })))
    toast('Товары из расчёта добавлены в корзину')
    router.push('/cart')
  }

  return (
    <div className="ux-app-page ux-calc-page">
      <header className={`ux-appbar${screen === 'result' ? ' ux-calc-mobile-hidden' : ''}`}>
        <div className="wrap ux-appbar-in">
          <h1 className="ux-appbar-title left">Калькулятор</h1>
        </div>
      </header>

      {screen === 'result' && (
        <header className="ux-appbar ux-calc-mobile-only">
          <div className="ux-appbar-in">
            <button type="button" className="ux-circle-btn" aria-label="Назад к параметрам" onClick={() => setScreen('form')}>
              <Icon name="back" size={18} />
            </button>
            <h1 className="ux-appbar-title">Расчёт</h1>
            <span className="ux-appbar-spacer" aria-hidden="true" />
          </div>
        </header>
      )}

      <div className="wrap ux-micro-wrap ux-calc-wrap">
        <div className="ux-calc-layout">
          <div className={`ux-calc-form-col ux-sheet-stack${screen === 'result' ? ' ux-calc-mobile-hidden' : ''}`}>
            {/* Секция 1: Тара и площадка */}
            <section className="ux-sheet-card">
              <div className="ux-calc-sec-head">
                <h2 className="ux-calc-sec-title">Тара и площадка</h2>
                <SectionCheckbox checked={taraOn} onChange={setTaraOn} label="Включить расчёт тары и площадки" />
              </div>

              <div className={`ux-calc-sec-body${taraOn ? '' : ' disabled'}`} aria-disabled={!taraOn} inert={!taraOn}>
                <div className="ux-calc-pills" role="group" aria-label="Тип тары">
                  <button
                    type="button"
                    className={`ux-calc-pill${tara === 'pot' ? ' on' : ''}`}
                    aria-pressed={tara === 'pot'}
                    onClick={() => setTara('pot')}
                  >
                    Горшки
                  </button>
                  <button
                    type="button"
                    className={`ux-calc-pill${tara === 'cassette' ? ' on' : ''}`}
                    aria-pressed={tara === 'cassette'}
                    onClick={() => setTara('cassette')}
                  >
                    Кассеты
                  </button>
                </div>

                {tara === 'pot' ? (
                  <ItemPickCard
                    item={pot}
                    placeholder="Выбрать горшок"
                    onClick={() =>
                      setPicker({
                        title: 'Выбор горшка',
                        placeholder: 'Поиск горшка по названию или объёму',
                        items: allPots,
                        selectedId: potId,
                        potTabs: true,
                        onSelect: choosePot,
                      })
                    }
                  />
                ) : (
                  <ItemPickCard
                    item={cassette}
                    placeholder="Выбрать кассету"
                    onClick={() =>
                      setPicker({
                        title: 'Выбор кассеты',
                        placeholder: 'Поиск кассеты по ячейкам или размеру',
                        items: props.cassettes,
                        selectedId: casId,
                        onSelect: setCasId,
                      })
                    }
                  />
                )}

                <div className="ux-calc-pills" role="group" aria-label="Режим расчёта">
                  <button
                    type="button"
                    className={`ux-calc-pill${mode === 'area' ? ' on' : ''}`}
                    aria-pressed={mode === 'area'}
                    onClick={() => setMode('area')}
                  >
                    От площади
                  </button>
                  <button
                    type="button"
                    className={`ux-calc-pill${mode === 'count' ? ' on' : ''}`}
                    aria-pressed={mode === 'count'}
                    onClick={() => setMode('count')}
                  >
                    От количества
                  </button>
                </div>

                <div className="ux-calc-fields-grid">
                  {mode === 'area' ? (
                    <NumField id="c-area" label="Площадь площадки, м²" value={area} onChange={setArea} />
                  ) : tara === 'pot' ? (
                    <NumField id="c-count" label="Количество горшков, шт." value={count} onChange={setCount} step={100} />
                  ) : (
                    <NumField id="c-countk" label="Количество кассет, шт." value={countK} onChange={setCountK} step={10} />
                  )}

                  <NumField
                    id="c-share"
                    label="Доля площадки под тарой"
                    value={share}
                    onChange={setShare}
                    step={0.05}
                    hint="С учётом проходов, обычно 0,7–0,8"
                  />

                  {tara === 'pot' && (
                    <>
                      <NumField
                        id="c-step"
                        label="Шаг расстановки, см"
                        value={step}
                        onChange={setStep}
                        step={0.5}
                        hint="По умолчанию: диаметр + 2 см"
                      />
                      <div className="ux-calc-field">
                        <span className="ux-calc-label">Расстановка</span>
                        <div className="ux-calc-pills" role="group" aria-label="Расстановка">
                          <button
                            type="button"
                            className={`ux-calc-pill${!stagger ? ' on' : ''}`}
                            aria-pressed={!stagger}
                            onClick={() => setStagger(false)}
                          >
                            Рядами
                          </button>
                          <button
                            type="button"
                            className={`ux-calc-pill${stagger ? ' on' : ''}`}
                            aria-pressed={stagger}
                            disabled={pot?.shape === 'square'}
                            onClick={() => setStagger(true)}
                          >
                            В шахматку (+15%)
                          </button>
                        </div>
                        {pot?.shape === 'square' && <span className="ux-calc-hint">Квадратные горшки ставятся только рядами</span>}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Секция 2: Субстрат */}
            <section className="ux-sheet-card">
              <div className="ux-calc-sec-head">
                <h2 className="ux-calc-sec-title">Субстрат</h2>
                <SectionCheckbox
                  checked={taraOn && soilOn}
                  onChange={(v) => {
                    if (!taraOn) {
                      setTaraOn(true)
                      setSoilOn(true)
                    } else {
                      setSoilOn(v)
                    }
                  }}
                  label="Включить расчёт субстрата"
                />
              </div>

              <div className={`ux-calc-sec-body${taraOn && soilOn ? '' : ' disabled'}`} aria-disabled={!(taraOn && soilOn)} inert={!(taraOn && soilOn)}>
                <ItemPickCard
                  item={soil}
                  placeholder="Выбрать субстрат"
                  onClick={() =>
                    setPicker({
                      title: 'Выбор субстрата',
                      placeholder: 'Поиск грунта или торфа',
                      items: props.soils,
                      selectedId: soilId,
                      onSelect: setSoilId,
                    })
                  }
                />
                <NumField id="c-compaction" label="Коэффициент уплотнения" value={compaction} onChange={setCompaction} step={0.05} />
              </div>
            </section>

            {/* Секция 3: Удобрение */}
            <section className="ux-sheet-card">
              <div className="ux-calc-sec-head">
                <h2 className="ux-calc-sec-title">Удобрение</h2>
                <SectionCheckbox
                  checked={taraOn && fertOn}
                  onChange={(v) => {
                    if (!taraOn) {
                      setTaraOn(true)
                      setFertOn(true)
                    } else {
                      setFertOn(v)
                    }
                  }}
                  label="Включить расчёт удобрения"
                />
              </div>

              <div className={`ux-calc-sec-body${taraOn && fertOn ? '' : ' disabled'}`} aria-disabled={!(taraOn && fertOn)} inert={!(taraOn && fertOn)}>
                <ItemPickCard
                  item={fert}
                  placeholder="Выбрать удобрение"
                  onClick={() =>
                    setPicker({
                      title: 'Выбор удобрения',
                      placeholder: 'Поиск удобрения',
                      items: props.ferts,
                      selectedId: fertId,
                      onSelect: setFertId,
                    })
                  }
                />
                <NumField id="c-norm" label="Норма, г на 1 л субстрата" value={fertNorm} onChange={setFertNorm} step={0.1} />
              </div>
            </section>

            {/* Секция 4: Агроткань */}
            <section className="ux-sheet-card">
              <div className="ux-calc-sec-head">
                <h2 className="ux-calc-sec-title">Агроткань</h2>
                <SectionCheckbox checked={coverOn} onChange={enableCover} label="Включить расчёт агроткани" />
              </div>

              <div className={`ux-calc-sec-body${coverOn ? '' : ' disabled'}`} aria-disabled={!coverOn} inert={!coverOn}>
                <ItemPickCard
                  item={cover}
                  placeholder="Выбрать агроткань"
                  onClick={() =>
                    setPicker({
                      title: 'Выбор агроткани',
                      placeholder: 'Поиск агроткани или спанбонда',
                      items: props.covers,
                      selectedId: coverId,
                      onSelect: setCoverId,
                    })
                  }
                />

                <div className="ux-calc-fields-grid">
                  <NumField id="c-cl" label="Длина площадки, м" value={coverL} onChange={setCoverL} step={0.5} />
                  <NumField id="c-cw" label="Ширина площадки, м" value={coverW} onChange={setCoverW} step={0.5} />
                  <NumField id="c-ov" label="Нахлёст полос, см" value={overlap} onChange={setOverlap} />
                  <NumField id="c-tuck" label="Подворот, см" value={tuck} onChange={setTuck} />
                </div>

                {props.fasteners.length > 0 && (
                  <>
                    <div className="ux-calc-sublabel">Крепёж</div>
                    <ItemPickCard
                      item={fastener}
                      placeholder="Выбрать крепёж"
                      onClick={() =>
                        setPicker({
                          title: 'Выбор крепежа',
                          placeholder: 'Поиск крепежа',
                          items: props.fasteners,
                          selectedId: fastenerId,
                          onSelect: setFastenerId,
                        })
                      }
                    />
                    <NumField id="c-fstep" label="Шаг крепежа, м" value={fStep} onChange={setFStep} step={0.1} />
                  </>
                )}
              </div>
            </section>
          </div>

          <aside
            className={`ux-calc-summary-col${screen === 'form' ? ' ux-calc-mobile-hidden' : ''}`}
            aria-label="Итоговый расчёт"
          >
            <div className="ux-calc-summary-panel">
              <div className="ux-calc-summary-head">
                <h2 className="ux-calc-summary-title">Расчёт</h2>
              </div>

              {priced.length > 0 ? (
                <div className="ux-calc-res-list">
                  {priced.map((line) => {
                    const hasDisc = line.baseUnitPrice > line.unitPrice + 0.004
                    return (
                      <section key={`${line.sectionKey}-${line.item.id}`} className="ux-sheet-card ux-calc-res-sec">
                        <div className="ux-calc-res-head">
                          <h3 className="ux-calc-res-group">{line.group}</h3>
                          <button
                            type="button"
                            className="ux-calc-info-btn"
                            aria-label={`Как рассчитано: ${line.group}`}
                            title="Как рассчитано?"
                            onClick={() => setInfoLine(line)}
                          >
                            <Icon name="info" size={14} />
                          </button>
                        </div>

                        <div className="ux-calc-res-row">
                          <div className="ux-thumb-col ux-calc-res-thumb-col">
                            <span className="ux-calc-res-img">
                              <ProductImage img={line.item.img ?? null} alt="" cat={line.item.cat ?? 'gorshki-litye'} sizes="72px" />
                            </span>
                            {line.item.sku && <SkuCopy sku={line.item.sku} variant="under" />}
                          </div>
                          <div className="ux-calc-res-body">
                            <div className="ux-calc-res-top">
                              <span className="ux-price-stack">
                                <span className="ux-calc-res-prices">
                                  <b className="ux-calc-res-price">
                                    {formatMoney(line.unitPrice)}
                                    <span className="ux-price-unit"> / {shortUnit(line.item.unit)}</span>
                                  </b>
                                  {hasDisc && <s className="ux-calc-res-old">{formatMoney(line.baseUnitPrice)}</s>}
                                </span>
                                {line.item.step && line.item.step > 1 && (
                                  <span className="ux-order-line-unit">
                                    уп. {fmtQty(line.item.step)} {shortUnit(line.item.unit)}
                                  </span>
                                )}
                              </span>
                              <span className="ux-calc-res-qty">
                                {line.item.step && line.item.step > 1 ? (
                                  <>
                                    <span>{fmtQty(Math.round(line.qty / line.item.step))} уп.</span>
                                    <small>
                                      {fmtQty(line.qty)} {shortUnit(line.item.unit)}
                                    </small>
                                  </>
                                ) : (
                                  <>
                                    {fmtQty(line.qty)} {shortUnit(line.item.unit)}
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="ux-calc-res-name">{line.item.name}</div>
                            <ItemSpecRow item={line.item} />
                          </div>
                        </div>
                      </section>
                    )
                  })}
                </div>
              ) : (
                <section className="ux-sheet-card ux-calc-empty-card">
                  <p className="ux-calc-empty-text">Включите хотя бы один раздел слева, чтобы увидеть расчёт.</p>
                </section>
              )}

              {/* Итого, скидки и кнопка в корзину на ПК */}
              <section className="ux-sheet-card ux-calc-total-card">
                <div className="ux-calc-total-row">
                  <span className="ux-calc-total-label">Итого</span>
                  <b className="ux-calc-total-val">{formatMoney(total)}</b>
                </div>
                {totalDiscount > 0.005 && (
                  <div className="ux-calc-disc-row">
                    <span>Скидки</span>
                    <b className="ux-calc-disc-val">−{formatMoney(totalDiscount)}</b>
                  </div>
                )}
                <button
                  type="button"
                  className="ux-primary-cta ux-calc-desktop-cta"
                  disabled={!priced.length}
                  onClick={addAllToCart}
                >
                  В корзину
                </button>
              </section>
            </div>
          </aside>
        </div>
      </div>

      {/* Нижняя панель шага — только для телефона */}
      <div className="ux-sticky-bar ux-calc-mobile-only">
        <div className="wrap ux-sticky-bar-in">
          {screen === 'form' ? (
            <button type="button" className="ux-primary-cta" disabled={!priced.length} onClick={openResult}>
              Рассчитать
            </button>
          ) : (
            <button type="button" className="ux-primary-cta" disabled={!priced.length} onClick={addAllToCart}>
              В корзину
            </button>
          )}
        </div>
      </div>

      {/* Оверлей выбора товара (поиск только по нужной группе) */}
      {picker && <CalcPickerOverlay config={picker} onClose={() => setPicker(null)} />}

      {/* Шторка «Как рассчитано?» (Figma 59:1356, комм. 2050726576) */}
      {shownInfo && (
        <div
          className="ux-sheet-backdrop"
          data-closing={infoClosing || undefined}
          role="dialog"
          aria-modal="true"
          aria-label="Как рассчитано"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInfoLine(null)
          }}
        >
          <div className="ux-bottom-sheet ux-calc-how-sheet">
            <div className="ux-sheet-head">
              <div>
                <h2 className="ux-sheet-title">Как рассчитано?</h2>
                <div className="ux-calc-how-sub">{shownInfo.group}</div>
              </div>
              <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={() => setInfoLine(null)}>
                <Icon name="close" size={16} />
              </button>
            </div>

            <div className="ux-calc-how-list">
              {shownInfo.fullBreakdown.map((row, idx) => (
                <div key={`${row.label}-${idx}`} className={`ux-calc-how-row${row.accent ? ' accent' : ''}`}>
                  <span className="ux-calc-how-k">{row.label}</span>
                  <b className="ux-calc-how-v">{row.value}</b>
                </div>
              ))}
            </div>

            <button type="button" className="ux-primary-cta" onClick={() => setInfoLine(null)}>
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
