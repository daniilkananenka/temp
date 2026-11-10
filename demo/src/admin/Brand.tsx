import React from 'react'

// size не задан — иконка заполняет контейнер (в навигации Payload он 18×18 px)
const Mark = ({ size }: { size?: number }) => (
  <svg width={size ?? '100%'} height={size ?? '100%'} viewBox="0 0 32 32" aria-hidden="true" style={{ display: 'block' }}>
    <rect width="32" height="32" rx="8" fill="#1d5c3c" />
    <path d="M9 13h14l-1.6 10.4a2 2 0 0 1-2 1.6h-6.8a2 2 0 0 1-2-1.6z" fill="#e9f5ee" />
    <path d="M16 13c0-3 1.6-5 4.4-5.6C20.2 10.4 18.6 12.4 16 13zm0 0c0-2.2-1.2-3.8-3.4-4.3.2 2.3 1.4 3.8 3.4 4.3z" fill="#7fd0a0" />
  </svg>
)

export function Logo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Mark size={44} />
      <div style={{ lineHeight: 1.1 }}>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '.04em' }}>AMINA</div>
        <div style={{ fontSize: 12, opacity: 0.6, letterSpacing: '.08em', textTransform: 'uppercase' }}>
          Управление сайтами BY · RU · KZ
        </div>
      </div>
    </div>
  )
}

export function Icon() {
  return <Mark />
}
