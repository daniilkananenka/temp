import { Suspense, type ReactNode } from 'react'
import { ScrollToTop } from '@/components/ScrollToTop'
import { SiteChrome } from '@/components/SiteChrome'

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <SiteChrome>
      <Suspense fallback={null}>
        <ScrollToTop />
      </Suspense>
      {children}
    </SiteChrome>
  )
}
