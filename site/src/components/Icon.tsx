import React from 'react'

const P: Record<string, React.ReactNode> = {
  search: <path d="M11 11l4 4M7 12.5A5.5 5.5 0 1 0 7 1.5a5.5 5.5 0 0 0 0 11z" />,
  cart: (
    <>
      <path d="M1.5 1.5h2l1.6 9.2a1 1 0 0 0 1 .8h7a1 1 0 0 0 1-.8l1.3-6.2H4.2" />
      <circle cx="7" cy="14.6" r="1.1" />
      <circle cx="13.2" cy="14.6" r="1.1" />
    </>
  ),
  user: (
    <>
      <circle cx="8" cy="5.2" r="3" />
      <path d="M2 15c0-3.3 2.7-5.2 6-5.2s6 1.9 6 5.2" />
    </>
  ),
  calc: (
    <>
      <rect x="2.5" y="1.5" width="11" height="13" rx="1.5" />
      <path d="M5 5h6M5 8h2M9 8h2M5 11h2M9 11h2" />
    </>
  ),
  truck: (
    <>
      <path d="M1.5 3.5h9v7h-9zM10.5 6h3l1.5 2v2.5h-4.5" />
      <circle cx="4" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
    </>
  ),
  shield: <path d="M8 1.5l5.5 2v4c0 4-3 6.5-5.5 7.5C5.5 14 2.5 11.5 2.5 7.5v-4zM5.6 8l1.6 1.6L10.5 6" />,
  check: <path d="M3 8.5l3.2 3.2L13 4.5" />,
  chev: <path d="M6 3l5 5-5 5" />,
  bell: <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1.2 1.5H2.8zM6.5 14.5a1.5 1.5 0 0 0 3 0" />,
  phone: <path d="M3.2 1.8h2.5l1.2 3-1.6 1.1a8 8 0 0 0 4.8 4.8l1.1-1.6 3 1.2v2.5a1.4 1.4 0 0 1-1.5 1.4A12.6 12.6 0 0 1 1.8 3.3a1.4 1.4 0 0 1 1.4-1.5z" />,
  doc: <path d="M4 1.5h5l3 3v10H4zM9 1.5v3h3M6 8h4M6 11h4" />,
  bolt: <path d="M9 1.5L3 9h4l-1 5.5L13 7H9z" />,
  factory: <path d="M1.5 14.5v-7l4 2.5V7.5l4 2.5V7.5l4 2.5v4.5zM1.5 14.5h13" />,
  grid: <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />,
  pin: (
    <>
      <path d="M8 1.5c2.5 0 4.5 2 4.5 4.5 0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5z" />
      <circle cx="8" cy="6" r="1.6" />
    </>
  ),
  box: <path d="M8 1.5l6 3v7l-6 3-6-3v-7zM2 4.5l6 3 6-3M8 7.5v7" />,
  mail: <path d="M1.5 3.5h13v9h-13zM1.5 4l6.5 5 6.5-5" />,
  clock: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 4.5V8l2.5 1.5" />
    </>
  ),
  logout: <path d="M6 2.5H2.5v11H6M10.5 5L13.5 8l-3 3M13.5 8H6" />,
  filter: <path d="M2 3h12M4.5 8h7M7 13h2" />,
  close: <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />,
  clip: <path d="M13 7.5l-5.3 5.3a3.2 3.2 0 01-4.5-4.5L8.7 2.8a2.1 2.1 0 013 3L6.2 11.3a1.1 1.1 0 01-1.5-1.5L9.5 5" />,
  repeat: <path d="M2.5 6.5A5.5 5.5 0 0 1 13 5M13.5 9.5A5.5 5.5 0 0 1 3 11M13 1.5V5H9.5M3 14.5V11h3.5" />,
  building: <path d="M2.5 14.5v-12h7v12M9.5 6.5h4v8M1.5 14.5h13M4.5 5h2M4.5 8h2M4.5 11h2M11.5 9h0M11.5 11.5h0" />,
  wallet: (
    <>
      <path d="M2 4.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zM2 4.5l8.5-3 1 3" />
      <circle cx="11" cy="9" r="0.9" />
    </>
  ),
  alert: <path d="M8 1.8l6.5 12H1.5zM8 6.3v3.5M8 11.8v.1" />,
  info: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 7.3v4M8 4.8v.1" />
    </>
  ),
  plus: <path d="M8 2.5v11M2.5 8h11" />,
  grip: (
    <>
      <circle cx="6" cy="3.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="10" cy="3.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="6" cy="8" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="10" cy="8" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="6" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="10" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  up: <path d="M8 13.5v-11M3.5 7L8 2.5 12.5 7" />,
  down: <path d="M8 2.5v11M3.5 9L8 13.5 12.5 9" />,
  eye: (
    <>
      <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z" />
      <circle cx="8" cy="8" r="2" />
    </>
  ),
  image: (
    <>
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
      <circle cx="5.5" cy="6" r="1.2" />
      <path d="M14.5 11l-3.5-3.5-6.5 6" />
    </>
  ),
  layers: <path d="M8 1.5l6.5 3.5L8 8.5 1.5 5 8 1.5zM1.5 8L8 11.5 14.5 8M1.5 11L8 14.5 14.5 11" />,
  external: <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />,
  minus: <path d="M2.5 8h11" />,
  edit: <path d="M10.5 2.5l3 3-8 8H2.5v-3zM9 4l3 3" />,
  download: <path d="M8 2v8.5M4.5 7L8 10.5 11.5 7M2.5 13.5h11" />,
  print: <path d="M4 6V1.5h8V6M4 11.5H2.5V6h11v5.5H12M4 9.5h8v5H4z" />,
  list: <path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h0M2.5 8h0M2.5 12h0" />,
  map: (
    <>
      <path d="M1.5 3.5l4.2-1.5 4.6 1.5 4.2-1.5v10.5l-4.2 1.5-4.6-1.5-4.2 1.5z" />
      <path d="M5.7 2v10.5M10.3 3.5V14" />
    </>
  ),
  home: <path d="M2 7.5L8 2l6 5.5M3.5 6.5v8h9v-8M6.5 14.5v-4h3v4" />,
  copy: <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />,
  trash: <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 10h6.6L12 4" />,
  arrow: <path d="M2.5 8h11M9 3.5L13.5 8 9 12.5" />,
  back: <path d="M13.5 8h-11M7 3.5L2.5 8 7 12.5" />,
  chat: <path d="M2 3h12v8H6l-3 2.5V11H2z" />,
  upload: <path d="M8 10.5V2M4.5 5.5L8 2l3.5 3.5M2.5 13.5h11" />,
  menu: <path d="M2 4h12M2 8h12M2 12h12" />,
  spark: <path d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4M3.5 3.5l2 2M10.5 10.5l2 2M12.5 3.5l-2 2M5.5 10.5l-2 2" />,
  sliders: (
    <>
      <path d="M2 3.5h12M2 8h12M2 12.5h12" />
      <circle cx="5" cy="3.5" r="1.4" fill="currentColor" />
      <circle cx="11" cy="8" r="1.4" fill="currentColor" />
      <circle cx="6" cy="12.5" r="1.4" fill="currentColor" />
    </>
  ),
  chevDown: <path d="M3.5 6l4.5 4.5L12.5 6" />,
  strawberry: (
    <>
      <path d="M8 4.2c3 0 5 1.8 4.4 4.8-.6 2.8-2.6 5.2-4.4 5.5-1.8-.3-3.8-2.7-4.4-5.5C3 6 5 4.2 8 4.2z" />
      <path d="M5.4 3.6c1 .8 2 .8 2.6.6.6.2 1.6.2 2.6-.6M8 1.8v2.2" />
      <circle cx="6.5" cy="8" r="0.4" fill="currentColor" stroke="none" />
      <circle cx="9.5" cy="8" r="0.4" fill="currentColor" stroke="none" />
      <circle cx="8" cy="10.8" r="0.4" fill="currentColor" stroke="none" />
    </>
  ),
  blueberry: (
    <>
      <circle cx="6.2" cy="9.5" r="4" />
      <path d="M4.8 6.2L6.2 5l1.4 1.2" />
      <circle cx="11.2" cy="7.5" r="3" />
      <path d="M10.2 5l1-1 1 1" />
    </>
  ),
  greenhouse: (
    <>
      <path d="M2.5 14V7.5a5.5 5.5 0 0 1 11 0V14M1.5 14h13M8 2v12M2.8 8.5h10.4" />
    </>
  ),
  sprout: (
    <>
      <path d="M8 14V7.5" />
      <path d="M8 8.5c0-3 2.5-5 5.5-5 0 3-2 5-5.5 5z" />
      <path d="M8 9.5c0-2.5-2-4.2-5-4.2 0 2.5 1.8 4.2 5 4.2z" />
    </>
  ),
  pine: <path d="M8 2l-4 5h2.2l-3.2 4.5h3.5V14h3v-2.5H13L9.8 7H12z" />,
  catPot: <path d="M3 4.5h10M4 4.5l1 9.5h6l1-9.5" />,
  catCassette: <path d="M2 4.5h12v7H2zM2 8h12M6 4.5v7M10 4.5v7" />,
  catPlanter: <path d="M3 6.5h10l-1.5 7.5h-7zM5 6.5c0-2.2 1.3-4 3-4s3 1.8 3 4" />,
  catSoil: (
    <>
      <path d="M4.5 3.5h7l1.5 3v7.5H3V6.5zM3 6.5h10" />
      <circle cx="6.5" cy="10" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="9.5" cy="9.5" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="8" cy="11.8" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  catCover: (
    <>
      <ellipse cx="4.5" cy="8" rx="2" ry="4.5" />
      <path d="M4.5 3.5h7c1.1 0 2 2 2 4.5s-.9 4.5-2 4.5h-7" />
    </>
  ),
  catSupport: <path d="M4 14L8 2l4 12M5.5 9.5h5" />,
  catTools: <path d="M4 2.5v4a2 2 0 0 0 4 0v-4M6 6.5V14M11.5 2.5v11.5M9.5 6h4" />,
  courier: (
    <>
      <path d="M2 4h8v7H2zM10 6h2.8L14 8.2V11h-4" />
      <circle cx="4.5" cy="12" r="1.3" />
      <circle cx="11.5" cy="12" r="1.3" />
    </>
  ),
  route: (
    <>
      <circle cx="4" cy="4" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <path d="M5.7 4H10a2 2 0 0 1 0 4H6a2 2 0 0 0 0 4h4.3" />
    </>
  ),
  post: <path d="M2 4h12v8H2zM2 4.5l6 4.5 6-4.5" />,
  dots: (
    <>
      <circle cx="3.2" cy="8" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12.8" cy="8" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  send: <path d="M14 2L7 9M14 2l-4.5 12.5-2.5-5.5L1.5 6.5z" />,
  card: (
    <>
      <rect x="1.5" y="3.2" width="13" height="9.6" rx="1.6" />
      <path d="M1.5 6.5h13M4.5 10h3" />
    </>
  ),
  crown: <path d="M2.2 12.5h11.6l.7-7-3.5 2.7L8 3.2 5 8.2 1.5 5.5z" />,
}

export function Icon({ name, size = 16, className }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {P[name]}
    </svg>
  )
}

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {/* Правый штрих и вершина «A» */}
      <path d="M16 3L29 29H24.1L13.55 7.9Z" fill="var(--green)" stroke="var(--green)" strokeWidth="0.5" strokeLinejoin="round" />
      {/* Левый штрих «A» с диагональным разрезом */}
      <path d="M12.5 10L14.95 14.9L7.9 29H3Z" fill="var(--green)" stroke="var(--green)" strokeWidth="0.5" strokeLinejoin="round" />
      {/* Внутренний акцентный шеврон */}
      <path d="M16 17L22 29H18.5L16 24L13.5 29H10Z" fill="var(--clay)" stroke="var(--clay)" strokeWidth="0.5" strokeLinejoin="round" />
    </svg>
  )
}

/** Полный вертикальный логотип Amina: знак «Λ» над фирменной надписью «ΛMINΛ», без подложки. */
export function LogoStacked({ height = 46, className }: { height?: number; className?: string }) {
  return (
    <svg width={height} height={height} viewBox="0 0 93 93" aria-label="AMINA" role="img" className={className}>
      {/* Знак «Λ» (пропорции 1:1 с фирменным знаком: ширина 70, высота 66.5) */}
      <path d="M46 0L81 66.5H66.5L38.4 14.4Z" fill="var(--green)" stroke="var(--green)" strokeWidth="0.6" strokeLinejoin="round" />
      <path d="M35.5 19.9L42.75 33.7L25.5 66.5H11Z" fill="var(--green)" stroke="var(--green)" strokeWidth="0.6" strokeLinejoin="round" />
      <path d="M46 37.9L61 66.5H50.2L46 58.5L41.8 66.5H31Z" fill="var(--clay)" stroke="var(--clay)" strokeWidth="0.6" strokeLinejoin="round" />
      {/* Надпись «ΛMINΛ» (ширина 93, высота 20, зазор 5.5) */}
      <g fill="var(--ink)">
        <path d="M0 92L7.7 72H11.8L19.5 92H15.2L9.75 77.2L4.3 92Z" />
        <path d="M21 92L25 72H29L33 84.5L37 72H41L44.5 92H40.5L38.2 78.2L34.6 89.2H31.4L27.8 78.2L25.2 92Z" />
        <path d="M48.5 72H52.5V92H48.5Z" />
        <path d="M56 92V72H60L66.5 85.2V72H70.5V92H66.5L60 78.8V92Z" />
        <path d="M73.5 92L81.2 72H85.3L93 92H88.7L83.25 77.2L77.8 92Z" />
      </g>
    </svg>
  )
}

/** Логотип-название AMINA в фирменном геометрическом стиле (без перекладины у «A»). */
export function LogoWordmark({ height = 17, className }: { height?: number; className?: string }) {
  const width = Math.round((height * 111) / 28)
  return (
    <svg width={width} height={height} viewBox="0 0 111 28" fill="currentColor" aria-label="AMINA" role="img" className={className}>
      {/* A */}
      <path d="M0 26L8.2 2H12.8L21 26H16L10.5 9.2L5 26Z" />
      {/* M */}
      <path d="M24 26V2H29.5L36.5 17.5L43.5 2H49V26H44.2V10.5L38.4 23.5H34.6L28.8 10.5V26Z" />
      {/* I */}
      <path d="M55 2H60V26H55Z" />
      {/* N */}
      <path d="M66 26V2H70.8L82.2 18.2V2H87V26H82.2L70.8 9.8V26Z" />
      {/* A */}
      <path d="M90 26L98.2 2H102.8L111 26H106L100.5 9.2L95 26Z" />
    </svg>
  )
}

/** Линейные пиктограммы для заглушек фото по типу товара. */
const KIND: Record<string, React.ReactNode> = {
  pot: <path d="M14 22h36l-4 30a4 4 0 0 1-4 3.5H22a4 4 0 0 1-4-3.5zM10 16h44v6H10z" />,
  cassette: <path d="M8 18h48v28H8zM8 32h48M20 18v28M32 18v28M44 18v28" />,
  bag: <path d="M18 14h28l4 8v30a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V22zM14 22h36M24 34c4 6 12 6 16 0" />,
  granules: (
    <>
      <path d="M20 12h24l2 6v34a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V18zM18 18h28" />
      <circle cx="27" cy="34" r="2.5" />
      <circle cx="36" cy="30" r="2.5" />
      <circle cx="33" cy="41" r="2.5" />
    </>
  ),
  roll: (
    <>
      <ellipse cx="18" cy="32" rx="8" ry="16" />
      <path d="M18 16h30c4.4 0 8 7.2 8 16s-3.6 16-8 16H18" />
      <ellipse cx="18" cy="32" rx="3" ry="6" />
    </>
  ),
  pin: <path d="M14 18h36M32 18v34M24 18l8-8 8 8" />,
}

export function KindIcon({ kind }: { kind: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {KIND[kind] ?? KIND.pot}
    </svg>
  )
}
