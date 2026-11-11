'use client'

import type { ReqFile } from '../model'

/**
 * Файлы заявок в браузере (IndexedDB): в localStorage они не помещаются — там всего ~5 МБ на сайт.
 * В демо файл живёт только в этом браузере; в рабочей версии он уходит на сервер вместе с заявкой.
 */
const DB_NAME = 'amina-files'
const STORE = 'files'

export const FILE_LIMITS = { count: 10, size: 15 * 1024 * 1024 }
export const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.heic,.dwg,.dxf,.step,.stp,.stl,.igs,.zip,.rar,.7z,.doc,.docx,.xls,.xlsx'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB недоступен'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const t = db.transaction(STORE, mode)
        const r = run(t.objectStore(STORE))
        t.oncomplete = () => (db.close(), resolve(r ? r.result : undefined))
        t.onerror = () => (db.close(), reject(t.error))
        t.onabort = () => (db.close(), reject(t.error))
      }),
  )
}

const uid = () => Math.random().toString(36).slice(2, 10)

/** Сохраняет файлы и возвращает их описание для заявки. Бросает, если браузер не дал сохранить. */
export async function saveFiles(files: File[]): Promise<ReqFile[]> {
  const meta = files.map((f) => ({ id: `f-${uid()}`, name: f.name, size: f.size, type: f.type || 'application/octet-stream' }))
  await tx('readwrite', (store) => {
    files.forEach((f, i) => store.put(f, meta[i].id))
  })
  return meta
}

/** Файл заявки или undefined, если в этом браузере его нет (другое устройство, очищенные данные). */
export async function loadFile(id: string): Promise<Blob | undefined> {
  try {
    return (await tx<Blob>('readonly', (store) => store.get(id))) ?? undefined
  } catch {
    return undefined
  }
}

export const fileSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(/\.0$/, '').replace('.', ',')} МБ` : `${Math.max(1, Math.round(n / 1024))} КБ`)
