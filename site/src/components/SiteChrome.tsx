import type { ReactNode } from 'react'
import { ChatOverlayHost } from './Chat'
import { CheckoutOverlayHost } from './CheckoutOverlay'
import { Footer } from './Footer'
import { Header } from './Header'
import { MobileTopBar } from './header-client'
import { MobileMenuDrawerHost } from './MobileMenuDrawer'
import { PaletteConfigurator } from './PaletteConfigurator'
import { TabBar } from './TabBar'

/** Шапка (на ПК), верхняя панель (на телефоне), подвал, нижняя панель (на телефоне) и глобальные оверлеи. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        К содержимому
      </a>
      <Header />
      <MobileTopBar />
      <main id="main">{children}</main>
      <Footer />
      <TabBar />
      <MobileMenuDrawerHost />
      <ChatOverlayHost />
      <CheckoutOverlayHost />
      <PaletteConfigurator />
    </>
  )
}
