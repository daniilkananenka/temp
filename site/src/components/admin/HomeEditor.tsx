'use client'

import type { Ticker } from '@/lib/cms-content'
import type { LinkTargets, SectionItems } from '@/lib/cms-links'
import { setHome, useHome } from '@/lib/client/cms'
import { LinkSelect, Switch } from './fields'

/** Главная: бегущая строка над шапкой. Правки сразу на сайте. */
export function HomeEditor({ targets, sections }: { targets: LinkTargets; sections: SectionItems }) {
  const home = useHome()
  const t = home.ticker
  const setTicker = (p: Partial<Ticker>) => setHome({ ...home, ticker: { ...t, ...p } })

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Главная страница</h1>
          <p>Бегущая строка над шапкой. Меняется сразу, без программиста.</p>
        </div>
      </div>

      <div className="adm-cols">
        <div className="adm-form">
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

        </div>

      </div>
    </>
  )
}
