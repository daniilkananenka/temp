'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { collectionState, STATE_LABEL, type Collection } from '@/lib/cms'
import { reorderCollections, useCollections } from '@/lib/client/cms'
import { accentStyle, collectionHref, CollectionCover } from '../collections'
import { Icon } from '../Icon'
import { useSortable } from './sortable'


const placement = (c: Collection) => (c.home ? 'главная и каталог' : 'только каталог')

/** Список подборок: статус, где показывается, порядок. Порядок списка = порядок на сайте. */
export function CollectionList() {
  const all = useCollections()
  const router = useRouter()
  const sort = useSortable(
    all.map((c) => c.id),
    reorderCollections,
  )
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Подборки</h1>
          <p>
            Готовые наборы товаров под задачу, сезон или тренд: «Всё для клубники», «Теплица и парник», «Старт сезона рассады».
            Опубликованная подборка появляется в каталоге и в меню каталога, а по желанию — на главной. Порядок списка — порядок на сайте:
            первая из отмеченных «На главной» показывается крупно. Перетащите подборку за ручку слева, чтобы поменять порядок.
          </p>
        </div>
        <Link className="btn btn-primary" href="/admin/collection?new=1">
          <Icon name="plus" size={15} /> Новая подборка
        </Link>
      </div>

      {all.length === 0 ? (
        <div className="panel empty">
          <h3>Подборок пока нет</h3>
          <p className="muted">Соберите первую: название, товары, где показывать</p>
        </div>
      ) : (
        <ul className={`adm-list${sort.dragging ? ' is-sorting' : ''}`}>
          {all.map((c) => {
            const st = STATE_LABEL[collectionState(c)]
            return (
              <li key={c.id} className="adm-row" {...sort.row(c.id)} onClick={() => router.push(`/admin/collection?id=${c.id}`)}>
                <button type="button" className="adm-grip" {...sort.handle(c.id)}>
                  <Icon name="grip" size={18} />
                </button>
                <span className="adm-row-cover" style={accentStyle(c)}>
                  <CollectionCover c={c} />
                </span>
                <span className="adm-row-main">
                  <span className="adm-row-title">
                    <Link href={`/admin/collection?id=${c.id}`} onClick={(e) => e.stopPropagation()}>
                      {c.title}
                    </Link>
                    <span className={st.tone}>{st.label}</span>
                  </span>
                  <span className="small muted">
                    {c.items.length} тов. · {placement(c)}
                  </span>
                </span>
                <span className="adm-row-actions" onClick={(e) => e.stopPropagation()}>
                  <a className="icon-btn-sm" href={`${collectionHref(c)}&preview=1`} target="_blank" rel="noopener" aria-label="Посмотреть на сайте" title="Посмотреть на сайте">
                    <Icon name="eye" size={15} />
                  </a>
                  <Link className="btn btn-ghost btn-sm" href={`/admin/collection?id=${c.id}`}>
                    <Icon name="edit" size={14} /> Изменить
                  </Link>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
