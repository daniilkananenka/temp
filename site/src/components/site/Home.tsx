import Link from 'next/link'
import { getProduct } from '@/lib/catalog'
import { DEFAULT_HOME } from '@/lib/cms-content'
import { Icon } from '../Icon'
import { HeroShowcase, type ShowcaseInfo } from './HeroShowcase'

/**
 * Главная: первый экран и «о компании». Факты — с amina.by (главная и «О компании», 18.11):
 * производство с 2008 года, более 5800 клиентов, горшки 0,2–80 л, кассеты 6–104 ячейки, две технологии.
 */

/** Исходный набор товаров первого экрана — с фото со сборки, чтобы был виден сразу, без мигания */
const KNOWN: Record<string, ShowcaseInfo> = Object.fromEntries(
  DEFAULT_HOME.showcase.flatMap((s) => {
    const p = getProduct(s.slug)
    return p ? [[s.slug, { img: p.img, ...(p.sale ? { sale: p.sale } : {}) }]] : []
  }),
)

export function HomeHero() {
  return (
    <section className="h-hero">
      <div className="wrap h-hero-copy">
        <h1>
          Горшки и кассеты
          <br />
          <span className="h-accent">от производителя</span>
        </h1>
        <p className="lead">Литые и формованные горшки от 0,2 до 80 литров, кассеты, грунты, удобрения и агроткань. Предлагаем скидки от объёма и доставку по всей Беларуси.</p>
        <div className="hero-actions">
          <Link className="btn btn-primary btn-lg" href="/catalog">
            Заказать <Icon name="arrow" size={16} />
          </Link>
          <Link className="btn btn-ghost btn-lg" href="/calculator" prefetch={false}>
            <Icon name="calc" size={16} /> Сделать расчёт
          </Link>
        </div>
      </div>
      <HeroShowcase known={KNOWN} />
    </section>
  )
}

const METHODS = [
  { icon: 'factory', title: 'Литьё под давлением', text: 'Литые горшки и контейнеры до 80 л, кассеты для клубники, декоративные кашпо' },
  { icon: 'box', title: 'Экструзия и термоформование', text: 'Мягкие горшки, кассеты и поддоны на 6–104 ячейки, минипарники, транспортные рамки' },
]

const PHOTO = '/img/news/amina-zapuskaet-proizvodstvo-dekorativnyh-kashpo.webp'

export function HomeAbout() {
  return (
    <section className="h-about" aria-labelledby="about-h">
      <div className="wrap h-about-grid">
        <div className="h-about-copy">
          <div className="eyebrow">О компании</div>
          <h2 id="about-h">Делаем тару для растений с 2008 года</h2>
          <p>
            «Амина» — белорусский производитель пластиковой тары для растений. На своём производстве в Гродно выпускаем горшки, кассеты и поддоны для тепличных хозяйств, питомников, садовых центров и тех, кто выращивает рассаду.
          </p>
          <p>
            В ассортименте — горшки от 0,2 до 80 литров, кассеты на 6–104 ячейки, транспортные рамки, минипарники и новая линейка декоративных кашпо. Рядом всё, что нужно для выращивания: торф и грунты, удобрения, агроткань, спанбонд и затеняющая сетка.
          </p>
          <p>Каждый год обновляем оборудование и технологии.</p>
          <div className="h-methods">
            {METHODS.map((m) => (
              <div key={m.title}>
                <span className="feature-ic">
                  <Icon name={m.icon} size={18} />
                </span>
                <b>{m.title}</b>
                <span className="small">{m.text}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Две главные цифры — крупно, поверх фото: с какого года и сколько клиентов */}
        <div className="h-about-visual">
          <div className="h-about-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PHOTO} alt="Декоративные кашпо Amina" width={700} height={700} loading="lazy" decoding="async" />
          </div>
          <div className="h-stat h-stat-year">
            <b>2008</b>
            <small>год основания — с тех пор делаем тару на своём производстве</small>
          </div>
          <div className="h-stat h-stat-clients">
            <b>5800+</b>
            <small>клиентов выбрали Amina</small>
          </div>
        </div>
      </div>
    </section>
  )
}
