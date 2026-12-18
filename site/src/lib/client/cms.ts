'use client'

import { useEffect, useMemo, useState } from 'react'
import { bannersFromCatalog, collectionState, DEFAULT_COLLECTIONS, emptyCMS, sanitizeCMS, type Banner, type CMS, type Collection } from '../cms'
import {
  BASE_COLOR,
  DEFAULT_COLORS,
  productColors,
  DEFAULT_CONTACTS,
  DEFAULT_HOME,
  DEFAULT_PAGES,
  NEWS_URL,
  parsePost,
  DEFAULT_TARIFFS,
  type ColorSettings,
  type Contacts,
  type HomeSettings,
  type PageKey,
  type PageText,
  type Post,
  type Tariff,
} from '../cms-content'
import { loadFile, saveFiles } from './files'
import { createStore } from './store'

/**
 * Временный рубильник CMS: когда false, витрина гарантированно берёт только эталонные
 * данные из кода и /data/news.json — любые правки из localStorage/IndexedDB игнорируются.
 */
export const CMS_ENABLED = false

const EMPTY_CMS = emptyCMS()
const rawCmsStore = CMS_ENABLED ? createStore('amina-cms', emptyCMS, sanitizeCMS) : null

/**
 * Правки CMS в браузере. Как и кабинет, демо работает без сервера: маркетолог меняет подборки
 * и баннеры у себя, у других посетителей сайт остаётся прежним. В рабочей версии — база CMS на сервере.
 */
export const cmsStore = rawCmsStore ?? {
  get: () => EMPTY_CMS,
  set: (_next: CMS | ((prev: CMS) => CMS)) => {},
  use: <T,>(sel: (s: CMS) => T): T => sel(EMPTY_CMS),
}

export const useCollections = () => cmsStore.use((s) => s.collections ?? DEFAULT_COLLECTIONS)
export const useEdited = () => cmsStore.use((s) => Object.entries(s).some(([k, v]) => k !== 'v' && v !== null))

/** Подборки, которые сейчас видны на сайте: опубликованы и в сроке показа. */
export function useLiveCollections() {
  const all = useCollections()
  return useMemo(() => all.filter((c) => collectionState(c) === 'live'), [all])
}

export function useBanners(defaults: { id: string; title: string; link: string }[]) {
  const saved = cmsStore.use((s) => s.banners)
  return useMemo(() => saved ?? bannersFromCatalog(defaults), [saved, defaults])
}

/** Раздел CMS: сохранённая правка или исходные данные */
const section = <K extends keyof CMS>(k: K, fallback: NonNullable<CMS[K]>) => () => cmsStore.use((s) => (s[k] ?? fallback) as NonNullable<CMS[K]>)
const setSection = <K extends keyof CMS>(k: K) => (v: CMS[K]) => cmsStore.set((s) => ({ ...s, [k]: v }))

export const useHome = section('home', DEFAULT_HOME)
export const setHome = setSection('home') as (v: HomeSettings) => void
/** Перенесённые с amina.by записи: один запрос на всё время работы вкладки */
let seedPosts: Post[] | null = null
let seedLoad: Promise<Post[]> | null = null
const loadSeedPosts = () =>
  (seedLoad ??= fetch(NEWS_URL)
    .then((r) => r.json())
    .then((list: unknown[]) => (seedPosts = list.map(parsePost).filter((p): p is Post => p !== null)))
    .catch(() => (seedPosts = [])))

/** Записи «Акций и новостей»: правки CMS или исходные, перенесённые с amina.by. null — исходные ещё загружаются */
export function usePostsState(): Post[] | null {
  const saved = cmsStore.use((s) => s.posts)
  const [seed, setSeed] = useState(seedPosts)
  useEffect(() => {
    if (saved || seed) return
    let alive = true
    void loadSeedPosts().then((p) => alive && setSeed(p))
    return () => {
      alive = false
    }
  }, [saved, seed])
  return saved ?? seed
}
export const usePosts = (): Post[] => usePostsState() ?? []
export const setPosts = setSection('posts') as (v: Post[]) => void
export const useContacts = section('contacts', DEFAULT_CONTACTS)
export const setContacts = setSection('contacts') as (v: Contacts) => void
export const useTariffs = section('tariffs', DEFAULT_TARIFFS)
export const setTariffs = setSection('tariffs') as (v: Tariff[]) => void
export const useColors = section('colors', DEFAULT_COLORS)
export const setColors = setSection('colors') as (v: ColorSettings) => void

export function usePage(k: PageKey): PageText {
  const saved = cmsStore.use((s) => s.pages?.[k])
  return saved ?? DEFAULT_PAGES[k]
}
export const setPage = (k: PageKey, p: PageText) => cmsStore.set((s) => ({ ...s, pages: { ...(s.pages ?? {}), [k]: p } }))

/** Записи «Акций и новостей» на сайте: опубликованы, новые сверху */
export function useLivePosts() {
  const all = usePosts()
  return useMemo(() => all.filter((p) => p.status === 'live').sort((a, b) => b.date.localeCompare(a.date)), [all])
}

/** Цвета для товара раздела cat; null — товар только в базовом цвете */
/** Палитра товара в карточке: цвет — свойство товара (отметка каталога + правка в CMS) */
export function useColorsFor(slug: string, colored: boolean) {
  const c = useColors()
  return useMemo(() => {
    const list = productColors(c, slug, colored)
    return list ? { markup: c.markup, colors: list } : null
  }, [c, slug, colored])
}
export const colorName = (c: ColorSettings, id: string | undefined) => (id && id !== BASE_COLOR ? c.colors.find((x) => x.id === id)?.name ?? null : null)
export const findColorOpt = (c: ColorSettings, idOrName: string | undefined) =>
  idOrName ? c.colors.find((x) => x.id === idOrName || x.name === idOrName) ?? null : null

/** Активен ли элемент главной по флагу и сроку показа */
export const isShown = (x: { on: boolean }) => x.on

const collections = () => cmsStore.get().collections ?? DEFAULT_COLLECTIONS
const setCollections = (list: Collection[]) => cmsStore.set((s) => ({ ...s, collections: list }))

/** Сохранить подборку (новую — первой в списке, изменённую — на её месте). */
export function saveCollection(c: Collection) {
  const list = collections()
  setCollections(list.some((x) => x.id === c.id) ? list.map((x) => (x.id === c.id ? c : x)) : [c, ...list])
}

export const deleteCollection = (id: string) => setCollections(collections().filter((c) => c.id !== id))

/** Новый порядок подборок (перетаскивание в списке CMS) */
export function reorderCollections(ids: string[]) {
  const byId = new Map(collections().map((c) => [c.id, c]))
  setCollections(ids.flatMap((id) => byId.get(id) ?? []))
}

export const setBanners = (list: Banner[]) => cmsStore.set((s) => ({ ...s, banners: list }))

/** Вернуть сайт к исходному виду: все подборки и баннеры как были. */
export const resetCMS = () => cmsStore.set(emptyCMS())

export const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`

/** Картинка от маркетолога: хранится в браузере (IndexedDB), как файлы заявок. */
export async function saveImage(file: File) {
  const [meta] = await saveFiles([file])
  return meta.id
}

/** Адрес картинки из браузера; null — ещё грузится, в этом браузере её нет или CMS отключена. */
export function useFileUrl(id: string | null | undefined) {
  const effectiveId = CMS_ENABLED ? id : null
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!effectiveId) return
    let alive = true
    let made: string | null = null
    loadFile(effectiveId).then((blob) => {
      if (!alive || !blob) return
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
      setUrl(null)
    }
  }, [effectiveId])
  return effectiveId ? url : null
}
