'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { date, dateTime } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { AccountSectionSkeleton } from '@/components/Skeletons'
import { useAccount } from '@/lib/client/auth'
import { fileSize, loadFile } from '@/lib/client/files'
import { REQ_KIND, REQ_STATUS, type ReqFile } from '@/lib/model'
import { fmtQty } from '@/lib/pricing'

export default function Page() {
  return (
    <Suspense fallback={<AccountSectionSkeleton />}>
      <RequestView />
    </Suspense>
  )
}

/** Заявка целиком: что запрашивали, файлы, контакты и как менялся статус. */
function RequestView() {
  const id = useSearchParams().get('id')
  const { requests } = useAccount()
  const r = requests.find((x) => x.id === id)

  if (!r) {
    return (
      <div className="stack">
        <Link className="back-link small" href="/account/requests">
          <Icon name="back" size={14} /> Заявки
        </Link>
        <p className="muted">Заявка не найдена</p>
      </div>
    )
  }

  const st = REQ_STATUS[r.status]
  const events = [...(r.events?.length ? r.events : [{ at: r.createdAt, text: 'Заявка отправлена', who: 'Вы' }])].sort((a, b) => b.at - a.at)

  return (
    <div className="stack-lg">
      <div>
        <Link className="back-link small" href="/account/requests">
          <Icon name="back" size={14} /> Заявки
        </Link>
        <div className="dash-head">
          <div>
            <h1 className="page-title mono">{r.number}</h1>
            <p className="muted small">
              от {date(r.createdAt)} · {REQ_KIND[r.kind]}
            </p>
          </div>
          <span className={`st ${st.tone}`}>{st.label}</span>
        </div>
      </div>

      {r.status === 'offer_sent' && (
        <div className="alert alert-ok">
          {/* Почта у заявки необязательна: без неё предложение не «в письме» — менеджер свяжется по телефону */}
          {r.contact.email ? (
            <>
              <b>Менеджер отправил предложение на {r.contact.email}.</b> Если нужно что-то уточнить, ответьте на письмо или позвоните менеджеру
            </>
          ) : (
            <>
              <b>Менеджер подготовил предложение.</b> Он свяжется с вами по телефону {r.contact.phone}; если нужно что-то уточнить — позвоните ему
            </>
          )}
        </div>
      )}

      <div className="grid cols-2 order-cards">
        <section className="panel">
          <h2 className="h3">Запрос</h2>
          <dl className="kv">
            <dt>Тема</dt>
            <dd>{r.subject}</dd>
            {r.message && (
              <>
                <dt>Сообщение</dt>
                <dd className="req-message">{r.message}</dd>
              </>
            )}
          </dl>
        </section>
        <section className="panel">
          <h2 className="h3">Контакты</h2>
          <dl className="kv">
            <dt>Имя</dt>
            <dd>{r.contact.name || '—'}</dd>
            <dt>Телефон</dt>
            <dd>{r.contact.phone}</dd>
            {r.contact.email && (
              <>
                <dt>E-mail</dt>
                <dd>{r.contact.email}</dd>
              </>
            )}
            {r.contact.company && (
              <>
                <dt>Организация</dt>
                <dd>{r.contact.company}</dd>
              </>
            )}
          </dl>
        </section>
      </div>

      {r.items.length > 0 && (
        <section className="panel">
          <h2 className="h3">Позиции</h2>
          <div className="table-wrap">
            <table className="data stack-sm">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th className="num">Кол-во</th>
                  <th>Примечание</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((i) => (
                  <tr key={i.s}>
                    <td>
                      <Link className="link-plain" href={`/product/${i.s}`}>
                        {i.name}
                      </Link>
                    </td>
                    <td className="num mono" data-label="Кол-во">{i.qty ? `${fmtQty(i.qty)} ${i.unit}` : '—'}</td>
                    <td className="small muted" data-label="Примечание">{i.note ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {r.files && r.files.length > 0 && (
        <section className="panel">
          <h2 className="h3">Файлы</h2>
          <ul className="req-files">
            {r.files.map((f) => (
              <FileItem key={f.id} f={f} />
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <h2 className="h3">История</h2>
        <ul className="feed">
          {events.map((e, i) => (
            <li key={i} className={i === 0 && r.status === 'offer_sent' ? 'good' : 'info'}>
              <span className="tiny dim mono">{dateTime(e.at)}</span>
              <span>
                {e.text}
                {e.who && <span className="dim"> · {e.who}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/**
 * Что браузер покажет сам: картинки и PDF. Остальное (DOCX, DWG, STEP, ZIP…) он может только скачать —
 * «Открыть» для таких файлов скачало бы их под случайным именем, поэтому там только «Скачать».
 */
function viewable(f: ReqFile): 'image' | 'pdf' | null {
  const ext = f.name.toLowerCase().split('.').pop() ?? ''
  if (/^image\/(jpeg|png|webp|gif)$/.test(f.type) || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'image'
  if (f.type === 'application/pdf' || ext === 'pdf') return 'pdf'
  return null
}

/** Файл заявки: превью картинки, открыть (картинки и PDF) и скачать. Файл хранится в этом браузере. */
function FileItem({ f }: { f: ReqFile }) {
  const [url, setUrl] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    let alive = true
    let made: string | null = null
    loadFile(f.id).then((blob) => {
      if (!alive) return
      if (!blob) return setMissing(true)
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [f.id])
  const kind = viewable(f)
  return (
    <li className="req-file">
      {kind === 'image' && url ? (
        <a className="req-file-thumb" href={url} target="_blank" rel="noopener" aria-label={`Открыть ${f.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" />
        </a>
      ) : (
        <span className="req-file-thumb">
          <Icon name="doc" size={20} />
        </span>
      )}
      <span className="req-file-body">
        <b className="files-name">{f.name}</b>
        <span className="tiny dim">{missing ? 'Файл сохранён в другом браузере или данные браузера очищены' : fileSize(f.size)}</span>
      </span>
      {url && (
        <span className="row">
          {kind && (
            <a className="btn btn-ghost btn-sm" href={url} target="_blank" rel="noopener">
              Открыть
            </a>
          )}
          <a className="btn btn-ghost btn-sm" href={url} download={f.name}>
            Скачать
          </a>
        </span>
      )}
    </li>
  )
}
