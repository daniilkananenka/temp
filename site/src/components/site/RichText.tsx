import { Fragment, type ReactNode } from 'react'

/**
 * Текст из CMS в Markdown: заголовки (## и ###), **жирный**, *курсив*, [ссылка](/catalog), списки (- и 1.),
 * > выделенный блок, --- разделитель, ![подпись](https://…) картинка. Разбирается в React-элементы,
 * без вставки HTML — безопасно. Старый простой текст (абзацы и «- » списки) — тоже валидный Markdown.
 */
export function RichText({ text }: { text: string }) {
  return <>{blocks(text)}</>
}

const safeUrl = (u: string) => (/^(https?:\/\/|\/(?!\/)|mailto:|tel:|#)/.test(u.trim()) ? u.trim() : null)

/** Строчная разметка: **жирный**, *курсив* / _курсив_, `код`, [текст](адрес) */
function inline(s: string, key = 0): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*([^*]+)\*\*)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*([^*\s][^*]*)\*)|(_([^_\s][^_]*)_)|(`([^`]+)`)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = key
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index))
    if (m[1]) out.push(<strong key={k++}>{inline(m[2], k * 10)}</strong>)
    else if (m[3]) {
      const url = safeUrl(m[5])
      const ext = url && /^https?:/.test(url)
      out.push(url ? <a key={k++} href={url} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inline(m[4], k * 10)}</a> : m[4])
    } else if (m[6]) out.push(<em key={k++}>{m[7]}</em>)
    else if (m[8]) out.push(<em key={k++}>{m[9]}</em>)
    else if (m[10]) out.push(<code key={k++}>{m[11]}</code>)
    last = m.index + m[0].length
  }
  if (last < s.length) out.push(s.slice(last))
  return out
}

function blocks(text: string): ReactNode[] {
  const lines = text.replace(/\r/g, '').split('\n')
  const out: ReactNode[] = []
  let i = 0
  let k = 0
  const para: string[] = []
  const flush = () => {
    if (para.length) out.push(<p key={k++}>{inline(para.join(' '))}</p>)
    para.length = 0
  }
  while (i < lines.length) {
    const l = lines[i].trim()
    if (!l) {
      flush()
      i++
      continue
    }
    const h = /^(#{2,3})\s+(.*)$/.exec(l)
    if (h) {
      flush()
      out.push(h[1].length === 2 ? <h2 key={k++}>{inline(h[2])}</h2> : <h3 key={k++}>{inline(h[2])}</h3>)
      i++
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(l)) {
      flush()
      out.push(<hr key={k++} />)
      i++
      continue
    }
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(l)
    if (img) {
      flush()
      const url = safeUrl(img[2])
      if (url)
        out.push(
          <figure key={k++} className="rt-figure">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={img[1]} loading="lazy" />
            {img[1] && <figcaption>{img[1]}</figcaption>}
          </figure>,
        )
      i++
      continue
    }
    if (/^>\s?/.test(l)) {
      flush()
      const q: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) q.push(lines[i++].trim().replace(/^>\s?/, ''))
      out.push(
        <blockquote key={k++} className="rt-callout">
          {inline(q.join(' '))}
        </blockquote>,
      )
      continue
    }
    if (/^[-*]\s+/.test(l)) {
      flush()
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^[-*]\s+/, ''))
      out.push(
        <ul key={k++}>
          {items.map((t, n) => (
            <li key={n}>{inline(t)}</li>
          ))}
        </ul>,
      )
      continue
    }
    if (/^\d+[.)]\s+/.test(l)) {
      flush()
      const items: string[] = []
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^\d+[.)]\s+/, ''))
      out.push(
        <ol key={k++}>
          {items.map((t, n) => (
            <li key={n}>{inline(t)}</li>
          ))}
        </ol>,
      )
      continue
    }
    para.push(l)
    i++
  }
  flush()
  return out.map((n, idx) => <Fragment key={idx}>{n}</Fragment>)
}
