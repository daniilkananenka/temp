import Link from 'next/link'
import type { CSSProperties } from 'react'
import { products } from '@/lib/catalog'
import { formatMoney } from '@/lib/pricing'
import { Icon } from '../Icon'

/**
 * Главная: первый экран и «о компании». Факты — с amina.by (главная и «О компании», 18.11):
 * производство с 2008 года, более 5800 клиентов, горшки 0,2–80 л, кассеты 6–104 ячейки, две технологии.
 */

const POT_KINDS = new Set(['gorshki-myagkie', 'gorshki-litye'])
/** Самый дешёвый горшок — для приписки «от … за штуку» */
const potFrom = Math.min(...products.filter((p) => POT_KINDS.has(p.kind) && p.unit === 'шт').map((p) => p.price))

/**
 * Товары, которые «летают» вокруг заголовка, — фото без фона и короткие приписки. Только украшение: не кликаются,
 * для экранного диктора скрыты. Шахматкой: слева край — ближе к тексту — край, справа наоборот, на разной высоте.
 * pos — место в процентах от первого экрана, r — наклон, d — сдвиг анимации, чтобы качались вразнобой.
 * in — сдвинут к тексту (на экране уже 1280 отодвигается к краю). На телефоне не показываем.
 */
type Floater = { img: string; tag: string; pos: CSSProperties; w: number; r: number; d: number; in?: 'l' | 'r'; tone?: 'green' | 'clay' | 'ink' }
const FLOATERS: Floater[] = [
  { img: 'e9a694f4147e', tag: 'садовые кашпо', pos: { left: '3%', top: '7%' }, w: 150, r: -8, d: 0, tone: 'clay' },
  { img: '4d5ef0eee976', tag: `от ${formatMoney(potFrom)} / шт`, pos: { left: '10%', top: '40%' }, w: 170, r: 5, d: 2.1, in: 'l', tone: 'green' },
  { img: 'a0c99e78b543', tag: 'эксклюзив · клубника', pos: { left: '2%', bottom: '7%' }, w: 210, r: -4, d: 1.6, tone: 'green' },
  { img: 'a48f0cca831b', tag: 'новинка · кашпо', pos: { right: '9%', top: '12%' }, w: 118, r: 7, d: 1.2, in: 'r' },
  { img: '2aa1e3908478', tag: 'до 80 литров', pos: { right: '2%', top: '36%' }, w: 190, r: -5, d: 0.6, tone: 'ink' },
  { img: 'fef486681137', tag: '−17% на сумки', pos: { right: '11%', bottom: '8%' }, w: 128, r: 6, d: 2.6, in: 'r', tone: 'clay' },
]

export function HomeHero() {
  return (
    <section className="h-hero">
      <div className="h-floaters" aria-hidden="true">
        {FLOATERS.map((f) => (
          <span key={f.img} className={`h-fly${f.in ? ` in-${f.in}` : ''}`} style={{ ...f.pos, width: f.w, ['--r' as string]: `${f.r}deg`, animationDelay: `-${f.d}s` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/img/p/${f.img}-a560.webp`} alt="" width={560} height={560} fetchPriority="low" />
            <span className={`h-tag ${f.tone ?? ''}`}>{f.tag}</span>
          </span>
        ))}
      </div>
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
