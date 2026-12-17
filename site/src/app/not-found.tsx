import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { SiteChrome } from '@/components/SiteChrome'

export default function NotFound() {
  return (
    <SiteChrome>
      <div className="ux-app-page">
        <div className="wrap ux-micro-wrap ux-sheet-stack" style={{ paddingTop: 12 }}>
          <div className="ux-sheet-card ux-empty-block" style={{ marginInline: 'auto', width: '100%' }}>
            <span className="ux-empty-ic">
              <Icon name="search" size={26} />
            </span>
            <h1 className="ux-empty-title">Страница не найдена</h1>
            <p className="ux-empty-sub">Найдите нужный товар через поиск или откройте каталог</p>
            <Link className="ux-primary-cta ux-empty-cta" href="/catalog">
              Открыть каталог
            </Link>
          </div>
        </div>
      </div>
    </SiteChrome>
  )
}
