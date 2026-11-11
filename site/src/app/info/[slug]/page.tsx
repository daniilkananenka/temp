import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { Icon } from '@/components/Icon'
import { RequestForm } from '@/components/RequestForm'
import { PerRegion } from '@/components/ui'
import { formatMoney } from '@/lib/pricing'
import { REGIONS, type RegionCode } from '@/lib/regions'

type Page = { title: string; lead: string; body: React.ReactNode; aside?: React.ReactNode }

function Terms({ c }: { c: RegionCode }) {
  const r = REGIONS[c]
  return (
    <div className="stack">
      <div className="panel">
        <h3>Получение · {r.name}</h3>
        <div className="stack">
          {r.delivery.map((d) => (
            <div key={d.code}>
              <b>{d.title}</b>
              <div className="small muted">
                {d.note}
                {!d.pickup && ` · от ${formatMoney(d.baseCost, c, 0)} + ${formatMoney(d.perKg, c)} за кг`}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h3>Склады</h3>
        {r.warehouses.map((w) => (
          <div key={w.address} className="small" style={{ marginBottom: 8 }}>
            <b>{w.title}</b>
            <div className="iline muted"><Icon name="pin" size={13} /><span>{w.address}</span></div>
            <div className="iline muted"><Icon name="clock" size={13} /><span>{w.hours}</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}

const PAGES: Record<string, Page> = {
  about: {
    title: 'О производстве',
    lead: 'Производим пластиковую тару для рассады и питомников в Гродно и поставляем её в Беларусь, Россию и Казахстан',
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
  delivery: {
    title: 'Доставка и оплата',
    lead: 'Самовывоз со складов или доставка перевозчиком. Юрлица платят по счёту или с отсрочкой по договору',
    body: (
      <>
        <h2>Как оформить заказ</h2>
        <ol>
          <li>Соберите корзину в каталоге, калькуляторе или списком артикулов</li>
          <li>Выберите юрлицо, на которое оформить заказ, и способ получения</li>
          <li>Менеджер подтвердит наличие и выставит счёт. Статус виден в личном кабинете</li>
        </ol>
        <h2>Оплата</h2>
        <p>Новые юрлица работают по предоплате: счёт приходит в кабинет, отгрузка после оплаты. Отсрочку платежа с лимитом по договору можно запросить сразу после добавления юрлица, подробнее на странице <Link className="link" href="/info/b2b">об отсрочке</Link></p>
        <h2>Минимальная партия и скидки</h2>
        <p>Минимальная партия указана в карточке товара. Скидка от объёма применяется сама: 3% от 500 шт, 6% от 2000 шт, 10% от 10 000 шт. Скидка по договору юрлица добавляется при оформлении</p>
        <h2>Доставка</h2>
        <p>При оформлении сайт считает стоимость по весу заказа. Точную сумму по тарифам перевозчика подтверждает менеджер</p>
      </>
    ),
    aside: <PerRegion as="div" render={(c) => <Terms c={c} />} />,
  },
  b2b: {
    title: 'Отсрочка платежа для оптовых клиентов',
    lead: 'Отгружаем сейчас, оплата потом: срок и лимит задаются в договоре с каждым юрлицом',
    body: (
      <>
        <h2>Как получить отсрочку</h2>
        <ol>
          <li>Зарегистрируйтесь и добавьте юрлицо. Запрос можно отправить сразу, проверки реквизитов ждать не нужно</li>
          <li>В карточке юрлица нажмите «Запросить отсрочку платежа»: укажите срок и ожидаемый объём закупок</li>
          <li>Менеджер подготовит договор. После подписания отсрочка и лимит появятся в кабинете</li>
        </ol>
        <h2>Как это работает</h2>
        <ul>
          <li><b>Срок</b> отсчитывается с даты отгрузки, дата оплаты видна в заказе и в разделе «Взаиморасчёты»</li>
          <li><b>Лимит</b> показывает, сколько можно отгрузить без оплаты. Его занимают неоплаченные отгрузки и подтверждённые заказы</li>
          <li><b>Заказ больше лимита</b> принимается и уходит на согласование: менеджер предложит частичную предоплату или поднимет лимит</li>
          <li><b>Просрочка</b> не блокирует сайт, но новые отгрузки с отсрочкой ждут оплаты просроченного счёта. За несколько дней до срока придёт напоминание</li>
          <li><b>Акт сверки</b> формируется в кабинете в любой момент</li>
        </ul>
        <p>
          <Link className="btn btn-primary" href="/login?demo=1">
            Посмотреть кабинет
          </Link>
        </p>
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
        <RequestForm kind="custom" subject="Изготовление на заказ" messageLabel="Что изготовить: изделие, материал, тираж, сроки" />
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
