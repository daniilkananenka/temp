// Мини-конструктор документов Lexical для наполнения страниц при сиде.
const base = { format: '', indent: 0, version: 1, direction: 'ltr' as const }
const text = (t: string, bold = false) => ({ type: 'text', text: t, format: bold ? 1 : 0, detail: 0, mode: 'normal', style: '', version: 1 })

export const p = (t: string) => ({ ...base, type: 'paragraph', textFormat: 0, textStyle: '', children: [text(t)] })
export const h = (t: string, tag: 'h2' | 'h3' = 'h2') => ({ ...base, type: 'heading', tag, children: [text(t)] })
export const list = (items: string[], ordered = false) => ({
  ...base,
  type: 'list',
  listType: ordered ? 'number' : 'bullet',
  tag: ordered ? 'ol' : 'ul',
  start: 1,
  children: items.map((t, i) => ({ ...base, type: 'listitem', value: i + 1, children: [text(t)] })),
})

export const doc = (...children: object[]) => ({ root: { ...base, type: 'root', children } })
