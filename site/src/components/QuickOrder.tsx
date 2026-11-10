'use client'

import Link from 'next/link'
import React, { useMemo, useState } from 'react'
import { addToCart } from '@/lib/client/cart'
import { findBySku, useCatalogIndex } from '@/lib/client/catalog-index'
import { useRegion } from '@/lib/client/region'
import { formatMoney, fmtQty, normalizeQty, unitPrice } from '@/lib/pricing'
import { Icon } from './Icon'

/** Строки «артикул количество» — как копируют из Excel, 1С или письма. */
function parse(text: string) {
  return text
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.+?)[\s;,\t]+(\d[\d\s]*)\s*(шт|упак|рулон|компл)?\.?$/i)
      return m ? { sku: m[1].trim(), qty: Number(m[2].replace(/\s/g, '')), line } : { sku: line, qty: 0, line }
    })
}

export function QuickAdd({ compact = false }: { compact?: boolean }) {
  const idx = useCatalogIndex()
  const region = useRegion()
  const [text, setText] = useState('')
  const [added, setAdded] = useState(0)
  const rows = useMemo(
    () =>
      idx
        ? parse(text).map((r) => {
            const it = findBySku(idx, r.sku)
            const qty = it ? normalizeQty(r.qty || it.m, it.m, it.st) : 0
            return { ...r, orig: r.qty, it, qty, adjusted: Boolean(it && r.qty && qty !== r.qty) }
          })
        : [],
    [text, idx],
  )
  const ok = rows.filter((r) => r.it?.p)

  return (
    <div className="stack quick">
      <div className="field">
        <label htmlFor="qo-text">Артикул и количество, по одному в строке</label>
        <textarea
          id="qo-text"
          className="input mono"
          rows={compact ? 3 : 7}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setAdded(0)
          }}
          placeholder={'IC-35b 700\nFP-11 5000\nIC-1; 2000'}
        />
        <span className="hint">Можно вставить столбцы прямо из Excel. Количество округлится до минимальной партии и кратности упаковки</span>
      </div>
      {rows.length > 0 && (
        <ul className="qo-rows">
          {rows.map((r, i) => (
            <li key={i} className={r.it ? (r.it.p ? 'ok' : 'warn') : 'bad'}>
              <Icon name={r.it ? (r.it.p ? 'check' : 'info') : 'alert'} size={14} />
              {r.it ? (
                <>
                  <span className="qo-name">
                    <b className="mono">{r.it.k}</b> {r.it.n}
                  </span>
                  <span className="mono">
                    {fmtQty(r.qty)} {r.it.u}
                    {r.adjusted && <span className="tiny dim"> (было {fmtQty(r.orig)})</span>}
                  </span>
                  <span className="mono">{r.it.p ? formatMoney(unitPrice(r.it.p[region], r.qty, region) * r.qty, region) : 'цена по запросу'}</span>
                </>
              ) : (
                <span className="qo-name">
                  «{r.sku}» не найден в каталоге
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!ok.length}
          onClick={() => {
            addToCart(ok.map((r) => ({ s: r.it!.s, q: r.qty })), 'quick_order')
            setAdded(ok.length)
            setText('')
          }}
        >
          <Icon name="cart" size={15} /> Добавить {ok.length ? `${ok.length} поз.` : ''} в корзину
        </button>
        {added > 0 && (
          <span className="small good">
            Добавлено {added} поз. {!compact && <Link className="link" href="/cart">Перейти в корзину →</Link>}
          </span>
        )}
      </div>
    </div>
  )
}
