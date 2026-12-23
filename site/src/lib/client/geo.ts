'use client'

import { SITE } from '../site'

/**
 * Карта и расстояния для доставки (демо): адреса — Nominatim (OpenStreetMap), расстояние по дорогам — OSRM.
 * Обе службы бесплатные и без ключа, но с ограничениями: не чаще раза в секунду, без подсказок при вводе.
 * В рабочей версии — Яндекс.Карты (геокодер, подсказки, маршрутизация) с ключом.
 */
export type Point = { lat: number; lon: number }

const GEO = 'https://nominatim.openstreetmap.org'
const ROUTE = 'https://router.project-osrm.org/route/v1/driving'

type Hit = { lat: string; lon: string; boundingbox: [string, string, string, string] }
const search = async (params: string) => ((await (await fetch(`${GEO}/search?format=jsonv2&limit=1&accept-language=ru&${params}`)).json()) as Hit[])[0]

/**
 * «Гродно, Советская 12»: общий поиск путает город с областью и уводит в другой город, поэтому
 * сначала находим город, затем улицу и дом — только в его границах. Без города — обычный поиск по Беларуси.
 */
export async function geocode(text: string): Promise<Point | null> {
  const parts = text.split(',').map((x) => x.trim()).filter(Boolean)
  const city = parts[0]?.replace(/^(г\.|город)\s*/i, '')
  let hit: Hit | undefined
  if (parts.length >= 2 && city && !/\d/.test(city)) {
    const c = await search(`countrycodes=by&featureType=city&q=${encodeURIComponent(city)}`)
    if (c) {
      const [s, n, w, e] = c.boundingbox
      hit = (await search(`bounded=1&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(parts.slice(1).join(' '))}`)) ?? c
    }
  }
  hit ??= await search(`countrycodes=by&q=${encodeURIComponent(text)}`)
  return hit ? { lat: Number(hit.lat), lon: Number(hit.lon) } : null
}

export type PlaceSuggestion = { address: string; sub: string; point: Point }

/** Подсказки адресов по Беларуси для выпадающего списка под строкой поиска на карте */
export async function searchPlaces(text: string): Promise<PlaceSuggestion[]> {
  const q = text.trim()
  if (q.length < 3) return []
  try {
    const res = await fetch(
      `${GEO}/search?format=jsonv2&limit=5&addressdetails=1&countrycodes=by&accept-language=ru&q=${encodeURIComponent(q)}`,
    )
    const rows = (await res.json()) as { lat: string; lon: string; display_name: string; address?: Addr }[]
    const out: PlaceSuggestion[] = []
    const seen = new Set<string>()
    for (const r of rows) {
      const a = r.address ?? {}
      const town = [a.city, a.town].find((x) => !notPlace(x))
      const village = [a.village, a.hamlet, a.suburb].find((x) => !notPlace(x))
      const place = town ? `г. ${town}` : village ?? ''
      const street = [a.road, a.pedestrian, a.footway].find((x) => !notStreet(x))
      const main = place
        ? street
          ? `${place}, ${street}${a.house_number ? `, ${a.house_number}` : ''}`
          : place
        : r.display_name.split(',').slice(0, 2).join(', ').trim()
      if (!main || seen.has(main)) continue
      seen.add(main)
      out.push({
        address: main,
        sub: town || village || a.state || 'Беларусь',
        point: { lat: Number(r.lat), lon: Number(r.lon) },
      })
    }
    return out
  } catch {
    return []
  }
}

type Addr = { country_code?: string; city?: string; town?: string; village?: string; hamlet?: string; suburb?: string; county?: string; state?: string; road?: string; pedestrian?: string; footway?: string; house_number?: string }

/** Сельсовет, район, номер трассы («H23168», «М1») — не адрес, такое не подставляем */
const notPlace = (v?: string) => !v || /(сельсовет|сельский совет|совет|район|область)/i.test(v)
const notStreet = (v?: string) => !v || /^[A-ZА-ЯНМРE]-?\d+/.test(v.trim())

/**
 * Адрес по точке: «г. Гродно, улица Советская, 12». null — в точке нет населённого пункта и улицы,
 * 'abroad' — точка за пределами Беларуси (возим только по Беларуси)
 */
export async function reverse(p: Point): Promise<string | null | 'abroad'> {
  const j = (await (await fetch(`${GEO}/reverse?format=jsonv2&lat=${p.lat}&lon=${p.lon}&zoom=18&addressdetails=1&accept-language=ru`)).json()) as { address?: Addr }
  const a = j.address ?? {}
  if (a.country_code && a.country_code !== 'by') return 'abroad'
  const town = [a.city, a.town].find((x) => !notPlace(x))
  const village = [a.village, a.hamlet, a.suburb].find((x) => !notPlace(x))
  const place = town ? `г. ${town}` : village ? `${a.county && !/совет/i.test(a.county) ? `${a.county}, ` : ''}${village}` : ''
  const street = [a.road, a.pedestrian, a.footway].find((x) => !notStreet(x))
  if (!place) return null
  return street ? `${place}, ${street}${a.house_number ? `, ${a.house_number}` : ''}` : a.house_number ? `${place}, ${a.house_number}` : place
}

const WAREHOUSE: Point = { lat: SITE.warehouses[0].lat, lon: SITE.warehouses[0].lon }

/** Расстояние по прямой, км (формула гаверсинуса) */
export function distanceKm(a: Point, b: Point): number {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** По прямой, км — запасной вариант, если маршрутизатор недоступен (×1,3 — поправка на дороги) */
function straightKm(a: Point, b: Point) {
  return distanceKm(a, b) * 1.3
}

/** Быстрая оценка расстояния до склада в Гродно (×1,3 по прямой, без сетевого запроса) */
export function approxKmFromWarehouse(p: Point): number {
  return Math.max(1, Math.round(straightKm(WAREHOUSE, p)))
}

export type IpLocation = {
  city: string
  countryCode: string
  inBelarus: boolean
  point: Point
}

const IP_GEO_KEY = 'amina-ip-geo'
const IP_GEO_TTL_MS = 60 * 60 * 1000
let ipMemo: IpLocation | null | undefined
let ipPromise: Promise<IpLocation | null> | null = null

const isInBelarusBounds = (p: Point) => p.lat >= 51.2 && p.lat <= 56.25 && p.lon >= 23.1 && p.lon <= 32.85

function readCachedIpLocation(): IpLocation | null | undefined {
  if (ipMemo !== undefined) return ipMemo
  if (typeof window === 'undefined') return undefined
  try {
    const raw = sessionStorage.getItem(IP_GEO_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as { ts?: number; data?: IpLocation | null }
    if (!parsed.ts || Date.now() - parsed.ts > IP_GEO_TTL_MS) return undefined
    ipMemo = parsed.data ?? null
    return ipMemo
  } catch {
    return undefined
  }
}

function saveCachedIpLocation(data: IpLocation | null) {
  ipMemo = data
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(IP_GEO_KEY, JSON.stringify({ ts: Date.now(), data }))
  } catch {}
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 3500): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Примерная геолокация по IP (кэшируется в памяти и sessionStorage на 1 час).
 * Permissions-Policy на хостинге отключает браузерную geolocation, поэтому используем IP-сервисы с запасным вариантом.
 */
export function detectIpLocation(): Promise<IpLocation | null> {
  const cached = readCachedIpLocation()
  if (cached !== undefined) return Promise.resolve(cached)
  if (ipPromise) return ipPromise

  ipPromise = (async () => {
    const geojs = await fetchJsonWithTimeout<{ latitude?: string; longitude?: string; city?: string; country_code?: string }>(
      'https://get.geojs.io/v1/ip/geo.json',
    )
    if (geojs?.latitude && geojs?.longitude) {
      const point = { lat: Number(geojs.latitude), lon: Number(geojs.longitude) }
      if (Number.isFinite(point.lat) && Number.isFinite(point.lon)) {
        const countryCode = (geojs.country_code ?? '').toUpperCase()
        const out: IpLocation = {
          city: geojs.city ?? '',
          countryCode,
          inBelarus: countryCode === 'BY' || isInBelarusBounds(point),
          point,
        }
        saveCachedIpLocation(out)
        return out
      }
    }

    const ipwho = await fetchJsonWithTimeout<{ success?: boolean; latitude?: number; longitude?: number; city?: string; country_code?: string }>(
      'https://ipwho.is/',
    )
    if (ipwho?.success && typeof ipwho.latitude === 'number' && typeof ipwho.longitude === 'number') {
      const point = { lat: ipwho.latitude, lon: ipwho.longitude }
      const countryCode = (ipwho.country_code ?? '').toUpperCase()
      const out: IpLocation = {
        city: ipwho.city ?? '',
        countryCode,
        inBelarus: countryCode === 'BY' || isInBelarusBounds(point),
        point,
      }
      saveCachedIpLocation(out)
      return out
    }

    saveCachedIpLocation(null)
    return null
  })().finally(() => {
    ipPromise = null
  })

  return ipPromise
}

const cache = new Map<string, number>()
/** Расстояние по дорогам от склада в Гродно, км (округлено) */
export async function kmFromWarehouse(p: Point): Promise<number> {
  const key = `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`
  const hit = cache.get(key)
  if (hit != null) return hit
  let km: number
  try {
    const j = (await (await fetch(`${ROUTE}/${WAREHOUSE.lon},${WAREHOUSE.lat};${p.lon},${p.lat}?overview=false`)).json()) as { routes?: { distance: number }[] }
    km = j.routes?.[0] ? j.routes[0].distance / 1000 : straightKm(WAREHOUSE, p)
  } catch {
    km = straightKm(WAREHOUSE, p)
  }
  km = Math.max(1, Math.round(km))
  cache.set(key, km)
  return km
}
