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
 * - Минск: 3 точки (Материк Каменная Горка, Материк Борисовский тракт, ОМА Малиновка)
 * - Областные центры (Брест, Витебск, Гомель, Гродно, Могилёв): по 2 точки возле крупных строительных магазинов / ТРЦ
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
  {
    id: 'rp-minsk-materik-bt',
    city: 'Минск',
    title: 'Материк, Борисовский тракт',
    address: 'г. Минск, пр. Независимости, 154Д',
    lat: 53.932479,
    lon: 27.674758,
  },
  {
    id: 'rp-minsk-oma-malinovka',
    city: 'Минск',
    title: 'ОМА, Малиновка',
    address: 'г. Минск, ул. Наполеона Орды, 6',
    lat: 53.842438,
    lon: 27.477506,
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
  {
    id: 'rp-grodno-triniti',
    city: 'Гродно',
    title: 'ТРК «TRINITI»',
    address: 'г. Гродно, пр. Янки Купалы, 87',
    lat: 53.649866,
    lon: 23.854538,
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
  {
    id: 'rp-brest-oma',
    city: 'Брест',
    title: 'ОМА, Варшавское шоссе',
    address: 'г. Брест, Варшавское шоссе, 1А',
    lat: 52.077295,
    lon: 23.725683,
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
  {
    id: 'rp-gomel-oma-khataevicha',
    city: 'Гомель',
    title: 'ОМА, Хатаевича',
    address: 'г. Гомель, ул. Хатаевича, 9',
    lat: 52.445337,
    lon: 31.016473,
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
  {
    id: 'rp-vitebsk-oma',
    city: 'Витебск',
    title: 'ОМА, Ленинградская',
    address: 'г. Витебск, ул. Ленинградская, 134А',
    lat: 55.213228,
    lon: 30.135504,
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
  {
    id: 'rp-mogilev-park-city',
    city: 'Могилёв',
    title: 'ТРЦ «Парк Сити»',
    address: 'г. Могилёв, Минское шоссе, 31',
    lat: 53.935733,
    lon: 30.257489,
  },
]

/** Сортировка точек выдачи по близости к указанным координатам (по прямой) */
export function sortRoutePoints(from: Point | null): RoutePoint[] {
  if (!from) return ROUTE_POINTS
  return [...ROUTE_POINTS].sort(
    (a, b) => distanceKm(from, { lat: a.lat, lon: a.lon }) - distanceKm(from, { lat: b.lat, lon: b.lon }),
  )
}
