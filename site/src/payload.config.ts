import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { ru } from '@payloadcms/translations/languages/ru'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Banners } from './collections/Banners'
import { Categories } from './collections/Categories'
import { Customers } from './collections/Customers'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Pages } from './collections/Pages'
import { Products } from './collections/Products'
import { Regions } from './collections/Regions'
import { Requests } from './collections/Requests'
import { Users } from './collections/Users'
import { CalculatorSettings } from './globals/CalculatorSettings'
import { Pricing } from './globals/Pricing'
import { SiteSettings } from './globals/SiteSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' — Amina CMS' },
    dateFormat: 'dd.MM.yyyy HH:mm',
    theme: 'light', // всегда светлая: чёрные горшки на тёмном фоне не читаются
    components: {
      graphics: { Logo: '/admin/Brand#Logo', Icon: '/admin/Brand#Icon' },
      beforeDashboard: ['/admin/Dashboard#Dashboard'],
    },
  },
  // Админка полностью на русском — для Юлии и менеджеров.
  i18n: {
    supportedLanguages: { ru },
    fallbackLanguage: 'ru',
    // Поправляем неудачные места стандартного перевода Payload.
    translations: {
      ru: { general: { true: 'Да', false: 'Нет', or: 'или', noLabel: '—', searchBy: 'Поиск: {{label}}' } },
    },
  },
  collections: [Orders, Requests, Customers, Products, Categories, Media, Banners, Pages, Regions, Users],
  globals: [SiteSettings, CalculatorSettings, Pricing],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: sqliteAdapter({
    client: { url: process.env.DATABASE_URI || 'file:./amina.db' },
    busyTimeout: 5000,
  }),
  sharp,
  graphQL: { disable: true },
})
