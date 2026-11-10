import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans, Manrope } from 'next/font/google'
import React from 'react'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { getRegion, siteUrl } from '@/lib/site'
import './globals.css'

const display = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['600', '700', '800'], variable: '--f-display', display: 'swap' })
const body = IBM_Plex_Sans({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600', '700'], variable: '--f-body', display: 'swap' })
const mono = IBM_Plex_Mono({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600'], variable: '--f-mono', display: 'swap' })

export async function generateMetadata(): Promise<Metadata> {
  const r = await getRegion()
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `Amina — тара для рассады и питомников`, template: `%s — Amina` },
    // Своё описание для каждой страны (Н10: на .ru в meta сейчас стоит казахстанский номер).
    description: r.seoDescription ?? undefined,
    openGraph: { siteName: `Amina · ${r.domain}`, locale: 'ru_RU', type: 'website' },
  }
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
