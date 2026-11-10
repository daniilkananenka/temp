import type { CollectionBeforeChangeHook, FieldHook } from 'payload'

const TR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c',
  ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .split('')
    .map((c) => TR[c] ?? c)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
}

/** Заполняет slug из другого поля, если редактор его не указал. */
export const slugFrom =
  (source: string): FieldHook =>
  ({ value, data, originalDoc }) => {
    if (typeof value === 'string' && value.trim()) return slugify(value)
    const src = (data?.[source] as string | undefined) ?? (originalDoc?.[source] as string | undefined)
    return src ? slugify(src) : value
  }

/** Кто последним менял документ — видно и в списке, и в истории версий (Н6: сейчас все под одним логином). */
export const stampEditor: CollectionBeforeChangeHook = ({ data, req }) => {
  const u = req.user as { id?: number | string; collection?: string } | null
  if (u?.collection === 'users' && u.id) data.lastEditedBy = u.id
  return data
}

/** Сквозная нумерация документов: AM-26-0001, ЗАП-26-0001. */
export const autoNumber =
  (collection: 'orders' | 'requests', prefix: string): CollectionBeforeChangeHook =>
  async ({ data, operation, req }) => {
    if (operation !== 'create' || data.number) return data
    const yy = String(new Date().getFullYear()).slice(2)
    const last = await req.payload.find({
      collection,
      where: { number: { like: `${prefix}-${yy}-` } },
      sort: '-number',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const lastNum = Number(String((last.docs[0] as { number?: string } | undefined)?.number ?? '').split('-').pop()) || 0
    data.number = `${prefix}-${yy}-${String(lastNum + 1).padStart(4, '0')}`
    return data
  }
