/**
 * Отделения Европочты для выбора на карте. В демо — примерный набор (номера, адреса и точки условные):
 * в рабочей версии список берётся из API Европочты и обновляется сам.
 */
export type PostOffice = { id: string; n: number; city: string; address: string; lat: number; lon: number }

export const POST_OFFICES: PostOffice[] = [
  {id: "ep-101", n: 101, city: "Минск", address: "ул. Пушкина, 21", lat: 53.89494, lon: 27.51131},
  {id: "ep-102", n: 102, city: "Минск", address: "ул. Октябрьская, 14", lat: 53.8929, lon: 27.5124},
  {id: "ep-103", n: 103, city: "Минск", address: "ул. Октябрьская, 29", lat: 53.86992, lon: 27.55447},
  {id: "ep-104", n: 104, city: "Минск", address: "ул. Ленина, 32", lat: 53.87365, lon: 27.55345},
  {id: "ep-105", n: 105, city: "Минск", address: "ул. Молодёжная, 17", lat: 53.93362, lon: 27.57653},
  {id: "ep-106", n: 106, city: "Минск", address: "ул. Молодёжная, 9", lat: 53.9077, lon: 27.55033},
  {id: "ep-107", n: 107, city: "Минск", address: "ул. Победы, 7", lat: 53.90627, lon: 27.52082},
  {id: "ep-108", n: 108, city: "Гродно", address: "ул. Мира, 20", lat: 53.67038, lon: 23.81582},
  {id: "ep-109", n: 109, city: "Гродно", address: "ул. Октябрьская, 106", lat: 53.67377, lon: 23.79786},
  {id: "ep-110", n: 110, city: "Гродно", address: "ул. Молодёжная, 83", lat: 53.66191, lon: 23.79764},
  {id: "ep-111", n: 111, city: "Гродно", address: "ул. Лесная, 10", lat: 53.67094, lon: 23.81767},
  {id: "ep-112", n: 112, city: "Брест", address: "ул. Кирова, 89", lat: 52.09836, lon: 23.74475},
  {id: "ep-113", n: 113, city: "Брест", address: "ул. Кирова, 76", lat: 52.10776, lon: 23.72878},
  {id: "ep-114", n: 114, city: "Брест", address: "ул. Победы, 103", lat: 52.08991, lon: 23.74485},
  {id: "ep-115", n: 115, city: "Гомель", address: "ул. Ленина, 75", lat: 52.42971, lon: 30.97521},
  {id: "ep-116", n: 116, city: "Гомель", address: "ул. Пушкина, 95", lat: 52.43327, lon: 30.97958},
  {id: "ep-117", n: 117, city: "Гомель", address: "ул. Ленина, 17", lat: 52.43479, lon: 30.96253},
  {id: "ep-118", n: 118, city: "Витебск", address: "ул. Пушкина, 21", lat: 55.2008, lon: 30.20189},
  {id: "ep-119", n: 119, city: "Витебск", address: "ул. Садовая, 11", lat: 55.19675, lon: 30.2077},
  {id: "ep-120", n: 120, city: "Витебск", address: "ул. Пушкина, 45", lat: 55.19509, lon: 30.20852},
  {id: "ep-121", n: 121, city: "Могилёв", address: "ул. Молодёжная, 104", lat: 53.89965, lon: 30.34445},
  {id: "ep-122", n: 122, city: "Могилёв", address: "ул. Гагарина, 62", lat: 53.90543, lon: 30.3147},
  {id: "ep-123", n: 123, city: "Могилёв", address: "ул. Лесная, 91", lat: 53.89613, lon: 30.33439},
  {id: "ep-124", n: 124, city: "Барановичи", address: "ул. Садовая, 107", lat: 53.1314, lon: 26.02222},
  {id: "ep-125", n: 125, city: "Барановичи", address: "ул. Садовая, 46", lat: 53.12124, lon: 26.01243},
  {id: "ep-126", n: 126, city: "Бобруйск", address: "пр. Независимости, 80", lat: 53.12921, lon: 29.20446},
  {id: "ep-127", n: 127, city: "Бобруйск", address: "ул. Гагарина, 18", lat: 53.14412, lon: 29.21748},
  {id: "ep-128", n: 128, city: "Пинск", address: "ул. Кирова, 12", lat: 52.10729, lon: 26.09932},
  {id: "ep-129", n: 129, city: "Пинск", address: "ул. Гагарина, 115", lat: 52.10659, lon: 26.10043},
  {id: "ep-130", n: 130, city: "Лида", address: "ул. Октябрьская, 37", lat: 53.89345, lon: 25.30328},
  {id: "ep-131", n: 131, city: "Лида", address: "ул. Садовая, 115", lat: 53.88563, lon: 25.27426},
  {id: "ep-132", n: 132, city: "Молодечно", address: "ул. Ленина, 24", lat: 54.30203, lon: 26.84499},
  {id: "ep-133", n: 133, city: "Борисов", address: "ул. Советская, 64", lat: 54.23585, lon: 28.4928},
  {id: "ep-134", n: 134, city: "Солигорск", address: "ул. Гагарина, 2", lat: 52.7791, lon: 27.54283},
  {id: "ep-135", n: 135, city: "Орша", address: "ул. Молодёжная, 74", lat: 54.50375, lon: 30.40282},
  {id: "ep-136", n: 136, city: "Новополоцк", address: "ул. Октябрьская, 81", lat: 55.53552, lon: 28.65731},
  {id: "ep-137", n: 137, city: "Полоцк", address: "ул. Кирова, 117", lat: 55.4968, lon: 28.80295},
  {id: "ep-138", n: 138, city: "Слоним", address: "ул. Садовая, 104", lat: 53.08832, lon: 25.31239},
  {id: "ep-139", n: 139, city: "Волковыск", address: "ул. Мира, 15", lat: 53.15566, lon: 24.44748},
  {id: "ep-140", n: 140, city: "Новогрудок", address: "ул. Победы, 10", lat: 53.61103, lon: 25.82412},
  {id: "ep-141", n: 141, city: "Щучин", address: "ул. Ленина, 45", lat: 53.60382, lon: 24.73123},
  {id: "ep-142", n: 142, city: "Скидель", address: "ул. Молодёжная, 21", lat: 53.59088, lon: 24.26544},
  {id: "ep-143", n: 143, city: "Мосты", address: "ул. Молодёжная, 5", lat: 53.40189, lon: 24.52749},
  {id: "ep-144", n: 144, city: "Сморгонь", address: "ул. Мира, 21", lat: 54.48683, lon: 26.41749},
  {id: "ep-145", n: 145, city: "Мозырь", address: "ул. Молодёжная, 48", lat: 52.04888, lon: 29.23083},
  {id: "ep-146", n: 146, city: "Слуцк", address: "ул. Кирова, 61", lat: 53.02693, lon: 27.55248},
  {id: "ep-147", n: 147, city: "Жодино", address: "пр. Независимости, 15", lat: 54.10449, lon: 28.34233},
  {id: "ep-148", n: 148, city: "Кобрин", address: "ул. Кирова, 108", lat: 52.21841, lon: 24.35703},
  {id: "ep-149", n: 149, city: "Речица", address: "ул. Победы, 69", lat: 52.35838, lon: 30.3989},
]

/** Ближайшее отделение к точке (по прямой, км) — для калькулятора доставки */
export function nearestPostOffice(lat: number, lon: number): { p: PostOffice; km: number } {
  const r = Math.PI / 180
  const dist = (p: PostOffice) => {
    const h = Math.sin(((p.lat - lat) * r) / 2) ** 2 + Math.cos(lat * r) * Math.cos(p.lat * r) * Math.sin(((p.lon - lon) * r) / 2) ** 2
    return 2 * 6371 * Math.asin(Math.sqrt(h))
  }
  let best = POST_OFFICES[0]
  for (const p of POST_OFFICES) if (dist(p) < dist(best)) best = p
  return { p: best, km: Math.round(dist(best) * 10) / 10 }
}

export const postOfficeTitle = (p: PostOffice) => `Европочта, отделение № ${p.n} · г. ${p.city}, ${p.address}`
