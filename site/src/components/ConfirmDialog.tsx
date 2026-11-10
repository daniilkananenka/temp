'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

type Options = {
  title: string
  text?: React.ReactNode
  ok?: string
  cancel?: string
  /** Необратимое действие: красная кнопка, фокус на «Отмене» */
  danger?: boolean
}
type Request = Options & { resolve: (ok: boolean) => void }

let open: ((r: Request) => void) | null = null
/** Длительность исчезновения — как в CSS (.modal[data-closing]) */
const CLOSE_MS = 160

/** Подтверждение в стиле сайта вместо window.confirm. Возвращает true, если нажали основную кнопку. */
export function confirmDialog(o: Options): Promise<boolean> {
  return new Promise((resolve) => (open ? open({ ...o, resolve }) : resolve(false)))
}

/** Один экземпляр на приложение — подключён в layout. */
export function DialogHost() {
  const [req, setReq] = useState<Request | null>(null)
  const [closing, setClosing] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    open = (r) =>
      setReq((prev) => {
        prev?.resolve(false)
        return r
      })
    return () => {
      open = null
    }
  }, [])

  useEffect(() => {
    const d = ref.current
    if (req && d && !d.open) {
      setClosing(false)
      d.showModal()
    }
  }, [req])

  // Сначала проигрываем исчезновение окна и затемнения, потом закрываем dialog
  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => {
      ref.current?.close()
      setReq(null)
      setClosing(false)
    }, CLOSE_MS)
    return () => clearTimeout(t)
  }, [closing])

  const close = (ok: boolean) => {
    if (closing) return
    req?.resolve(ok)
    setClosing(true)
  }

  return (
    <dialog
      ref={ref}
      className="modal"
      data-closing={closing || undefined}
      aria-labelledby={`${id}-t`}
      aria-describedby={req?.text ? `${id}-d` : undefined}
      onCancel={(e) => {
        e.preventDefault()
        close(false)
      }}
      // Клик по затемнению вокруг окна — как «Отмена»
      onClick={(e) => e.target === ref.current && close(false)}
    >
      {req && (
        <form
          className="modal-body"
          onSubmit={(e) => {
            e.preventDefault()
            close(true)
          }}
        >
          <h2 className="h3" id={`${id}-t`}>
            {req.title}
          </h2>
          {req.text && (
            <p className="muted" id={`${id}-d`}>
              {req.text}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => close(false)} autoFocus={req.danger}>
              {req.cancel ?? 'Отмена'}
            </button>
            <button type="submit" className={`btn ${req.danger ? 'btn-bad' : 'btn-primary'}`} autoFocus={!req.danger}>
              {req.ok ?? 'Да'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
