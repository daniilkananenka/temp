/**
 * Полноширинный векторный архитектурно-инженерный чертёж для hero на главной (Amina).
 * 6 реальных позиций Amina выполнены в едином чертёжном стиле: приглушённые
 * полупрозрачные матовые заливки, чёткий контур CAD, пунктирные скрытые рёбра,
 * штриховка разрезов и локальные размерные линии (строго без пересечений).
 *
 * Позиции и фото-референсы:
 * 1. Круглый литой горшок 2 л (single-pot-2l.webp) — с CAD-разрезом A–A и проекцией дна
 * 2. Минипарник (41c8286bb72d.webp) — разнесённая изометрия: поддон + парящая крышка
 * 3. Высокий контейнер для голубики (single-pot-tall.webp) — со шкалой высоты
 * 4. Кассета «Клубника» 2×6 (02046ded313e.webp) — ячейки-трилистники, стаканы, ножки
 * 5. Высокое терракотовое кашпо (5ec6a291807b.webp) — с внутренним тёмным вкладышем
 * 6. Квадратный жёсткий горшок (single-pot-sq-1l.webp) — 5 рёбер, вырезы, арочные ножки
 */

type Pt = { x: number; y: number }

const fmt = (n: number) => n.toFixed(1)
const pt = (p: Pt) => `${fmt(p.x)},${fmt(p.y)}`
const poly = (pts: Pt[]) => pts.map(pt).join(' ')
const linePath = (a: Pt, b: Pt) => `M${pt(a)} L${pt(b)}`

export function HeroBlueprint() {
  // =========================================================================
  // 1. Круглый литой горшок (single-pot-2l.webp) — разрез A–A + проекция дна
  // =========================================================================
  const rp = {
    cx: 174,
    yRim: 186,
    ySkirt: 205,
    yBase: 324,
    rxRim: 54,
    ryRim: 9.4,
    rxSkirt: 52,
    rySkirt: 9.0,
    rxWallTop: 48.2,
    rxBase: 36,
    ryBase: 6.5,
    wallThick: 4.8,
    rimThick: 5.6,
  }
  const rpSlope = (rp.rxWallTop - rp.rxBase) / (rp.yBase - rp.ySkirt)
  const rpRxAt = (y: number) => rp.rxWallTop - (y - rp.ySkirt) * rpSlope
  const rpSkirtYAt = (dx: number) =>
    rp.ySkirt + rp.rySkirt * Math.sqrt(Math.max(0, 1 - (dx / rp.rxSkirt) ** 2))
  const rpWallJoinY = rpSkirtYAt(rp.rxWallTop)

  // Контур сечения левой стенки (точный угол конуса)
  const rpCutPoly: Pt[] = [
    { x: rp.cx - rp.rxRim, y: rp.yRim },
    { x: rp.cx - rp.rxRim + rp.rimThick, y: rp.yRim },
    { x: rp.cx - rp.rxWallTop + rp.wallThick, y: rp.ySkirt },
    { x: rp.cx - rp.rxBase + rp.wallThick, y: rp.yBase - 3.5 },
    { x: rp.cx - rp.rxBase + 11.5, y: rp.yBase - 3.5 },
    { x: rp.cx - rp.rxBase + 11.5, y: rp.yBase },
    { x: rp.cx - rp.rxBase, y: rp.yBase },
    { x: rp.cx - rp.rxWallTop, y: rp.ySkirt },
    { x: rp.cx - rp.rxSkirt, y: rp.ySkirt },
  ]
  const rpCutD = `M${rpCutPoly.map(pt).join(' L')} Z`

  // Параллельная штриховка 45° внутри разреза (строго обрезана clipPath)
  const rpHatch: string[] = []
  for (let i = -2; i < 25; i++) {
    const y0 = rp.yRim + i * 6.5
    rpHatch.push(`M${rp.cx - rp.rxRim - 4},${fmt(y0 + 18)} L${rp.cx - rp.rxBase + 22},${fmt(y0 - 8)}`)
  }

  // Вырезы дренажа строго по эллипсу дна (3 видимых спереди)
  const rpNotches = [-0.88, -0.1, 0.72].map((ang) => {
    const halfW = 0.21
    const a1 = ang - halfW
    const a2 = ang + halfW
    const x1 = rp.cx + Math.sin(a1) * rp.rxBase
    const y1 = rp.yBase + Math.cos(a1) * rp.ryBase
    const x2 = rp.cx + Math.sin(a2) * rp.rxBase
    const y2 = rp.yBase + Math.cos(a2) * rp.ryBase
    const h = 14
    const x1t = rp.cx + Math.sin(a1) * rpRxAt(rp.yBase - h)
    const y1t = rp.yBase - h + Math.cos(a1) * rp.ryBase
    const x2t = rp.cx + Math.sin(a2) * rpRxAt(rp.yBase - h)
    const y2t = rp.yBase - h + Math.cos(a2) * rp.ryBase
    return {
      outer: `M${fmt(x1)},${fmt(y1)} L${fmt(x1t)},${fmt(y1t)} Q${fmt((x1t + x2t) / 2)},${fmt((y1t + y2t) / 2 + 1.2)} ${fmt(x2t)},${fmt(y2t)} L${fmt(x2)},${fmt(y2)} Z`,
      floor: `M${fmt(x1)},${fmt(y1)} Q${fmt((x1 + x2) / 2)},${fmt((y1 + y2) / 2 - 2.4)} ${fmt(x2)},${fmt(y2)}`,
    }
  })

  // =========================================================================
  // 2. Минипарник (41c8286bb72d.webp) — разнесённая изометрия
  //    Аккуратно в верхне-левом секторе (выше «горшков» и левее «Производитель»)
  // =========================================================================
  const mpL = 104
  const mpW = 58
  const mpH = 28
  const mpLift = 33
  const mpLidH = 25
  const mp = (u: number, v: number, z = 0): Pt => ({
    x: 274 + u * 0.88 + v * 0.44,
    y: 132 + u * 0.2 - v * 0.35 - z,
  })
  const mpLipOut = [mp(-5, -4, 0), mp(mpL + 5, -4, 0), mp(mpL + 5, mpW + 4, 0), mp(-5, mpW + 4, 0)]
  const mpLipIn = [mp(0, 0, 0), mp(mpL, 0, 0), mp(mpL, mpW, 0), mp(0, mpW, 0)]
  const mpBase = [mp(7, 5, -mpH), mp(mpL - 7, 5, -mpH), mp(mpL - 7, mpW - 5, -mpH), mp(7, mpW - 5, -mpH)]
  const mpInFloor = [mp(9, 7, -mpH + 3), mp(mpL - 9, 7, -mpH + 3), mp(mpL - 9, mpW - 7, -mpH + 3), mp(9, mpW - 7, -mpH + 3)]
  const mpFrontRibs = [13, 26, 39, 52, 65, 78, 91]
  const mpSideRibs = [14, 29, 44]

  // Замковые выемки на ободе поддона (как на реальном фото 41c8286bb72d.webp)
  const mpNotch1 = [mp(22, -4, 0.5), mp(38, -4, 0.5), mp(38, -0.5, 0.5), mp(22, -0.5, 0.5)]
  const mpNotch2 = [mp(66, -4, 0.5), mp(82, -4, 0.5), mp(82, -0.5, 0.5), mp(66, -0.5, 0.5)]

  // Крышка строго соосна поддону (поднята вертикально на mpLift)
  const lidLipOut = [mp(-3.5, -2.5, mpLift), mp(mpL + 3.5, -2.5, mpLift), mp(mpL + 3.5, mpW + 2.5, mpLift), mp(-3.5, mpW + 2.5, mpLift)]
  const lidBase = [mp(0, 0, mpLift), mp(mpL, 0, mpLift), mp(mpL, mpW, mpLift), mp(0, mpW, mpLift)]
  const lidTop = [mp(8, 6, mpLift + mpLidH), mp(mpL - 8, 6, mpLift + mpLidH), mp(mpL - 8, mpW - 6, mpLift + mpLidH), mp(8, mpW - 6, mpLift + mpLidH)]
  const lidRibs = [16, 30, 44, 58, 72, 86]

  // =========================================================================
  // 3. Высокий контейнер для голубики (single-pot-tall.webp) — низ-лево
  // =========================================================================
  const bb = {
    cx: 326,
    yRim: 382,
    ySkirt: 393,
    yBase: 492,
    rxRim: 43,
    ryRim: 7.5,
    rxWallTop: 40,
    rxBase: 29.5,
    ryBase: 5.4,
  }
  const bbRxSkirt = bb.rxRim - 1.5
  const bbRySkirt = bb.ryRim - 0.6
  const bbSkirtYAt = (dx: number) =>
    bb.ySkirt + bbRySkirt * Math.sqrt(Math.max(0, 1 - (dx / bbRxSkirt) ** 2))
  const bbWallJoinY = bbSkirtYAt(bb.rxWallTop)
  const bbNotches = [-0.72, 0.0, 0.72].map((ang) => {
    const a1 = ang - 0.19
    const a2 = ang + 0.19
    const x1 = bb.cx + Math.sin(a1) * bb.rxBase
    const y1 = bb.yBase + Math.cos(a1) * bb.ryBase
    const x2 = bb.cx + Math.sin(a2) * bb.rxBase
    const y2 = bb.yBase + Math.cos(a2) * bb.ryBase
    return `M${fmt(x1)},${fmt(y1)} L${fmt(x1 - Math.sin(a1) * 0.6)},${fmt(y1 - 6.8)} L${fmt(x2 - Math.sin(a2) * 0.6)},${fmt(y2 - 6.8)} L${fmt(x2)},${fmt(y2)} Z`
  })

  // =========================================================================
  // 4. Кассета «Клубника» 2×6 (02046ded313e.webp) — верх-право
  //    Вся конструкция поднимается снизу-слева вверх-вправо (как на фото)
  // =========================================================================
  const stCols = 6
  const stRows = 2
  const scU = 31
  const scV = 28
  const scGap = 3.5
  const scPadU = 6
  const scPadV = 5
  const rackL = stCols * scU + (stCols - 1) * scGap + scPadU * 2 // 215.5
  const rackW = stRows * scV + (stRows - 1) * scGap + scPadV * 2 // 69.5
  const deckH = 12
  const cupDrop = 31
  const legDrop = 50

  const st = (u: number, v: number, z = 0): Pt => ({
    x: 1176 + u * 0.9 - v * 0.66,
    y: 324 - u * 0.27 - v * 0.4 - z,
  })

  const rTop = [st(0, 0), st(rackL, 0), st(rackL, rackW), st(0, rackW)]
  const rFront = [st(0, 0), st(rackL, 0), st(rackL, 0, -deckH), st(0, 0, -deckH)]
  const rLeft = [st(0, rackW), st(0, 0), st(0, 0, -deckH), st(0, rackW, -deckH)]

  // Подвесной стакан под ячейкой (правильная проекция с сужением вниз, стыкуется строго под бортом)
  const makeCup = (uc: number, vc: number) => {
    const tL = st(uc - 12.2, vc - 10.5, -deckH)
    const tR = st(uc + 12.2, vc - 10.5, -deckH)
    const tB = st(uc, vc + 11.5, -deckH)
    const bL = st(uc - 9, vc - 7.5, -cupDrop)
    const bR = st(uc + 9, vc - 7.5, -cupDrop)
    const bC = st(uc, vc - 3.5, -cupDrop - 3.5)
    return {
      path: `M${pt(tL)} L${pt(bL)} Q${pt(bC)} ${pt(bR)} L${pt(tR)} L${pt(tB)} Z`,
      botDash: `M${pt(bL)} Q${pt(st(uc, vc + 4.5, -cupDrop + 2))} ${pt(bR)}`,
    }
  }

  // Трилистное (clover-rounded) отверстие ячейки — фирменная деталь с фото 02046ded313e.webp
  const makeCloverOpening = (u0: number, v0: number, u1: number, v1: number) => {
    const uc = (u0 + u1) / 2
    const vc = (v0 + v1) / 2
    const ru = (u1 - u0) * 0.44
    const rv = (v1 - v0) * 0.44
    const p1 = st(u0 + 2.4, vc)
    const p2 = st(uc, v0 + 2)
    const p3 = st(u1 - 2.4, vc)
    const p4 = st(uc, v1 - 2)
    const c12 = st(uc - ru * 0.85, vc - rv * 0.85)
    const c23 = st(uc + ru * 0.85, vc - rv * 0.85)
    const c34 = st(uc + ru * 0.85, vc + rv * 0.85)
    const c41 = st(uc - ru * 0.85, vc + rv * 0.85)
    return `M${pt(p1)} Q${pt(c12)} ${pt(p2)} Q${pt(c23)} ${pt(p3)} Q${pt(c34)} ${pt(p4)} Q${pt(c41)} ${pt(p1)} Z`
  }

  type StCell = {
    r: number
    c: number
    uc: number
    vc: number
    center: Pt
    frame: string
    opening: string
    cup: ReturnType<typeof makeCup>
    sprout: boolean
    berry: boolean
  }
  const stCells: StCell[] = []
  // Дальний ряд (r = 1) сначала, ближний (r = 0) поверх — идеальный z-order
  for (const r of [1, 0]) {
    for (let c = stCols - 1; c >= 0; c--) {
      const u0 = scPadU + c * (scU + scGap)
      const v0 = scPadV + r * (scV + scGap)
      const u1 = u0 + scU
      const v1 = v0 + scV
      const uc = (u0 + u1) / 2
      const vc = (v0 + v1) / 2
      stCells.push({
        r,
        c,
        uc,
        vc,
        center: st(uc, vc, 0),
        frame: poly([st(u0, v0), st(u1, v0), st(u1, v1), st(u0, v1)]),
        opening: makeCloverOpening(u0, v0, u1, v1),
        cup: makeCup(uc, vc),
        sprout: (r === 1 && (c === 1 || c === 4)) || (r === 0 && (c === 0 || c === 3)),
        berry: (r === 0 && c === 2) || (r === 1 && c === 3),
      })
    }
  }

  // Вертикальные клиновидные опорные ножки-рёбра (как на фото — между 1/2 и 5/6 ячейками)
  const makeLeg = (u: number, v: number, front: boolean) => {
    const hwTop = front ? 6.2 : 5.2
    const hwBot = front ? 2.2 : 1.9
    const zTop = -deckH
    const pts = [
      st(u - hwTop, v, zTop),
      st(u + hwTop, v, zTop),
      st(u + hwBot, v, -legDrop),
      st(u - hwBot, v, -legDrop),
    ]
    const spine = [st(u, v, zTop), st(u, v, -legDrop)]
    const foot = st(u, v, -legDrop)
    const cap = [st(u - hwTop, v, zTop), st(u + hwTop, v, zTop)]
    return { pts, spine, foot, cap }
  }
  const legU1 = scPadU + scU + scGap / 2
  const legU2 = scPadU + 5 * scU + 4.5 * scGap
  const backLegs = [makeLeg(legU1, rackW, false), makeLeg(legU2, rackW, false)]
  const frontLegs = [makeLeg(legU1, 0, true), makeLeg(legU2, 0, true)]

  // =========================================================================
  // 5. Высокое терракотовое кашпо (5ec6a291807b.webp) — низ-право-лево
  // =========================================================================
  const kp = {
    cx: 1102,
    yRim: 374,
    yBase: 510,
    rxRim: 40,
    ryRim: 7.4,
    rxBase: 28,
    ryBase: 5.4,
    wallLip: 3.1,
  }
  const kpShade: string[] = []
  for (let i = 0; i < 16; i++) {
    const t = i / 15
    const y = kp.yRim + 12 + t * (kp.yBase - kp.yRim - 20)
    const rx = kp.rxRim - (kp.rxRim - kp.rxBase) * t
    kpShade.push(`M${fmt(kp.cx + rx * 0.56)},${fmt(y)} L${fmt(kp.cx + rx * 0.96)},${fmt(y - 2)}`)
  }

  // =========================================================================
  // 6. Квадратный жёсткий горшок (single-pot-sq-1l.webp) — низ-право-право
  // =========================================================================
  const sqS = 70
  const sqRimH = 10.5
  const sqH = 84
  const sqTaper = 9
  const sq = (u: number, v: number, z = 0): Pt => ({
    x: 1098 + (u - v) * 0.866,
    y: 98 + (u + v) * 0.42 - z,
  })
  const sqTop = [sq(0, 0), sq(sqS, 0), sq(sqS, sqS), sq(0, sqS)]
  const sqInTop = [sq(4, 4), sq(sqS - 4, 4), sq(sqS - 4, sqS - 4), sq(4, sqS - 4)]
  const sqRimBot = [sq(1.2, 1.2, -sqRimH), sq(sqS - 1.2, 1.2, -sqRimH), sq(sqS - 1.2, sqS - 1.2, -sqRimH), sq(1.2, sqS - 1.2, -sqRimH)]
  const sqWallTop = [sq(3, 3, -sqRimH), sq(sqS - 3, 3, -sqRimH), sq(sqS - 3, sqS - 3, -sqRimH), sq(3, sqS - 3, -sqRimH)]
  const sqBot = [sq(sqTaper, sqTaper, -sqH), sq(sqS - sqTaper, sqTaper, -sqH), sq(sqS - sqTaper, sqS - sqTaper, -sqH), sq(sqTaper, sqS - sqTaper, -sqH)]

  // 5 вертикальных рёбер жёсткости, сходящихся строго по изометрическому конусу
  const sqRibFracs = [0.18, 0.34, 0.5, 0.66, 0.82]
  const sqFrontLeftRibs = sqRibFracs.map((f) => {
    const uTop = 3 + f * (sqS - 6)
    const uBot = sqTaper + f * (sqS - sqTaper * 2)
    return { a: sq(uTop, sqS - 3, -sqRimH - 2), b: sq(uBot, sqS - sqTaper, -sqH + 5.5) }
  })
  const sqFrontRightRibs = sqRibFracs.map((f) => {
    const vTop = 3 + f * (sqS - 6)
    const vBot = sqTaper + f * (sqS - sqTaper * 2)
    return { a: sq(sqS - 3, vTop, -sqRimH - 2), b: sq(sqS - sqTaper, vBot, -sqH + 5.5) }
  })

  // Двойные арочные ножки (как на фото single-pot-sq-1l.webp)
  const sqArchFL = [
    sq(sqTaper + 15.5, sqS - sqTaper, -sqH),
    sq(sqTaper + 18.5, sqS - sqTaper, -sqH + 5.8),
    sq(sqS - sqTaper - 18.5, sqS - sqTaper, -sqH + 5.8),
    sq(sqS - sqTaper - 15.5, sqS - sqTaper, -sqH),
  ]
  const sqArchFR = [
    sq(sqS - sqTaper, sqTaper + 15.5, -sqH),
    sq(sqS - sqTaper, sqTaper + 18.5, -sqH + 5.8),
    sq(sqS - sqTaper, sqS - sqTaper - 18.5, -sqH + 5.8),
    sq(sqS - sqTaper, sqS - sqTaper - 15.5, -sqH),
  ]
  const sqFaceFL = poly([sqWallTop[3], sqWallTop[2], sqBot[2], sqArchFL[3], sqArchFL[2], sqArchFL[1], sqArchFL[0], sqBot[3]])
  const sqFaceFR = poly([sqWallTop[2], sqWallTop[1], sqBot[1], sqArchFR[0], sqArchFR[1], sqArchFR[2], sqArchFR[3], sqBot[2]])

  // Ниши-вырезы для штабелирования под ободом
  const sqNotchFL1 = poly([sq(9, sqS - 1.2, -sqRimH + 3.4), sq(22.5, sqS - 1.2, -sqRimH + 3.4), sq(22.5, sqS - 1.2, -sqRimH - 0.5), sq(9, sqS - 1.2, -sqRimH - 0.5)])
  const sqNotchFL2 = poly([sq(47.5, sqS - 1.2, -sqRimH + 3.4), sq(61, sqS - 1.2, -sqRimH + 3.4), sq(61, sqS - 1.2, -sqRimH - 0.5), sq(47.5, sqS - 1.2, -sqRimH - 0.5)])
  const sqNotchFR1 = poly([sq(sqS - 1.2, 9, -sqRimH + 3.4), sq(sqS - 1.2, 22.5, -sqRimH + 3.4), sq(sqS - 1.2, 22.5, -sqRimH - 0.5), sq(sqS - 1.2, 9, -sqRimH - 0.5)])
  const sqNotchFR2 = poly([sq(sqS - 1.2, 47.5, -sqRimH + 3.4), sq(sqS - 1.2, 61, -sqRimH + 3.4), sq(sqS - 1.2, 61, -sqRimH - 0.5), sq(sqS - 1.2, 47.5, -sqRimH - 0.5)])

  const sqCenter = sq(sqS / 2, sqS / 2, 0)

  return (
    <svg
      className="hm-hero-bp"
      viewBox="0 0 1440 580"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Двухступенчатая архитектурная координатная сетка */}
        <pattern id="bp-grid-fine" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" stroke="#1d5c3c" strokeWidth="0.4" strokeOpacity="0.06" />
        </pattern>
        <pattern id="bp-grid-major" width="64" height="64" patternUnits="userSpaceOnUse">
          <rect width="64" height="64" fill="url(#bp-grid-fine)" />
          <path d="M 64 0 L 0 0 0 64" stroke="#1d5c3c" strokeWidth="0.7" strokeOpacity="0.12" />
        </pattern>

        {/* ClipPath для чистой штриховки CAD-разреза круглого горшка */}
        <clipPath id="bp-rp-cut-clip">
          <path d={rpCutD} />
        </clipPath>

        {/* Приглушённые полупрозрачные матовые заливки в стиле CAD-чертежа */}
        <linearGradient id="cad-sage-cyl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6c8077" stopOpacity="0.44" />
          <stop offset="22%" stopColor="#a7b9b0" stopOpacity="0.34" />
          <stop offset="36%" stopColor="#c5d4cc" stopOpacity="0.28" />
          <stop offset="62%" stopColor="#6d8278" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#465850" stopOpacity="0.52" />
        </linearGradient>
        <linearGradient id="cad-sage-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5e7269" stopOpacity="0.48" />
          <stop offset="30%" stopColor="#9db0a7" stopOpacity="0.38" />
          <stop offset="76%" stopColor="#4d6057" stopOpacity="0.50" />
          <stop offset="100%" stopColor="#3c4d45" stopOpacity="0.56" />
        </linearGradient>
        <linearGradient id="cad-slate-cyl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#566f85" stopOpacity="0.46" />
          <stop offset="26%" stopColor="#8ca5ba" stopOpacity="0.36" />
          <stop offset="48%" stopColor="#adc3d5" stopOpacity="0.28" />
          <stop offset="80%" stopColor="#4d667c" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#364d61" stopOpacity="0.56" />
        </linearGradient>
        <linearGradient id="cad-mp-front" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#217248" stopOpacity="0.54" />
          <stop offset="36%" stopColor="#459d6f" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#195c39" stopOpacity="0.56" />
        </linearGradient>
        <linearGradient id="cad-mp-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e6842" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#14492e" stopOpacity="0.64" />
        </linearGradient>
        <linearGradient id="cad-mp-inner" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#144d30" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#3b8e63" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="cad-lid-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eef6f9" stopOpacity="0.64" />
          <stop offset="45%" stopColor="#d7e9f0" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#c1dce6" stopOpacity="0.46" />
        </linearGradient>
        <linearGradient id="cad-kashpo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c4724a" stopOpacity="0.58" />
          <stop offset="26%" stopColor="#e6a684" stopOpacity="0.48" />
          <stop offset="46%" stopColor="#d88e68" stopOpacity="0.44" />
          <stop offset="82%" stopColor="#b15d36" stopOpacity="0.60" />
          <stop offset="100%" stopColor="#8c4422" stopOpacity="0.68" />
        </linearGradient>
        <linearGradient id="cad-cassette-deck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94a89e" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#6b7f76" stopOpacity="0.54" />
          <stop offset="100%" stopColor="#52655d" stopOpacity="0.60" />
        </linearGradient>
        <linearGradient id="cad-leaf-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#77c292" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#2f7d4f" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id="cad-leaf-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99d4ad" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#4a996a" stopOpacity="0.58" />
        </linearGradient>
        <linearGradient id="cad-sq-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8fa199" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#677a72" stopOpacity="0.48" />
        </linearGradient>
        <linearGradient id="cad-sq-r" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#566860" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#3c4d45" stopOpacity="0.58" />
        </linearGradient>
      </defs>

      {/* Единая координатная сетка (с запасом за viewBox) */}
      <rect x="-120" y="-40" width="1680" height="660" fill="url(#bp-grid-major)" />

      {/* Деликатные ботанические поля фона (слева и справа) */}
      <circle cx="242" cy="296" r="205" fill="#e7f1ea" fillOpacity="0.44" />
      <circle cx="1196" cy="288" r="210" fill="#e7f1ea" fillOpacity="0.40" />
      <circle cx="1142" cy="432" r="110" fill="#f7ebe2" fillOpacity="0.46" />

      {/* Архитектурные направляющие поля и угловые крестики привязки */}
      <g stroke="#1d5c3c" strokeOpacity="0.16" strokeWidth="0.7">
        <line x1="112" y1="40" x2="1328" y2="40" strokeDasharray="4 6" />
        <line x1="112" y1="538" x2="1328" y2="538" strokeDasharray="4 6" />
      </g>
      <g stroke="#1d5c3c" strokeOpacity="0.34" strokeWidth="0.85">
        <path d="M100 40H118M109 31V49" />
        <path d="M1322 40H1340M1331 31V49" />
        <path d="M100 538H118M109 529V547" />
        <path d="M1322 538H1340M1331 529V547" />
        <circle cx="109" cy="40" r="2" fill="#b5582a" fillOpacity="0.65" stroke="none" />
        <circle cx="1331" cy="40" r="2" fill="#b5582a" fillOpacity="0.65" stroke="none" />
        <circle cx="109" cy="538" r="2" fill="#b5582a" fillOpacity="0.65" stroke="none" />
        <circle cx="1331" cy="538" r="2" fill="#b5582a" fillOpacity="0.65" stroke="none" />
      </g>

      {/* =====================================================================
          1. КРУГЛЫЙ ЛИТОЙ ГОРШОК (single-pot-2l.webp) — CAD-разрез + проекция дна
          ===================================================================== */}
      <g className="bp-obj bp-rp" transform="translate(0, 28)">
        {/* Осевая линия и линии проекции на вид снизу */}
        <line x1={rp.cx} y1="88" x2={rp.cx} y2="466" stroke="#1d5c3c" strokeOpacity="0.28" strokeWidth="0.75" strokeDasharray="9 3.5 1.5 3.5" />
        <g stroke="#1d5c3c" strokeOpacity="0.2" strokeWidth="0.7" strokeDasharray="3 3.5">
          <line x1={rp.cx - rp.rxBase} y1={rp.yBase} x2={rp.cx - rp.rxBase} y2="414" />
          <line x1={rp.cx + rp.rxBase} y1={rp.yBase} x2={rp.cx + rp.rxBase} y2="414" />
        </g>

        {/* Мягкая плоскость контакта */}
        <ellipse cx={rp.cx} cy={rp.yBase + 1} rx={rp.rxBase + 2} ry={rp.ryBase + 1.5} fill="#1d5c3c" fillOpacity="0.06" />

        {/* Деликатный росток */}
        <g>
          <path d={`M${rp.cx} ${rp.yRim} C${rp.cx} 162, ${rp.cx - 2} 142, ${rp.cx} 122`} stroke="#286642" strokeOpacity="0.78" strokeWidth="1.9" strokeLinecap="round" />
          <path d={`M${rp.cx - 1} 152 C${rp.cx - 21} 144, ${rp.cx - 28} 128, ${rp.cx - 20} 117 C${rp.cx - 7} 122, ${rp.cx - 1} 136, ${rp.cx - 1} 152 Z`} fill="url(#cad-leaf-a)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.85" />
          <path d={`M${rp.cx - 1} 150 C${rp.cx - 9} 139, ${rp.cx - 15} 130, ${rp.cx - 19} 122`} stroke="#eef6f0" strokeOpacity="0.58" strokeWidth="0.7" />
          <path d={`M${rp.cx + 1} 142 C${rp.cx + 21} 132, ${rp.cx + 28} 116, ${rp.cx + 20} 107 C${rp.cx + 7} 112, ${rp.cx + 1} 128, ${rp.cx + 1} 142 Z`} fill="url(#cad-leaf-b)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.85" />
          <path d={`M${rp.cx + 1} 140 C${rp.cx + 9} 129, ${rp.cx + 14} 120, ${rp.cx + 19} 112`} stroke="#eef6f0" strokeOpacity="0.58" strokeWidth="0.7" />
        </g>

        {/* Скрытый задний край дна */}
        <path
          d={`M${rp.cx - rp.rxBase},${rp.yBase} A${rp.rxBase},${rp.ryBase} 0 0,1 ${rp.cx + rp.rxBase},${rp.yBase}`}
          stroke="#1d5c3c"
          strokeOpacity="0.28"
          strokeWidth="0.7"
          strokeDasharray="3 2.5"
        />

        {/* Основной корпус (верхний край идёт строго по дуге обода, без просвета и нахлёста) */}
        <path
          d={`M${rp.cx - rp.rxWallTop},${fmt(rpWallJoinY)} A${rp.rxSkirt},${rp.rySkirt} 0 0,0 ${rp.cx + rp.rxWallTop},${fmt(rpWallJoinY)} L${rp.cx + rp.rxBase},${rp.yBase} A${rp.rxBase},${rp.ryBase} 0 0,1 ${rp.cx - rp.rxBase},${rp.yBase} Z`}
          fill="url(#cad-sage-cyl)"
        />
        <path
          d={`M${rp.cx - rp.rxWallTop},${fmt(rpWallJoinY)} L${rp.cx - rp.rxBase},${rp.yBase} A${rp.rxBase},${rp.ryBase} 0 0,0 ${rp.cx + rp.rxBase},${rp.yBase} L${rp.cx + rp.rxWallTop},${fmt(rpWallJoinY)}`}
          stroke="#264034"
          strokeOpacity="0.68"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path d={`M${rp.cx - 32},${fmt(rpSkirtYAt(-32) + 0.5)} L${rp.cx - 24},${rp.yBase - 3} L${rp.cx - 17},${rp.yBase - 2} L${rp.cx - 22},${fmt(rpSkirtYAt(-22) + 0.5)} Z`} fill="#ffffff" fillOpacity="0.26" />

        {/* Нижние вырезы дренажа (вогнутые арки, повторяющие эллипс дна) */}
        {rpNotches.map((n, i) => (
          <g key={i}>
            <path d={n.outer} fill="#2a3d35" fillOpacity="0.34" stroke="#1f382c" strokeOpacity="0.6" strokeWidth="0.75" />
            <path d={n.floor} stroke="#f2f7f4" strokeOpacity="0.68" strokeWidth="0.9" />
          </g>
        ))}

        {/* Широкий двухступенчатый обод-воротник (верхний край без прямой перемычки поверх эллипса) */}
        <path
          d={`M${rp.cx - rp.rxRim},${rp.yRim} A${rp.rxRim},${rp.ryRim} 0 0,0 ${rp.cx + rp.rxRim},${rp.yRim} L${rp.cx + rp.rxSkirt},${rp.ySkirt} A${rp.rxSkirt},${rp.rySkirt} 0 0,1 ${rp.cx - rp.rxSkirt},${rp.ySkirt} Z`}
          fill="url(#cad-sage-rim)"
        />
        <path
          d={`M${rp.cx - rp.rxRim},${rp.yRim} L${rp.cx - rp.rxSkirt},${rp.ySkirt} A${rp.rxSkirt},${rp.rySkirt} 0 0,0 ${rp.cx + rp.rxSkirt},${rp.ySkirt} L${rp.cx + rp.rxRim},${rp.yRim}`}
          stroke="#264034"
          strokeOpacity="0.72"
          strokeWidth="1.1"
        />
        <ellipse cx={rp.cx} cy={rp.yRim} rx={rp.rxRim} ry={rp.ryRim} fill="#e7f1ea" fillOpacity="0.45" stroke="#264034" strokeOpacity="0.72" strokeWidth="1.1" />
        <ellipse cx={rp.cx} cy={rp.yRim + 0.6} rx={rp.rxRim - rp.rimThick} ry={rp.ryRim - 1.5} fill="#4b6157" fillOpacity="0.24" stroke="#264034" strokeOpacity="0.48" strokeWidth="0.8" />
        <path
          d={`M${rp.cx - rp.rxWallTop + 2},${rp.yRim + 4.4} A${rp.rxWallTop - 2},${rp.ryRim - 2.3} 0 0,1 ${rp.cx + rp.rxWallTop - 2},${rp.yRim + 4.4}`}
          stroke="#264034"
          strokeOpacity="0.34"
          strokeWidth="0.65"
          strokeDasharray="2.5 2.5"
        />
        <ellipse cx={rp.cx} cy={rp.yRim + 2} rx={rp.rxRim - 9} ry={rp.ryRim - 2.8} fill="#6c594b" fillOpacity="0.26" />

        {/* CAD-разрез A–A левой стенки */}
        <path d={rpCutD} fill="#f4f9f6" fillOpacity="0.84" stroke="#1d5c3c" strokeOpacity="0.88" strokeWidth="1.1" strokeLinejoin="round" />
        <g clipPath="url(#bp-rp-cut-clip)" stroke="#1d5c3c" strokeOpacity="0.58" strokeWidth="0.75">
          {rpHatch.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <path d={rpCutD} stroke="#1d5c3c" strokeOpacity="0.82" strokeWidth="1.05" strokeLinejoin="round" />

        {/* Локальные размерные линии: Ø сверху (смещён влево от стебля) и H справа */}
        <g stroke="#1d5c3c" strokeOpacity="0.54" strokeWidth="0.8">
          <line x1={rp.cx - rp.rxRim} y1={rp.yRim - 1} x2={rp.cx - rp.rxRim} y2="162" strokeDasharray="2 2.5" />
          <line x1={rp.cx + rp.rxRim} y1={rp.yRim - 1} x2={rp.cx + rp.rxRim} y2="162" strokeDasharray="2 2.5" />
          <line x1={rp.cx - rp.rxRim} y1="167" x2={rp.cx + rp.rxRim} y2="167" />
          <path d={`M${rp.cx - rp.rxRim - 2.5} 169.5 L${rp.cx - rp.rxRim + 2.5} 164.5`} strokeWidth="1" />
          <path d={`M${rp.cx + rp.rxRim - 2.5} 169.5 L${rp.cx + rp.rxRim + 2.5} 164.5`} strokeWidth="1" />
          <line x1={rp.cx + rp.rxRim + 2} y1={rp.yRim} x2={rp.cx + rp.rxRim + 20} y2={rp.yRim} strokeDasharray="2 2.5" />
          <line x1={rp.cx + rp.rxBase + 2} y1={rp.yBase} x2={rp.cx + rp.rxRim + 20} y2={rp.yBase} strokeDasharray="2 2.5" />
          <line x1={rp.cx + rp.rxRim + 15} y1={rp.yRim} x2={rp.cx + rp.rxRim + 15} y2={rp.yBase} />
          <path d={`M${rp.cx + rp.rxRim + 12.5} ${rp.yRim + 2.5} L${rp.cx + rp.rxRim + 17.5} ${rp.yRim - 2.5}`} strokeWidth="1" />
          <path d={`M${rp.cx + rp.rxRim + 12.5} ${rp.yBase + 2.5} L${rp.cx + rp.rxRim + 17.5} ${rp.yBase - 2.5}`} strokeWidth="1" />
        </g>
        <text x={rp.cx - 32} y="162" fill="#1d5c3c" fillOpacity="0.64" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, monospace">Ø</text>
        <text x={rp.cx + rp.rxRim + 19} y="258" fill="#1d5c3c" fillOpacity="0.64" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, monospace">H</text>
        <text x={rp.cx - rp.rxRim - 22} y="191" fill="#b5582a" fillOpacity="0.72" fontSize="8" fontFamily="ui-monospace, SFMono-Regular, monospace">A–A</text>

        {/* Проекция дна с дренажными отверстиями (r = rxBase = 36) */}
        <g transform={`translate(${rp.cx}, 414)`}>
          <circle r={rp.rxBase} fill="#5e7269" fillOpacity="0.22" stroke="#1d5c3c" strokeOpacity="0.64" strokeWidth="1" />
          <circle r={rp.rxBase - 7} stroke="#1d5c3c" strokeOpacity="0.34" strokeWidth="0.7" strokeDasharray="3.5 2.5" />
          <line x1={-rp.rxBase - 6} y1="0" x2={rp.rxBase + 6} y2="0" stroke="#1d5c3c" strokeOpacity="0.24" strokeWidth="0.65" strokeDasharray="6 3 1.5 3" />
          <circle r="5" fill="#f7fbf8" stroke="#1d5c3c" strokeOpacity="0.58" strokeWidth="0.85" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180
            return (
              <circle
                key={deg}
                cx={fmt(Math.cos(rad) * 19)}
                cy={fmt(Math.sin(rad) * 19)}
                r="4.1"
                fill="#f7fbf8"
                stroke="#1d5c3c"
                strokeOpacity="0.56"
                strokeWidth="0.85"
              />
            )
          })}
        </g>
      </g>

      {/* =====================================================================
          2. МИНИПАРНИК (41c8286bb72d.webp) — разнесённый чертёжный вид
          ===================================================================== */}
      <g className="bp-obj bp-mp" transform="translate(0, 32)">
        {/* Пунктирные вертикальные оси разноса крышки (4 угла) */}
        <g stroke="#1d5c3c" strokeOpacity="0.34" strokeWidth="0.75" strokeDasharray="2.5 2.5">
          {[0, 1, 2, 3].map((i) => (
            <line key={`lift-${i}`} x1={fmt(mpLipIn[i].x)} y1={fmt(mpLipIn[i].y)} x2={fmt(lidBase[i].x)} y2={fmt(lidBase[i].y)} />
          ))}
        </g>

        {/* Скрытые рёбра дна */}
        <g stroke="#154530" strokeOpacity="0.28" strokeWidth="0.65" strokeDasharray="2.5 2.5">
          <path d={linePath(mpLipIn[3], mpBase[3])} />
          <path d={linePath(mpBase[3], mpBase[0])} />
          <path d={linePath(mpBase[3], mpBase[2])} />
        </g>

        {/* Внутренняя чаша и рёбра */}
        <polygon points={poly(mpLipIn)} fill="url(#cad-mp-inner)" stroke="#154530" strokeOpacity="0.48" strokeWidth="0.8" />
        <polygon points={poly(mpInFloor)} fill="#154530" fillOpacity="0.16" stroke="#154530" strokeOpacity="0.32" strokeWidth="0.6" />
        {mpFrontRibs.map((u) => (
          <line
            key={`mp-in-${u}`}
            x1={fmt(mp(u, mpW - 1, -2).x)}
            y1={fmt(mp(u, mpW - 1, -2).y)}
            x2={fmt(mp(u, mpW - 6, -mpH + 3).x)}
            y2={fmt(mp(u, mpW - 6, -mpH + 3).y)}
            stroke="#154530"
            strokeOpacity="0.3"
            strokeWidth="1.2"
          />
        ))}

        {/* Светлая непрозрачная подложка внешних стенок поддона, чтобы внутренние рёбра и дно не просвечивали наружу */}
        <polygon points={poly([mpLipIn[0], mpLipIn[1], mpBase[1], mpBase[0]])} fill="#f8fbf9" />
        <polygon points={poly([mpLipIn[1], mpLipIn[2], mpBase[2], mpBase[1]])} fill="#f8fbf9" />

        {/* Внешние стенки поддона */}
        <polygon points={poly([mpLipIn[0], mpLipIn[1], mpBase[1], mpBase[0]])} fill="url(#cad-mp-front)" stroke="#154530" strokeOpacity="0.72" strokeWidth="1" strokeLinejoin="round" />
        <polygon points={poly([mpLipIn[1], mpLipIn[2], mpBase[2], mpBase[1]])} fill="url(#cad-mp-side)" stroke="#154530" strokeOpacity="0.72" strokeWidth="1" strokeLinejoin="round" />

        {/* Фирменные вертикальные рёбра жёсткости */}
        {mpFrontRibs.map((u) => {
          const botShift = ((u - mpL / 2) / (mpL / 2)) * -5
          return (
            <g key={`mp-fr-${u}`}>
              <line
                x1={fmt(mp(u, 0, -1).x)}
                y1={fmt(mp(u, 0, -1).y)}
                x2={fmt(mp(u + botShift, 5, -mpH + 1).x)}
                y2={fmt(mp(u + botShift, 5, -mpH + 1).y)}
                stroke="#eef7f1"
                strokeOpacity="0.46"
                strokeWidth="1.8"
              />
              <line
                x1={fmt(mp(u, 0, -1).x)}
                y1={fmt(mp(u, 0, -1).y)}
                x2={fmt(mp(u + botShift, 5, -mpH + 1).x)}
                y2={fmt(mp(u + botShift, 5, -mpH + 1).y)}
                stroke="#144d30"
                strokeOpacity="0.44"
                strokeWidth="0.65"
              />
            </g>
          )
        })}
        {mpSideRibs.map((v) => {
          const botShift = ((v - mpW / 2) / (mpW / 2)) * -3.5
          return (
            <line
              key={`mp-sr-${v}`}
              x1={fmt(mp(mpL, v, -1).x)}
              y1={fmt(mp(mpL, v, -1).y)}
              x2={fmt(mp(mpL - 7, v + botShift, -mpH + 1).x)}
              y2={fmt(mp(mpL - 7, v + botShift, -mpH + 1).y)}
              stroke="#144d30"
              strokeOpacity="0.48"
              strokeWidth="1.2"
            />
          )
        })}

        {/* Широкий ступенчатый обод поддона + замковые выемки */}
        <path
          d={`M${poly(mpLipOut)} Z M${poly([...mpLipIn].reverse())} Z`}
          fill="#267d4f"
          fillOpacity="0.54"
          fillRule="evenodd"
          stroke="#154530"
          strokeOpacity="0.74"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <polygon points={poly(mpNotch1)} fill="#154530" fillOpacity="0.26" stroke="#154530" strokeOpacity="0.55" strokeWidth="0.6" />
        <polygon points={poly(mpNotch2)} fill="#154530" fillOpacity="0.26" stroke="#154530" strokeOpacity="0.55" strokeWidth="0.6" />

        {/* Прозрачная ребристая крышка-купол (строго вертикально над поддоном) */}
        <g stroke="#3d6e68" strokeOpacity="0.32" strokeWidth="0.65" strokeDasharray="2.5 2.5">
          <path d={linePath(lidBase[3], lidTop[3])} />
          <path d={linePath(lidBase[3], lidBase[0])} />
          <path d={linePath(lidBase[3], lidBase[2])} />
        </g>
        <polygon points={poly(lidLipOut)} fill="#dcecf2" fillOpacity="0.3" stroke="#3c6e66" strokeOpacity="0.58" strokeWidth="0.85" strokeLinejoin="round" />
        <polygon points={poly([lidBase[0], lidBase[1], lidTop[1], lidTop[0]])} fill="url(#cad-lid-glass)" stroke="#35665d" strokeOpacity="0.62" strokeWidth="0.95" strokeLinejoin="round" />
        <polygon points={poly([lidBase[1], lidBase[2], lidTop[2], lidTop[1]])} fill="#c4dde7" fillOpacity="0.38" stroke="#35665d" strokeOpacity="0.62" strokeWidth="0.95" strokeLinejoin="round" />
        <polygon points={poly(lidTop)} fill="url(#cad-lid-glass)" stroke="#35665d" strokeOpacity="0.68" strokeWidth="1" strokeLinejoin="round" />
        {lidRibs.map((u) => {
          const topShift = ((u - mpL / 2) / (mpL / 2)) * -5
          return (
            <g key={`lr-${u}`}>
              <line x1={fmt(mp(u, 0, mpLift).x)} y1={fmt(mp(u, 0, mpLift).y)} x2={fmt(mp(u + topShift, 6, mpLift + mpLidH).x)} y2={fmt(mp(u + topShift, 6, mpLift + mpLidH).y)} stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.6" />
              <line x1={fmt(mp(u, 0, mpLift).x)} y1={fmt(mp(u, 0, mpLift).y)} x2={fmt(mp(u + topShift, 6, mpLift + mpLidH).x)} y2={fmt(mp(u + topShift, 6, mpLift + mpLidH).y)} stroke="#35665d" strokeOpacity="0.4" strokeWidth="0.6" />
              <line x1={fmt(mp(u + topShift, 6, mpLift + mpLidH).x)} y1={fmt(mp(u + topShift, 6, mpLift + mpLidH).y)} x2={fmt(mp(u + topShift, mpW - 6, mpLift + mpLidH).x)} y2={fmt(mp(u + topShift, mpW - 6, mpLift + mpLidH).y)} stroke="#35665d" strokeOpacity="0.34" strokeWidth="0.65" />
            </g>
          )
        })}
        {/* Тонкая стрелка разноса справа */}
        <g stroke="#b5582a" strokeOpacity="0.6" strokeWidth="0.8">
          <line x1={fmt(mp(mpL + 11, mpW, 0).x)} y1={fmt(mp(mpL + 11, mpW, 0).y)} x2={fmt(mp(mpL + 11, mpW, mpLift).x)} y2={fmt(mp(mpL + 11, mpW, mpLift).y)} />
          <path d={`M${fmt(mp(mpL + 11, mpW, mpLift).x - 2.5)} ${fmt(mp(mpL + 11, mpW, mpLift).y + 4)} L${fmt(mp(mpL + 11, mpW, mpLift).x)} ${fmt(mp(mpL + 11, mpW, mpLift).y)} L${fmt(mp(mpL + 11, mpW, mpLift).x + 2.5)} ${fmt(mp(mpL + 11, mpW, mpLift).y + 4)}`} />
        </g>
      </g>

      {/* =====================================================================
          3. ВЫСОКИЙ КОНТЕЙНЕР ДЛЯ ГОЛУБИКИ (single-pot-tall.webp)
          ===================================================================== */}
      <g className="bp-obj bp-bb">
        <line x1={bb.cx} y1="342" x2={bb.cx} y2="504" stroke="#1d5c3c" strokeOpacity="0.24" strokeWidth="0.7" strokeDasharray="8 3.5 1.5 3.5" />
        <ellipse cx={bb.cx} cy={bb.yBase + 1} rx={bb.rxBase + 2} ry={bb.ryBase + 1} fill="#2c4459" fillOpacity="0.08" />

        <path
          d={`M${bb.cx - bb.rxBase},${bb.yBase} A${bb.rxBase},${bb.ryBase} 0 0,1 ${bb.cx + bb.rxBase},${bb.yBase}`}
          stroke="#2c4459"
          strokeOpacity="0.26"
          strokeWidth="0.65"
          strokeDasharray="2.5 2.5"
        />
        <path
          d={`M${bb.cx - bb.rxWallTop},${fmt(bbWallJoinY)} A${bbRxSkirt},${bbRySkirt} 0 0,0 ${bb.cx + bb.rxWallTop},${fmt(bbWallJoinY)} L${bb.cx + bb.rxBase},${bb.yBase} A${bb.rxBase},${bb.ryBase} 0 0,1 ${bb.cx - bb.rxBase},${bb.yBase} Z`}
          fill="url(#cad-slate-cyl)"
        />
        <path
          d={`M${bb.cx - bb.rxWallTop},${fmt(bbWallJoinY)} L${bb.cx - bb.rxBase},${bb.yBase} A${bb.rxBase},${bb.ryBase} 0 0,0 ${bb.cx + bb.rxBase},${bb.yBase} L${bb.cx + bb.rxWallTop},${fmt(bbWallJoinY)}`}
          stroke="#273e52"
          strokeOpacity="0.68"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path d={`M${bb.cx - 25},${fmt(bbSkirtYAt(-25) + 0.5)} L${bb.cx - 19},${bb.yBase - 3} L${bb.cx - 13},${bb.yBase - 2} L${bb.cx - 17},${fmt(bbSkirtYAt(-17) + 0.5)} Z`} fill="#ffffff" fillOpacity="0.24" />
        {bbNotches.map((d, i) => (
          <path key={i} d={d} fill="#253a4c" fillOpacity="0.34" stroke="#233749" strokeOpacity="0.52" strokeWidth="0.65" />
        ))}
        <path
          d={`M${bb.cx - bb.rxRim},${bb.yRim} A${bb.rxRim},${bb.ryRim} 0 0,0 ${bb.cx + bb.rxRim},${bb.yRim} L${bb.cx + bbRxSkirt},${bb.ySkirt} A${bbRxSkirt},${bbRySkirt} 0 0,1 ${bb.cx - bbRxSkirt},${bb.ySkirt} Z`}
          fill="url(#cad-slate-cyl)"
        />
        <path
          d={`M${bb.cx - bb.rxRim},${bb.yRim} L${bb.cx - bbRxSkirt},${bb.ySkirt} A${bbRxSkirt},${bbRySkirt} 0 0,0 ${bb.cx + bbRxSkirt},${bb.ySkirt} L${bb.cx + bb.rxRim},${bb.yRim}`}
          stroke="#273e52"
          strokeOpacity="0.72"
          strokeWidth="1"
        />
        <ellipse cx={bb.cx} cy={bb.yRim} rx={bb.rxRim} ry={bb.ryRim} fill="#e8eff5" fillOpacity="0.48" stroke="#273e52" strokeOpacity="0.72" strokeWidth="1" />
        <ellipse cx={bb.cx} cy={bb.yRim + 0.6} rx={bb.rxRim - 4.4} ry={bb.ryRim - 1.6} fill="#6c594b" fillOpacity="0.24" stroke="#273e52" strokeOpacity="0.45" strokeWidth="0.75" />

        {/* Веточка голубики с приглушёнными ягодами */}
        <path d={`M${bb.cx} ${bb.yRim} C${bb.cx} 367, ${bb.cx + 5} 357, ${bb.cx + 15} 348`} stroke="#286642" strokeOpacity="0.88" strokeWidth="1.8" strokeLinecap="round" />
        <path d={`M${bb.cx + 2} 371 C${bb.cx - 10} 367, ${bb.cx - 18} 359, ${bb.cx - 15} 352 C${bb.cx - 5} 354, ${bb.cx + 1} 363, ${bb.cx + 2} 371 Z`} fill="url(#cad-leaf-a)" stroke="#1f5935" strokeOpacity="0.8" strokeWidth="0.8" />
        <path d={`M${bb.cx + 5} 363 C${bb.cx + 17} 362, ${bb.cx + 25} 357, ${bb.cx + 26} 350 C${bb.cx + 16} 349, ${bb.cx + 8} 355, ${bb.cx + 5} 363 Z`} fill="url(#cad-leaf-b)" stroke="#1f5935" strokeOpacity="0.8" strokeWidth="0.8" />
        <circle cx={bb.cx - 5} cy="361" r="5.3" fill="#5974b5" fillOpacity="0.86" stroke="#283b6e" strokeOpacity="0.82" strokeWidth="0.8" />
        <circle cx={bb.cx + 5} cy="354" r="4.7" fill="#6f89c7" fillOpacity="0.86" stroke="#283b6e" strokeOpacity="0.82" strokeWidth="0.8" />
        <circle cx={bb.cx - 8} cy="370" r="4.2" fill="#4d66a6" fillOpacity="0.82" stroke="#283b6e" strokeOpacity="0.82" strokeWidth="0.75" />
        <circle cx={bb.cx - 6.6} cy="359.2" r="1.25" fill="#eef3ff" fillOpacity="0.85" />
        <circle cx={bb.cx + 3.6} cy="352.4" r="1.15" fill="#eef3ff" fillOpacity="0.85" />

        {/* Локальная шкала высоты справа */}
        <g stroke="#1d5c3c" strokeOpacity="0.46" strokeWidth="0.75">
          <line x1={bb.cx + bb.rxRim + 10} y1={bb.yRim} x2={bb.cx + bb.rxRim + 10} y2={bb.yBase} />
          <line x1={bb.cx + bb.rxRim + 5} y1={bb.yRim} x2={bb.cx + bb.rxRim + 15} y2={bb.yRim} />
          <line x1={bb.cx + bb.rxRim + 6.5} y1={bb.yRim + 37} x2={bb.cx + bb.rxRim + 13.5} y2={bb.yRim + 37} />
          <line x1={bb.cx + bb.rxRim + 6.5} y1={bb.yRim + 74} x2={bb.cx + bb.rxRim + 13.5} y2={bb.yRim + 74} />
          <line x1={bb.cx + bb.rxRim + 5} y1={bb.yBase} x2={bb.cx + bb.rxRim + 15} y2={bb.yBase} />
        </g>
      </g>

      {/* =====================================================================
          4. КАССЕТА «КЛУБНИКА» 2×6 (02046ded313e.webp) — верх-право
          ===================================================================== */}
      <g className="bp-obj bp-st">
        {/* Задние ножки (строго позади стаканов) */}
        {backLegs.map((leg, i) => (
          <g key={`bl-${i}`}>
            <polygon points={poly(leg.pts)} fill="#52645c" fillOpacity="0.28" stroke="#223a2f" strokeOpacity="0.42" strokeWidth="0.75" strokeDasharray="3 2" />
            <line x1={fmt(leg.foot.x - 5)} y1={fmt(leg.foot.y)} x2={fmt(leg.foot.x + 5)} y2={fmt(leg.foot.y)} stroke="#1d5c3c" strokeOpacity="0.25" strokeWidth="0.75" />
          </g>
        ))}

        {/* Висящие стаканы (дальний ряд r=1, затем ближний r=0) */}
        {stCells.map((cell, i) => (
          <g key={`cup-${i}`}>
            <path d={cell.cup.path} fill="url(#cad-sage-cyl)" stroke="#243c31" strokeOpacity={cell.r === 1 ? 0.36 : 0.6} strokeWidth="0.75" strokeLinejoin="round" />
            <path d={cell.cup.botDash} stroke="#1d5c3c" strokeOpacity="0.26" strokeWidth="0.6" strokeDasharray="2 2" />
          </g>
        ))}

        {/* Непрозрачная светлая подложка корпуса рейки, чтобы стаканы и задние ножки не просвечивали сквозь плиту */}
        <polygon points={poly(rFront)} fill="#f8fbf9" />
        <polygon points={poly(rLeft)} fill="#f8fbf9" />
        <polygon points={poly(rTop)} fill="#f8fbf9" />

        {/* Боковые бортики верхней рейки */}
        <polygon points={poly(rFront)} fill="#566860" fillOpacity="0.52" stroke="#223a2f" strokeOpacity="0.7" strokeWidth="0.95" strokeLinejoin="round" />
        <polygon points={poly(rLeft)} fill="#768980" fillOpacity="0.46" stroke="#223a2f" strokeOpacity="0.7" strokeWidth="0.95" strokeLinejoin="round" />

        {/* Верхняя плита рейки (чуть плотнее, чтобы трилистники читались идеально чётко) */}
        <polygon points={poly(rTop)} fill="url(#cad-cassette-deck)" stroke="#223a2f" strokeOpacity="0.76" strokeWidth="1.05" strokeLinejoin="round" />

        {/* Ячейки: прямоугольная рамка + фирменное трилистное отверстие */}
        {stCells.map((cell, i) => (
          <g key={`cell-${i}`}>
            <polygon points={cell.frame} fill="#e8f0eb" fillOpacity="0.24" stroke="#223a2f" strokeOpacity="0.38" strokeWidth="0.65" />
            <path
              d={cell.opening}
              fill={cell.sprout || cell.berry ? '#6b5648' : '#2d4037'}
              fillOpacity={cell.sprout || cell.berry ? 0.32 : 0.44}
              stroke="#1f362c"
              strokeOpacity="0.72"
              strokeWidth="0.82"
            />
          </g>
        ))}

        {/* Передние опорные клиновидные ножки-рёбра */}
        {frontLegs.map((leg, i) => (
          <g key={`fl-${i}`}>
            <polygon points={poly(leg.pts)} fill="#495b53" fillOpacity="0.6" stroke="#1e362b" strokeOpacity="0.76" strokeWidth="0.9" strokeLinejoin="round" />
            <path d={linePath(leg.spine[0], leg.spine[1])} stroke="#e3eee8" strokeOpacity="0.5" strokeWidth="0.85" />
            <path d={linePath(leg.cap[0], leg.cap[1])} stroke="#e3eee8" strokeOpacity="0.55" strokeWidth="0.8" />
            <line x1={fmt(leg.foot.x - 6)} y1={fmt(leg.foot.y)} x2={fmt(leg.foot.x + 6)} y2={fmt(leg.foot.y)} stroke="#1d5c3c" strokeOpacity="0.36" strokeWidth="0.8" />
          </g>
        ))}

        {/* Ростки и ягоды клубники */}
        {stCells.map((cell, i) => (
          <g key={`bot-${i}`}>
            {cell.sprout && (
              <g>
                <path d={`M${fmt(cell.center.x)} ${fmt(cell.center.y)} Q${fmt(cell.center.x - 1.5)} ${fmt(cell.center.y - 12)} ${fmt(cell.center.x - 0.5)} ${fmt(cell.center.y - 20)}`} stroke="#286642" strokeOpacity="0.8" strokeWidth="1.5" strokeLinecap="round" />
                <path d={`M${fmt(cell.center.x)} ${fmt(cell.center.y - 12)} C${fmt(cell.center.x - 10)} ${fmt(cell.center.y - 16)}, ${fmt(cell.center.x - 11)} ${fmt(cell.center.y - 24)}, ${fmt(cell.center.x - 4.5)} ${fmt(cell.center.y - 23)} C${fmt(cell.center.x - 1)} ${fmt(cell.center.y - 20)}, ${fmt(cell.center.x)} ${fmt(cell.center.y - 16)}, ${fmt(cell.center.x)} ${fmt(cell.center.y - 12)} Z`} fill="url(#cad-leaf-a)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.65" />
                <path d={`M${fmt(cell.center.x)} ${fmt(cell.center.y - 11)} C${fmt(cell.center.x + 10)} ${fmt(cell.center.y - 15)}, ${fmt(cell.center.x + 11)} ${fmt(cell.center.y - 23)}, ${fmt(cell.center.x + 4.5)} ${fmt(cell.center.y - 22)} C${fmt(cell.center.x + 1)} ${fmt(cell.center.y - 19)}, ${fmt(cell.center.x)} ${fmt(cell.center.y - 15)}, ${fmt(cell.center.x)} ${fmt(cell.center.y - 11)} Z`} fill="url(#cad-leaf-b)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.65" />
              </g>
            )}
            {cell.berry && (
              <g>
                <path d={`M${fmt(cell.center.x)} ${fmt(cell.center.y)} C${fmt(cell.center.x + 3)} ${fmt(cell.center.y - 13)}, ${fmt(cell.center.x + 9)} ${fmt(cell.center.y - 18)}, ${fmt(cell.center.x + 13)} ${fmt(cell.center.y - 13)}`} stroke="#286642" strokeOpacity="0.78" strokeWidth="1.4" strokeLinecap="round" />
                <path d={`M${fmt(cell.center.x)} ${fmt(cell.center.y - 9)} C${fmt(cell.center.x - 10)} ${fmt(cell.center.y - 13)}, ${fmt(cell.center.x - 11)} ${fmt(cell.center.y - 22)}, ${fmt(cell.center.x - 4)} ${fmt(cell.center.y - 21)} C${fmt(cell.center.x - 1)} ${fmt(cell.center.y - 18)}, ${fmt(cell.center.x)} ${fmt(cell.center.y - 13)}, ${fmt(cell.center.x)} ${fmt(cell.center.y - 9)} Z`} fill="url(#cad-leaf-a)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.65" />
                <path
                  d={`M${fmt(cell.center.x + 13)} ${fmt(cell.center.y - 13)} C${fmt(cell.center.x + 19)} ${fmt(cell.center.y - 13)}, ${fmt(cell.center.x + 19.5)} ${fmt(cell.center.y - 5)}, ${fmt(cell.center.x + 13)} ${fmt(cell.center.y + 1)} C${fmt(cell.center.x + 6.5)} ${fmt(cell.center.y - 5)}, ${fmt(cell.center.x + 7)} ${fmt(cell.center.y - 13)}, ${fmt(cell.center.x + 13)} ${fmt(cell.center.y - 13)} Z`}
                  fill="#cf5d6e"
                  fillOpacity="0.74"
                  stroke="#872e3e"
                  strokeOpacity="0.72"
                  strokeWidth="0.7"
                />
                <circle cx={fmt(cell.center.x + 11.2)} cy={fmt(cell.center.y - 7.5)} r="0.75" fill="#fff2f4" fillOpacity="0.88" />
                <circle cx={fmt(cell.center.x + 14.8)} cy={fmt(cell.center.y - 7.2)} r="0.75" fill="#fff2f4" fillOpacity="0.88" />
              </g>
            )}
          </g>
        ))}

        {/* Локальная размерная линия СТРОГО НАД задним бортом кассеты */}
        <g stroke="#b5582a" strokeOpacity="0.58" strokeWidth="0.8">
          <line x1={fmt(st(0, rackW, 3).x)} y1={fmt(st(0, rackW, 3).y)} x2={fmt(st(0, rackW, 24).x)} y2={fmt(st(0, rackW, 24).y)} strokeDasharray="2 2.5" />
          <line x1={fmt(st(rackL, rackW, 3).x)} y1={fmt(st(rackL, rackW, 3).y)} x2={fmt(st(rackL, rackW, 24).x)} y2={fmt(st(rackL, rackW, 24).y)} strokeDasharray="2 2.5" />
          <line x1={fmt(st(0, rackW, 20).x)} y1={fmt(st(0, rackW, 20).y)} x2={fmt(st(rackL, rackW, 20).x)} y2={fmt(st(rackL, rackW, 20).y)} />
          <circle cx={fmt(st(0, rackW, 20).x)} cy={fmt(st(0, rackW, 20).y)} r="1.8" fill="#b5582a" stroke="none" />
          <circle cx={fmt(st(rackL, rackW, 20).x)} cy={fmt(st(rackL, rackW, 20).y)} r="1.8" fill="#b5582a" stroke="none" />
        </g>
        <text x={fmt(st(rackL * 0.44, rackW, 27).x)} y={fmt(st(rackL * 0.44, rackW, 27).y)} fill="#b5582a" fillOpacity="0.72" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, monospace">2×6</text>
      </g>

      {/* =====================================================================
          5. ВЫСОКОЕ ТЕРРАКОТОВОЕ КАШПО (5ec6a291807b.webp) — с вкладышем
          ===================================================================== */}
      <g className="bp-obj bp-kp">
        <line x1={kp.cx} y1="340" x2={kp.cx} y2="504" stroke="#1d5c3c" strokeOpacity="0.22" strokeWidth="0.7" strokeDasharray="8 3.5 1.5 3.5" />
        <ellipse cx={kp.cx} cy={kp.yBase + 1} rx={kp.rxBase + 2} ry={kp.ryBase + 1} fill="#804020" fillOpacity="0.08" />

        <path
          d={`M${kp.cx - kp.rxBase},${kp.yBase} A${kp.rxBase},${kp.ryBase} 0 0,1 ${kp.cx + kp.rxBase},${kp.yBase}`}
          stroke="#8a4424"
          strokeOpacity="0.28"
          strokeWidth="0.65"
          strokeDasharray="2.5 2.5"
        />
        <path
          d={`M${kp.cx - kp.rxRim},${kp.yRim} L${kp.cx + kp.rxRim},${kp.yRim} L${kp.cx + kp.rxBase},${kp.yBase} Q${kp.cx},${kp.yBase + kp.ryBase * 1.45} ${kp.cx - kp.rxBase},${kp.yBase} Z`}
          fill="url(#cad-kashpo)"
          stroke="#7d3b1c"
          strokeOpacity="0.68"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path d={`M${kp.cx - 25},${kp.yRim + 6} L${kp.cx - 18},${kp.yBase - 2} L${kp.cx - 12},${kp.yBase - 1} L${kp.cx - 17},${kp.yRim + 6} Z`} fill="#fff0e6" fillOpacity="0.34" />
        <g stroke="#7d3b1c" strokeOpacity="0.2" strokeWidth="0.6">
          {kpShade.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        {/* Внешний край терракоты + вложенный тёмно-графитовый внутренний вкладыш */}
        <ellipse cx={kp.cx} cy={kp.yRim} rx={kp.rxRim} ry={kp.ryRim} fill="#e8b89b" fillOpacity="0.74" stroke="#7d3b1c" strokeOpacity="0.78" strokeWidth="1.05" />
        <ellipse cx={kp.cx} cy={kp.yRim} rx={kp.rxRim - kp.wallLip} ry={kp.ryRim - 1.2} fill="#46564f" fillOpacity="0.72" stroke="#22362d" strokeOpacity="0.8" strokeWidth="0.95" />
        <ellipse cx={kp.cx} cy={kp.yRim + 0.8} rx={kp.rxRim - kp.wallLip - 3} ry={kp.ryRim - 2.3} fill="#283530" fillOpacity="0.56" stroke="#85968f" strokeOpacity="0.48" strokeWidth="0.65" />

        {/* Локальный размер высоты слева */}
        <g stroke="#1d5c3c" strokeOpacity="0.48" strokeWidth="0.75">
          <line x1={kp.cx - kp.rxRim - 3} y1={kp.yRim} x2={kp.cx - kp.rxRim - 15} y2={kp.yRim} strokeDasharray="2 2.5" />
          <line x1={kp.cx - kp.rxBase - 3} y1={kp.yBase} x2={kp.cx - kp.rxRim - 15} y2={kp.yBase} strokeDasharray="2 2.5" />
          <line x1={kp.cx - kp.rxRim - 11} y1={kp.yRim} x2={kp.cx - kp.rxRim - 11} y2={kp.yBase} />
          <path d={`M${kp.cx - kp.rxRim - 13.5} ${kp.yRim + 2.5} L${kp.cx - kp.rxRim - 8.5} ${kp.yRim - 2.5}`} strokeWidth="0.95" />
          <path d={`M${kp.cx - kp.rxRim - 13.5} ${kp.yBase + 2.5} L${kp.cx - kp.rxRim - 8.5} ${kp.yBase - 2.5}`} strokeWidth="0.95" />
        </g>
        <text x={kp.cx - kp.rxRim - 22} y="427" fill="#1d5c3c" fillOpacity="0.6" fontSize="8.5" fontFamily="ui-monospace, SFMono-Regular, monospace">H</text>
      </g>

      {/* =====================================================================
          6. КВАДРАТНЫЙ ЖЁСТКИЙ ГОРШОК (single-pot-sq-1l.webp) — 5 рёбер + ножки
          ===================================================================== */}
      <g className="bp-obj bp-sq">
        <g stroke="#1d5c3c" strokeOpacity="0.26" strokeWidth="0.65" strokeDasharray="2.5 2.5">
          <path d={linePath(sqWallTop[0], sqBot[0])} />
          <path d={linePath(sqBot[0], sqBot[3])} />
          <path d={linePath(sqBot[0], sqBot[1])} />
        </g>

        <polygon points={sqFaceFL} fill="url(#cad-sq-l)" stroke="#243c31" strokeOpacity="0.68" strokeWidth="1" strokeLinejoin="round" />
        <polygon points={sqFaceFR} fill="url(#cad-sq-r)" stroke="#243c31" strokeOpacity="0.68" strokeWidth="1" strokeLinejoin="round" />

        {/* 5 сходящихся по конусу вертикальных рёбер жёсткости на обеих гранях */}
        <g stroke="#e6efea" strokeOpacity="0.46" strokeWidth="1.2">
          {sqFrontLeftRibs.map((rib, i) => (
            <line key={`sl-${i}`} x1={fmt(rib.a.x)} y1={fmt(rib.a.y)} x2={fmt(rib.b.x)} y2={fmt(rib.b.y)} />
          ))}
        </g>
        <g stroke="#22382e" strokeOpacity="0.46" strokeWidth="0.65">
          {sqFrontLeftRibs.map((rib, i) => (
            <line key={`slc-${i}`} x1={fmt(rib.a.x + 1.1)} y1={fmt(rib.a.y)} x2={fmt(rib.b.x + 0.9)} y2={fmt(rib.b.y)} />
          ))}
          {sqFrontRightRibs.map((rib, i) => (
            <line key={`sr-${i}`} x1={fmt(rib.a.x)} y1={fmt(rib.a.y)} x2={fmt(rib.b.x)} y2={fmt(rib.b.y)} />
          ))}
        </g>

        {/* Ступенчатый обод */}
        <polygon points={poly([sqTop[3], sqTop[2], sqRimBot[2], sqRimBot[3]])} fill="#768880" fillOpacity="0.52" stroke="#22382e" strokeOpacity="0.7" strokeWidth="0.9" strokeLinejoin="round" />
        <polygon points={poly([sqTop[2], sqTop[1], sqRimBot[1], sqRimBot[2]])} fill="#465850" fillOpacity="0.56" stroke="#22382e" strokeOpacity="0.7" strokeWidth="0.9" strokeLinejoin="round" />

        {/* Парные вырезы для штабелирования под ободом */}
        <polygon points={sqNotchFL1} fill="#283a32" fillOpacity="0.46" stroke="#1e342a" strokeOpacity="0.55" strokeWidth="0.6" />
        <polygon points={sqNotchFL2} fill="#283a32" fillOpacity="0.46" stroke="#1e342a" strokeOpacity="0.55" strokeWidth="0.6" />
        <polygon points={sqNotchFR1} fill="#1f2f28" fillOpacity="0.46" stroke="#1e342a" strokeOpacity="0.55" strokeWidth="0.6" />
        <polygon points={sqNotchFR2} fill="#1f2f28" fillOpacity="0.46" stroke="#1e342a" strokeOpacity="0.55" strokeWidth="0.6" />

        {/* Верхняя рамка и субстрат */}
        <path
          d={`M${poly(sqTop)} Z M${poly([...sqInTop].reverse())} Z`}
          fill="#8fa199"
          fillOpacity="0.48"
          fillRule="evenodd"
          stroke="#22382e"
          strokeOpacity="0.72"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <polygon points={poly(sqInTop)} fill="#6c594b" fillOpacity="0.28" stroke="#22382e" strokeOpacity="0.42" strokeWidth="0.75" />

        {/* Росток */}
        <path d={`M${fmt(sqCenter.x)} ${fmt(sqCenter.y)} C${fmt(sqCenter.x)} ${fmt(sqCenter.y - 16)}, ${fmt(sqCenter.x)} ${fmt(sqCenter.y - 26)}, ${fmt(sqCenter.x)} ${fmt(sqCenter.y - 34)}`} stroke="#286642" strokeOpacity="0.78" strokeWidth="1.7" strokeLinecap="round" />
        <path d={`M${fmt(sqCenter.x)} ${fmt(sqCenter.y - 16)} C${fmt(sqCenter.x - 14)} ${fmt(sqCenter.y - 21)}, ${fmt(sqCenter.x - 15)} ${fmt(sqCenter.y - 34)}, ${fmt(sqCenter.x - 5)} ${fmt(sqCenter.y - 32)} C${fmt(sqCenter.x - 1)} ${fmt(sqCenter.y - 28)}, ${fmt(sqCenter.x)} ${fmt(sqCenter.y - 20)}, ${fmt(sqCenter.x)} ${fmt(sqCenter.y - 16)} Z`} fill="url(#cad-leaf-a)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.75" />
        <path d={`M${fmt(sqCenter.x)} ${fmt(sqCenter.y - 20)} C${fmt(sqCenter.x + 14)} ${fmt(sqCenter.y - 24)}, ${fmt(sqCenter.x + 15)} ${fmt(sqCenter.y - 36)}, ${fmt(sqCenter.x + 5)} ${fmt(sqCenter.y - 34)} C${fmt(sqCenter.x + 1)} ${fmt(sqCenter.y - 30)}, ${fmt(sqCenter.x)} ${fmt(sqCenter.y - 24)}, ${fmt(sqCenter.x)} ${fmt(sqCenter.y - 20)} Z`} fill="url(#cad-leaf-b)" stroke="#1f5935" strokeOpacity="0.7" strokeWidth="0.75" />

        {/* Тонкая локальная выноска снизу */}
        <g stroke="#1d5c3c" strokeOpacity="0.4" strokeWidth="0.7">
          <line x1={fmt(sqBot[3].x - 3)} y1={fmt(sqBot[3].y + 8)} x2={fmt(sqBot[2].x - 2)} y2={fmt(sqBot[2].y + 8)} />
          <line x1={fmt(sqBot[3].x)} y1={fmt(sqBot[3].y + 3)} x2={fmt(sqBot[3].x)} y2={fmt(sqBot[3].y + 11)} />
          <line x1={fmt(sqBot[2].x)} y1={fmt(sqBot[2].y + 3)} x2={fmt(sqBot[2].x)} y2={fmt(sqBot[2].y + 11)} />
        </g>
      </g>
    </svg>
  )
}
