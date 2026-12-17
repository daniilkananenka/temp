'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Icon } from '@/components/Icon'
import { setActiveBuyer, useAccount } from '@/lib/client/auth'
import { addCompany, findCompanyByTaxId } from '@/lib/client/db'
import { egrAddress, egrByName, egrByTaxId, type EgrEntry } from '@/lib/client/egr'
import { toast } from '@/components/Toaster'
import { findInRegistry } from '@/lib/registry'
import { companyTitle } from '@/lib/model'
import { SITE } from '@/lib/site'

const DEMO_PICKS = ['193476520', '592847310', '291834567']

/**
 * Добавление новой организации из Настроек профиля (единый UX с шагом оформления 32:101).
 */
export default function NewCompanyPage() {
  const router = useRouter()
  const { companies } = useAccount()
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<EgrEntry[]>([])
  const [selected, setSelected] = useState<EgrEntry | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const t = q.trim()
  const digits = /^\d+$/.test(t)
  const exact = digits && t.length === 9 ? t : ''
  const nameQ = !digits && t.length >= 2 ? t : ''

  useEffect(() => {
    if (!exact) return
    const existingMine = companies.find((m) => m.taxId === exact)
    if (existingMine) {
      router.replace(`/account/company?id=${encodeURIComponent(existingMine.id)}`)
      return
    }
    let alive = true
    setLoading(true)
    setError('')
    void egrByTaxId(exact).then((r) => {
      if (!alive) return
      setLoading(false)
      if (!r.data) {
        setHits([])
        setSelected(null)
        setError('Организация с таким УНП не найдена')
        return
      }
      setHits([r.data])
      if (r.data.active && !findCompanyByTaxId(r.data.taxId) && !findInRegistry(r.data.taxId)?.onSite) {
        setSelected(r.data)
      } else {
        setSelected(null)
        setError(!r.data.active ? 'Организация не действует' : 'Организация уже добавлена другим пользователем')
      }
    })
    return () => {
      alive = false
    }
  }, [exact, companies, router])

  useEffect(() => {
    if (!nameQ) {
      if (!exact) setHits([])
      return
    }
    let alive = true
    setLoading(true)
    const timer = setTimeout(() => {
      void egrByName(nameQ).then((r) => {
        if (!alive) return
        setLoading(false)
        setHits(r.data.slice(0, 6))
      })
    }, 280)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [nameQ, exact])

  const demoList = useMemo(
    () =>
      DEMO_PICKS.map((id) => findInRegistry(id)).filter((r): r is NonNullable<typeof r> => !!r && !r.state && !r.onSite),
    [],
  )

  const pickItem = async (e: EgrEntry) => {
    const existingMine = companies.find((m) => m.taxId === e.taxId)
    if (existingMine) return router.replace(`/account/company?id=${encodeURIComponent(existingMine.id)}`)
    if (!e.active) return setError('Организация не действует')
    if (findCompanyByTaxId(e.taxId) || findInRegistry(e.taxId)?.onSite) {
      return setError('Организация уже зарегистрирована на сайте')
    }
    setError('')
    const addr = e.address || (await egrAddress(e.taxId))
    setSelected({ ...e, address: addr })
  }

  const handleAdd = () => {
    if (!selected) return
    const created = addCompany({
      form: selected.form,
      name: selected.name,
      taxId: selected.taxId,
      address: selected.address,
    })
    setActiveBuyer(created.id)
    toast(`${companyTitle(created)} добавлена`)
    router.replace(`/account/company?id=${encodeURIComponent(created.id)}`)
  }

  return (
    <div className="ux-new-org-page">
      <div className="ux-appbar">
        <div className="wrap ux-appbar-in">
          <Link className="ux-circle-btn" href="/account/profile" aria-label="Назад в профиль" prefetch={false}>
            <Icon name="back" size={19} />
          </Link>
          <h1 className="ux-appbar-title">Добавьте организацию</h1>
          <span className="ux-tool-spacer" />
        </div>
      </div>

      <div className="wrap ux-new-org-body">
        <input
          className="ux-soft-input lg white"
          placeholder="УНП или название"
          value={q}
          autoFocus
          onChange={(e) => {
            setQ(e.target.value)
            setSelected(null)
            setError('')
          }}
        />

        {loading && <p className="tiny muted">Ищем…</p>}
        {error && <p className="ux-field-err">{error}</p>}

        {selected ? (
          <div className="ux-option-card selected">
            <span className="ux-option-ic accent" aria-hidden="true">
              <Icon name="building" size={20} />
            </span>
            <span className="ux-option-body">
              <b>{companyTitle(selected)}</b>
              <span>
                {SITE.taxIdLabel} {selected.taxId}
              </span>
            </span>
            <span className="ux-picked-check" aria-hidden="true">
              <Icon name="check" size={16} />
            </span>
          </div>
        ) : hits.length > 0 ? (
          <div className="ux-buyer-list">
            {hits.map((e) => (
              <button key={e.taxId} type="button" className="ux-option-card" onClick={() => void pickItem(e)}>
                <span className="ux-option-ic" aria-hidden="true">
                  <Icon name="building" size={20} />
                </span>
                <span className="ux-option-body">
                  <b>{companyTitle(e)}</b>
                  <span>
                    {SITE.taxIdLabel} {e.taxId}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : !t && demoList.length > 0 ? (
          <div className="ux-buyer-list">
            {demoList.map((r) => (
              <button key={r.taxId} type="button" className="ux-option-card" onClick={() => setSelected({ ...r, active: true })}>
                <span className="ux-option-ic" aria-hidden="true">
                  <Icon name="building" size={20} />
                </span>
                <span className="ux-option-body">
                  <b>{companyTitle(r)}</b>
                  <span>
                    {SITE.taxIdLabel} {r.taxId}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="ux-sticky-bar">
        <div className="wrap ux-sticky-bar-in">
          <button type="button" className="ux-primary-cta" disabled={!selected} onClick={handleAdd}>
            Добавить
          </button>
        </div>
      </div>
    </div>
  )
}
