import type { ReactNode } from 'react'
import { Header } from './Header'
import { TabBar } from './TabBar'

/** Шапка (на ПК) и нижняя панель (на телефоне). Футер есть только на главной (HomeView). */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        К содержимому
      </a>
      <Header />
      <main id="main">{children}</main>
      <TabBar />
    </>
  )
}
