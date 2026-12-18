'use client'

import { useEffect } from 'react'
import { Icon } from '@/components/Icon'
import { toast } from '@/components/Toaster'
import { useClosingPresence } from '@/components/ui'
import { ensureOrderInvoice, simulatePayment } from '@/lib/client/db'
import { downloadInvoicePdf } from '@/lib/client/invoice-pdf'
import { remainingOf, type Company, type Order } from '@/lib/model'
import { formatMoney } from '@/lib/pricing'
import { SITE } from '@/lib/site'

async function copyPlainText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {}
  try {
    const ta = document.createElement('textarea')
    ta.value = value
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

/**
 * Модальная шторка «Инструкция по оплате»: используется и в списке заказов, на экране профиля и на странице заказа.
 */
export function OrderPayModal({
  order,
  company,
  onClose,
}: {
  order: Order | null
  company?: Company
  onClose: () => void
}) {
  const { shown, closing } = useClosingPresence(order ? { order, company } : null, 160)

  useEffect(() => {
    if (!order) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [order, onClose])

  if (!shown) return null

  const cur = shown.order
  const curCompany = shown.company
  const rem = remainingOf(cur)

  const copyOrderNumber = async () => {
    const ok = await copyPlainText(cur.number)
    toast(ok ? 'Номер заказа скопирован' : cur.number)
  }

  const handleDownloadInvoice = () => {
    const readyOrder = cur.invoice ? cur : ensureOrderInvoice(cur.id) ?? cur
    downloadInvoicePdf(readyOrder, curCompany)
    onClose()
    toast('Счёт скачан')
  }

  return (
    <div className="ux-sheet-backdrop" data-closing={closing || undefined} onClick={onClose}>
      <div
        className="ux-bottom-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Инструкция по оплате"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ux-sheet-head">
          <h2>Инструкция по оплате</h2>
          <button type="button" className="ux-circle-btn" aria-label="Закрыть" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        {cur.payMethod === 'erip' ? (
          <div className="ux-pay-guide">
            <p>Оплатите заказ в интернет-банке или мобильном приложении через систему ЕРИП:</p>
            <div className="ux-pay-step-box">
              <span className="ux-confirm-label">Путь в дереве ЕРИП</span>
              <b>Платежи → Интернет-магазины → A → Amina.by</b>
            </div>
            <div className="ux-pay-kv-row">
              <div>
                <span className="ux-confirm-label">Номер заказа</span>
                <b>{cur.number}</b>
              </div>
              <button type="button" className="ux-tint-pill" onClick={() => void copyOrderNumber()}>
                Скопировать
              </button>
            </div>
            <div className="ux-pay-kv-row">
              <div>
                <span className="ux-confirm-label">Сумма к оплате</span>
                <b>{formatMoney(rem)}</b>
              </div>
            </div>
            <button
              type="button"
              className="ux-primary-cta"
              onClick={() => {
                simulatePayment(cur.id)
                onClose()
                toast('Оплата прошла, заказ передан в сборку')
              }}
            >
              Оплатить {formatMoney(rem)}
            </button>
          </div>
        ) : (
          <div className="ux-pay-guide">
            <p>
              {cur.invoice
                ? `Счёт № ${cur.invoice.number} сформирован. Оплатите по реквизитам с указанием номера заказа в назначении платежа.`
                : 'Оплатите по реквизитам с указанием номера заказа в назначении платежа. Счёт сформируется при скачивании или подтверждении оплаты.'}
            </p>
            <div className="ux-pay-step-box">
              <span className="ux-confirm-label">Получатель и банк</span>
              <b>{SITE.legalEntity}</b>
              <span className="ux-confirm-sub">{SITE.bank}</span>
            </div>
            <div className="ux-pay-kv-row">
              <div>
                <span className="ux-confirm-label">Сумма к оплате</span>
                <b>{formatMoney(rem)}</b>
              </div>
            </div>
            <button type="button" className="ux-primary-cta" onClick={handleDownloadInvoice}>
              Скачать счёт
            </button>
            {(cur.status === 'review' || cur.status === 'invoiced') && rem > 0.005 && (
              <button
                type="button"
                className="ux-tint-cta"
                onClick={() => {
                  simulatePayment(cur.id)
                  onClose()
                  toast('Оплата поступила, заказ передан в сборку')
                }}
              >
                Подтвердить оплату
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
