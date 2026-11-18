import Link from 'next/link'
import { BannerStrip } from '@/components/BannerStrip'
import { HomeCollections } from '@/components/collections'
import { Icon } from '@/components/Icon'
import { HeroPromo } from '@/components/site/HeroPromo'
import { HomeNovelties, HomePromos } from '@/components/site/HomeBlocks'
import { ProductImage } from '@/components/ui'
import { banners, categories, getProduct, heroProducts, productsIn, toCard, type Product } from '@/lib/catalog'
import { DEFAULT_NOVELTIES } from '@/lib/cms-content'
import { collectionSeed } from '@/lib/cms-seed'
import { SITE } from '@/lib/site'

/** Блоки «Как заказать» и «Почему Amina» на главной: скрыты, но не удалены — вернуть можно, поставив true */
const SHOW_HOW_AND_FACTS = false

const leafCats = categories.filter((c) => !c.parent)
/** Новинки по умолчанию — отрисованы при сборке; CMS может заменить список */
const noveltySeed = DEFAULT_NOVELTIES.map(getProduct).filter((p): p is Product => !!p).map(toCard)

/** Как заказать — коротко: четыре шага одной строкой каждый (вместо длинных карточек, замечание 18.11) */
const STEPS = [
  { icon: 'cart', title: 'Соберите корзину', text: 'из каталога или списком артикулов' },
  { icon: 'truck', title: 'Выберите получение', text: 'цена и срок видны сразу' },
  { icon: 'doc', title: 'Оплатите', text: 'по счёту или через ЕРИП' },
  { icon: 'box', title: 'Получите', text: 'статусы — в кабинете' },
]

/** Факты о компании — не кнопки: внизу страницы, без рамок (замечание Павла 16.11) */
const FACTS = [
  { icon: 'factory', title: 'Своё производство', text: 'Литьё и формовка в Гродно: тара всегда в наличии' },
  { icon: 'truck', title: 'Склад в Гродно', text: 'Самовывоз, наш маршрут по Беларуси, Европочта' },
  { icon: 'calc', title: 'Расчёт под площадку', text: 'Калькулятор посчитает тару, субстрат и агроткань' },
  { icon: 'box', title: 'Скидка от объёма', text: 'От 10 коробок цена ниже автоматически' },
]

/** Витрина первого экрана, если промо в CMS выключено */
function Stage() {
  return (
    <div className="stage" aria-hidden="true">
      {heroProducts.slice(0, 3).map((p, k) => (
        <div key={p.slug} className={`stage-item i${k}`}>
          <ProductImage img={p.img} alt="" alpha eager={k === 0} />
        </div>
      ))}
    </div>
  )
}

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">Производство в Гродно · опт от коробки</div>
            <h1>Тара для рассады и питомников</h1>
            <p className="lead">Мягкие и литые горшки, кассеты, грунты, удобрения и агроткань. Скидка от объёма, счёт сразу после заказа, доставка по всей Беларуси.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/catalog">
                Открыть каталог
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/quick-order" prefetch={false}>
                <Icon name="list" size={16} /> Быстрый заказ
              </Link>
            </div>
          </div>
          <HeroPromo fallback={<Stage />} />
        </div>
      </section>

      <BannerStrip defaults={banners} place="top" />

      <HomePromos />

      <HomeCollections seed={collectionSeed} />

      {/* Новинки — перед каталогом (просьба 19.11) */}
      <HomeNovelties seed={noveltySeed} />

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">Каталог</div>
              <h2>Что производим и поставляем</h2>
            </div>
            <Link className="btn btn-ghost" href="/catalog">
              Весь каталог <Icon name="chev" size={14} />
            </Link>
          </div>
          <div className="grid cols-4 cats">
            {leafCats.map((c) => (
              <Link key={c.slug} className="cat-tile" href={`/catalog/${c.slug}`} prefetch={false}>
                <div className="cover">
                  <ProductImage img={c.image} alt="" cat={c.slug} sizes="(max-width: 760px) 50vw, 300px" />
                </div>
                <div className="body">
                  <h3>{c.title}</h3>
                  <span className="count">{productsIn(c.slug).length} позиций</span>
                </div>
              </Link>
            ))}
            <Link className="cat-tile cat-calc" href="/calculator" prefetch={false}>
              <div className="body">
                <Icon name="calc" size={26} />
                <h3>Не знаете, сколько нужно?</h3>
                <p>Калькулятор посчитает тару, субстрат, осмокот и агроткань под площадку</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <BannerStrip defaults={banners} place="middle" />

      {/* Скрыто 19.11 по просьбе: блоки «Как заказать» и «Почему Amina» остаются в коде, включаются флагом SHOW_HOW_AND_FACTS */}
      {SHOW_HOW_AND_FACTS && (
        <>
      <section className="section how-band">
        <div className="wrap how-grid">
          <div>
            <div className="eyebrow">Как заказать</div>
            <h2>Заказ без звонков и ожидания</h2>
            <div className="row" style={{ marginTop: 18 }}>
              <Link className="btn btn-primary" href="/login?demo=1" prefetch={false}>
                Посмотреть кабинет
              </Link>
              <Link className="btn btn-ghost" href="/info/how-to-order" prefetch={false}>
                Подробнее
              </Link>
            </div>
          </div>
          <ol className="how-steps-mini">
            {STEPS.map((x) => (
              <li key={x.title}>
                <span className="feature-ic">
                  <Icon name={x.icon} size={18} />
                </span>
                <span>
                  <b>{x.title}</b>
                  <span className="small muted">{x.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section facts-section">
        <div className="wrap">
          <div className="eyebrow">Почему Amina</div>
          <ul className="facts">
            {FACTS.map((f) => (
              <li key={f.title}>
                <Icon name={f.icon} size={20} />
                <span>
                  <b>{f.title}</b>
                  <span>{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
        </>
      )}

      <BannerStrip defaults={banners} place="bottom" />

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">{SITE.name}</div>
              <h2>Склад и самовывоз</h2>
            </div>
            <Link className="btn btn-ghost" href="/contacts" prefetch={false}>
              Все контакты <Icon name="chev" size={14} />
            </Link>
          </div>
          <div className="wh">
            {SITE.warehouses.map((w) => (
              <div className="panel" key={w.address}>
                <b>{w.title}</b>
                <span className="iline small"><Icon name="pin" size={14} /><span>{w.address}</span></span>
                <span className="iline small muted"><Icon name="clock" size={14} /><span>{w.hours}</span></span>
              </div>
            ))}
            <div className="panel">
              <b>Доставка</b>
              <span className="small muted">Наш маршрут по Беларуси, Европочта и курьерская служба. Стоимость и срок — при оформлении</span>
              <Link className="iline small link" href="/info/delivery" prefetch={false}>
                <Icon name="truck" size={14} /> Условия доставки
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
