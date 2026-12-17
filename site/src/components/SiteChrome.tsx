import type { ReactNode } from 'react'
import { Header } from './Header'
import { TabBar } from './TabBar'
import { Ticker } from './site/Ticker'

/** Шапка и нижняя панель сайта. Футер есть только на главной (HomeView). У CMS (/admin) своя оболочка. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        К содержимому
      </a>
      <Ticker />
      <Header />
      <main id="main">{children}</main>
      <TabBar />
    </>
  )
}
