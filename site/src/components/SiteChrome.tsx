import type { ReactNode } from 'react'
import { Footer } from './Footer'
import { Header } from './Header'
import { TabBar } from './TabBar'
import { Ticker } from './site/Ticker'

/** Шапка, подвал и нижняя панель сайта. У CMS (/admin) своя оболочка. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        К содержимому
      </a>
      <Ticker />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <TabBar />
    </>
  )
}
