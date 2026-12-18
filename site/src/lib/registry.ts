/**
 * Реестр юрлиц и ИП для поиска при оформлении: по УНП или названию подставляем форму, название и юр. адрес.
 * В рабочей версии — запрос к ЕГР (egr.gov.by) через наш сервер; в демо — небольшой тестовый список.
 * Первые три — организации демо-кабинета: в демо они «уже на сайте» в любом браузере (onSite),
 * на них видно, что занятую организацию второй раз не добавить.
 */
/** state — только в демо: организация исключена из ЕГР (ликвидирована), на ней видно «оформить нельзя» */
export type RegistryEntry = { taxId: string; form: string; name: string; address: string; onSite?: boolean; state?: string }

export const REGISTRY: RegistryEntry[] = [
  { taxId: '590123456', form: 'ООО', name: 'Зелёный питомник', address: '230005, г. Гродно, ул. Советская, 1', onSite: true },
  { taxId: '591234567', form: 'КФХ', name: 'Ягодная долина', address: 'Лидский р-н, аг. Ягодное, 3', onSite: true },
  { taxId: '192345678', form: 'ЧУП', name: 'Сад-Профи', address: '220089, г. Минск, ул. Железнодорожная, 33', onSite: true },
  { taxId: '193476520', form: 'ООО', name: 'Новый сад', address: '220030, г. Минск, ул. Тимирязева, 10' },
  { taxId: '790456123', form: 'КФХ', name: 'Клубничная поляна', address: 'Могилёвский р-н, д. Полыковичи, 12' },
  { taxId: '291567834', form: 'ООО', name: 'Брестские теплицы', address: '224013, г. Брест, ул. Катин Бор, 101' },
  { taxId: '391678945', form: 'ЧУП', name: 'Витебский садовод', address: '210026, г. Витебск, пр-т Фрунзе, 45' },
  { taxId: '490789056', form: 'ОАО', name: 'Гомельская овощная фабрика', address: '246007, г. Гомель, ул. Шилова, 8' },
  { taxId: '691890167', form: 'ООО', name: 'Хвойный питомник', address: 'Молодечненский р-н, д. Лебедево, 2' },
  { taxId: '592901278', form: 'КФХ', name: 'Неманские ягоды', address: 'Гродненский р-н, аг. Коптёвка, 7' },
  { taxId: '193012389', form: 'ИП', name: 'Савицкий Андрей Петрович', address: '220040, г. Минск, ул. Богдановича, 120' },
  { taxId: '791123490', form: 'ЗАО', name: 'Агрокомбинат Днепр', address: '213826, г. Бобруйск, ул. Минская, 150' },
  { taxId: '190456789', form: 'ООО', name: 'Цветочный двор', address: '220114, г. Минск, ул. Филимонова, 25', state: 'Ликвидирован' },
]

/** Набор для быстрой проверки в демо: свободные разных форм, одна ликвидированная и одна уже занятая на сайте */
export const DEMO_PICKS = ['193476520', '790456123', '193012389', '490789056', '291567834', '190456789', '590123456']

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"']/g, '').trim()

export const findInRegistry = (taxId: string) => REGISTRY.find((e) => e.taxId === taxId.trim()) ?? null

/** Свободные активные организации для быстрого выбора в демо (без ликвидированных и уже добавленных) */
export function availableDemoCompanies(ownedTaxIds: string[], limit = 5): RegistryEntry[] {
  const owned = new Set(ownedTaxIds)
  return REGISTRY.filter((r) => !r.state && !r.onSite && !owned.has(r.taxId)).slice(0, limit)
}

/** Поиск по части названия, без учёта кавычек, регистра и «ё» */
export function searchRegistry(q: string, extra: RegistryEntry[] = [], limit = 6): RegistryEntry[] {
  const n = norm(q)
  if (n.length < 2) return []
  const seen = new Set<string>()
  const out: RegistryEntry[] = []
  for (const e of [...REGISTRY, ...extra]) {
    if (seen.has(e.taxId) || !norm(`${e.form} ${e.name}`).includes(n)) continue
    seen.add(e.taxId)
    out.push(e)
    if (out.length >= limit) break
  }
  return out
}
