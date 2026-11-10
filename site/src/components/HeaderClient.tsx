'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React, { useEffect, useState, useTransition } from 'react'
import { setRegionAction } from '@/app/(frontend)/actions'
import { track } from './analytics'
import { Icon } from './Icon'

export function RegionSwitch({ current, regions }: { current: string; regions: { code: string; currency: string }[] }) {
  const [pending, start] = useTransition()
  return (
    <div className="region-switch" role="group" aria-label="Страна и валюта" style={{ opacity: pending ? 0.6 : 1 }}>
      {regions.map((r) => (
        <button
          key={r.code}
          type="button"
          aria-pressed={r.code === current}
          aria-label={`${r.code.toUpperCase()}, цены в ${r.currency}`}
          title={`Цены в ${r.currency}`}
          onClick={() =>
            start(async () => {
              await setRegionAction(r.code)
              track('region_switch', { to: r.code })
            })
          }
        >
          {r.code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

export function SearchBox({ id = 'q' }: { id?: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const pathname = usePathname()
  const [q, setQ] = useState(params.get('q') ?? '')
  useEffect(() => {
    if (pathname.startsWith('/catalog')) setQ(params.get('q') ?? '')
  }, [params, pathname])
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        const v = q.trim()
        track('search', { query: v })
        router.push(v ? `/catalog?q=${encodeURIComponent(v)}` : '/catalog')
      }}
    >
      <span className="ic">
        <Icon name="search" size={16} />
      </span>
      <label htmlFor={id} className="sr-only">
        Поиск по каталогу
      </label>
      <input id={id} value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Артикул или название: IC-35, кассета 54, осмокот…" autoComplete="off" />
    </form>
  )
}

/** Клики по телефонам и мессенджерам — отдельные цели аналитики (сейчас не считаются вовсе). */
export function ContactLink({ href, kind, children, className }: { href: string; kind: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} className={className} onClick={() => track('contact_click', { channel: kind })}>
      {children}
    </a>
  )
}
