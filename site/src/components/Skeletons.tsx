/**
 * Приятные, лёгкие шиммер-скелетоны для Suspense и состояний загрузки —
 * повторяют геометрию и стили реальных экранов на мобильных и ПК без прыжков.
 */

export function ProductGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="ux-sk-pgrid" aria-busy="true" aria-label="Загрузка товаров">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ux-sk-pcard">
          <div className="ux-sk ux-sk-pcard-img" />
          <div className="ux-sk ux-sk-line" style={{ width: '56%', height: 18, marginTop: 10 }} />
          <div className="ux-sk ux-sk-line" style={{ width: '92%', height: 13, marginTop: 7 }} />
          <div className="ux-sk ux-sk-line" style={{ width: '68%', height: 13, marginTop: 5 }} />
          <div className="ux-sk ux-sk-btn" style={{ marginTop: 10 }} />
        </div>
      ))}
    </div>
  )
}

export function CollectionSkeleton() {
  return (
    <div className="ux-app-page ux-coll-page" aria-busy="true" aria-label="Загрузка подборки">
      <section className="ux-sk-coll-banner">
        <div className="wrap ux-coll-banner-in">
          <span className="ux-sk ux-sk-coll-ic" />
          <div className="ux-sk ux-sk-line" style={{ width: 240, height: 28, marginTop: 2 }} />
          <div className="ux-sk ux-sk-line" style={{ width: 320, maxWidth: '88%', height: 15, marginTop: 4 }} />
        </div>
      </section>
      <div className="wrap ux-coll-grid-wrap">
        <div className="ux-sheet-card ux-cat-products-sheet">
          <ProductGridSkeleton count={10} />
        </div>
      </div>
    </div>
  )
}

export function SearchSkeleton() {
  return (
    <div className="ux-app-page" aria-busy="true" aria-label="Загрузка поиска">
      <div className="ux-mobile-search-bar">
        <div className="ux-mobile-search-grow">
          <div className="ux-sk" style={{ width: '100%', height: 42, borderRadius: 12 }} />
        </div>
      </div>
      <div className="wrap ux-search-page">
        <div className="ux-sheet-card ux-cat-products-sheet">
          <div className="ux-sk ux-sk-line" style={{ width: 180, height: 26, marginBottom: 16 }} />
          <ProductGridSkeleton count={10} />
        </div>
      </div>
    </div>
  )
}

export function NewsListSkeleton() {
  return (
    <div className="ux-app-page ux-news-page" aria-busy="true" aria-label="Загрузка новостей">
      <div className="ux-appbar">
        <div className="ux-appbar-in">
          <div className="ux-sk ux-sk-line" style={{ width: 200, height: 24 }} />
          <span className="ux-sk ux-sk-circle" />
        </div>
      </div>
      <div className="wrap ux-micro-wrap ux-news-wrap ux-sheet-stack">
        <div className="ux-sheet-card ux-news-list-sheet">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="ux-news-row">
              <div className="ux-news-row-body">
                <div className="ux-sk ux-sk-line" style={{ width: '74%', height: 16 }} />
                <div className="ux-sk ux-sk-line" style={{ width: '92%', height: 13, marginTop: 4 }} />
                <div className="ux-sk ux-sk-line" style={{ width: 70, height: 12, marginTop: 6 }} />
              </div>
              <div className="ux-sk ux-news-cover sq" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function NewsItemSkeleton() {
  return (
    <div className="ux-app-page ux-news-item-page" aria-busy="true" aria-label="Загрузка записи">
      <div className="ux-appbar">
        <div className="ux-appbar-in">
          <span className="ux-sk ux-sk-circle" />
          <div className="ux-sk ux-sk-line" style={{ width: 170, height: 20, marginInline: 'auto' }} />
          <span className="ux-appbar-spacer" aria-hidden="true" />
        </div>
      </div>
      <div className="wrap ux-micro-wrap ux-sheet-stack">
        <div className="ux-sheet-card ux-news-article-sheet">
          <div className="ux-sk ux-sk-news-wide" />
          <div className="ux-news-article-body">
            <div className="ux-sk ux-sk-line" style={{ width: 78, height: 13, alignSelf: 'flex-end' }} />
            <div className="ux-sk ux-sk-line" style={{ width: '92%', height: 22 }} />
            <div className="ux-sk ux-sk-line" style={{ width: '72%', height: 22 }} />
            <div className="ux-sk ux-sk-line" style={{ width: '100%', height: 14, marginTop: 8 }} />
            <div className="ux-sk ux-sk-line" style={{ width: '96%', height: 14 }} />
            <div className="ux-sk ux-sk-line" style={{ width: '84%', height: 14 }} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function OrderDetailSkeleton() {
  return (
    <div className="ux-order-detail-shell" aria-busy="true" aria-label="Загрузка заказа">
      <div className="ux-order-top-shell">
        <div className="ux-appbar plain">
          <div className="wrap ux-appbar-in">
            <span className="ux-sk ux-sk-circle" />
            <div className="ux-appbar-center">
              <div className="ux-sk ux-sk-line" style={{ width: 165, height: 22, marginInline: 'auto' }} />
              <div className="ux-sk ux-sk-line" style={{ width: 120, height: 12, marginInline: 'auto', marginTop: 4 }} />
            </div>
            <span className="ux-sk ux-sk-circle" />
          </div>
        </div>
        <div className="ux-sk ux-order-mobile-only" style={{ height: 42, borderRadius: '0 0 16px 16px' }} />
      </div>
      <div className="wrap ux-acc-wrap ux-order-detail-layout">
        <div className="ux-confirm-stack ux-order-detail-main">
          <div className="ux-sk ux-order-desktop-only" style={{ height: 46, borderRadius: 16 }} />
          <div className="ux-confirm-card">
            <div className="ux-order-mobile-summary">
              <div className="ux-sk ux-sk-line" style={{ width: '100%', height: 22 }} />
              <div className="ux-inner-sep" />
            </div>
            <div className="ux-sk ux-sk-line ux-order-desktop-only" style={{ width: 84, height: 16, marginBottom: 8 }} />
            <div className="ux-sk-row">
              <div className="ux-sk" style={{ width: 60, height: 60, borderRadius: 12, flex: 'none' }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="ux-sk ux-sk-line" style={{ width: '48%', height: 16 }} />
                <div className="ux-sk ux-sk-line" style={{ width: '86%', height: 14 }} />
              </div>
            </div>
          </div>
          <div className="ux-confirm-card">
            <div className="ux-sk ux-sk-line" style={{ width: 90, height: 14 }} />
            <div className="ux-sk ux-sk-line" style={{ width: '65%', height: 18, marginTop: 6 }} />
            <div className="ux-sk ux-sk-line" style={{ width: '82%', height: 14, marginTop: 4 }} />
          </div>
        </div>
        <aside className="ux-order-desktop-aside ux-order-desktop-only" aria-hidden="true">
          <div className="ux-sk-row" style={{ justifyContent: 'space-between' }}>
            <div className="ux-sk ux-sk-line" style={{ width: 84, height: 18 }} />
            <div className="ux-sk ux-sk-line" style={{ width: 96, height: 22 }} />
          </div>
          <div className="ux-sk-row" style={{ justifyContent: 'space-between' }}>
            <div className="ux-sk ux-sk-line" style={{ width: 64, height: 14 }} />
            <div className="ux-sk ux-sk-line" style={{ width: 72, height: 14 }} />
          </div>
          <div className="ux-sk" style={{ width: '100%', height: 44, borderRadius: 13, marginTop: 4 }} />
        </aside>
      </div>
    </div>
  )
}

export function CompanySkeleton() {
  return (
    <div className="ux-org-shell" aria-busy="true" aria-label="Загрузка организации">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <span className="ux-sk ux-sk-circle" />
          <div className="ux-appbar-center">
            <div className="ux-sk ux-sk-line" style={{ width: 170, height: 20, marginInline: 'auto' }} />
            <div className="ux-sk ux-sk-line" style={{ width: 110, height: 12, marginInline: 'auto', marginTop: 4 }} />
          </div>
          <span className="ux-sk ux-sk-circle" />
        </div>
      </div>
      <div className="wrap ux-acc-wrap ux-confirm-stack">
        <div className="ux-white-card ux-list-card">
          <div className="ux-list-card-head">
            <div className="ux-sk ux-sk-line" style={{ width: 96, height: 20 }} />
            <div className="ux-sk" style={{ width: 88, height: 30, borderRadius: 999 }} />
          </div>
          <div className="ux-sk ux-sk-line" style={{ width: '88%', height: 40, borderRadius: 12, marginTop: 8 }} />
        </div>
        <div className="ux-white-card ux-list-card">
          <div className="ux-list-card-head">
            <div className="ux-sk ux-sk-line" style={{ width: 124, height: 20 }} />
            <div className="ux-sk" style={{ width: 88, height: 30, borderRadius: 999 }} />
          </div>
          <div className="ux-sk ux-sk-line" style={{ width: '76%', height: 40, borderRadius: 12, marginTop: 8 }} />
        </div>
      </div>
    </div>
  )
}

export function ChatSkeleton() {
  return (
    <div className="ux-chat-shell" aria-busy="true" aria-label="Загрузка чата">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <span className="ux-sk ux-sk-circle ux-mobile-back" />
          <div className="ux-sk ux-sk-line" style={{ width: 170, height: 22, marginInline: 'auto' }} />
          <span className="ux-tool-spacer ux-mobile-back" aria-hidden="true" />
        </div>
      </div>
      <div className="wrap ux-chat-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
        <div className="ux-sk" style={{ width: '62%', height: 64, borderRadius: 16 }} />
        <div className="ux-sk" style={{ width: '54%', height: 52, borderRadius: 16, alignSelf: 'flex-end' }} />
        <div className="ux-sk" style={{ width: '68%', height: 68, borderRadius: 16 }} />
      </div>
      <div className="ux-chat-composer">
        <div className="ux-chat-composer-in">
          <div className="ux-sk" style={{ flex: 1, height: 42, borderRadius: 13 }} />
          <div className="ux-sk ux-sk-circle" />
        </div>
      </div>
    </div>
  )
}

export function AccountSectionSkeleton() {
  return (
    <div className="wrap ux-acc-wrap ux-confirm-stack" aria-busy="true" aria-label="Загрузка раздела">
      <div className="ux-white-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ux-sk ux-sk-line" style={{ width: 190, height: 22 }} />
        <div className="ux-sk ux-sk-line" style={{ width: '65%', height: 14 }} />
        <div className="ux-sk" style={{ width: '100%', height: 140, borderRadius: 14, marginTop: 4 }} />
      </div>
    </div>
  )
}

export function AuthSkeleton() {
  return (
    <div className="ux-flow-screen ux-auth-page" aria-busy="true" aria-label="Загрузка входа">
      <div className="ux-auth-card">
        <div className="ux-auth-step">
          <div className="ux-flow-topbar">
            <span className="ux-sk ux-sk-circle" />
          </div>
          <div className="ux-auth-heading-group" style={{ alignItems: 'center' }}>
            <div className="ux-sk ux-sk-line" style={{ width: 220, height: 26 }} />
            <div className="ux-sk ux-sk-line" style={{ width: 180, height: 14, marginTop: 2 }} />
          </div>
          <div className="ux-auth-form">
            <div className="ux-sk" style={{ width: '100%', height: 50, borderRadius: 14 }} />
            <div className="ux-sk ux-sk-line" style={{ width: 190, height: 18 }} />
            <div className="ux-sk" style={{ width: '100%', height: 48, borderRadius: 14 }} />
          </div>
        </div>
      </div>
    </div>
  )
}
