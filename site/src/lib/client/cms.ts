'use client'

import { useEffect, useMemo, useState } from 'react'
import { bannersFromCatalog, collectionState, DEFAULT_COLLECTIONS, emptyCMS, sanitizeCMS, type Banner, type Collection } from '../cms'
import { loadFile, saveFiles } from './files'
import { createStore } from './store'

/**
 * Правки CMS в браузере. Как и кабинет, демо работает без сервера: маркетолог меняет подборки
 * и баннеры у себя, у других посетителей сайт остаётся прежним. В рабочей версии — база CMS на сервере.
 */
export const cmsStore = createStore('amina-cms', emptyCMS, sanitizeCMS)

export const useCollections = () => cmsStore.use((s) => s.collections ?? DEFAULT_COLLECTIONS)
export const useEdited = () => cmsStore.use((s) => s.collections !== null || s.banners !== null)

/** Подборки, которые сейчас видны на сайте: опубликованы и в сроке показа. */
export function useLiveCollections() {
  const all = useCollections()
  return useMemo(() => all.filter((c) => collectionState(c) === 'live'), [all])
}

export function useBanners(defaults: { id: string; title: string; link: string }[]) {
  const saved = cmsStore.use((s) => s.banners)
  return useMemo(() => saved ?? bannersFromCatalog(defaults), [saved, defaults])
}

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

/** Адрес картинки из браузера; null — ещё грузится или в этом браузере её нет. */
export function useFileUrl(id: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    let alive = true
    let made: string | null = null
    loadFile(id).then((blob) => {
      if (!alive || !blob) return
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
      setUrl(null)
    }
  }, [id])
  return id ? url : null
}
