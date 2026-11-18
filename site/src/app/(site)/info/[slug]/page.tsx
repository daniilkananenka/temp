import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { RequestForm } from '@/components/RequestForm'

type Page = { title: string; lead: string; body: React.ReactNode; aside?: React.ReactNode }

const PAGES: Record<string, Page> = {
  about: {
    title: 'О производстве',
    lead: 'Производим пластиковую тару для рассады и питомников в Гродно и поставляем её по всей Беларуси',
    body: (
      <>
        <h2>Что производим</h2>
        <ul>
          <li>Мягкие формованные горшки для рассады и доращивания</li>
          <li>Литые твёрдые горшки и контейнеры до 80 л для питомников</li>
          <li>Кассеты для рассады и транспортные кассеты под ручную и механизированную посадку</li>
          <li>Декоративные кашпо и цветочные горшки</li>
        </ul>
        <h2>Весь комплект в одном заказе</h2>
        <p>Кроме своей тары поставляем грунты и субстраты, удобрения, агроткань и крепёж. Калькулятор питомниковода подберёт комплект под вашу площадку</p>
        <h2>Кому поставляем</h2>
        <ul>
          <li>Тепличные комбинаты и овощеводческие хозяйства</li>
          <li>Питомники растений и декоративные хозяйства</li>
          <li>Ягодные хозяйства</li>
          <li>Садовые центры, магазины и дистрибьюторы</li>
        </ul>
      </>
    ),
  },
  custom: {
    title: 'Изготовление на заказ',
    lead: 'Изготовим пластиковые изделия по вашему чертежу или образцу на собственном оборудовании',
    body: (
      <>
        <h2>Как это работает</h2>
        <ol>
          <li>Присылаете чертёж, образец или техническое задание</li>
          <li>Оцениваем оснастку, материал и тираж</li>
          <li>Согласуем образец и запускаем серию</li>
        </ol>
        <p>Оставьте заявку, менеджер свяжется с вами в рабочее время</p>
      </>
    ),
    aside: (
      <div className="panel">
        <h3>Заявка на изготовление</h3>
        <RequestForm kind="custom" subject="Изготовление на заказ" messageLabel="Что изготовить: изделие, материал, тираж, сроки" withFiles />
      </div>
    ),
  },
}

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => Object.keys(PAGES).map((slug) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = PAGES[(await params).slug]
  return p ? { title: p.title, description: p.lead } : {}
}

export default async function InfoPage({ params }: Props) {
  const page = PAGES[(await params).slug]
  if (!page) notFound()
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>{page.title}</span>
      </nav>
      <div className="section" style={{ paddingTop: 16 }}>
        <h1 className="page-title">{page.title}</h1>
        <p className="muted lead-sm">{page.lead}</p>
        <div className="info-grid">
          <div className="prose">{page.body}</div>
          <div>{page.aside}</div>
        </div>
      </div>
    </div>
  )
}
