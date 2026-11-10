import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { allCategorySlugs, CatalogPage } from '@/components/CatalogPage'
import { getCategory } from '@/lib/catalog'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = allCategorySlugs

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCategory((await params).slug)
  return c ? { title: c.title, description: c.description } : {}
}

export default async function Page({ params }: Props) {
  const c = getCategory((await params).slug)
  if (!c) notFound()
  return <CatalogPage cat={c} />
}
