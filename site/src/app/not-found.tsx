import Link from 'next/link'
import { SiteChrome } from '@/components/SiteChrome'

export default function NotFound() {
  return (
    <SiteChrome>
    <div className="wrap">
      <div className="panel empty" style={{ margin: '48px auto', maxWidth: 520 }}>
        <h1 className="h2">Страница не найдена</h1>
        <p className="muted">Возможно, товар переехал. Найдите его через поиск или откройте каталог</p>
        <Link className="btn btn-primary" href="/catalog">
          Открыть каталог
        </Link>
      </div>
    </div>
    </SiteChrome>
  )
}
