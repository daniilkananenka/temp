import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { Icon } from '@/components/Icon'
import { TrackOnMount } from '@/components/TrackOnMount'
import { getCustomer, getRegion } from '@/lib/site'

export const metadata: Metadata = { title: 'Заказ принят', robots: { index: false } }

const TEXT: Record<string, string> = {
  new: 'Менеджер проверит наличие, подтвердит стоимость доставки и пришлёт счёт.',
  awaiting_price: 'В заказе есть позиции без цены — менеджер рассчитает их и пришлёт счёт целиком.',
  awaiting_approval: 'Запрошенная скидка выше стандартной — заказ ушёл на согласование руководителю. Ответ придёт вместе со счётом.',
}

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ n?: string; s?: string }> }) {
  const { n, s } = await searchParams
  const customer = await getCustomer()
  const region = await getRegion()
  const phone = region.phones?.find((p) => p.kind === 'phone')
  return (
    <div className="wrap">
      <TrackOnMount event="order_placed" params={{ number: n, status: s }} />
      <div className="panel empty" style={{ margin: '48px auto 64px', maxWidth: 640 }}>
        <div style={{ width: 64, height: 64, margin: '0 auto 16px', borderRadius: '50%', background: 'var(--green-050)', color: 'var(--green)', display: 'grid', placeItems: 'center' }}>
          <Icon name="check" size={30} />
        </div>
        <h1 style={{ fontSize: 28 }}>Заказ {n} принят</h1>
        <p className="muted" style={{ margin: '10px auto 0', maxWidth: '50ch' }}>
          {TEXT[s ?? 'new'] ?? TEXT.new} Рабочее время: {region.warehouses?.[0]?.hours ?? 'Пн–Пт'}.
        </p>
        {phone && (
          <p className="small" style={{ marginTop: 10 }}>
            Срочный вопрос — <span className="mono">{phone.display}</span>, назовите номер заказа.
          </p>
        )}
        <div className="row" style={{ justifyContent: 'center', marginTop: 22 }}>
          {customer ? (
            <Link className="btn btn-primary" href="/account">
              Статус в кабинете
            </Link>
          ) : (
            <Link className="btn btn-primary" href="/catalog">
              Вернуться в каталог
            </Link>
          )}
          <a className="btn btn-ghost" href="/admin/collections/orders" target="_blank" rel="noreferrer">
            Посмотреть заказ в CMS (демо)
          </a>
        </div>
      </div>
    </div>
  )
}
