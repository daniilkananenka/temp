'use client'

import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { useAccount } from '@/lib/client/auth'
import { isOwner } from '@/lib/model'
import { SITE } from '@/lib/site'
import { CompanyName, Empty, MoneyLine, RoleChip, StatusChip } from './bits'

/** Организации и ИП пользователя — свои и те, куда пригласили. Живут в «Профиле»: отдельная вкладка была лишней */
export function CompanyList() {
  const { me, companies, finance, orders } = useAccount()
  return (
    <section className="stack page-section" id="orgs" aria-labelledby="orgs-h">
      <div className="sub-head">
        <h2 className="h3" id="orgs-h">
          Организации и ИП
        </h2>
        {companies.length > 0 && (
          <Link className="btn btn-ghost btn-sm" href="/account/companies/new">
            <Icon name="plus" size={14} /> Добавить
          </Link>
        )}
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
    </section>
  )
}
