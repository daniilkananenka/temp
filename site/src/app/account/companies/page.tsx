'use client'

import Link from 'next/link'
import React from 'react'
import { CompanyName, Empty, LimitBar, money, TermsChip } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { REGIONS } from '@/lib/regions'

export default function CompaniesPage() {
  const { companies, finance, orders } = useAccount()
  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Юрлица</h1>
          <p className="muted small">Заказ оформляется на одно из них. Условия оплаты, лимит и долг у каждого свои</p>
        </div>
        <Link className="btn btn-primary" href="/account/companies/new">
          <Icon name="plus" size={15} /> Добавить юрлицо
        </Link>
      </div>
      {companies.length === 0 ? (
        <Empty icon="building" title="Юрлиц пока нет" text="Добавьте организацию или ИП, чтобы оформлять заказы и получать счета" action={<Link className="btn btn-primary" href="/account/companies/new">Добавить юрлицо</Link>} />
      ) : (
        <div className="stack">
          {companies.map((c) => {
            const f = finance.get(c.id)!
            const n = orders.filter((o) => o.companyId === c.id).length
            return (
              <Link key={c.id} className="panel comp-row" href={`/account/company?id=${c.id}`}>
                <div className="comp-row-head">
                  <span className="feature-ic">
                    <Icon name="building" size={18} />
                  </span>
                  <span>
                    <b>
                      <CompanyName c={c} />
                    </b>
                    <span className="tiny dim block">
                      {REGIONS[c.country].taxIdLabel} {c.taxId} · {n} заказов{c.contract ? ` · договор ${c.contract}` : ''}
                    </span>
                  </span>
                  <span className="spacer" />
                  <TermsChip c={c} />
                  <Icon name="chev" size={14} />
                </div>
                {c.terms.kind === 'deferral' ? <LimitBar fin={f} region={c.country} /> : f.toPay > 0 ? <p className="small">К оплате: {money(f.toPay, c.country)}</p> : null}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
