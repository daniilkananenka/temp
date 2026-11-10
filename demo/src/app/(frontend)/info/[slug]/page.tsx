import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import type { Page } from '@/payload-types'
import { Icon } from '@/components/Icon'
import { RequestForm } from '@/components/RequestForm'
import { getCustomer, getPayloadClient, getRegion } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

async function getPage(slug: string) {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return res.docs[0] as Page | undefined
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug)
  return page ? { title: page.title, description: page.lead ?? undefined } : { title: 'Страница не найдена' }
}

export default async function InfoPage({ params }: Props) {
  const page = await getPage((await params).slug)
  if (!page) notFound()
  const region = await getRegion()
  const customer = await getCustomer()
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Навигация">
        <Link href="/">Главная</Link>
        <span>/</span>
        <span>{page.title}</span>
      </nav>
      <div className="section" style={{ paddingTop: 20 }}>
        <div className="eyebrow">Amina · {region.name}</div>
        <h1 style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', margin: '8px 0 12px', maxWidth: '22ch' }}>{page.title}</h1>
        {page.lead && <p className="muted" style={{ fontSize: 17, maxWidth: '60ch' }}>{page.lead}</p>}
        <div className="info-grid">
          <div className="prose">{page.content && <RichText data={page.content} />}</div>
          <div className="stack" style={{ gap: 14 }}>
            {page.showRegionTerms && (
              <>
                <div className="panel">
                  <h3>Доставка · {region.name}</h3>
                  <div className="stack" style={{ gap: 10 }}>
                    {(region.deliveryMethods ?? []).map((d) => (
                      <div key={d.code}>
                        <b>{d.title}</b>
                        {d.note && <div className="small muted">{d.note}</div>}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="panel">
                  <h3>Оплата</h3>
                  <div className="stack" style={{ gap: 10 }}>
                    {(region.paymentMethods ?? []).map((m) => (
                      <div key={m.title}>
                        <b>{m.title}</b>
                        {m.note && <div className="small muted">{m.note}</div>}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="panel">
                  <h3>Склады</h3>
                  {(region.warehouses ?? []).map((w) => (
                    <div key={w.address} className="small" style={{ marginBottom: 8 }}>
                      <b>{w.title}</b>
                      <div className="iline muted"><Icon name="pin" size={13} /><span>{w.address}</span></div>
                      {w.hours && <div className="iline muted"><Icon name="clock" size={13} /><span>{w.hours}</span></div>}
                    </div>
                  ))}
                </div>
              </>
            )}
            {page.showCustomForm && (
              <div className="panel">
                <h3>Заявка на изготовление</h3>
                <RequestForm
                  type="custom"
                  subject="Изготовление на заказ"
                  source={`/info/${page.slug}`}
                  withCompany
                  withMessage
                  messageLabel="Что изготовить: изделие, материал, тираж, сроки"
                  loggedIn={Boolean(customer)}
                  defaults={customer ? { name: customer.contactName ?? '', phone: customer.phone ?? '', email: customer.email, company: customer.company } : undefined}
                />
              </div>
            )}
            {!page.showRegionTerms && !page.showCustomForm && (
              <div className="panel">
                <h3>{region.legalEntity}</h3>
                <p className="small muted">{region.legalDetails}</p>
                {(region.warehouses ?? []).map((w) => (
                  <p key={w.address} className="small" style={{ marginTop: 8 }}>
                    <b>{w.title}:</b> {w.address}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
