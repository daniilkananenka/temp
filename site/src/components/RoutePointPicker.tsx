'use client'

import 'leaflet/dist/leaflet.css'
import type { CircleMarker, Map as LMap } from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { IpLocation } from '@/lib/client/geo'
import { ROUTE_POINTS, sortRoutePoints, type RoutePoint } from '@/lib/route-points'
import { Icon } from './Icon'

const BY_CENTER: [number, number] = [53.7, 27.9]

/**
 * Выбор точки выдачи для «Доставки по маршруту»:
 * - единая верхняя панель как на остальных экранах карты: [←] [Поиск] [Карта/Список]
 * - начальный экран — список точек, отсортированный по близости к пользователю (по IP)
 * - в списке: понятное название и точный адрес под ним
 * - в режиме карты: те же точки и поиск с выпадающими подсказками; выбрать можно только готовую точку
 */
export function RoutePointPicker({
  ipLocation,
  initialPoint,
  onBack,
  onConfirm,
}: {
  ipLocation: IpLocation | null
  initialPoint?: RoutePoint | null
  onBack: () => void
  onClose?: () => void
  onConfirm: (point: RoutePoint) => void
}) {
  const [view, setView] = useState<'list' | 'map'>('list')
  const [q, setQ] = useState('')
  const [focused, setFocused] = useState(false)
  const [selected, setSelected] = useState<RoutePoint | null>(initialPoint ?? null)

  const boxRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LMap | null>(null)
  const dotsRef = useRef(new Map<string, CircleMarker>())
  const searchWrapRef = useRef<HTMLDivElement>(null)

  const sortedPoints = useMemo(
    () => sortRoutePoints(ipLocation?.point ?? null),
    [ipLocation],
  )

  const filteredPoints = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return sortedPoints
    return sortedPoints.filter((p) => `${p.city} ${p.title} ${p.address}`.toLowerCase().includes(s))
  }, [sortedPoints, q])

  useEffect(() => {
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!searchWrapRef.current?.contains(e.target as Node)) setFocused(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [])

  const paintDots = (selectedId: string | null) => {
    for (const [k, m] of dotsRef.current) {
      m.setStyle(
        k === selectedId
          ? { radius: 11, fillColor: '#f91155', color: '#fff', weight: 3 }
          : { radius: 8, fillColor: '#00874b', color: '#fff', weight: 2.5 },
      )
    }
  }

  const pickOnMap = (p: RoutePoint, fly = true) => {
    setSelected(p)
    setFocused(false)
    paintDots(p.id)
    if (fly && mapRef.current) {
      mapRef.current.setView([p.lat, p.lon], Math.max(mapRef.current.getZoom(), 13))
    }
  }

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const first = filteredPoints[0]
    if (!first) return
    if (view === 'map') {
      pickOnMap(first, true)
    } else {
      setSelected(first)
      onConfirm(first)
    }
  }

  useEffect(() => {
    if (view !== 'map') return
    if (!boxRef.current || mapRef.current) return
    let alive = true

    void import('leaflet').then((l) => {
      if (!alive || !boxRef.current) return

      const matchPt = q.trim() ? filteredPoints[0] : null
      const focusPoint = selected
        ? ([selected.lat, selected.lon] as [number, number])
        : matchPt
          ? ([matchPt.lat, matchPt.lon] as [number, number])
          : ipLocation?.inBelarus
            ? ([ipLocation.point.lat, ipLocation.point.lon] as [number, number])
            : BY_CENTER
      const startZoom = selected || matchPt ? 12 : ipLocation?.inBelarus ? 11 : 6

      const m = l.map(boxRef.current, {
        center: focusPoint,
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
      m.on('click', () => setFocused(false))
      mapRef.current = m

      for (const p of ROUTE_POINTS) {
        const dot = l
          .circleMarker([p.lat, p.lon], {
            radius: 8,
            fillColor: '#00874b',
            fillOpacity: 1,
            color: '#fff',
            weight: 2.5,
          })
          .addTo(m)
        dot.bindTooltip(p.title, { direction: 'top', offset: [0, -8] })
        dot.on('click', (ev) => {
          l.DomEvent.stopPropagation(ev)
          pickOnMap(p, false)
          m.setView([p.lat, p.lon], Math.max(m.getZoom(), 12))
        })
        dotsRef.current.set(p.id, dot)
      }
      paintDots(selected?.id ?? null)
    })

    return () => {
      alive = false
      dotsRef.current.clear()
      mapRef.current?.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view])

  useEffect(() => {
    if (view !== 'map') return
    paintDots(selected?.id ?? null)
  }, [view, selected])

  const hasSheet = view === 'map' && Boolean(selected)
  const showDropdown = view === 'map' && focused && filteredPoints.length > 0

  const node = (
    <div
      className={`ux-fsmap full${view === 'list' ? ' ux-route-list-mode' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Точки выдачи"
    >
      {/* Карта на весь экран (только в режиме карты) */}
      {view === 'map' && <div ref={boxRef} className="ux-fsmap-canvas" />}

      {/* Общая верхняя панель: назад + поиск + иконка переключения карта/список */}
      <div className="ux-fsmap-top" ref={searchWrapRef}>
        <form className="ux-fsmap-bar" onSubmit={submitSearch}>
          <button type="button" className="ux-fsmap-back" aria-label="Назад" onClick={onBack}>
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
              placeholder="Поиск точки или города"
              autoComplete="off"
            />
            {q && (
              <button
                type="button"
                className="ux-fsmap-clear"
                aria-label="Очистить"
                onClick={() => setQ('')}
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="ux-fsmap-back"
            aria-label={view === 'list' ? 'Показать на карте' : 'Показать списком'}
            title={view === 'list' ? 'На карте' : 'Списком'}
            onClick={() => {
              setFocused(false)
              setView((v) => (v === 'list' ? 'map' : 'list'))
            }}
          >
            <Icon name={view === 'list' ? 'map' : 'list'} size={19} />
          </button>
        </form>

        {/* Выпадающие подсказки на карте (как у Европочты и Автолайт) */}
        {showDropdown && (
          <ul className="ux-fsmap-dropdown" role="listbox">
            {filteredPoints.slice(0, 6).map((p) => (
              <li key={p.id}>
                <button type="button" className="ux-fsmap-dd-row" onClick={() => pickOnMap(p)}>
                  <Icon name="pin" size={16} />
                  <span>
                    <b>{p.title}</b>
                    <small>{p.address}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Режим списка: ближайшие точки выдачи сверху */}
      {view === 'list' && (
        <div className="ux-route-list-scroll">
          <div className="ux-route-list-inner">
            <h1 className="ux-route-list-title">Точка выдачи</h1>

            {filteredPoints.length > 0 ? (
              <div className="ux-buyer-list ux-route-card">
                {filteredPoints.map((p) => {
                  const isSel = selected?.id === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`ux-option-card${isSel ? ' selected' : ''}`}
                      onClick={() => {
                        setSelected(p)
                        onConfirm(p)
                      }}
                    >
                      <span className="ux-option-body">
                        <b>{p.title}</b>
                        <span>{p.address}</span>
                      </span>
                      {isSel ? (
                        <span className="ux-picked-check" aria-hidden="true">
                          <Icon name="check" size={14} />
                        </span>
                      ) : (
                        <Icon name="chev" size={17} className="ux-cat-row-chev" />
                      )}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="ux-route-empty">
                <p>Ничего не найдено</p>
                <button type="button" className="ux-tint-pill" onClick={() => setQ('')}>
                  Сбросить поиск
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Кнопки масштаба и шторка (только в режиме карты) */}
      {view === 'map' && (
        <>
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

          {selected && (
            <div className="ux-fsmap-sheet">
              <div className="ux-fsmap-sheet-head">
                <div className="ux-fsmap-sheet-meta">
                  <span className="ux-confirm-label">Точка выдачи</span>
                  <b className="ux-fsmap-sheet-addr">{selected.title}</b>
                  <span className="ux-route-sheet-sub">{selected.address}</span>
                </div>
                <button
                  type="button"
                  className="ux-circle-btn"
                  aria-label="Сбросить выбор"
                  onClick={() => setSelected(null)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>

              <button
                type="button"
                className="ux-primary-cta ux-split-cta"
                onClick={() => onConfirm(selected)}
              >
                <span>Выбрать</span>
                <span>Бесплатно</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(node, document.body) : node
}
