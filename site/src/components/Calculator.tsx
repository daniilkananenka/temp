'use client'

import { useRouter } from 'next/navigation'
import React, { useMemo, useState, useTransition } from 'react'
import { addToCartAction } from '@/app/(frontend)/actions'
import { calculate, type CalcItem } from '@/lib/calc'
import { track } from './analytics'
import { Icon } from './Icon'
import { RequestForm } from './RequestForm'

type Currency = { symbol: string; digits: number; code: string }
type Defaults = {
  floorShare: number
  defaultArea: number
  defaultCount: number
  compaction: number
  fertilizerNorm: number
  overlapCm: number
  tuckCm: number
  fastenerStep: number
  soilId?: number
  fertId?: number
  coverId?: number
  fastenerId?: number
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
  currency: Currency
  tiers: { minQty: number; discount: number }[]
  disclaimer?: string | null
  customer: { name?: string; phone?: string; email?: string; company?: string } | null
  regionName: string
}

const money = (v: number, c: Currency) => `${v.toLocaleString('ru-RU', { minimumFractionDigits: c.digits, maximumFractionDigits: c.digits })} ${c.symbol}`
const n = (s: string) => {
  const v = Number(String(s).replace(',', '.'))
  return Number.isFinite(v) ? v : 0
}

function Num({ id, label, value, onChange, hint, step = 1 }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string; step?: number }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input className="input mono" id={id} inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

function Pick({ id, label, items, value, onChange, groups }: { id: string; label: string; items?: CalcItem[]; value?: number; onChange: (id: number) => void; groups?: [string, CalcItem[]][] }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select className="input" id={id} value={value ?? ''} onChange={(e) => onChange(Number(e.target.value))}>
        {groups
          ? groups.map(([g, list]) => (
              <optgroup key={g} label={g}>
                {list.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </optgroup>
            ))
          : items!.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
      </select>
    </div>
  )
}

export function Calculator(props: Props) {
  const d = props.defaults
  const router = useRouter()
  const allPots = [...props.softPots, ...props.hardPots]
  const firstPot = allPots.find((p) => p.shape === 'round' && p.volume && p.volume >= 1) ?? allPots.find((p) => p.volume && p.volume >= 1) ?? allPots[0]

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
  const [showForm, setShowForm] = useState(false)
  const [pending, start] = useTransition()

  const pot = allPots.find((p) => p.id === potId)
  const cassette = props.cassettes.find((c) => c.id === casId)
  const res = useMemo(
    () =>
      calculate({
        tara,
        pot,
        cassette,
        mode,
        area: n(area),
        count: tara === 'pot' ? n(count) : n(countK),
        step: n(step),
        stagger,
        share: Math.min(1, Math.max(0.05, n(share))),
        soil: soilOn ? props.soils.find((x) => x.id === soilId) : undefined,
        compaction: n(compaction) || 1,
        fert: fertOn ? props.ferts.find((x) => x.id === fertId) : undefined,
        fertNorm: n(fertNorm),
        cover: coverOn ? props.covers.find((x) => x.id === coverId) : undefined,
        coverL: n(coverL),
        coverW: n(coverW),
        overlapCm: n(overlap),
        tuckCm: n(tuck),
        fastener: coverOn ? props.fasteners.find((x) => x.id === fastenerId) : undefined,
        fastenerStep: n(fStep),
      }),
    [tara, pot, cassette, mode, area, count, countK, step, stagger, share, soilOn, soilId, compaction, fertOn, fertId, fertNorm, coverOn, coverId, coverL, coverW, overlap, tuck, fastenerId, fStep, props],
  )

  const priced = (res?.lines ?? []).map((l) => {
    const qty = Math.max(l.cartQty, l.item.minOrder || 1)
    const disc = props.tiers.reduce((b, t) => (qty >= t.minQty && t.discount > b ? t.discount : b), 0)
    const sum = l.item.price == null ? null : l.item.price * (1 - disc / 100) * qty
    return { ...l, qty, sum }
  })
  const total = priced.reduce((s, l) => s + (l.sum ?? 0), 0)
  const missing = priced.some((l) => l.sum == null)

  const choosePot = (id: number) => {
    setPotId(id)
    const p = allPots.find((x) => x.id === id)
    if (p?.diameter) setStep(String(Math.ceil(p.diameter + 2)))
  }
  const enableCover = (on: boolean) => {
    setCoverOn(on)
    if (on && res) {
      const w = 10
      setCoverW(String(w))
      setCoverL(String(Math.max(1, Math.round(res.platform / w))))
    }
  }

  const toCart = () =>
    start(async () => {
      await addToCartAction(priced.map((l) => ({ id: l.item.id, qty: l.qty })))
      track('calculator_to_cart', { lines: priced.length, units: res?.units })
      router.push('/cart')
    })

  const potGroups: [string, CalcItem[]][] = [
    ['Мягкие формованные', props.softPots],
    ['Литые твёрдые', props.hardPots],
  ]

  return (
    <div className="calc">
      <div>
        <section className="calc-block">
          <header>
            <h3>1. Тара и площадка</h3>
          </header>
          <div className="stack" style={{ gap: 14 }}>
            <div className="seg" role="group" aria-label="Тара">
              <button type="button" aria-pressed={tara === 'pot'} onClick={() => setTara('pot')}>
                Горшки
              </button>
              <button type="button" aria-pressed={tara === 'cassette'} onClick={() => setTara('cassette')}>
                Кассеты
              </button>
            </div>
            <div className="calc-fields">
              <div className="full">
                {tara === 'pot' ? (
                  <Pick id="c-pot" label="Горшок" groups={potGroups} value={potId} onChange={choosePot} />
                ) : (
                  <Pick id="c-cas" label="Кассета" items={props.cassettes} value={casId} onChange={setCasId} />
                )}
              </div>
              <div className="full">
                <div className="seg" role="group" aria-label="Режим расчёта">
                  <button type="button" aria-pressed={mode === 'area'} onClick={() => setMode('area')}>
                    От площади
                  </button>
                  <button type="button" aria-pressed={mode === 'count'} onClick={() => setMode('count')}>
                    От количества
                  </button>
                </div>
              </div>
              {mode === 'area' ? (
                <Num id="c-area" label="Площадь площадки, м²" value={area} onChange={setArea} />
              ) : tara === 'pot' ? (
                <Num id="c-count" label="Горшков, шт" value={count} onChange={setCount} step={100} />
              ) : (
                <Num id="c-countk" label="Кассет, шт" value={countK} onChange={setCountK} step={10} />
              )}
              <Num id="c-share" label="Доля площадки под тарой" value={share} onChange={setShare} step={0.05} hint="С учётом проходов, обычно 0,7–0,8" />
              {tara === 'pot' && (
                <>
                  <Num id="c-step" label="Шаг расстановки, см" value={step} onChange={setStep} step={0.5} hint="По умолчанию — диаметр + 2 см" />
                  <div className="field full">
                    <span className="label">Расстановка</span>
                    <div className="seg" role="group" aria-label="Расстановка">
                      <button type="button" aria-pressed={!stagger} onClick={() => setStagger(false)}>
                        Рядами
                      </button>
                      <button type="button" aria-pressed={stagger} disabled={pot?.shape === 'square'} onClick={() => setStagger(true)} title={pot?.shape === 'square' ? 'Квадратные горшки ставятся только рядами' : undefined}>
                        В шахматку {pot?.shape === 'square' ? '(не для квадратных)' : '(+15%)'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <section className={`calc-block${soilOn ? '' : ' off'}`}>
          <header>
            <h3>2. Субстрат</h3>
            <label className="toggle">
              <input type="checkbox" checked={soilOn} onChange={(e) => setSoilOn(e.target.checked)} /> в расчёт
            </label>
          </header>
          <div className="calc-fields">
            <div className="wide">
              <Pick id="c-soil" label="Субстрат или торф" items={props.soils} value={soilId} onChange={setSoilId} />
            </div>
            <Num id="c-compaction" label="Коэффициент уплотнения" value={compaction} onChange={setCompaction} step={0.05} />
          </div>
        </section>

        <section className={`calc-block${fertOn ? '' : ' off'}`}>
          <header>
            <h3>3. Удобрение длительного действия</h3>
            <label className="toggle">
              <input type="checkbox" checked={fertOn} onChange={(e) => setFertOn(e.target.checked)} /> в расчёт
            </label>
          </header>
          <div className="calc-fields">
            <div className="wide">
              <Pick id="c-fert" label="Удобрение" items={props.ferts} value={fertId} onChange={setFertId} />
            </div>
            <Num id="c-norm" label="Норма, г на 1 л субстрата" value={fertNorm} onChange={setFertNorm} step={0.1} />
          </div>
        </section>

        <section className={`calc-block${coverOn ? '' : ' off'}`}>
          <header>
            <h3>4. Агроткань под площадку</h3>
            <label className="toggle">
              <input type="checkbox" checked={coverOn} onChange={(e) => enableCover(e.target.checked)} /> в расчёт
            </label>
          </header>
          <div className="calc-fields">
            <div className="full">
              <Pick id="c-cover" label="Агроткань или спанбонд" items={props.covers} value={coverId} onChange={setCoverId} />
            </div>
            <Num id="c-cl" label="Длина площадки, м" value={coverL} onChange={setCoverL} step={0.5} />
            <Num id="c-cw" label="Ширина площадки, м" value={coverW} onChange={setCoverW} step={0.5} />
            <Num id="c-ov" label="Нахлёст полос, см" value={overlap} onChange={setOverlap} />
            <Num id="c-tuck" label="Подворот с каждой стороны, см" value={tuck} onChange={setTuck} />
            <div className="wide">
              <Pick id="c-fast" label="Крепёж" items={props.fasteners} value={fastenerId} onChange={setFastenerId} />
            </div>
            <Num id="c-fstep" label="Шаг крепежа, м" value={fStep} onChange={setFStep} step={0.1} />
          </div>
        </section>
      </div>

      <aside className="calc-result" aria-live="polite">
        <div className="rhead">
          <div className="eyebrow">Комплект · {props.regionName}</div>
          <b>{res ? `${res.units.toLocaleString('ru-RU')} ${res.unitLabel}` : 'Заполните параметры'}</b>
          {res && <span className="small" style={{ opacity: 0.85 }}>площадка {res.platform.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} м² · смесь {(res.mixL / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} м³</span>}
        </div>
        <div className="rbody">
          {!res ? (
            <p className="small muted" style={{ paddingTop: 16 }}>
              Укажите тару, площадь или количество и шаг расстановки — список позиций появится здесь.
            </p>
          ) : (
            <>
              {priced.map((l) => (
                <div className="rline" key={l.group}>
                  <span className="g">{l.group}</span>
                  <span className="n">{l.item.name}</span>
                  <span className="q">
                    {l.amount.toLocaleString('ru-RU', { maximumFractionDigits: l.amountDigits ?? 0 })} {l.amountUnit}
                  </span>
                  <span className="u">{l.detail}</span>
                  <span className="s">{l.sum == null ? 'по запросу' : money(l.sum, props.currency)}</span>
                </div>
              ))}
              <div className="rtotal">
                <span>Ориентировочно{missing ? '*' : ''}</span>
                <b>{money(total, props.currency)}</b>
              </div>
              {missing && <p className="tiny dim">* часть позиций без цены — рассчитает менеджер.</p>}
              <p className="tiny dim" style={{ margin: '8px 0 14px' }}>
                {props.disclaimer}
              </p>
              <div className="stack" style={{ gap: 8 }}>
                <button type="button" className="btn btn-primary btn-block" disabled={pending} onClick={toCart}>
                  <Icon name="cart" size={15} /> {pending ? 'Добавляю…' : 'Добавить всё в корзину'}
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}>
                  <Icon name="doc" size={15} /> Отправить расчёт менеджеру
                </button>
              </div>
              {showForm && (
                <div style={{ marginTop: 14 }}>
                  <RequestForm
                    type="calculator"
                    subject={`Калькулятор: ${(tara === 'pot' ? pot?.name : cassette?.name) ?? ''}, площадка ${Math.round(res.platform)} м²`}
                    source="/calculator"
                    items={priced.map((l) => ({ product: l.item.id, qty: l.qty, unit: l.item.unit, note: l.detail }))}
                    calc={{
                      method: `${tara === 'pot' ? 'Горшки' : 'Кассеты'}, ${tara === 'pot' ? (stagger ? 'в шахматку' : 'рядами') : 'по габаритам кассет'}`,
                      area: Math.round(res.platform * 10) / 10,
                      plants: res.units,
                      estimate: Math.round(total),
                      currency: props.currency.code,
                    }}
                    withCompany
                    withMessage
                    messageLabel="Что ещё важно (сроки, адрес доставки)"
                    submitLabel="Отправить расчёт"
                    loggedIn={Boolean(props.customer)}
                    defaults={props.customer ?? undefined}
                  />
                </div>
              )}
              <details style={{ marginTop: 14 }}>
                <summary className="small link" style={{ cursor: 'pointer' }}>
                  Исходные данные расчёта
                </summary>
                <table className="spec-table" style={{ marginTop: 8 }}>
                  <tbody>
                    {res.inputs.map(([k, v]) => (
                      <tr key={k}>
                        <td>{k}</td>
                        <td style={{ fontFamily: 'var(--font-body)' }}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
