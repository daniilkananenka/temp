import type { MetadataRoute } from 'next'
import type { Product } from '@/payload-types'
import type { RegionCode } from '@/lib/constants'
import { getCategories, getPayloadClient, getRegionCode, regionProductWhere, siteUrl } from '@/lib/site'

/**
 * Sitemap строится из того же правила видимости, что и сайт: служебные и скрытые категории
 * и их товары сюда физически не попадают (Н1: на aminaplast.ru сейчас 345 служебных URL в sitemap).
 * В продакшене каждый домен отдаёт карту своей страны.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const payload = await getPayloadClient()
  const region = (await getRegionCode()) as RegionCode
  const cats = await getCategories()
  const products = await payload.find({
    collection: 'products',
    where: await regionProductWhere(region),
    depth: 1,
    pagination: false,
    limit: 5000,
    select: { slug: true, updatedAt: true, images: true },
  })
  const pages = await payload.find({ collection: 'pages', depth: 0, pagination: false, limit: 100, select: { slug: true, updatedAt: true } })
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/catalog`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/calculator`, changeFrequency: 'monthly', priority: 0.8 },
    ...cats.map((c) => ({ url: `${base}/catalog/${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...(products.docs as Product[]).map((p) => {
      const img = p.images?.[0] && typeof p.images[0] === 'object' ? p.images[0].url : null
      return {
        url: `${base}/product/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
        images: img ? [new URL(img, base).toString()] : undefined, // картинки в sitemap (Н12: на .ru их нет)
      }
    }),
    ...pages.docs.map((p) => ({ url: `${base}/info/${p.slug}`, lastModified: p.updatedAt, priority: 0.4 })),
  ]
}
