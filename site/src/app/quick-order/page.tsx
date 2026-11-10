import type { Metadata } from 'next'
import Link from 'next/link'
import { QuickAdd } from '@/components/QuickOrder'

export const metadata: Metadata = { title: 'Быстрый заказ по артикулам' }

export default function Page() {
  return (
    <div className="wrap narrow-page">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/catalog">Каталог</Link>
        <span>/</span>
        <span>Быстрый заказ</span>
      </nav>
      <h1 className="page-title" style={{ margin: '12px 0 6px' }}>
        Быстрый заказ по артикулам
      </h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        Для тех, кто знает, что заказывает: вставьте список и сразу перейдите к оформлению. Прошлые заказы можно повторить из кабинета
      </p>
      <div className="panel">
        <QuickAdd />
      </div>
    </div>
  )
}
