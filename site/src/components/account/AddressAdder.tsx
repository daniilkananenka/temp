'use client'

import { useState } from 'react'
import { MapPicker, type Picked } from '../MapPicker'

export type NewAddress = { label: string; address: string; point: { lat: number; lon: number } }

/**
 * Новый адрес доставки организации — как в оформлении заказа: место отмечают на карте (или находят поиском),
 * адрес подставляется по точке. Название — чтобы потом выбрать при заказе: «Питомник», «Склад».
 * Не <form>: блок стоит и внутри других форм.
 */
export function AddressAdder({ onAdd, onCancel, first }: { onAdd: (a: NewAddress) => void; onCancel?: () => void; first?: boolean }) {
  const [label, setLabel] = useState('')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [error, setError] = useState(false)
  const add = () => {
    if (!picked) return setError(true)
    onAdd({ label: label.trim(), address: picked.address, point: picked.point })
  }
  return (
    <div className="addr-adder reveal">
      <div className="field">
        <label htmlFor="aa-label">
          Название <span className="dim">— чтобы выбрать при заказе</span>
        </label>
        <input className="input" id="aa-label" value={label} maxLength={40} placeholder={first ? 'Питомник, склад…' : 'Склад, магазин…'} onChange={(e) => setLabel(e.target.value)} />
      </div>
      <div className="field">
        <span className="label">Место на карте</span>
        <MapPicker value={picked} onChange={(v) => (setPicked(v), setError(false))} invalid={error} />
        {error && (
          <span className="hint field-error" role="alert">
            Отметьте место доставки на карте
          </span>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={add}>
          Добавить адрес
        </button>
        {onCancel && (
          <button type="button" className="link-btn" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>
    </div>
  )
}
