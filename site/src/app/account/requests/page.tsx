'use client'

import Link from 'next/link'
import React from 'react'
import { date, Empty } from '@/components/account/bits'
import { useAccount } from '@/lib/client/auth'
import { fmtQty } from '@/lib/pricing'

const KIND = { calculator: 'Расчёт калькулятора', quote: 'Запрос цены', custom: 'Изготовление на заказ', callback: 'Обратный звонок' }
const STATUS = { new: ['Новая', 'new'], in_progress: ['Менеджер готовит ответ', 'info'], offer_sent: ['Предложение отправлено', 'good'] } as const

export default function RequestsPage() {
  const { requests } = useAccount()
  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Заявки</h1>
          <p className="muted small">Запросы цены, расчёты калькулятора и изготовление на заказ</p>
        </div>
        <Link className="btn btn-ghost" href="/calculator">
          Калькулятор
        </Link>
      </div>
      {requests.length ? (
        <div className="stack">
          {requests.map((r) => (
            <div key={r.id} className="panel req-card">
              <div className="row between">
                <span>
                  <b className="mono">{r.number}</b> <span className="tiny dim">· {date(r.createdAt)} · {KIND[r.kind]}</span>
                </span>
                <span className={`st ${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span>
              </div>
              <p>{r.subject}</p>
              {r.items.length > 0 && (
                <ul className="small muted plain">
                  {r.items.map((i) => (
                    <li key={i.s}>
                      {i.name}
                      {i.qty ? `, ${fmtQty(i.qty)} ${i.unit}` : ''}
                      {i.note ? ` (${i.note})` : ''}
                    </li>
                  ))}
                </ul>
              )}
              {r.message && <p className="small muted">«{r.message}»</p>}
              {r.status === 'offer_sent' && (
                <p className="small good">Менеджер отправил предложение{r.contact.email ? ` на ${r.contact.email}` : ' на почту из заявки'}. Если нужно что-то уточнить, ответьте на письмо или позвоните менеджеру</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty icon="chat" title="Заявок нет" text="Запросите цену на позицию без цены или отправьте расчёт из калькулятора" />
      )}
    </div>
  )
}
