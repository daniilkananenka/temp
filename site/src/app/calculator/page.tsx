import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { Calculator } from '@/components/Calculator'
import type { CalcItem } from '@/lib/calc'
import { calculatorDefaults as d, productsOfKind, type Product } from '@/lib/catalog'

export const metadata: Metadata = {
  title: 'Калькулятор питомниковода',
  description: 'Расчёт горшков или кассет, субстрата, осмокота и агроткани под площадку питомника',
}

const toItem = (p: Product): CalcItem => ({
  id: p.slug,
  name: p.name,
  sku: p.sku,
  price: null,
  prices: p.price,
  unit: p.unit,
  minOrder: p.minOrder,
  ...p.tech,
})
const load = (kind: string) => productsOfKind(kind).map(toItem).sort((a, b) => a.name.localeCompare(b.name, 'ru'))
const byVolume = (a: CalcItem, b: CalcItem) => (a.volume ?? 0) - (b.volume ?? 0)

export default function CalculatorPage() {
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>Калькулятор питомниковода</span>
      </nav>
      <div className="section-head" style={{ marginTop: 12, marginBottom: 6 }}>
        <div>
          <h1 className="page-title">Калькулятор питомниковода</h1>
          <p>Посчитает тару, субстрат, осмокот, агроткань и крепёж для площадки. Расчёт можно сразу положить в корзину или отправить менеджеру</p>
        </div>
      </div>
      <Calculator
        softPots={load('gorshki-myagkie').filter((p) => p.volume).sort(byVolume)}
        hardPots={load('gorshki-litye').filter((p) => p.volume).sort(byVolume)}
        cassettes={load('kassety').filter((c) => c.cells && c.length && c.diameter)}
        soils={load('grunt').filter((x) => x.packL)}
        ferts={load('udobreniya').filter((x) => x.packKg)}
        covers={load('agrotkan').filter((x) => x.rollWidth && x.rollLength)}
        fasteners={load('krepezh').filter((x) => !/усы/i.test(x.name))}
        defaults={{ ...d, soilId: d.soil, fertId: d.fert, coverId: d.cover, fastenerId: d.fastener }}
        disclaimer="Расчёт предварительный. Менеджер проверит наличие, подберёт аналоги и пришлёт счёт с учётом скидки по договору"
      />
    </div>
  )
}
