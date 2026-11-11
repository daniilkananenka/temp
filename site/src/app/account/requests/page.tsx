'use client'

import Link from 'next/link'
import React from 'react'
import { date, Empty } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { REQ_KIND, REQ_STATUS } from '@/lib/model'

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
        <div className="olist">
          {requests.map((r) => {
            const st = REQ_STATUS[r.status]
            const files = r.files?.length ?? 0
            return (
              <Link key={r.id} className="orow rrow" href={`/account/request?id=${r.id}`}>
                <span className="orow-main">
                  <b className="mono">{r.number}</b>
                  <span className="tiny dim">
                    {date(r.createdAt)} · {REQ_KIND[r.kind]}
                    {r.items.length ? ` · позиций: ${r.items.length}` : ''}
                    {files ? ` · файлов: ${files}` : ''}
                  </span>
                  <span className="small rrow-subject">{r.subject}</span>
                </span>
                <span className={`st ${st.tone}`}>{st.label}</span>
                <Icon name="chev" size={14} className="orow-chev" />
              </Link>
            )
          })}
        </div>
      ) : (
        <Empty icon="chat" title="Заявок нет" text="Запросите цену на позицию без цены или отправьте расчёт из калькулятора" />
      )}
    </div>
  )
}
