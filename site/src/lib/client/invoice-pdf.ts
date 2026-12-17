'use client'

import { buyerTitle, companyTitle, type Company, type Order } from '@/lib/model'
import { fmtOrderDate } from '@/lib/order-ui'
import { fmtQty } from '@/lib/pricing'
import { SITE } from '@/lib/site'

const fmtAmount = (v: number) =>
  v.toLocaleString('ru-RU', { minimumFractionDigits: SITE.digits, maximumFractionDigits: SITE.digits })

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const out: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (ctx.measureText(next).width <= maxW || !line) {
      line = next
    } else {
      out.push(line)
      line = w
    }
  }
  if (line) out.push(line)
  return out.length ? out : ['']
}

/** Оборачивает JPEG-байты в валидный одностраничный PDF 1.4 формата A4 (595×842 pt). */
function jpegToPdf(jpegBytes: Uint8Array, imgW: number, imgH: number): Blob {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let len = 0

  const pushStr = (s: string) => {
    const b = enc.encode(s)
    parts.push(b)
    len += b.length
  }
  const pushBytes = (b: Uint8Array) => {
    parts.push(b)
    len += b.length
  }
  const startObj = (n: number) => {
    offsets[n] = len
    pushStr(`${n} 0 obj\n`)
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')

  startObj(1)
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  startObj(2)
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n')

  const pw = 595.28
  const ph = 841.89
  startObj(3)
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw.toFixed(2)} ${ph.toFixed(2)}] ` +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
  )

  startObj(4)
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  )
  pushBytes(jpegBytes)
  pushStr('\nendstream\nendobj\n')

  const drawCmd = `q\n${pw.toFixed(2)} 0 0 ${ph.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`
  startObj(5)
  pushStr(`<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`)

  const xrefPos = len
  pushStr('xref\n0 6\n0000000000 65535 f \n')
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`)

  return new Blob(parts as BlobPart[], { type: 'application/pdf' })
}

/**
 * Генерирует и сразу скачивает PDF-счёт на оплату без перехода на отдельную страницу.
 */
export function downloadInvoicePdf(order: Order, company?: Company) {
  if (typeof window === 'undefined' || !order.invoice) return

  const W = 1240
  const H = 1754
  const pad = 80
  const contentW = W - pad * 2
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Белый лист A4
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  const sans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
  let y = 84

  // Шапка бренда
  ctx.fillStyle = '#00874b'
  ctx.font = `800 30px ${sans}`
  ctx.fillText('AMINA', pad, y)
  ctx.fillStyle = '#6b7280'
  ctx.font = `500 18px ${sans}`
  ctx.fillText(SITE.domain, W - pad - ctx.measureText(SITE.domain).width, y)
  y += 22
  ctx.strokeStyle = '#e5e8ef'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(pad, y)
  ctx.lineTo(W - pad, y)
  ctx.stroke()
  y += 42

  // Поставщик и покупатель
  const drawParty = (label: string, text: string) => {
    ctx.fillStyle = '#141920'
    ctx.font = `700 20px ${sans}`
    ctx.fillText(label, pad, y)
    y += 28
    ctx.fillStyle = '#374151'
    ctx.font = `400 19px ${sans}`
    for (const ln of wrapLines(ctx, text, contentW)) {
      ctx.fillText(ln, pad, y)
      y += 26
    }
    y += 14
  }

  drawParty('Поставщик', `${SITE.legalEntity}, ${SITE.legalDetails}. ${SITE.bank}`)

  const buyerText = company
    ? `${companyTitle(company)}, ${SITE.taxIdLabel} ${company.taxId}, ${company.address}` +
      `${company.bankAccount ? `, р/с ${company.bankAccount}` : ''}` +
      `${company.bankName ? ` в ${company.bankName}` : ''}` +
      `${company.bic ? `, БИК ${company.bic}` : ''}`
    : `${buyerTitle(order)}${order.person?.phone ? `, тел. ${order.person.phone}` : ''}`
  drawParty('Покупатель', buyerText)

  y += 14
  // Заголовок счёта
  ctx.fillStyle = '#141920'
  ctx.font = `800 32px ${sans}`
  ctx.fillText(`Счёт на оплату № ${order.invoice.number} от ${fmtOrderDate(order.invoice.issuedAt)}`, pad, y)
  y += 34

  ctx.fillStyle = '#4b5563'
  ctx.font = `500 19px ${sans}`
  const basis =
    `Основание: заказ ${order.number}` +
    `${order.po ? `, заявка покупателя № ${order.po}` : ''}` +
    `${company?.contract ? `, договор ${company.contract}` : ''}`
  ctx.fillText(basis, pad, y)
  y += 38

  // Таблица товаров
  const cols = [
    { x: pad, w: 50, align: 'left' as const, title: '№' },
    { x: pad + 50, w: 550, align: 'left' as const, title: 'Наименование' },
    { x: pad + 600, w: 120, align: 'right' as const, title: 'Кол-во' },
    { x: pad + 720, w: 70, align: 'center' as const, title: 'Ед.' },
    { x: pad + 790, w: 140, align: 'right' as const, title: `Цена, ${SITE.currency}` },
    { x: pad + 930, w: 150, align: 'right' as const, title: `Сумма, ${SITE.currency}` },
  ]

  const drawCell = (text: string, c: (typeof cols)[number], rowY: number, bold = false) => {
    ctx.font = `${bold ? 700 : 400} 18px ${sans}`
    const tw = ctx.measureText(text).width
    let tx = c.x + 8
    if (c.align === 'right') tx = c.x + c.w - 8 - tw
    else if (c.align === 'center') tx = c.x + (c.w - tw) / 2
    ctx.fillText(text, tx, rowY)
  }

  // Шапка таблицы
  ctx.fillStyle = '#f3f5f8'
  ctx.fillRect(pad, y, contentW, 44)
  ctx.strokeStyle = '#d1d5db'
  ctx.lineWidth = 1.5
  ctx.strokeRect(pad, y, contentW, 44)
  ctx.fillStyle = '#141920'
  for (const c of cols) drawCell(c.title, c, y + 28, true)
  y += 44

  // Строки товаров
  for (let i = 0; i < order.lines.length; i++) {
    const l = order.lines[i]
    const label = `${l.print ?? l.name}${l.sku ? ` (${l.sku})` : ''}`
    ctx.font = `400 18px ${sans}`
    const nameLines = wrapLines(ctx, label, cols[1].w - 16)
    const rowH = Math.max(42, nameLines.length * 24 + 18)

    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    ctx.strokeRect(pad, y, contentW, rowH)

    ctx.fillStyle = '#141920'
    drawCell(String(i + 1), cols[0], y + 27)
    nameLines.forEach((nl, idx) => {
      ctx.font = `400 18px ${sans}`
      ctx.fillText(nl, cols[1].x + 8, y + 27 + idx * 24)
    })
    drawCell(fmtQty(l.qty), cols[2], y + 27)
    drawCell(l.unit, cols[3], y + 27)
    drawCell(fmtAmount(l.price), cols[4], y + 27)
    drawCell(fmtAmount(l.total), cols[5], y + 27)
    y += rowH
  }

  if (order.discount > 0) {
    ctx.strokeStyle = '#e5e7eb'
    ctx.strokeRect(pad, y, contentW, 42)
    ctx.fillStyle = '#374151'
    ctx.font = `500 18px ${sans}`
    ctx.fillText(`Скидка по договору ${order.discountPct}%`, cols[1].x + 8, y + 27)
    drawCell(`-${fmtAmount(order.discount)}`, cols[5], y + 27, true)
    y += 42
  }

  // Итого
  ctx.fillStyle = '#eefaf3'
  ctx.fillRect(pad, y, contentW, 48)
  ctx.strokeStyle = '#bfe6cf'
  ctx.lineWidth = 1.5
  ctx.strokeRect(pad, y, contentW, 48)
  ctx.fillStyle = '#141920'
  ctx.font = `800 20px ${sans}`
  ctx.fillText('Итого к оплате', pad + 14, y + 31)
  const totalStr = `${fmtAmount(order.total)} ${SITE.currency}`
  ctx.fillText(totalStr, W - pad - 14 - ctx.measureText(totalStr).width, y + 31)
  y += 80

  // Условия оплаты
  ctx.fillStyle = '#4b5563'
  ctx.font = `400 18px ${sans}`
  const terms =
    `Счёт сформирован автоматически по заказу ${order.number}. ` +
    `Доставка в счёт не входит${order.delivery.cost ? ': оплачивается перевозчику при получении' : ''}. ` +
    (order.payment === 'deferral'
      ? `Оплата в течение ${order.deferralDays} календарных дней с даты отгрузки${order.invoice.dueAt ? `, до ${fmtOrderDate(order.invoice.dueAt)}` : ''}.`
      : `Счёт действителен до ${order.invoice.dueAt ? fmtOrderDate(order.invoice.dueAt) : fmtOrderDate(order.invoice.issuedAt)}. Отгрузка после поступления оплаты.`)
  for (const ln of wrapLines(ctx, terms, contentW)) {
    ctx.fillText(ln, pad, y)
    y += 26
  }

  // Подписи
  y = Math.max(y + 70, H - 220)
  const drawSign = (who: string, sy: number) => {
    ctx.fillStyle = '#141920'
    ctx.font = `600 19px ${sans}`
    ctx.fillText(who, pad, sy)
    ctx.strokeStyle = '#6b7280'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(pad + 260, sy)
    ctx.lineTo(pad + 560, sy)
    ctx.moveTo(pad + 610, sy)
    ctx.lineTo(W - pad, sy)
    ctx.stroke()
    ctx.fillStyle = '#9ca3af'
    ctx.font = `400 14px ${sans}`
    ctx.fillText('подпись', pad + 380, sy + 18)
    ctx.fillText('расшифровка подписи', pad + 740, sy + 18)
  }
  drawSign('Руководитель', y)
  drawSign('Главный бухгалтер', y + 72)

  // Кодируем JPEG -> PDF и запускаем скачивание
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
  const b64 = dataUrl.split(',')[1] ?? ''
  const bin = atob(b64)
  const jpegBytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) jpegBytes[i] = bin.charCodeAt(i)

  const pdfBlob = jpegToPdf(jpegBytes, W, H)
  const url = URL.createObjectURL(pdfBlob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Счет_${order.invoice.number.replace(/[^\w.-]+/g, '_')}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
