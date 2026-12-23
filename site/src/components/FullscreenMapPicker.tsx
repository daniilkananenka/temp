'use client'

import 'leaflet/dist/leaflet.css'
import type { CircleMarker, Map as LMap, Marker } from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { approxKmFromWarehouse, geocode, kmFromWarehouse, reverse, searchPlaces, type PlaceSuggestion, type Point } from '@/lib/client/geo'
import { POST_OFFICES, type PostOffice } from '@/lib/europost'
import type { Address } from '@/lib/model'
import { formatMoney } from '@/lib/pricing'
import { Icon } from './Icon'
import type { Picked } from './MapPicker'

const BY_CENTER: [number, number] = [53.7, 27.9]

type CommonProps = {
  onBack: () => void
  fullScreen?: boolean
  /** Примерный центр карты при открытии (например, по IP), если точка ещё не выбрана */
  initialCenter?: Point | null
  /** Расчёт точной стоимости доставки по расстоянию (км от склада) для кнопки «Выбрать» */
  estimatePrice?: (km: number | null) => number | null
  /** Зависит ли стоимость от расстояния (если да — дожидаемся OSRM-расчёта) */
  needsKm?: boolean
}

type AddressModeProps = CommonProps & {
  mode: 'address'
  saved?: Address[]
  initialValue?: Picked | null
  allowSave?: boolean
  onConfirm: (picked: Picked, shouldSave: boolean) => void
}

type PostModeProps = CommonProps & {
  mode: 'post'
  initialPost?: PostOffice | null
  onConfirm: (office: PostOffice) => void
}

export type FullscreenMapPickerProps = AddressModeProps | PostModeProps

/**
 * Полноэкранная карта (как в Яндекс Картах / WB / Figma 33:162, 41:293, 41:369, 47:871):
 * - карта занимает весь экран от края до края (над постоянной нижней панелью TabBar)
 * - сверху прямо поверх карты парит кнопка назад + белая строка поиска с выпадающими подсказками
 * - справа парят кнопки масштаба +/−
 * - снизу поверх карты всплывает белая шторка (как на фильтрах) только после выбора точки/отделения.
 */
export function FullscreenMapPicker(props: FullscreenMapPickerProps) {
  const isPost = props.mode === 'post'
  const saved = !isPost ? (props.saved ?? []) : []

  const [q, setQ] = useState('')
  const [focused, setFocused] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  const [picked, setPicked] = useState<Picked | null>(!isPost ? (props.initialValue ?? null) : null)
  const [postOffice, setPostOffice] = useState<PostOffice | null>(isPost ? (props.initialPost ?? null) : null)
  const [saveChecked, setSaveChecked] = useState(true)
  const [remoteHits, setRemoteHits] = useState<PlaceSuggestion[]>([])
  const [exactKm, setExactKm] = useState<number | null>(null)
  const [kmLoading, setKmLoading] = useState(false)

  const boxRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const postDotsRef = useRef(new Map<string, CircleMarker>())
  const LRef = useRef<typeof import('leaflet') | null>(null)
  const searchWrapRef = useRef<HTMLDivElement>(null)

  const activePoint: Point | null = isPost
    ? postOffice
      ? { lat: postOffice.lat, lon: postOffice.lon }
      : null
    : picked?.point ?? null

  const activePointKey = activePoint ? `${activePoint.lat.toFixed(5)},${activePoint.lon.toFixed(5)}` : ''

  useEffect(() => {
    if (!props.estimatePrice || !props.needsKm || !activePoint) {
      setExactKm(null)
      setKmLoading(false)
      return
    }
    let alive = true
    setKmLoading(true)
    void kmFromWarehouse(activePoint)
      .then((d) => {
        if (alive) setExactKm(d)
      })
      .finally(() => {
        if (alive) setKmLoading(false)
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePointKey, props.needsKm, Boolean(props.estimatePrice)])

  const ctaPriceText = useMemo(() => {
    if (!props.estimatePrice || !activePoint) return null
    const km = props.needsKm
      ? exactKm ?? approxKmFromWarehouse(activePoint)
      : exactKm
    const cost = props.estimatePrice(km)
    if (cost == null) return null
    if (cost === 0) return 'Бесплатно'
    return `${props.needsKm && kmLoading && exactKm == null ? '≈ ' : ''}${formatMoney(cost)}`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.estimatePrice, props.needsKm, activePointKey, exactKm, kmLoading])

  const alreadySaved = useMemo(() => {
    if (!picked) return false
    const norm = picked.address.trim().toLowerCase()
    return saved.some((a) => a.address.trim().toLowerCase() === norm)
  }, [picked, saved])

  // Локальные подсказки: отделения Европочты или сохранённые адреса
  const postHits = useMemo(() => {
    if (!isPost) return []
    const s = q.trim().toLowerCase()
    if (!s) return POST_OFFICES.slice(0, 5)
    return POST_OFFICES.filter((p) => `${p.city} ${p.address} ${p.n}`.toLowerCase().includes(s)).slice(0, 6)
  }, [isPost, q])

  const savedHits = useMemo(() => {
    if (isPost) return []
    const s = q.trim().toLowerCase()
    if (!s) return saved.slice(0, 5)
    return saved.filter((a) => `${a.address} ${a.label}`.toLowerCase().includes(s)).slice(0, 4)
  }, [isPost, q, saved])

  // Живые подсказки Nominatim при вводе адреса
  useEffect(() => {
    if (isPost) return
    const trimmed = q.trim()
    if (trimmed.length < 3) {
      setRemoteHits([])
      return
    }
    let alive = true
    const timer = setTimeout(() => {
      void searchPlaces(trimmed).then((hits) => {
        if (alive) setRemoteHits(hits)
      })
    }, 360)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [isPost, q])

  useEffect(() => {
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prevOverflow
    }
  }, [])

  // Закрываем выпадашку подсказок по клику вне поиска
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!searchWrapRef.current?.contains(e.target as Node)) setFocused(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [])

  const paintPostDots = (selectedId: string | null) => {
    for (const [k, m] of postDotsRef.current) {
      m.setStyle(
        k === selectedId
          ? { radius: 10, fillColor: '#f91155', color: '#fff', weight: 3 }
          : { radius: 7, fillColor: '#00874b', color: '#fff', weight: 2.5 },
      )
    }
  }

  const placePin = (p: Point) => {
    const l = LRef.current
    if (!l || !mapRef.current) return
    if (markerRef.current) {
      markerRef.current.setLatLng([p.lat, p.lon])
      return
    }
    const icon = l.divIcon({ className: 'map-pin', html: '<span></span>', iconSize: [28, 36], iconAnchor: [14, 34] })
    markerRef.current = l.marker([p.lat, p.lon], { icon, draggable: true }).addTo(mapRef.current)
    markerRef.current.on('dragend', () => {
      const ll = markerRef.current!.getLatLng()
      void pickAddressPoint({ lat: ll.lat, lon: ll.lng })
    })
  }

  const pickAddressPoint = async (p: Point) => {
    placePin(p)
    setBusy(true)
    setHint('')
    try {
      const addr = await reverse(p)
      if (addr === 'abroad') {
        setHint('Доставляем только по Беларуси')
        return
      }
      if (!addr) {
        setHint('Отметьте точку на улице или у дома')
        return
      }
      setPicked({ address: addr, point: p })
    } catch {
      setHint('Не удалось определить адрес. Попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  const pickPost = (office: PostOffice, fly = true) => {
    setPostOffice(office)
    setFocused(false)
    paintPostDots(office.id)
    if (fly) mapRef.current?.setView([office.lat, office.lon], Math.max(mapRef.current.getZoom(), 14))
  }

  const pickKnownAddress = (address: string, point: Point) => {
    setPicked({ address, point })
    setFocused(false)
    setHint('')
    placePin(point)
    mapRef.current?.setView([point.lat, point.lon], 15)
  }

  const submitSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = q.trim()
    if (!trimmed) return
    if (isPost) {
      if (postHits[0]) pickPost(postHits[0])
      return
    }
    if (remoteHits[0]) {
      pickKnownAddress(remoteHits[0].address, remoteHits[0].point)
      return
    }
    setBusy(true)
    setHint('')
    setFocused(false)
    try {
      const pt = await geocode(trimmed)
      if (!pt) {
        setHint('Адрес не найден. Уточните запрос или выберите точку на карте')
        return
      }
      mapRef.current?.setView([pt.lat, pt.lon], 16)
      await pickAddressPoint(pt)
    } catch {
      setHint('Поиск временно недоступен. Выберите точку на карте')
    } finally {
      setBusy(false)
    }
  }

  // Инициализация Leaflet на весь экран
  useEffect(() => {
    if (!boxRef.current || mapRef.current) return
    let alive = true
    void import('leaflet').then((l) => {
      if (!alive || !boxRef.current) return
      LRef.current = l
      const hasExplicit = (isPost && Boolean(postOffice)) || (!isPost && Boolean(picked))
      const startPt = isPost
        ? postOffice
          ? ([postOffice.lat, postOffice.lon] as [number, number])
          : props.initialCenter
            ? ([props.initialCenter.lat, props.initialCenter.lon] as [number, number])
            : BY_CENTER
        : picked
          ? ([picked.point.lat, picked.point.lon] as [number, number])
          : props.initialCenter
            ? ([props.initialCenter.lat, props.initialCenter.lon] as [number, number])
            : BY_CENTER
      const startZoom = hasExplicit ? 14 : props.initialCenter ? 11 : 6

      const m = l.map(boxRef.current, {
        center: startPt,
        zoom: startZoom,
        zoomControl: false,
        scrollWheelZoom: true,
        wheelPxPerZoomLevel: 120,
      })
      l.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(m)
      m.attributionControl.setPrefix(false)
      mapRef.current = m

      if (isPost) {
        for (const p of POST_OFFICES) {
          const dot = l
            .circleMarker([p.lat, p.lon], { radius: 7, fillColor: '#00874b', fillOpacity: 1, color: '#fff', weight: 2.5 })
            .addTo(m)
          dot.bindTooltip(`№ ${p.n} · г. ${p.city}, ${p.address}`, { direction: 'top', offset: [0, -6] })
          dot.on('click', () => pickPost(p, false))
          postDotsRef.current.set(p.id, dot)
        }
        paintPostDots(postOffice?.id ?? null)
      } else {
        // Сохранённые адреса показываем точками на карте (комм. 2050130538)
        const withCoords = saved.filter((a) => a.lat != null && a.lon != null)
        for (const a of withCoords) {
          const dot = l
            .circleMarker([a.lat!, a.lon!], { radius: 8, fillColor: '#00874b', fillOpacity: 0.95, color: '#fff', weight: 2.5 })
            .addTo(m)
          dot.bindTooltip(a.address, { direction: 'top', offset: [0, -6] })
          dot.on('click', (ev) => {
            l.DomEvent.stopPropagation(ev)
            pickKnownAddress(a.address, { lat: a.lat!, lon: a.lon! })
          })
        }
        if (picked) {
          placePin(picked.point)
        } else if (withCoords.length === 1) {
          m.setView([withCoords[0].lat!, withCoords[0].lon!], 12)
        } else if (withCoords.length > 1) {
          m.fitBounds(
            withCoords.map((a) => [a.lat!, a.lon!] as [number, number]),
            { padding: [60, 60], maxZoom: 12 },
          )
        }

        m.on('click', (e) => {
          setFocused(false)
          if (m.getZoom() < 12) {
            m.setView(e.latlng, 13)
            setHint('Нажмите на нужный дом или улицу')
            return
          }
          void pickAddressPoint({ lat: e.latlng.lat, lon: e.latlng.lng })
        })
      }
    })
    return () => {
      alive = false
      postDotsRef.current.clear()
      mapRef.current?.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hasSheet = isPost ? Boolean(postOffice) : Boolean(picked)
  const showDropdown =
    focused && (isPost ? postHits.length > 0 : savedHits.length > 0 || remoteHits.length > 0)

  const node = (
    <div className={`ux-fsmap${props.fullScreen ? ' full' : ''}`} role="dialog" aria-modal="true" aria-label="Адрес доставки">
      {/* Карта на весь экран */}
      <div ref={boxRef} className="ux-fsmap-canvas" />

      {/* Парящий верхний поиск прямо поверх карты */}
      <div className="ux-fsmap-top" ref={searchWrapRef}>
        <form className="ux-fsmap-bar" onSubmit={(e) => void submitSearch(e)}>
          <button type="button" className="ux-fsmap-back" aria-label="Назад" onClick={props.onBack}>
            <Icon name="back" size={19} />
          </button>
          <div className="ux-fsmap-search">
            <Icon name="search" size={17} className="ux-fsmap-search-ic" />
            <input
              type="search"
              enterKeyHint="search"
              value={q}
              onFocus={() => setFocused(true)}
              onChange={(e) => {
                setQ(e.target.value)
                setFocused(true)
              }}
              placeholder={isPost ? 'Поиск отделения или города' : 'Поиск мест и адресов'}
              autoComplete="off"
            />
            {q && (
              <button
                type="button"
                className="ux-fsmap-clear"
                aria-label="Очистить"
                onClick={() => {
                  setQ('')
                  setRemoteHits([])
                }}
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        </form>

        {/* Выпадающие подсказки прямо под строкой поиска поверх карты */}
        {showDropdown && (
          <ul className="ux-fsmap-dropdown" role="listbox">
            {isPost
              ? postHits.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="ux-fsmap-dd-row" onClick={() => pickPost(p)}>
                      <Icon name="pin" size={16} />
                      <span>
                        <b>г. {p.city}, {p.address}</b>
                        <small>Отделение № {p.n}</small>
                      </span>
                    </button>
                  </li>
                ))
              : (
                <>
                  {savedHits.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        className="ux-fsmap-dd-row"
                        onClick={() =>
                          pickKnownAddress(
                            a.address,
                            a.lat != null && a.lon != null ? { lat: a.lat, lon: a.lon } : { lat: 53.9, lon: 27.56 },
                          )
                        }
                      >
                        <Icon name="pin" size={16} />
                        <span>
                          <b>{a.address}</b>
                          <small>{a.label || 'Сохранённый адрес'}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                  {remoteHits.map((h, i) => (
                    <li key={`${h.address}-${i}`}>
                      <button
                        type="button"
                        className="ux-fsmap-dd-row"
                        onClick={() => pickKnownAddress(h.address, h.point)}
                      >
                        <Icon name="pin" size={16} />
                        <span>
                          <b>{h.address}</b>
                          <small>{h.sub}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </>
              )}
          </ul>
        )}

        {(busy || hint) && (
          <div className="ux-fsmap-toast">{busy ? 'Определяем адрес…' : hint}</div>
        )}
      </div>

      {/* Парящие кнопки масштаба + / − справа внизу (как на референсе) */}
      <div className={`ux-fsmap-controls${hasSheet ? ' shifted' : ''}`}>
        <div className="ux-fsmap-zoom">
          <button type="button" aria-label="Приблизить" onClick={() => mapRef.current?.zoomIn()}>
            <Icon name="plus" size={17} />
          </button>
          <span className="ux-fsmap-zoom-sep" />
          <button type="button" aria-label="Отдалить" onClick={() => mapRef.current?.zoomOut()}>
            <Icon name="minus" size={17} />
          </button>
        </div>
      </div>

      {/* Всплывающая нижняя шторка (появляется после выбора адреса или отделения) */}
      {hasSheet && (
        <div className="ux-fsmap-sheet">
          <div className="ux-fsmap-sheet-head">
            <div className="ux-fsmap-sheet-meta">
              <span className="ux-confirm-label">{isPost ? 'Отделение Европочты' : 'Адрес'}</span>
              {isPost && postOffice ? (
                <b className="ux-fsmap-sheet-addr">г. {postOffice.city}, {postOffice.address}</b>
              ) : !isPost && picked ? (
                <b className="ux-fsmap-sheet-addr">{picked.address}</b>
              ) : null}
            </div>
            <button
              type="button"
              className="ux-circle-btn"
              aria-label="Сбросить выбор"
              onClick={() => {
                if (isPost) {
                  setPostOffice(null)
                  paintPostDots(null)
                } else {
                  setPicked(null)
                  markerRef.current?.remove()
                  markerRef.current = null
                }
              }}
            >
              <Icon name="close" size={16} />
            </button>
          </div>

          {isPost && postOffice ? (
            <>
              <div className="ux-po-hours">
                <span>Ежедневно</span>
                <span>10:00–20:00</span>
              </div>
              <button
                type="button"
                className={`ux-primary-cta${ctaPriceText ? ' ux-split-cta' : ''}`}
                onClick={() => props.onConfirm(postOffice)}
              >
                <span>Выбрать</span>
                {ctaPriceText && <span>{ctaPriceText}</span>}
              </button>
            </>
          ) : !isPost && picked ? (
            <>
              {/* Комм. 2050132998: если адрес уже есть в сохранённых — чекбокс убираем */}
              {props.allowSave && !alreadySaved && (
                <label className="ux-checkbox-label ux-consent-label">
                  <input
                    type="checkbox"
                    className="ux-checkbox"
                    checked={saveChecked}
                    onChange={(e) => setSaveChecked(e.target.checked)}
                  />
                  <span className="ux-checkbox-box" aria-hidden="true">
                    {saveChecked && <Icon name="check" size={13} />}
                  </span>
                  <span>Сохранить для следующих заказов</span>
                </label>
              )}
              <button
                type="button"
                className={`ux-primary-cta${ctaPriceText ? ' ux-split-cta' : ''}`}
                onClick={() => props.onConfirm(picked, saveChecked && !alreadySaved)}
              >
                <span>Выбрать</span>
                {ctaPriceText && <span>{ctaPriceText}</span>}
              </button>
            </>
          ) : null}
        </div>
      )}
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node
}
