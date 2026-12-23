import { distanceKm, type Point } from '@/lib/client/geo'

export type RoutePoint = {
  id: string
  city: string
  title: string
  address: string
  lat: number
  lon: number
}

/**
 * Точки выдачи для «Доставки по маршруту» (демо):
 * по одной точке в Минске и каждом областном центре.
 */
export const ROUTE_POINTS: RoutePoint[] = [
  // Минск
  {
    id: 'rp-minsk-materik-kg',
    city: 'Минск',
    title: 'Материк, Каменная Горка',
    address: 'г. Минск, ул. Притыцкого, 101',
    lat: 53.905567,
    lon: 27.433875,
  },

  // Гродно
  {
    id: 'rp-grodno-materik',
    city: 'Гродно',
    title: 'Материк, Белуша',
    address: 'г. Гродно, ул. Белуша, 56',
    lat: 53.671465,
    lon: 23.865704,
  },

  // Брест
  {
    id: 'rp-brest-materik',
    city: 'Брест',
    title: 'Материк, 28 Июля',
    address: 'г. Брест, ул. 28 Июля, 30',
    lat: 52.07719,
    lon: 23.736858,
  },

  // Гомель
  {
    id: 'rp-gomel-oma-kosareva',
    city: 'Гомель',
    title: 'ОМА, Косарева',
    address: 'г. Гомель, ул. Косарева, 4',
    lat: 52.408561,
    lon: 30.915215,
  },

  // Витебск
  {
    id: 'rp-vitebsk-materik',
    city: 'Витебск',
    title: 'Материк, Московский',
    address: 'г. Витебск, Московский пр., 130/2',
    lat: 55.175005,
    lon: 30.266488,
  },

  // Могилёв
  {
    id: 'rp-mogilev-oma',
    city: 'Могилёв',
    title: 'ОМА, Габровская',
    address: 'г. Могилёв, ул. Габровская, 43',
    lat: 53.871621,
    lon: 30.359607,
  },
]

/** Сортировка точек выдачи по близости к указанным координатам (по прямой) */
export function sortRoutePoints(from: Point | null): RoutePoint[] {
  if (!from) return ROUTE_POINTS
  return [...ROUTE_POINTS].sort(
    (a, b) => distanceKm(from, { lat: a.lat, lon: a.lon }) - distanceKm(from, { lat: b.lat, lon: b.lon }),
  )
}
