'use client'

import { ACCENT_LIST, ACCENTS } from '@/lib/cms'
import { BANNERS_PLACE, type BannersPlace, type HeroPromo, type Ticker } from '@/lib/cms-content'
import type { LinkTargets, SectionItems } from '@/lib/cms-links'
import { setHome, useHome } from '@/lib/client/cms'
import { HeroPromo as HeroPreview } from '../site/HeroPromo'
import { CoverField, LinkSelect, Switch } from './fields'
import { ProductPicker } from './ProductPicker'

/** Главная: промо на первом экране, бегущая строка и где стоит карусель баннеров. Правки сразу на сайте. */
export function HomeEditor({ targets, sections }: { targets: LinkTargets; sections: SectionItems }) {
  const home = useHome()
  const hero = home.hero
  const t = home.ticker
  const setHero = (p: Partial<HeroPromo>) => setHome({ ...home, hero: { ...hero, ...p } })
  const setTicker = (p: Partial<Ticker>) => setHome({ ...home, ticker: { ...t, ...p } })

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Главная страница</h1>
          <p>Первый экран, бегущая строка над шапкой, новинки и место ленты баннеров. Всё меняется сразу, без программиста.</p>
        </div>
      </div>

      <div className="adm-cols">
        <div className="adm-form">
          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Промо на первом экране</h2>
              <Switch on={hero.on} onChange={(on) => setHero({ on })} />
            </div>
            <p className="small muted">Справа от заголовка сайта: акция, новинка или подборка. Выключено — на его месте фото ходовых товаров</p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="h-eyebrow">Надпись над заголовком</label>
                <input id="h-eyebrow" className="input" value={hero.eyebrow} maxLength={40} placeholder="Акция до 30 ноября" onChange={(e) => setHero({ eyebrow: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="h-cta">Текст кнопки</label>
                <input id="h-cta" className="input" value={hero.cta} maxLength={40} placeholder="Смотреть" onChange={(e) => setHero({ cta: e.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="h-title">Заголовок</label>
                <input id="h-title" className="input" value={hero.title} maxLength={80} onChange={(e) => setHero({ title: e.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="h-text">Текст</label>
                <textarea id="h-text" className="input" rows={2} value={hero.text} maxLength={220} onChange={(e) => setHero({ text: e.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="h-link">Ведёт на</label>
                <LinkSelect id="h-link" value={hero.link} onChange={(link) => setHero({ link })} targets={targets} />
              </div>
            </div>
            <CoverField value={hero.cover} onChange={(cover) => setHero({ cover })} hint="Фото товара без фона ложится на цветную подложку, своё фото — на всю карточку" />
            <div className="field">
              <span className="label">Цвет</span>
              <div className="adm-swatches" role="radiogroup" aria-label="Цвет промо">
                {ACCENT_LIST.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={hero.accent === a} style={{ background: ACCENTS[a].bg, color: ACCENTS[a].ink }} onClick={() => setHero({ accent: a })}>
                    <span style={{ background: ACCENTS[a].dot }} />
                    {ACCENTS[a].label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Бегущая строка</h2>
              <Switch on={t.on} onChange={(on) => setTicker({ on })} />
            </div>
            <p className="small muted">Узкая строка над шапкой на всех страницах: акция, график склада перед праздниками</p>
            <div className="field">
              <label htmlFor="t-text">Текст</label>
              <input id="t-text" className="input" value={t.text} maxLength={160} onChange={(e) => setTicker({ text: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="t-link">Ведёт на</label>
              <LinkSelect id="t-link" value={t.link} onChange={(link) => setTicker({ link })} targets={targets} allowEmpty />
            </div>
          </section>

          <section className="panel stack">
            <div className="adm-h2-row">
              <h2 className="adm-h2">Новинки · {home.novelties.length}</h2>
            </div>
            <p className="small muted">Блок «Новое в каталоге» на главной: до 12 товаров, порядок — перетаскиванием. Пусто — блока нет. Акции на главную попадают сами из раздела «Акции и новости»</p>
            <ProductPicker items={home.novelties} sections={sections} onChange={(novelties) => setHome({ ...home, novelties: novelties.slice(0, 12) })} />
          </section>

          <section className="panel stack">
            <h2 className="adm-h2">Лента баннеров</h2>
            <p className="small muted">Сами баннеры — в разделе «Баннеры». Здесь — где лента стоит на главной</p>
            <div className="stack" role="radiogroup" aria-label="Место ленты баннеров">
              {(Object.keys(BANNERS_PLACE) as BannersPlace[]).map((k) => (
                <label key={k} className="adm-check">
                  <input type="radio" name="bplace" checked={home.bannersPlace === k} onChange={() => setHome({ ...home, bannersPlace: k })} />
                  <span>
                    <b>{BANNERS_PLACE[k]}</b>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="adm-preview" aria-label="Предпросмотр">
          <span className="eyebrow">Промо на первом экране</span>
          <div className="adm-preview-box" inert>
            <HeroPreview fallback={<p className="small muted">Промо выключено: на сайте фото ходовых товаров</p>} />
          </div>
        </aside>
      </div>
    </>
  )
}
