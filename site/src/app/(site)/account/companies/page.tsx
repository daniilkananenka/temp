'use client'

import Link from 'next/link'
import { CompanyName, Empty, MoneyLine, RoleChip, StatusChip } from '@/components/account/bits'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { isOwner } from '@/lib/model'
import { SITE } from '@/lib/site'

export default function CompaniesPage() {
  const { me, companies, finance, orders } = useAccount()
  return (
    <div className="stack-lg">
      <div className="dash-head">
        <div>
          <h1 className="page-title">Организации и ИП</h1>
          <p className="muted small">Свои организации и те, куда вас пригласили. Заказ оформляется на одну из них</p>
        </div>
        <Link className="btn btn-primary" href="/account/companies/new">
          <Icon name="plus" size={15} /> Добавить организацию или ИП
        </Link>
      </div>
      {companies.length === 0 ? (
        <Empty icon="building" title="Организаций пока нет" text="Сейчас вы покупаете как частное лицо. Добавьте организацию или ИП, чтобы получать счета и закрывающие документы" action={<Link className="btn btn-primary" href="/account/companies/new">Добавить организацию или ИП</Link>} />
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
                      {SITE.taxIdLabel} {c.taxId} · {n} заказов · {c.members.length + 1} чел.{c.contract ? ` · договор ${c.contract}` : ''}
                    </span>
                  </span>
                  <span className="spacer" />
                  <RoleChip owner={isOwner(c, me?.id)} />
                  <StatusChip c={c} />
                  <Icon name="chev" size={14} />
                </div>
                <MoneyLine fin={f} />
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
