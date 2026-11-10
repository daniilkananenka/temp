import Link from 'next/link'
import React from 'react'
import { KindIcon } from '@/components/Icon'

export default function NotFound() {
  return (
    <div className="wrap">
      <div className="panel empty" style={{ margin: '48px auto 64px', maxWidth: 620 }}>
        <div style={{ width: 80, margin: '0 auto 14px', color: 'var(--green)' }}>
          <KindIcon kind="pot" />
        </div>
        <h1 style={{ fontSize: 26 }}>Такой страницы нет</h1>
        <p className="muted" style={{ margin: '10px auto 18px', maxWidth: '46ch' }}>
          Возможно, товар снят с продажи или не продаётся в выбранной стране. Попробуйте поиск по артикулу или загляните в каталог.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-primary" href="/catalog">
            В каталог
          </Link>
          <Link className="btn btn-ghost" href="/">
            На главную
          </Link>
        </div>
      </div>
    </div>
  )
}
