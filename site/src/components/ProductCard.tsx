import Link from 'next/link'
import type { CardItem } from '@/lib/card'
import { packWord } from '@/lib/pricing'
import { CardPrice, CartActionButton } from './cart-controls'
import { SkuCopy } from './SkuCopy'
import { ProductImage } from './ui'

export const shortPackWord = (own: boolean) => packWord(own)

const GROUP_TITLE: Record<string, string> = {
  'bambukovye-opory': 'Опора',
  'instrument-i-hoztovary': 'Инвентарь',
  meshkovina: 'Мешковина',
  oborudovanie: 'Оборудование',
  'pochvouluchshiteli-mulcha': 'Мульча',
  'setka-dlya-komov': 'Сетка',
  'setka-zatenyayushaya': 'Затенение',
  'tovary-dlya-podvyazki': 'Подвязка',
  'sredstva-individualnoj-zashity': 'Защита',
  'sumki-dlya-rastenij': 'Сумка',
  spanbond: 'Спанбонд',
}

function posterTitle(p: CardItem): string {
  const n = p.name.toLowerCase()
  switch (p.cat) {
    case 'gorshki-litye':
      return n.includes('контейнер') ? 'Контейнер' : 'Горшок'
    case 'gorshki-myagkie':
      return 'Горшок'
    case 'kashpo':
      return n.includes('вазон') ? 'Вазон' : n.includes('ящик') ? 'Ящик' : 'Кашпо'
    case 'kassety':
      if (n.includes('минипарник') || n.includes('лоток') || n.includes('крышка')) return 'Минипарник'
      if (n.includes('поддон')) return 'Поддон'
      if (n.includes('рамка')) return 'Рамка'
      return 'Кассета'
    case 'agrotkan':
      return p.group === 'spanbond' ? 'Спанбонд' : 'Агроткань'
    case 'grunt':
      return n.includes('торф') ? 'Торф' : n.includes('субстрат') ? 'Субстрат' : 'Грунт'
    case 'udobreniya':
      return 'Удобрение'
    case 'krepezh':
      return 'Крепёж'
    default:
      return GROUP_TITLE[p.group] ?? 'Товар'
  }
}

const rememberCatalogOrigin = () => {
  try {
    sessionStorage.setItem('amina:pdp-from', `${window.location.pathname}${window.location.search}`)
  } catch {}
}

/**
 * Карточка товара: крупное фото + чёткие крупные цифры характеристик без лишних подписей и иконок.
 */
export function ProductCard({ p, eager = false }: { p: CardItem; eager?: boolean }) {
  const formatTone = p.badge === 'ЛИТОЙ' ? 'solid' : p.badge === 'ФОРМОВАННЫЙ' ? 'soft' : 'neutral'
  const formatText =
    p.badge === 'ЛИТОЙ'
      ? 'Литой'
      : p.badge === 'ФОРМОВАННЫЙ'
        ? 'Мягкий'
        : p.badge
          ? p.badge.charAt(0) + p.badge.slice(1).toLowerCase()
          : null

  const specs: string[] = []
  if (p.volLabel) specs.push(p.volLabel)
  if (p.dims) specs.push(p.dims)

  return (
    <article className="ux-pcard">
      <div className="ux-pcard-media-wrap">
        <Link className="ux-pcard-media" href={`/product/${p.slug}`} aria-label={p.name} prefetch={false} onClick={rememberCatalogOrigin}>
          <div className="ux-poster-head">
            <span className="ux-poster-kind">{posterTitle(p)}</span>
            {formatText && <span className={`ux-tag-format ${formatTone}`}>{formatText}</span>}
          </div>

          <div className={`ux-poster-body${specs.length === 0 ? ' no-specs' : ''}`}>
            <div
              className="ux-media-photo"
              style={
                p.imgScale
                  ? ({
                      '--img-scale': p.imgScale[0],
                      '--img-x': `${p.imgScale[1]}%`,
                      '--img-y': `${p.imgScale[2]}%`,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              <ProductImage img={p.img} alt={p.name} cat={p.cat} eager={eager} />
            </div>
          </div>
        </Link>
        {(specs.length > 0 || p.sku) && (
          <div className="ux-poster-bottom">
            {specs.length > 0 && (
              <div className="ux-poster-specs">
                {specs.map((val, i) => (
                  <span key={val} className={`ux-spec-pill${i === 0 ? ' lead' : ''}`}>
                    {val}
                  </span>
                ))}
              </div>
            )}
            {p.sku && <SkuCopy sku={p.sku} variant="poster" />}
          </div>
        )}
      </div>

      <div className="ux-pcard-body">
        <CardPrice price={p.price} unit={p.unit} step={p.step} old={p.old} sale={p.sale} />
        <Link href={`/product/${p.slug}`} className="ux-pcard-name" prefetch={false} onClick={rememberCatalogOrigin}>
          {p.name}
        </Link>
        <CartActionButton s={p.slug} minOrder={p.minOrder} step={p.step} unit={p.unit} className="btn-block" />
      </div>
    </article>
  )
}

export function ProductGrid({ items, cols = 5, eagerFirst = 0 }: { items: CardItem[]; cols?: 3 | 4 | 5; eagerFirst?: number }) {
  return (
    <div className={`grid cols-${cols} pgrid ux-pgrid`}>
      {items.map((p, i) => (
        <ProductCard key={p.slug} p={p} eager={i < eagerFirst} />
      ))}
    </div>
  )
}
