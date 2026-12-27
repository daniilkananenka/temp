import type { Metadata } from 'next'
import { Calculator } from '@/components/Calculator'
import type { CalcItem } from '@/lib/calc'
import { calculatorDefaults as d, productPosterMeta, productsOfKind, type Product } from '@/lib/catalog'

export const metadata: Metadata = {
  title: 'Калькулятор',
  description: 'Расчёт горшков или кассет, субстрата, удобрений и агроткани под площадку питомника',
}

const toItem = (p: Product): CalcItem => {
  const poster = productPosterMeta(p)
  return {
    id: p.slug,
    name: p.name,
    sku: p.sku,
    img: p.img,
    price: p.price,
    ...(p.oldPrice ? { oldPrice: p.oldPrice, sale: p.sale } : {}),
    unit: p.unit,
    minOrder: p.minOrder,
    step: p.step,
    material: p.material,
    cat: p.kind,
    ...(poster.dims ? { dims: poster.dims } : {}),
    ...(poster.volLabel ? { volLabel: poster.volLabel } : {}),
    ...p.tech,
  }
}

const load = (kind: string) => productsOfKind(kind).map(toItem).sort((a, b) => a.name.localeCompare(b.name, 'ru'))
const byVolume = (a: CalcItem, b: CalcItem) => (a.volume ?? 0) - (b.volume ?? 0)

export default function CalculatorPage() {
  return (
    <Calculator
      softPots={load('gorshki-myagkie').filter((p) => p.volume).sort(byVolume)}
      hardPots={load('gorshki-litye').filter((p) => p.volume).sort(byVolume)}
      cassettes={load('kassety').filter((c) => c.cells && c.length && c.diameter)}
      soils={load('grunt').filter((x) => x.packL)}
      ferts={load('udobreniya').filter((x) => x.packKg)}
      covers={load('agrotkan').filter((x) => x.rollWidth && x.rollLength)}
      fasteners={load('krepezh').filter((x) => !/усы/i.test(x.name))}
      defaults={{ ...d, soilId: d.soil, fertId: d.fert, coverId: d.cover, fastenerId: d.fastener }}
    />
  )
}
