import Link from 'next/link'
import React from 'react'
import { BannerStrip } from '@/components/BannerStrip'
import { Icon } from '@/components/Icon'
import { ProductGrid } from '@/components/ProductCard'
import { PerRegion, ProductImage } from '@/components/ui'
import { banners, categories, featured, heroProducts, productsIn, toCard } from '@/lib/catalog'
import { REGIONS } from '@/lib/regions'

const leafCats = categories.filter((c) => c.parent || !categories.some((x) => x.parent === c.slug))

const B2B = [
  { icon: 'building', title: 'Несколько юрлиц в одном кабинете', text: 'Добавьте свои организации и выбирайте, на какую оформить заказ' },
  { icon: 'wallet', title: 'Отсрочка платежа по договору', text: 'Лимит, долг и сроки оплаты по каждому юрлицу видны в кабинете' },
  { icon: 'repeat', title: 'Повтор заказа и заказ по артикулам', text: 'Прошлый заказ в корзину одним нажатием или список из Excel' },
  { icon: 'doc', title: 'Счета и акты сверки', text: 'Счёт на оплату и акт сверки в кабинете, без писем менеджеру' },
]

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">Производство в Гродно · опт</div>
            <h1>Тара для рассады и питомников</h1>
            <p className="lead">Мягкие и литые горшки, кассеты, грунты, удобрения и агроткань. Цены со скидкой от объёма, заказ на ваше юрлицо и оплата по счёту или с отсрочкой.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/catalog">
                Открыть каталог
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/calculator" prefetch={false}>
                <Icon name="calc" size={16} /> Рассчитать комплект
              </Link>
            </div>
          </div>
          <div className="stage" aria-hidden="true">
            {heroProducts.slice(0, 3).map((p, k) => (
              <div key={p.slug} className={`stage-item i${k}`}>
                <ProductImage img={p.img} alt="" alpha eager={k === 0} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="trust">
        <div className="wrap">
          <div className="t">
            <span className="ic"><Icon name="factory" size={22} /></span>
            <div><b>Своё производство</b><span>Литьё и формовка в Гродно</span></div>
          </div>
          <div className="t">
            <span className="ic"><Icon name="truck" size={22} /></span>
            <div>
              <b>Склады рядом</b>
              <span><PerRegion render={(c) => REGIONS[c].warehouses.map((w) => w.city).join(', ')} /></span>
            </div>
          </div>
          <div className="t">
            <span className="ic"><Icon name="calc" size={22} /></span>
            <div><b>Расчёт под площадку</b><span>Тара, субстрат и агроткань списком</span></div>
          </div>
          <div className="t">
            <span className="ic"><Icon name="shield" size={22} /></span>
            <div><b>Скидка от объёма</b><span>От 500 шт цена ниже автоматически</span></div>
          </div>
        </div>
      </section>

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

      <section className="section b2b-band">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">Для оптовых клиентов</div>
              <h2>Кабинет, в котором видно всё по заказам и оплатам</h2>
              <p>Зайдите в демо-кабинет хозяйства с тремя юрлицами: заказы в разных статусах, отсрочка с лимитом, просроченный счёт и акт сверки.</p>
            </div>
          </div>
          <div className="grid cols-4">
            {B2B.map((b) => (
              <div className="feature" key={b.title}>
                <span className="feature-ic"><Icon name={b.icon} size={20} /></span>
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 22 }}>
            <Link className="btn btn-primary btn-lg" href="/login?demo=1" prefetch={false}>
              Открыть демо-кабинет
            </Link>
            <Link className="btn btn-ghost btn-lg" href="/register" prefetch={false}>
              Зарегистрировать своё юрлицо
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">Ходовые позиции</div>
              <h2>Чаще всего заказывают</h2>
            </div>
          </div>
          <ProductGrid items={featured.map(toCard)} />
        </div>
      </section>

      {banners.length > 0 && (
        <section className="section-tight">
          <div className="wrap">
            <BannerStrip banners={banners} />
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">Как проходит заказ</div>
              <h2>От корзины до отгрузки</h2>
            </div>
          </div>
          <div className="steps">
            <div className="step"><h3>Соберите заказ</h3><p>В каталоге, калькуляторе или списком артикулов. Скидка от объёма считается сразу</p></div>
            <div className="step"><h3>Выберите юрлицо</h3><p>Условия оплаты подставятся из договора: предоплата или отсрочка с лимитом</p></div>
            <div className="step"><h3>Менеджер подтвердит</h3><p>Проверит наличие и выставит счёт. Статус виден в кабинете</p></div>
            <div className="step"><h3>Отгрузка и оплата</h3><p>Самовывоз или доставка. Срок оплаты и документы в кабинете</p></div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <PerRegion
            as="div"
            render={(c) => {
              const r = REGIONS[c]
              return (
                <>
                  <div className="section-head">
                    <div>
                      <div className="eyebrow">{r.name}</div>
                      <h2>Склады и самовывоз</h2>
                    </div>
                    <Link className="btn btn-ghost" href="/info/delivery" prefetch={false}>
                      Доставка и оплата <Icon name="chev" size={14} />
                    </Link>
                  </div>
                  <div className="wh">
                    {r.warehouses.map((w) => (
                      <div className="panel" key={w.address}>
                        <b>{w.title}</b>
                        <span className="iline small"><Icon name="pin" size={14} /><span>{w.address}</span></span>
                        <span className="iline small muted"><Icon name="clock" size={14} /><span>{w.hours}</span></span>
                      </div>
                    ))}
                    <div className="panel">
                      <b>{r.legalEntity}</b>
                      <span className="small muted">{r.legalDetails}</span>
                      {r.emails.map((e) => (
                        <a className="iline small link" key={e.email} href={`mailto:${e.email}`}>
                          <Icon name="mail" size={14} /> {e.email}
                        </a>
                      ))}
                    </div>
                  </div>
                </>
              )
            }}
          />
        </div>
      </section>
    </>
  )
}
