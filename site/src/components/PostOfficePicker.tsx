'use client'

import 'leaflet/dist/leaflet.css'
import type { CircleMarker, Map as LMap } from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { POST_OFFICES, type PostOffice } from '@/lib/europost'
import { Icon } from './Icon'

const BY_CENTER: [number, number] = [53.7, 27.9]

/**
 * Отделение Европочты — только из списка, на карте: точки отделений, поиск по городу, нажатие выбирает.
 * Вписать отделение текстом нельзя, поэтому в заказ попадает настоящий пункт выдачи.
 */
export function PostOfficePicker({
  value,
  onChange,
  invalid,
  compact = false,
}: {
  value: PostOffice | null
  onChange: (p: PostOffice) => void
  invalid?: boolean
  compact?: boolean
}) {
  const [q, setQ] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<LMap | null>(null)
  const dots = useRef(new Map<string, CircleMarker>())
  const selected = useRef<string | null>(value?.id ?? null)

  const found = useMemo(() => {
    const s = q.trim().toLowerCase()
    return s ? POST_OFFICES.filter((p) => `${p.city} ${p.address} ${p.n}`.toLowerCase().includes(s)) : []
  }, [q])

  const paint = (id: string | null) => {
    for (const [k, m] of dots.current) m.setStyle(k === id ? { radius: 10, fillColor: '#f91155', color: '#fff', weight: 3 } : { radius: 7, fillColor: '#00874b', color: '#fff', weight: 2 })
  }

  const pick = (p: PostOffice, fly = true) => {
    selected.current = p.id
    paint(p.id)
    if (fly) map.current?.setView([p.lat, p.lon], Math.max(map.current.getZoom(), 14))
    onChange(p)
  }

  // Поиск по городу: карта показывает найденные отделения
  useEffect(() => {
    const m = map.current
    if (!m || !found.length) return
    if (found.length === 1) m.setView([found[0].lat, found[0].lon], 15)
    else m.fitBounds(found.map((p) => [p.lat, p.lon] as [number, number]), { padding: [30, 30], maxZoom: 14 })
  }, [found])

  useEffect(() => {
    if (!box.current || map.current) return
    let alive = true
    void import('leaflet').then((l) => {
      if (!alive || !box.current) return
      const m = l.map(box.current, { center: value ? [value.lat, value.lon] : BY_CENTER, zoom: value ? 14 : 6, scrollWheelZoom: true, wheelPxPerZoomLevel: 120 })
      l.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© участники OpenStreetMap' }).addTo(m)
      // Без приставки «Leaflet» с флагом; подпись OpenStreetMap оставляем — её требует лицензия тайлов (ODbL)
      m.attributionControl.setPrefix(false)
      for (const p of POST_OFFICES) {
        const dot = l.circleMarker([p.lat, p.lon], { radius: 7, fillColor: '#1d5c3c', fillOpacity: 1, color: '#fff', weight: 2 }).addTo(m)
        dot.bindTooltip(`№ ${p.n} · ${p.city}, ${p.address}`, { direction: 'top', offset: [0, -6] })
        dot.on('click', () => pick(p, false))
        dots.current.set(p.id, dot)
      }
      map.current = m
      paint(selected.current)
    })
    return () => {
      alive = false
      map.current?.remove()
      map.current = null
      dots.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className={`map-picker${invalid ? ' invalid' : ''}${compact ? ' compact' : ''}`}>
      <div className="map-search">
        <Icon name="search" size={16} />
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск города или улицы" aria-label="Найти отделение Европочты" />
      </div>
      {found.length > 0 && (
        <ul className="ux-map-suggest">
          {found.slice(0, 5).map((p) => (
            <li key={p.id}>
              <button type="button" className={`ux-map-suggest-btn${value?.id === p.id ? ' on' : ''}`} onClick={() => pick(p)}>
                <Icon name="pin" size={15} />
                <span>
                  <b>г. {p.city}, {p.address}</b>
                  <small>Отделение № {p.n}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div ref={box} className="map-box" aria-label="Карта отделений Европочты: нажмите на точку, чтобы выбрать" />
      {!compact && (
        <>
          <div className={`map-picked${value ? ' on' : ''}`} id="naddr" tabIndex={-1}>
            <Icon name="mail" size={15} />
            <span>{value ? <b>Отделение № {value.n} · г. {value.city}, {value.address}</b> : 'Выберите отделение на карте или найдите по городу'}</span>
          </div>
          <p className="tiny dim">Демо: отделения и адреса примерные — в рабочей версии список приходит из Европочты</p>
        </>
      )}
    </div>
  )
}
