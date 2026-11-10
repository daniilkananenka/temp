import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import type { Product } from '@/payload-types'
import { Calculator } from '@/components/Calculator'
import type { CalcItem } from '@/lib/calc'
import type { RegionCode } from '@/lib/constants'
import { currencyOf, getCategories, getCustomer, getPayloadClient, getPricing, getRegion, priceIn, regionProductWhere } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Калькулятор питомниковода',
  description: 'Расчёт горшков или кассет, субстрата, осмокота и агроткани под площадку питомника.',
}

const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | undefined))

export default async function CalculatorPage() {
  const payload = await getPayloadClient()
  const region = await getRegion()
  const code = region.code as RegionCode
  const cats = await getCategories()
  const settings = await payload.findGlobal({ slug: 'calculator', depth: 0 })
  const { tiers } = await getPricing()
  const customer = await getCustomer()

  const bySlug = (slug: string) => cats.find((c) => c.slug === slug)?.id
  const load = async (slug: string) => {
    const id = bySlug(slug)
    if (!id) return [] as Product[]
    const res = await payload.find({ collection: 'products', where: await regionProductWhere(code, [], [id]), depth: 0, pagination: false, limit: 1000, sort: 'name' })
    return res.docs as Product[]
  }
  const toItem = (p: Product): CalcItem => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    price: priceIn(p, code),
    unit: p.unit ?? 'шт',
    minOrder: p.minOrder ?? 1,
    volume: p.tech?.volume,
    diameter: p.tech?.diameter,
    shape: p.tech?.shape,
    cells: p.tech?.cells,
    cellVolume: p.tech?.cellVolume,
    length: p.tech?.length,
    packL: p.tech?.packL,
    packKg: p.tech?.packKg,
    packQty: p.tech?.packQty,
    rollWidth: p.tech?.rollWidth,
    rollLength: p.tech?.rollLength,
  })
  const byVolume = (a: CalcItem, b: CalcItem) => (a.volume ?? 0) - (b.volume ?? 0)

  const [soft, hard, cas, grunt, fert, cover, fast] = await Promise.all(
    ['gorshki-myagkie', 'gorshki-litye', 'kassety', 'grunt', 'udobreniya', 'agrotkan', 'krepezh'].map(load),
  )

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>Калькулятор питомниковода</span>
      </nav>
      <div className="section-head" style={{ marginTop: 16, marginBottom: 6 }}>
        <div>
          <div className="eyebrow">Расчёт под площадку</div>
          <h1 style={{ fontSize: 'clamp(26px, 3.2vw, 36px)', marginTop: 6 }}>Калькулятор питомниковода</h1>
          <p>
            Посчитает тару, субстрат, осмокот, агроткань и крепёж для вашей площадки. Позиции и цены берутся из каталога, расчёт можно
            сразу положить в корзину или отправить менеджеру — он попадёт в систему, а не на почту стороннего сервиса.
          </p>
        </div>
      </div>
      <Calculator
        softPots={soft.map(toItem).filter((p) => p.volume).sort(byVolume)}
        hardPots={hard.map(toItem).filter((p) => p.volume).sort(byVolume)}
        cassettes={cas.map(toItem).filter((c) => c.cells && c.length && c.diameter)}
        soils={grunt.map(toItem).filter((x) => x.packL)}
        ferts={fert.map(toItem).filter((x) => x.packKg)}
        covers={cover.map(toItem).filter((x) => x.rollWidth && x.rollLength)}
        fasteners={fast.map(toItem).filter((x) => !/усы/i.test(x.name))}
        defaults={{
          floorShare: settings.floorShare ?? 0.75,
          defaultArea: settings.defaultArea ?? 500,
          defaultCount: settings.defaultCount ?? 20000,
          compaction: settings.compaction ?? 1.15,
          fertilizerNorm: settings.fertilizerNorm ?? 3,
          overlapCm: settings.overlapCm ?? 15,
          tuckCm: settings.tuckCm ?? 20,
          fastenerStep: settings.fastenerStep ?? 1,
          soilId: idOf(settings.soilProduct),
          fertId: idOf(settings.fertilizerProduct),
          coverId: idOf(settings.coverProduct),
          fastenerId: idOf(settings.fastenerProduct),
        }}
        currency={currencyOf(region)}
        tiers={tiers}
        disclaimer={settings.disclaimer}
        customer={customer ? { name: customer.contactName ?? '', phone: customer.phone ?? '', email: customer.email, company: customer.company } : null}
        regionName={region.name}
      />
    </div>
  )
}
