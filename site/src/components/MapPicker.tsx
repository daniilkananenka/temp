'use client'

import 'leaflet/dist/leaflet.css'
import type { CircleMarker, Map as LMap, Marker } from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { geocode, reverse, type Point } from '@/lib/client/geo'
import type { Address } from '@/lib/model'
import { Icon } from './Icon'

/** Адрес доставки — только с карты: так он всегда настоящий и по нему считается расстояние от склада */
export type Picked = { address: string; point: Point }

const BY_CENTER: [number, number] = [53.7, 27.9]

/**
 * Выбор адреса на карте: найдите улицу и дом поиском или нажмите на карту, метку можно перетащить.
 * Адрес берётся по точке метки — вписать произвольный текст нельзя. Карта — OpenStreetMap (Leaflet).
 */
export function MapPicker({
  value,
  onChange,
  invalid,
  saved = [],
  compact = false,
}: {
  value: Picked | null
  onChange: (v: Picked) => void
  invalid?: boolean
  saved?: Address[]
  compact?: boolean
}) {
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<LMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const savedDots = useRef<CircleMarker[]>([])
  const L = useRef<typeof import('leaflet') | null>(null)
  // Текущий адрес для обработчиков карты: они создаются один раз и иначе видят адрес на момент открытия
  const current = useRef(value)
  current.current = value
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const pin = (p: Point) => {
    const l = L.current
    if (!l || !map.current) return
    if (marker.current) {
      marker.current.setLatLng([p.lat, p.lon])
      return
    }
    const icon = l.divIcon({ className: 'map-pin', html: '<span></span>', iconSize: [28, 36], iconAnchor: [14, 34] })
    marker.current = l.marker([p.lat, p.lon], { icon, draggable: true }).addTo(map.current)
    marker.current.on('dragend', () => {
      const ll = marker.current!.getLatLng()
      void choose({ lat: ll.lat, lon: ll.lng })
    })
  }

  /** Точка выбрана: метка, адрес по ней */
  const choose = async (p: Point) => {
    pin(p)
    setBusy(true)
    setNote('')
    try {
      const address = await reverse(p)
      if (address === 'abroad') {
        // Метку возвращаем на прежний адрес (или убираем): за границу не возим
        const prev = current.current
        if (prev) pin(prev.point)
        else {
          marker.current?.remove()
          marker.current = null
        }
        setNote('Доставляем только по Беларуси — отметьте место в Беларуси')
        return
      }
      if (!address) {
        setNote('Здесь нет населённого пункта — отметьте точку у дома или на улице')
        return
      }
      if (!/\d/.test(address.split(',').slice(1).join(','))) setNote('Номер дома не определился — при необходимости уточните точку')
      onChangeRef.current({ address, point: p })
    } catch {
      setNote('Адрес не определился — попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  /** Поиск: переносит карту и метку, адрес — по найденной точке */
  const find = async () => {
    if (!q.trim() || !map.current) return
    setBusy(true)
    setNote('')
    try {
      const p = await geocode(q)
      if (!p) {
        setNote('Не нашли — уточните запрос или отметьте место на карте')
        return
      }
      map.current.setView([p.lat, p.lon], 16)
      await choose(p)
    } catch {
      setNote('Поиск недоступен — отметьте место на карте')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!box.current || map.current) return
    let alive = true
    void import('leaflet').then((l) => {
      if (!alive || !box.current) return
      L.current = l
      const start = value?.point
      const m = l.map(box.current, { center: start ? [start.lat, start.lon] : BY_CENTER, zoom: start ? 16 : 6, scrollWheelZoom: true, wheelPxPerZoomLevel: 120 })
      l.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© участники OpenStreetMap' }).addTo(m)
      // Без приставки «Leaflet» с флагом; подпись OpenStreetMap оставляем — её требует лицензия тайлов (ODbL)
      m.attributionControl.setPrefix(false)
      // На мелком масштабе точное место не отметить: нажатие сначала приближает карту к нему
      m.on('click', (e) => {
        // Мелкий масштаб: мягко приближаем до уровня города (улицы уже видны), дальше — колесом или кнопками
        if (m.getZoom() < 12) {
          m.setView(e.latlng, 13)
          setNote('Приблизили — нажмите на дом или улицу, точнее можно колесом мыши или кнопками «+» и «−»')
          return
        }
        void choose({ lat: e.latlng.lat, lon: e.latlng.lng })
      })
      map.current = m
      if (start) pin(start)
      const withCoords = saved.filter((a) => a.lat != null && a.lon != null)
      for (const a of withCoords) {
        const dot = l
          .circleMarker([a.lat!, a.lon!], { radius: 8, fillColor: '#00874b', fillOpacity: 0.95, color: '#fff', weight: 2.5 })
          .addTo(m)
        dot.bindTooltip(a.address, { direction: 'top', offset: [0, -6] })
        dot.on('click', (ev) => {
          l.DomEvent.stopPropagation(ev)
          const pt = { lat: a.lat!, lon: a.lon! }
          pin(pt)
          m.setView([pt.lat, pt.lon], Math.max(m.getZoom(), 14))
          onChangeRef.current({ address: a.address, point: pt })
        })
        savedDots.current.push(dot)
      }
      if (!start && withCoords.length === 1) {
        m.setView([withCoords[0].lat!, withCoords[0].lon!], 12)
      } else if (!start && withCoords.length > 1) {
        m.fitBounds(
          withCoords.map((a) => [a.lat!, a.lon!] as [number, number]),
          { padding: [40, 40], maxZoom: 12 },
        )
      }
    })
    return () => {
      alive = false
      savedDots.current = []
      map.current?.remove()
      map.current = null
      marker.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!value || !map.current || !L.current) return
    pin(value.point)
    map.current.setView([value.point.lat, value.point.lon], Math.max(map.current.getZoom(), 14))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.address, value?.point.lat, value?.point.lon])

  return (
    <div className={`map-picker${invalid ? ' invalid' : ''}${compact ? ' compact' : ''}`}>
      <div className="map-search">
        <Icon name="search" size={16} />
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void find()
            }
          }}
          placeholder="Поиск"
          aria-label="Найти адрес на карте"
        />
        <button type="button" className="ux-soft-pill-btn" onClick={() => void find()} disabled={busy || !q.trim()}>
          {busy ? '…' : 'Найти'}
        </button>
      </div>
      {saved.length > 0 && compact && (
        <ul className="ux-map-suggest">
          {saved.slice(0, 4).map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className={`ux-map-suggest-btn${value?.address === a.address ? ' on' : ''}`}
                onClick={() =>
                  onChange({
                    address: a.address,
                    point: a.lat != null && a.lon != null ? { lat: a.lat, lon: a.lon } : { lat: 53.9, lon: 27.56 },
                  })
                }
              >
                <Icon name="pin" size={15} />
                <span>
                  <b>{a.address}</b>
                  {a.label && <small>{a.label}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div ref={box} className="map-box" aria-label="Карта: нажмите, чтобы отметить место доставки" />
      {!compact && (
        <>
          <div className={`map-picked${value ? ' on' : ''}`} id="naddr" tabIndex={-1}>
            <Icon name="pin" size={15} />
            <span>{busy ? (
                'Определяем адрес…'
              ) : value ? (
                <>
                  <b>{value.address}</b>
                  {note && <span className="tiny dim block">{note}</span>}
                </>
              ) : (
                note || 'Найдите адрес поиском или приблизьте карту и нажмите на дом'
              )}</span>
          </div>
          {value && note && !busy && <p className="tiny warn-ink">{note}</p>}
        </>
      )}
      {compact && note && !busy && <p className="tiny muted">{note}</p>}
    </div>
  )
}
