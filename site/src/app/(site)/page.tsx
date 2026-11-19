import Link from 'next/link'
import { HomeCollections } from '@/components/collections'
import { Icon } from '@/components/Icon'
import { HomeAbout, HomeHero } from '@/components/site/Home'
import { SaleTrack } from '@/components/site/HomeBlocks'
import { ProductImage } from '@/components/ui'
import { categories, productsIn, saleProducts, toCard } from '@/lib/catalog'
import { collectionSeed } from '@/lib/cms-seed'

/**
 * Главная (переделка 18.11): первый экран → подборки → товары со скидкой → каталог → о компании.
 * Без карточек-предложений (их содержание было зашито в код), ленты баннеров, акций-новостей, новинок и блока «склад и самовывоз» — они отвлекали от главного.
 */
const leafCats = categories.filter((c) => !c.parent)
/** Сначала с фото: карточки без фото на главной смотрятся пусто */
const sale = saleProducts().sort((a, b) => Number(!a.img) - Number(!b.img))

export default function HomePage() {
  return (
    <>
      <HomeHero />

      <HomeCollections seed={collectionSeed} />

      {sale.length > 0 && <SaleTrack items={sale.map(toCard)} />}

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

      <HomeAbout />
    </>
  )
}
