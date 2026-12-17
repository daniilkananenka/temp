/**
 * Приятные, лёгкие шиммер-скелетоны для Suspense и состояний загрузки —
 * повторяют геометрию реальных экранов без прыжков и пустых белых страниц.
 */

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="ux-sk-pgrid" aria-busy="true" aria-label="Загрузка товаров">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ux-sk-pcard">
          <div className="ux-sk ux-sk-pcard-img" />
          <div className="ux-sk ux-sk-line" style={{ width: '56%', height: 18, marginTop: 8 }} />
          <div className="ux-sk ux-sk-line" style={{ width: '92%', height: 13, marginTop: 6 }} />
          <div className="ux-sk ux-sk-line" style={{ width: '68%', height: 13, marginTop: 5 }} />
          <div className="ux-sk ux-sk-btn" style={{ marginTop: 10 }} />
        </div>
      ))}
    </div>
  )
}

export function CollectionSkeleton() {
  return (
    <div className="ux-app-page" aria-busy="true" aria-label="Загрузка подборки">
      <section className="ux-sk-coll-banner">
        <div className="wrap ux-coll-banner-in">
          <span className="ux-sk ux-sk-circle ux-coll-back" />
          <span className="ux-sk ux-sk-coll-ic" />
          <div className="ux-sk ux-sk-line" style={{ width: 210, height: 24, marginTop: 4 }} />
          <div className="ux-sk ux-sk-line" style={{ width: 260, height: 14, marginTop: 4 }} />
        </div>
      </section>
      <div className="wrap ux-coll-grid-wrap">
        <div className="ux-sheet-card ux-cat-products-sheet">
          <ProductGridSkeleton count={6} />
        </div>
      </div>
    </div>
  )
}

export function SearchSkeleton() {
  return (
    <div className="ux-app-page" aria-busy="true" aria-label="Загрузка поиска">
      <div className="ux-appbar">
        <div className="ux-appbar-in">
          <span className="ux-sk ux-sk-circle" />
          <div className="ux-sk ux-sk-line" style={{ flex: 1, height: 40, borderRadius: 12 }} />
        </div>
      </div>
      <div className="wrap ux-search-page ux-sheet-stack">
        <div className="ux-sheet-card">
          <ProductGridSkeleton count={6} />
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
          <span className="ux-sk ux-sk-circle" />
          <div className="ux-sk ux-sk-line" style={{ width: 150, height: 20, marginInline: 'auto' }} />
          <span className="ux-sk ux-sk-circle" />
        </div>
      </div>
      <div className="wrap ux-micro-wrap ux-news-wrap ux-sheet-stack">
        <div className="ux-news-cards-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="ux-sheet-card ux-news-card-sheet">
              <div className="ux-sk ux-sk-news-wide" />
              <div className="ux-news-card-body">
                <div className="ux-sk ux-sk-line" style={{ width: '88%', height: 17 }} />
                <div className="ux-sk ux-sk-line" style={{ width: '64%', height: 17, marginTop: 2 }} />
                <div className="ux-sk ux-sk-line" style={{ width: '96%', height: 13, marginTop: 6 }} />
                <div className="ux-sk ux-sk-line" style={{ width: 76, height: 12, alignSelf: 'flex-end', marginTop: 8 }} />
              </div>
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
          <div className="ux-sk ux-sk-line" style={{ width: 150, height: 20, marginInline: 'auto' }} />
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
            <div className="ux-sk ux-sk-line" style={{ width: 140, height: 20, marginInline: 'auto' }} />
            <span className="ux-sk ux-sk-circle" />
          </div>
        </div>
        <div className="ux-sk" style={{ height: 42, borderRadius: '0 0 16px 16px' }} />
      </div>
      <div className="wrap ux-acc-wrap ux-confirm-stack">
        <div className="ux-confirm-card">
          <div className="ux-sk ux-sk-line" style={{ width: '100%', height: 22 }} />
          <div className="ux-inner-sep" />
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
    </div>
  )
}

export function CompanySkeleton() {
  return (
    <div className="ux-org-shell" aria-busy="true" aria-label="Загрузка организации">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <span className="ux-sk ux-sk-circle" />
          <div className="ux-sk ux-sk-line" style={{ width: 160, height: 20, marginInline: 'auto' }} />
          <span className="ux-tool-spacer" aria-hidden="true" />
        </div>
      </div>
      <div className="wrap ux-acc-wrap ux-sheet-stack">
        <div className="ux-sheet-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="ux-sk ux-sk-line" style={{ width: '70%', height: 20 }} />
          <div className="ux-sk ux-sk-line" style={{ width: '44%', height: 14 }} />
        </div>
        <div className="ux-sheet-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="ux-sk ux-sk-line" style={{ width: '40%', height: 17 }} />
          <div className="ux-sk ux-sk-line" style={{ width: '90%', height: 42, borderRadius: 12 }} />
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
          <span className="ux-sk ux-sk-circle" />
          <div className="ux-sk ux-sk-line" style={{ width: 150, height: 20, marginInline: 'auto' }} />
          <span className="ux-tool-spacer" aria-hidden="true" />
        </div>
      </div>
      <div className="wrap ux-chat-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 16 }}>
        <div className="ux-sk" style={{ width: '72%', height: 64, borderRadius: 16 }} />
        <div className="ux-sk" style={{ width: '62%', height: 52, borderRadius: 16, alignSelf: 'flex-end' }} />
        <div className="ux-sk" style={{ width: '78%', height: 68, borderRadius: 16 }} />
      </div>
    </div>
  )
}

export function AuthSkeleton() {
  return (
    <div className="ux-flow-screen" aria-busy="true" aria-label="Загрузка входа">
      <div className="ux-auth-step">
        <div className="ux-flow-topbar">
          <span className="ux-sk ux-sk-circle" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginTop: 20 }}>
          <div className="ux-sk ux-sk-line" style={{ width: 220, height: 26 }} />
          <div className="ux-sk" style={{ width: '100%', height: 50, borderRadius: 14, marginTop: 8 }} />
          <div className="ux-sk" style={{ width: '100%', height: 50, borderRadius: 14 }} />
        </div>
      </div>
    </div>
  )
}
