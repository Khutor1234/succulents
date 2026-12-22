/**
 * Сад надворі: рослини мексиканського нагір'я, що ростуть поруч з ехеверіями (агава, юка, опунція, сотол,
 * бокарнея, окотильйо, ехінокактус, мамілярія, сосна пінйон, дуб, очиток, гехтія). Кожна — молода й доросла,
 * узимку може стояти під агроволокном, а загибла — суха й бура. Низ рослини — у (0, 0).
 * Розетки рахуються «у просторі»: кожен листок має напрям і нахил, далекі малюються першими, світло — згори ліворуч.
 */
import { alpha, blob, box, castShadow, clamp, down, fill, inside, line, mix, oval, poly, random, shade, solid, tint } from './ink'
import type { Ctx, P2 } from './ink'
import { TAU, at, foliage, inkFor, leaf } from './props'
import type { Ball } from './props'

export type GardenStage = 'young' | 'adult'
export const GARDEN_IDS = ['agave', 'yucca', 'opuntia', 'dasylirion', 'beaucarnea', 'fouquieria', 'echinocactus', 'mammillaria', 'pinyon', 'oak', 'sedum', 'hechtia'] as const
export type GardenId = (typeof GARDEN_IDS)[number]

/** Приблизний розмір рослини [ширина, висота] — для меж малюнка, укриття й місця на грядці */
export const GARDEN_SIZE: Record<GardenId, Record<GardenStage, readonly [number, number]>> = {
  agave: { young: [76, 44], adult: [178, 104] },
  yucca: { young: [86, 64], adult: [170, 236] },
  opuntia: { young: [52, 62], adult: [132, 132] },
  dasylirion: { young: [70, 52], adult: [150, 210] },
  beaucarnea: { young: [64, 64], adult: [150, 190] },
  fouquieria: { young: [70, 70], adult: [160, 214] },
  echinocactus: { young: [34, 30], adult: [86, 72] },
  mammillaria: { young: [40, 28], adult: [92, 46] },
  pinyon: { young: [56, 74], adult: [150, 196] },
  oak: { young: [56, 84], adult: [170, 212] },
  sedum: { young: [90, 18], adult: [172, 24] },
  hechtia: { young: [56, 34], adult: [130, 56] },
}
/** Наскільки хитається на вітрі */
const SWAY: Record<GardenId, number> = {
  agave: 0.004, yucca: 0.007, opuntia: 0.002, dasylirion: 0.02, beaucarnea: 0.022, fouquieria: 0.03,
  echinocactus: 0, mammillaria: 0, pinyon: 0.011, oak: 0.01, sedum: 0, hechtia: 0.008,
}
/** Дерева під укриттям ховають лише крону, а не стовбур */
const TREES = new Set<GardenId>(['yucca', 'pinyon', 'oak', 'beaucarnea', 'fouquieria'])

const isGarden = (id: string): id is GardenId => (GARDEN_IDS as readonly string[]).includes(id)

// ---------- Колір: живий чи сухий ----------

let tone = (x: string) => x
const DRY = '#a1835a'
const withTone = (dead: boolean, draw: () => void) => {
  const keep = tone
  if (dead) tone = (x) => mix(mix(x, DRY, 0.74), '#7d6448', clamp(0.45 - lightness3(x)))
  draw()
  tone = keep
}
const lightness3 = (x: string) => { const v = parseInt(x.slice(1, 7), 16); return (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255 }
const T = (x: string) => tone(x)

// ---------- Листок у просторі ----------

/** Вид згори навскіс: y — угору, z — до нас */
const project = (x: number, y: number, z: number): P2 => [x, -y * 0.82 + z * 0.57]
const LIGHT = [-0.55, 0.75, 0.37] as const

interface Leaf3 {
  /** Напрям по колу (0 — праворуч, π/2 — до нас) */
  phi: number
  /** Нахил над землею на початку, рад */
  el: number
  len: number
  wide: number
  /** Як змінюється нахил до кінчика (від'ємне — кінчик опускається) */
  bend: number
  color: string
  shape?: 'agave' | 'line' | 'ribbon'
  teeth?: string
  spine?: string
  tip?: string
  fibres?: boolean
  /** Світла смуга-жолобок уздовж листка */
  groove?: boolean
}
function leafPath(L: Leaf3, ox: number, oy: number, oz: number) {
  const n = L.len > 50 ? 12 : 8
  const pts: { p: P2; w: number; t: number }[] = []
  let [x, y, z] = [ox, oy, oz]
  let lit = 0
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const e = L.el + L.bend * t
    const [dx, dy, dz] = [Math.cos(e) * Math.cos(L.phi), Math.sin(e), Math.cos(e) * Math.sin(L.phi)]
    // Лице листка дивиться вгору-всередину; наскільки воно повернуте до нас — така й видима ширина
    const nrm = [-Math.sin(e) * Math.cos(L.phi), Math.cos(e), -Math.sin(e) * Math.sin(L.phi)]
    const face = Math.abs(nrm[1] * 0.57 + nrm[2] * 0.82)
    if (i === Math.round(n * 0.4)) lit = clamp(nrm[0] * LIGHT[0] + nrm[1] * LIGHT[1] + nrm[2] * LIGHT[2])
    const prof = L.shape === 'line' ? 1 - t ** 3 : L.shape === 'ribbon' ? (t < 0.85 ? 1 : (1 - t) / 0.15) : (0.62 + Math.min(1, t * 4) * 0.38) * (1 - t) ** 0.75
    pts.push({ p: project(x, y, z), w: L.wide * prof * (0.45 + 0.55 * face) * 0.5, t })
    x += (dx * L.len) / n
    y += (dy * L.len) / n
    z += (dz * L.len) / n
  }
  const left: P2[] = []
  const right: P2[] = []
  pts.forEach((q, i) => {
    const a = pts[Math.max(0, i - 1)].p
    const b = pts[Math.min(pts.length - 1, i + 1)].p
    const [tx, ty] = [b[0] - a[0], b[1] - a[1]]
    const d = Math.hypot(tx, ty) || 1
    left.push([q.p[0] - (ty / d) * q.w, q.p[1] + (tx / d) * q.w])
    right.push([q.p[0] + (ty / d) * q.w, q.p[1] - (tx / d) * q.w])
  })
  return { pts, left, right, lit, z: z - oz }
}
function drawLeaf3(c: Ctx, L: Leaf3, ox = 0, oy = 0, oz = 0) {
  const { pts, left, right, lit } = leafPath(L, ox, oy, oz)
  const col = T(L.color)
  const body = poly([...left, ...right.slice().reverse()])
  const [a, b] = [pts[0].p, pts[pts.length - 1].p]
  const base = mix(shade(col, 0.42), tint(col, 0.28), lit)
  const g = c.createLinearGradient(a[0], a[1], b[0], b[1])
  g.addColorStop(0, shade(base, 0.35))
  g.addColorStop(0.35, base)
  g.addColorStop(1, T(L.tip ?? tint(base, 0.18)))
  fill(c, body, g)
  if (L.groove && L.wide > 5) {
    // Жолобок: одна половина листка світліша
    const mid = pts.map((q) => q.p)
    fill(c, poly([...left, ...mid.slice().reverse()]), alpha(tint(base, 0.5), 0.22 + lit * 0.12))
    line(c, poly(mid.slice(1, -2), false), 0.7, alpha(shade(base, 0.5), 0.25))
  }
  line(c, body, L.wide > 4 ? 0.9 : 0.6, alpha(inkFor(col), 0.85))
  if (L.teeth) {
    c.fillStyle = T(L.teeth)
    c.beginPath()
    for (const side of [left, right]) for (let i = 2; i < side.length - 1; i += 1) {
      const [p, q] = [side[i], side[i - 1]]
      const s = Math.max(0.9, pts[i].w * 0.28)
      const [dx, dy] = [p[0] - pts[i].p[0], p[1] - pts[i].p[1]]
      const d = Math.hypot(dx, dy) || 1
      c.moveTo(p[0], p[1])
      c.lineTo(p[0] + (dx / d) * s * 1.4 + (p[0] - q[0]) * 0.3, p[1] + (dy / d) * s * 1.4 + (p[1] - q[1]) * 0.3)
      c.lineTo(q[0] * 0.5 + p[0] * 0.5, q[1] * 0.5 + p[1] * 0.5)
    }
    c.fill()
  }
  if (L.spine) {
    const q = pts[pts.length - 2].p
    const k = Math.max(2.2, L.len * 0.05) / (Math.hypot(b[0] - q[0], b[1] - q[1]) || 1)
    line(c, poly([b, [b[0] + (b[0] - q[0]) * k, b[1] + (b[1] - q[1]) * k]], false), Math.min(1.6, Math.max(0.8, L.wide * 0.045)), T(L.spine))
  }
  if (L.fibres) {
    // Юка нитчаста: білі кучеряві нитки, що відходять від країв листка
    c.strokeStyle = 'rgba(250,246,232,.85)'
    c.lineWidth = 0.6
    c.beginPath()
    for (const side of [left, right]) for (let i = 3; i < side.length - 2; i += 3) {
      const [x, y] = side[i]
      const s = side === left ? 1 : -1
      c.moveTo(x, y)
      c.bezierCurveTo(x + 5 * s, y - 3, x + 2 * s, y + 6, x + 8 * s, y + 4)
    }
    c.stroke()
  }
}
/** Розетка: усі листки, далекі — першими */
function rosette3(c: Ctx, leaves: Leaf3[], ox = 0, oy = 0) {
  const list = leaves.map((L) => ({ L, z: Math.sin(L.phi) * Math.cos(L.el + L.bend * 0.5) * L.len + L.el * 0.01 }))
  list.sort((a, b) => a.z - b.z)
  c.save()
  c.translate(ox, oy)
  for (const { L } of list) drawLeaf3(c, L)
  c.restore()
}
const GOLDEN = 2.39996

// ---------- Рослини ----------

/** Агава сальміана: велика сиво-блакитна розетка, широке листя з бурими зубцями й шипом на кінці */
function agave(c: Ctx, adult: boolean) {
  const [n, len, wide] = adult ? [28, 92, 36] : [14, 38, 15]
  castShadow(c, 6, -2, len * 0.95, len * 0.26, 0.42)
  const r = random(11)
  const leaves: Leaf3[] = []
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    const inner = 1 - k
    leaves.push({
      phi: i * GOLDEN + r() * 0.2, el: 0.55 + inner * 0.95 + r() * 0.08, len: len * (0.62 + k * 0.42 + r() * 0.08), wide: wide * (0.8 + k * 0.25),
      bend: adult ? -0.75 - k * 0.45 : -0.45, color: mix('#87a7a3', '#9db7b0', r()), shape: 'agave', teeth: '#6b4a32', spine: '#4e3424', tip: '#b7c7bc', groove: true,
    })
  }
  // Серцевина — щільно згорнуті молоді листки
  for (let i = 0; i < 5; i++) leaves.push({ phi: i * 1.26, el: 1.38, len: len * 0.5, wide: wide * 0.62, bend: -0.1, color: '#a8c2bb', shape: 'agave', spine: '#4e3424', teeth: '#6b4a32' })
  rosette3(c, leaves, 0, -4)
  if (adult) {
    // Відбитки сусідніх листків — світлі сліди на листі
    c.strokeStyle = 'rgba(240,248,244,.32)'
    c.lineWidth = 1
    c.beginPath()
    for (const [x, y] of [[-40, -22], [34, -26], [-14, -38], [52, -6]] as const) { c.moveTo(x - 10, y + 4); c.quadraticCurveTo(x, y - 6, x + 12, y + 2) }
    c.stroke()
  }
}
/** Юка нитчаста: доросла — деревце з кількома головами-кулями й сухою «спідницею», молода — розетка з нитками */
function yucca(c: Ctx, adult: boolean, time: number) {
  const r = random(23)
  const head = (x: number, y: number, s: number, seed: number) => {
    const q = random(seed)
    const leaves: Leaf3[] = []
    // Суха спідниця під головою
    for (let i = 0; i < 26 * s; i++) leaves.push({ phi: i * GOLDEN, el: -1.1 - q() * 0.35, len: 30 * s + q() * 8, wide: 3.4, bend: 0.1, color: mix('#b39a72', '#8a7354', q()), shape: 'line' })
    for (let i = 0; i < 52 * s; i++) {
      const k = i / (52 * s)
      leaves.push({ phi: i * GOLDEN, el: -0.55 + (1 - k) * 2.05, len: (34 + q() * 8) * s, wide: 5 * s, bend: -0.06, color: mix('#7f9a64', '#9db07a', q()), shape: 'line', spine: '#7a5a3a', fibres: i % 3 === 0, tip: '#c9c99a' })
    }
    rosette3(c, leaves, x, y)
  }
  if (!adult) {
    castShadow(c, 4, -2, 44, 12, 0.4)
    head(0, -18, 0.95, 5)
    return
  }
  castShadow(c, 10, -2, 70, 16, 0.42)
  const bark = T('#8c7a66')
  // Стовбур і розгалуження
  const limbs: [P2[], number][] = [
    [[[0, 0], [2, -60], [-4, -112], [-36, -160], [-46, -178]], 13],
    [[[-3, -108], [16, -142], [30, -186], [34, -204]], 10],
    [[[0, -84], [22, -100], [46, -124], [60, -140]], 8],
  ]
  for (const [pts, w] of limbs) {
    const p = blob(pts, false)
    line(c, p, w + 3, inkFor(bark))
    line(c, p, w, bark)
    line(c, p, w * 0.35, alpha(tint(bark, 0.5), 0.5))
  }
  // Волокниста кора
  c.strokeStyle = alpha(shade(bark, 0.5), 0.5)
  c.lineWidth = 0.9
  c.beginPath()
  for (let i = 0; i < 16; i++) { const y = -8 - i * 6.5; c.moveTo(-6 + r() * 3, y); c.lineTo(6 - r() * 3, y - 3) }
  c.stroke()
  solid(c, blob([[-12, 0], [-9, -14], [9, -14], [13, 0], [0, 3]]), bark, [-13, -14, 26, 17], { width: 1.6 })
  head(60, -144, 0.82, 7)
  head(-46, -182, 1, 3)
  head(34, -208, 0.95, 9)
  // Звисла волоть кремових квіток — так цвіте саме нитчаста юка
  const sway = Math.sin(time * 1.1) * 3
  const arc: P2[] = [[30, -226], [46, -246], [66, -240], [76 + sway * 0.5, -216], [78 + sway, -186]]
  const stem = blob(arc, false)
  line(c, stem, 3.4, inkFor('#9a8a5a'))
  line(c, stem, 2, T('#b5a878'))
  for (let i = 0; i < 22; i++) {
    const k = i / 21
    const [x0, y0] = [lerp2(66, 76 + sway * 0.5, 78 + sway, k), lerp2(-238, -214, -186, k)]
    const s = i % 2 ? 1 : -1
    const [x, y] = [x0 + s * (5 + (1 - k) * 3), y0 + 4]
    line(c, poly([[x0, y0], [x, y - 3]], false), 0.8, T('#9a8a5a'))
    solid(c, blob([[x - 3.2, y - 3], [x + 3.2, y - 3], [x + 3.6, y + 2], [x, y + 4.6], [x - 3.6, y + 2]]), T('#f6efd6'), [x - 3.6, y - 3, 7.2, 8], { width: 0.7, depth: 0.5 })
  }
}
/** Опунція: пласкі «вушка» з крапками ареол і жовтими гломхідіями, на верхніх — червоні плоди туни */
function opuntia(c: Ctx, adult: boolean) {
  const r = random(31)
  type Pad = { x: number; y: number; rot: number; s: number; fruit?: boolean; z: number }
  const pads: Pad[] = adult
    ? [
      { x: 0, y: -30, rot: 0, s: 1.05, z: 0 },
      { x: -26, y: -70, rot: -0.45, s: 0.95, z: -1 }, { x: 24, y: -74, rot: 0.38, s: 1, z: 1 },
      { x: -50, y: -98, rot: -0.75, s: 0.82, z: -2, fruit: true }, { x: -14, y: -116, rot: -0.12, s: 0.86, z: -1, fruit: true },
      { x: 44, y: -112, rot: 0.6, s: 0.8, z: 2, fruit: true }, { x: 12, y: -122, rot: 0.2, s: 0.74, z: 1, fruit: true },
      { x: -44, y: -32, rot: -1.0, s: 0.72, z: 2 }, { x: 46, y: -30, rot: 1.05, s: 0.7, z: 3 },
    ]
    : [{ x: 0, y: -24, rot: 0.05, s: 0.72, z: 0 }, { x: 11, y: -52, rot: 0.42, s: 0.55, z: 1 }]
  castShadow(c, 8, -2, adult ? 66 : 28, adult ? 16 : 8, 0.42)
  const green = '#7ea67a'
  for (const p of pads.sort((a, b) => a.z - b.z)) at(c, p.x, p.y, () => {
    const [w, h] = [17 * p.s, 26 * p.s]
    const pad = oval(0, 0, w, h)
    solid(c, pad, T(mix(green, r() < 0.5 ? '#94b27c' : '#6d9a78', r() * 0.5)), [-w, -h, w * 2, h * 2], {
      width: 1.5, depth: 0.5,
      detail: () => {
        fill(c, oval(-w * 0.3, -h * 0.3, w * 0.5, h * 0.55), 'rgba(240,250,220,.16)')
        // Ареоли рядами навскіс
        for (let j = -3; j <= 3; j++) for (let i = -2; i <= 2; i++) {
          const [x, y] = [(i + (j % 2 ? 0.5 : 0)) * w * 0.38, j * h * 0.27]
          if ((x / w) ** 2 + (y / h) ** 2 > 0.78) continue
          fill(c, oval(x, y, 1.5 * p.s + 0.4), T('#c9b06a'))
          fill(c, oval(x - 0.3, y - 0.4, 0.8 * p.s + 0.3), T('#f3e08a'))
          if ((i + j) % 3 === 0) line(c, poly([[x, y], [x + 2.4, y - 3.4]], false), 0.7, '#fbf6e6')
        }
      },
    })
    if (adult && p.fruit) for (const a of [-0.9, -0.3, 0.35, 0.9].slice(0, 2 + Math.round(r() * 2))) {
      const [x, y] = [Math.sin(a) * w * 0.95, -Math.cos(a) * h * 0.95]
      at(c, x, y, () => {
        solid(c, blob([[-4.2, 2], [-4.6, -5], [-2, -9], [2, -9], [4.6, -5], [4.2, 2], [0, 3.4]]), T('#b8344e'), [-5, -9, 10, 13], { width: 1.1, depth: 0.6 })
        fill(c, oval(-1.6, -4, 1.2, 2.2), 'rgba(255,220,230,.5)')
        for (const [dx, dy] of [[-2, -6], [1.6, -2], [-1, 0.6]]) fill(c, oval(dx, dy, 0.8), '#f0d080')
      }, 1, a * 0.9)
    }
  }, 1, p.rot)
}
/** Сотол (Dasylirion): куля з сотень вузьких сизих листків із світлими «пензликами» на кінцях, доросла — на короткому стовбурі з високим колосом */
function dasylirion(c: Ctx, adult: boolean, time: number) {
  const r = random(41)
  const [n, len, y0] = adult ? [130, 72, -44] : [60, 34, -6]
  castShadow(c, 6, -2, len * 0.8, len * 0.22, 0.42)
  if (adult) {
    const bark = T('#7d6a54')
    solid(c, blob([[-15, 0], [-12, -28], [-10, -46], [10, -46], [12, -28], [16, 0]]), bark, [-16, -46, 32, 46], {
      width: 1.6,
      detail: () => { c.strokeStyle = alpha(shade(bark, 0.6), 0.6); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 9; i++) { c.moveTo(-14, -4 - i * 5); c.quadraticCurveTo(0, -1 - i * 5, 14, -5 - i * 5) } c.stroke() },
    })
    // Колос: висока стрілка з густим вузьким суцвіттям
    const sw = Math.sin(time * 0.9) * 2
    const stalk = blob([[2, y0 - 30], [4, y0 - 90], [5 + sw * 0.5, y0 - 140], [6 + sw, y0 - 168]], false)
    line(c, stalk, 4.4, inkFor('#a08a5c'))
    line(c, stalk, 2.8, T('#b8a170'))
    for (let i = 0; i < 26; i++) {
      const k = i / 25
      const [x, y] = [4 + sw * (0.4 + k * 0.6) + (i % 2 ? 3.4 : -3.4) * (1 - k * 0.5), y0 - 96 - k * 70]
      fill(c, oval(x, y, 3.6 - k * 1.4, 2.6), T(i % 3 ? '#e6d39c' : '#cdb47a'))
    }
  }
  const leaves: Leaf3[] = []
  for (let i = 0; i < n; i++) {
    const k = i / n
    leaves.push({ phi: i * GOLDEN + r() * 0.3, el: -0.5 + (1 - k) * 2.1 + r() * 0.15, len: len * (0.8 + r() * 0.3), wide: adult ? 3.4 : 2.6, bend: -0.25 - r() * 0.2, color: mix('#8ea59c', '#a9bab0', r()), shape: 'line', tip: '#e6dcb8', teeth: i % 4 ? undefined : '#c9b98a' })
  }
  rosette3(c, leaves, 0, y0)
}
/** Бокарнея: роздута «слонова нога» з потрісканою корою, тонкий стовбур і чуб довгого листя, що звисає */
function beaucarnea(c: Ctx, adult: boolean, time: number) {
  const r = random(53)
  const [bw, bh, top] = adult ? [46, 52, -150] : [20, 22, -40]
  castShadow(c, 6, -2, bw * 1.5, bw * 0.32, 0.42)
  const bark = T('#9c8670')
  const trunk = adult
    ? blob([[-bw, -4], [-bw * 1.02, -bh * 0.55], [-bw * 0.6, -bh], [-9, -bh * 1.35], [-6, top + 8], [6, top + 8], [9, -bh * 1.35], [bw * 0.62, -bh], [bw * 1.04, -bh * 0.5], [bw, -4], [0, 2]])
    : blob([[-bw, -3], [-bw * 1.04, -bh * 0.6], [-bw * 0.5, -bh], [-4, -bh * 1.3], [-3, top + 4], [3, top + 4], [4, -bh * 1.3], [bw * 0.52, -bh], [bw * 1.05, -bh * 0.55], [bw, -3], [0, 2]])
  solid(c, trunk, bark, [-bw, top, bw * 2, -top], {
    width: 1.8, depth: 0.55,
    detail: () => {
      // Кора — пластинками, як висохла земля
      c.strokeStyle = alpha(shade(bark, 0.7), 0.6)
      c.lineWidth = 1
      c.beginPath()
      const cells = adult ? 40 : 12
      for (let i = 0; i < cells; i++) {
        const [x, y] = [(r() - 0.5) * bw * 1.9, -r() * bh * 1.05]
        const s = adult ? 7 : 4
        c.moveTo(x - s, y)
        c.lineTo(x - s * 0.2, y - s * 0.7)
        c.lineTo(x + s, y - s * 0.3)
        c.lineTo(x + s * 0.4, y + s * 0.6)
      }
      c.stroke()
    },
  })
  // Чуб: довгі стрічки, що звисають майже до землі
  const sw = Math.sin(time * 1.2) * 0.04
  const heads: [number, number, number][] = adult ? [[0, top, 1], [-30, top + 40, 0.6]] : [[0, top, 0.55]]
  if (adult) {
    const branch = blob([[-5, -110], [-18, -116], [-30, top + 44]], false)
    line(c, branch, 8, inkFor(bark))
    line(c, branch, 5.4, bark)
  }
  for (const [hx, hy, s] of heads) {
    const leaves: Leaf3[] = []
    const q = random(Math.round(hx * 3) + 9)
    for (let i = 0; i < 46 * s + 10; i++) {
      leaves.push({ phi: i * GOLDEN, el: 0.6 + q() * 0.9, len: (64 + q() * 26) * s, wide: 3.2, bend: -2.6 - q() * 0.6 + sw * 8, color: mix('#6f9a5c', '#94b672', q()), shape: 'ribbon', tip: '#c9c08a' })
    }
    rosette3(c, leaves, hx, hy)
  }
}
/** Окотильйо: віяло довгих колючих батогів із дрібним листям і червоними китицями квіток на кінцях */
function fouquieria(c: Ctx, adult: boolean, time: number) {
  const r = random(61)
  const [n, len] = adult ? [15, 190] : [6, 62]
  castShadow(c, 6, -2, adult ? 46 : 22, adult ? 12 : 7, 0.4)
  const canes = Array.from({ length: n }, (_, i) => ({ a: -1.57 + (i / (n - 1) - 0.5) * (adult ? 1.0 : 0.9) + (r() - 0.5) * 0.12, l: len * (0.75 + r() * 0.28), z: r() }))
  for (const k of canes.sort((a, b) => a.z - b.z)) {
    const sw = Math.sin(time * 1.4 + k.a * 4) * 0.03
    const end: P2 = [Math.cos(k.a + sw) * k.l, Math.sin(k.a + sw) * k.l]
    const mid: P2 = [end[0] * 0.45 + Math.cos(k.a) * 4, end[1] * 0.5]
    const p = blob([[Math.cos(k.a) * 3, 0], mid, end], false)
    const stem = T(mix('#8c7c62', '#a08f6e', k.z))
    line(c, p, (adult ? 4.6 : 3) + 1.6, inkFor(stem))
    line(c, p, adult ? 4.6 : 3, stem)
    line(c, p, 1, alpha(tint(stem, 0.5), 0.6))
    // Колючки й листочки вздовж батога
    for (let j = 1; j < 12; j++) {
      const t = j / 12
      const [x, y] = [lerp2(0, mid[0], end[0], t), lerp2(0, mid[1], end[1], t)]
      const s = j % 2 ? 1 : -1
      line(c, poly([[x, y], [x + s * 2.6, y - 2]], false), 0.8, T('#5e4a36'))
      if (t < 0.92) leaf(c, x + s * 1.5, y, 5 + r() * 2, 3, s > 0 ? -0.5 : -2.6, T('#7fae58'), { width: 0.5 })
    }
    if (adult && k.z > 0.25) for (let i = 0; i < 7; i++) {
      // Червоні трубчасті квітки
      const [x, y] = [end[0] + (r() - 0.5) * 5, end[1] + i * 2.6 - 4]
      fill(c, oval(x + (i % 2 ? 2 : -2), y, 1.8, 3.4, i % 2 ? 0.4 : -0.4), T(i % 3 ? '#d8432f' : '#f07a3a'))
    }
  }
}
const lerp2 = (a: number, b: number, c: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c
/** Ехінокактус: велика ребриста бочка з золотими колючками по гребенях і вовнистою верхівкою (доросла — у вінку жовтих квіток) */
function echinocactus(c: Ctx, adult: boolean) {
  const [R, H] = adult ? [40, 36] : [15, 13]
  const ribs = adult ? 22 : 13
  const yc = H * 0.62
  castShadow(c, 5, -1, R * 1.15, R * 0.3, 0.45)
  const green = T('#5a8a4c')
  // Точка на тілі: a — по колу, u — від верхівки (0) донизу
  const pt = (a: number, u: number): P2 => project(R * Math.sin(u) * Math.cos(a), yc + H * Math.cos(u), R * Math.sin(u) * Math.sin(a))
  const seen = (a: number, u: number) => Math.cos(u) * 0.57 + Math.sin(u) * Math.sin(a) * 0.82
  const U = Array.from({ length: 13 }, (_, i) => (i / 12) * 2.3)
  const [, cy] = project(0, yc, 0)
  const body = oval(0, cy, R, Math.hypot(H * 0.82, R * 0.57))
  c.save()
  c.clip(body)
  fill(c, body, shade(green, 0.3))
  const strips = Array.from({ length: ribs }, (_, i) => (i / ribs) * TAU).map((a) => ({ a, z: Math.sin(a) }))
  for (const { a } of strips.sort((p, q) => p.z - q.z)) {
    const [g0, g1] = [a - Math.PI / ribs, a + Math.PI / ribs]
    const strip = poly([...U.map((u) => pt(g0, u)), ...U.slice().reverse().map((u) => pt(g1, u))])
    const n = [Math.sin(1.1) * Math.cos(a), Math.cos(1.1), Math.sin(1.1) * Math.sin(a)]
    const lit = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2] + 0.15)
    const [top, low] = [pt(a, 0.2), pt(a, 2)]
    fill(c, strip, mix(shade(green, 0.45), tint(green, 0.32), lit))
    const ridge = poly(U.map((u) => pt(a, u)), false)
    line(c, ridge, adult ? 3.2 : 1.6, alpha(tint(green, 0.45), 0.35 * lit + 0.1))
    line(c, poly(U.map((u) => pt(g0, u)), false), 0.8, alpha(shade(green, 0.8), 0.55))
    void top; void low
  }
  fill(c, body, down(c, cy - R, cy + R, 'rgba(255,250,220,.12)', 'rgba(0,0,0,0)', 'rgba(30,40,40,.32)'))
  c.restore()
  line(c, body, 1.6, inkFor(green))
  // Золоті колючки по гребенях — лише з нашого боку
  c.strokeStyle = T('#f2c84a')
  c.lineWidth = adult ? 1 : 0.7
  c.beginPath()
  const len = adult ? 5 : 2.8
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * TAU
    for (let u = 0.24; u < 1.95; u += adult ? 0.27 : 0.38) {
      if (seen(a, u) < 0.08) continue
      const [x, y] = pt(a, u)
      for (let k = 0; k < 4; k++) { const d = (k / 4) * TAU + u + 0.4; c.moveTo(x, y); c.lineTo(x + Math.cos(d) * len, y + Math.sin(d) * len * 0.75 - 1) }
    }
  }
  c.stroke()
  // Вовниста верхівка
  const [, ty] = pt(0, 0)
  fill(c, oval(0, ty + 1, R * 0.3, R * 0.13), T('#e9cf86'))
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; fill(c, oval(Math.cos(a) * R * 0.22, ty + 1 + Math.sin(a) * R * 0.08, 2.4, 1.7), T('#f8e9b6')) }
  if (adult) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU
    at(c, Math.cos(a) * R * 0.27, ty + Math.sin(a) * R * 0.1, () => {
      for (let k = 0; k < 6; k++) leaf(c, 0, 0, 6.6, 3, -1.57 + (k - 2.5) * 0.42, T('#f5d23c'), { width: 0.5, tip: T('#fbe98a') })
    })
  }
}
/** Мамілярія: купка круглих кактусиків у білому мереживі колючок, доросла — з віночком рожевих квіток */
function mammillaria(c: Ctx, adult: boolean) {
  const r = random(71)
  const balls: [number, number, number][] = adult
    ? [[-28, -16, 13], [28, -15, 13.5], [-12, -30, 15], [14, -30, 14.5], [0, -14, 16], [-40, -9, 10], [40, -8, 10.5], [-1, -44, 13]]
    : [[-6, -12, 11], [10, -9, 8]]
  castShadow(c, 4, -1, adult ? 50 : 20, adult ? 11 : 6, 0.42)
  const green = '#5f8f5c'
  for (const [x, y, s] of balls.sort((a, b) => a[1] - b[1])) {
    const ball = oval(x, y, s, s * 0.94)
    solid(c, ball, T(mix(green, '#8fb07c', r())), [x - s, y - s, s * 2, s * 2], {
      width: 1.2, depth: 0.6,
      detail: () => {
        // Сосочки по спіралі, на кожному — біла зірочка колючок
        c.strokeStyle = 'rgba(252,250,244,.92)'
        c.lineWidth = 0.55
        c.beginPath()
        for (let i = 0; i < 34; i++) {
          const d = Math.sqrt((i + 0.5) / 34) * s * 0.92
          const a = i * GOLDEN
          const [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.94]
          for (let k = 0; k < 6; k++) { const b = (k / 6) * TAU; c.moveTo(px, py); c.lineTo(px + Math.cos(b) * 2.1, py + Math.sin(b) * 2.1) }
        }
        c.stroke()
      },
    })
    if (adult) for (let i = 0; i < 7; i++) {
      // Віночок квіток довкола верхівки
      const a = (i / 7) * TAU + x
      const [fx, fy] = [x + Math.cos(a) * s * 0.5, y - s * 0.5 + Math.sin(a) * s * 0.2]
      for (let k = 0; k < 7; k++) { const b = (k / 7) * TAU; fill(c, oval(fx + Math.cos(b) * 2.2, fy + Math.sin(b) * 1.6 - 1.4, 2.3, 1.1, b), T(k % 2 ? '#d43f8a' : '#e868a8')) }
      fill(c, oval(fx, fy - 1.4, 1.1), T('#f6d65a'))
    }
  }
}
/** Хвоя: крона з куль і пучки голок по краю */
function needles(c: Ctx, balls: Ball[], color: string, seed: number) {
  foliage(c, balls, T(color), seed, { dab: 3.4, width: 1.8 })
  const r = random(seed)
  c.lineWidth = 0.9
  for (const b of balls) {
    c.strokeStyle = T(tint(color, 0.3))
    c.beginPath()
    for (let i = 0; i < b.r * 1.5; i++) {
      const a = r() * TAU
      const [x, y] = [b.x + Math.cos(a) * b.r * 0.95, b.y + Math.sin(a) * b.r * 0.95]
      for (const d of [-0.3, 0, 0.3]) { c.moveTo(x, y); c.lineTo(x + Math.cos(a + d) * 5, y + Math.sin(a + d) * 5) }
    }
    c.stroke()
  }
}
/** Сосна пінйон (Pinus cembroides): невисока округла сосна з сизою хвоєю й дрібними шишками */
function pinyon(c: Ctx, adult: boolean) {
  const bark = T('#7a6250')
  if (!adult) {
    castShadow(c, 4, -2, 26, 7, 0.4)
    line(c, poly([[0, 0], [0, -20]], false), 5, inkFor(bark))
    line(c, poly([[0, 0], [0, -20]], false), 3.4, bark)
    for (let i = 0; i < 3; i++) needles(c, [{ x: 0, y: -26 - i * 15, r: 17 - i * 4.5 }, { x: -8 + i * 2, y: -20 - i * 15, r: 10 - i * 2 }, { x: 8 - i * 2, y: -21 - i * 15, r: 10 - i * 2 }], '#5d7f66', 5 + i)
    return
  }
  castShadow(c, 12, -2, 74, 18, 0.44)
  for (const [pts, w] of [[[[0, 0], [-4, -40], [6, -70], [-2, -96]], 12], [[[4, -46], [28, -76], [40, -96]], 6], [[[-2, -60], [-30, -86], [-46, -100]], 6]] as [P2[], number][]) {
    const p = blob(pts, false)
    line(c, p, w + 3, inkFor(bark))
    line(c, p, w, bark)
  }
  const crown: Ball[] = [
    { x: -52, y: -100, r: 26 }, { x: 50, y: -100, r: 27 }, { x: -22, y: -112, r: 30 }, { x: 22, y: -116, r: 31 },
    { x: -40, y: -140, r: 26 }, { x: 36, y: -146, r: 27 }, { x: 0, y: -150, r: 30 }, { x: -10, y: -178, r: 22 }, { x: 16, y: -176, r: 20 },
  ]
  needles(c, crown, '#587d66', 17)
  for (const [x, y] of [[-34, -96], [30, -104], [-6, -128], [46, -128]] as const) {
    solid(c, oval(x, y, 4.6, 5.4), T('#8a6440'), [x - 5, y - 6, 10, 11], { width: 1, detail: () => { c.strokeStyle = 'rgba(60,35,25,.6)'; c.lineWidth = 0.6; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(x - 4.6, y + k * 2.4); c.lineTo(x + 4.6, y + k * 2.4) } c.stroke() } })
  }
}
/** Мексиканський вічнозелений дуб: кручений стовбур, густа темна крона зі шкірястого листя */
function oak(c: Ctx, adult: boolean) {
  const r = random(83)
  const bark = T('#6f5845')
  if (!adult) {
    castShadow(c, 4, -2, 26, 7, 0.4)
    // Саджанець біля кілочка, підв'язаний мотузкою
    line(c, poly([[10, 0], [10, -70]], false), 4.4, inkFor('#b08a5a'))
    line(c, poly([[10, 0], [10, -70]], false), 3, T('#c9a06a'))
    const stem = blob([[0, 0], [2, -30], [-2, -58], [1, -76]], false)
    line(c, stem, 4, inkFor(bark))
    line(c, stem, 2.6, bark)
    line(c, poly([[1, -44], [10, -46]], false), 1.4, '#d9b46a')
    for (let i = 0; i < 11; i++) {
      const y = -26 - i * 5
      const s = i % 2 ? 1 : -1
      leaf(c, s * 1.5, y, 13 - i * 0.4, 7, s > 0 ? -0.5 - r() * 0.3 : -2.6 + r() * 0.3, T(mix('#5c7d4c', '#7d9a5c', r())), { width: 0.8 })
    }
    return
  }
  castShadow(c, 14, -2, 84, 20, 0.45)
  for (const [pts, w] of [[[[0, 0], [6, -34], [-4, -70], [4, -96]], 16], [[[2, -54], [34, -82], [54, -102]], 8], [[[-2, -64], [-34, -88], [-56, -104]], 8]] as [P2[], number][]) {
    const p = blob(pts, false)
    line(c, p, w + 3, inkFor(bark))
    line(c, p, w, bark)
    line(c, p, w * 0.25, alpha(tint(bark, 0.4), 0.5))
  }
  solid(c, blob([[-16, 0], [-10, -12], [10, -12], [17, 0], [0, 3]]), bark, [-17, -12, 34, 15], { width: 1.6 })
  const crown: Ball[] = [
    { x: -62, y: -110, r: 30 }, { x: 62, y: -110, r: 30 }, { x: -28, y: -124, r: 36 }, { x: 28, y: -126, r: 36 },
    { x: -50, y: -156, r: 30 }, { x: 48, y: -158, r: 30 }, { x: 0, y: -160, r: 38 }, { x: -18, y: -192, r: 26 }, { x: 22, y: -190, r: 25 },
  ]
  foliage(c, crown, T('#557548'), 29, { dab: 4.2, accents: [T('#a4b484'), T('#3f5c3a')], accentEvery: 4 })
  for (const [x, y] of [[-40, -100], [30, -108], [56, -132]] as const) {
    fill(c, oval(x, y, 2.6, 3.4), T('#9a7444'))
    fill(c, oval(x, y - 3, 3, 1.6), T('#6a5034'))
  }
}
/** Очиток: низький килимок із дрібних м'ясистих листочків із червоними кінчиками, дорослий — у жовтих зірочках */
function sedum(c: Ctx, adult: boolean) {
  const r = random(97)
  const patches: [number, number, number, number][] = adult
    ? [[-56, -6, 34, 12], [-10, -9, 40, 13], [40, -6, 36, 12], [72, -2, 16, 7], [-80, -1, 14, 6], [12, 2, 30, 8], [-38, 2, 22, 7]]
    : [[-30, -4, 16, 6], [12, -6, 18, 7], [38, -2, 10, 4]]
  for (const [x, y, w, h] of patches) {
    fill(c, oval(x + 2, y + 2, w * 1.05, h * 0.9), 'rgba(60,45,40,.22)')
    const n = Math.round(w * h * 0.32)
    for (let i = 0; i < n; i++) {
      const a = r() * TAU
      const d = Math.sqrt(r())
      const [px, py] = [x + Math.cos(a) * d * w, y + Math.sin(a) * d * h - (1 - d) * h * 0.6]
      const lit = clamp(0.5 - Math.cos(a) * 0.3 - Math.sin(a) * 0.3)
      const col = T(mix(mix('#5f8f4a', '#a9cf7a', lit), '#c9603f', r() < 0.25 ? 0.55 : 0))
      fill(c, oval(px, py, 2.2, 1.7, a), col)
      fill(c, oval(px - 0.6, py - 0.6, 0.8, 0.6), 'rgba(255,255,230,.45)')
    }
    if (adult) for (let i = 0; i < w * 0.3; i++) {
      const [fx, fy] = [x + (r() - 0.5) * w * 1.5, y - h * 0.5 + (r() - 0.5) * h]
      for (let k = 0; k < 5; k++) fill(c, oval(fx + Math.cos(k * 1.26 - 1.57) * 1.8, fy + Math.sin(k * 1.26 - 1.57) * 1.5, 1.5, 0.8, k * 1.26), T('#f2cf3a'))
      fill(c, oval(fx, fy, 0.7), T('#c98a2a'))
    }
  }
}
/** Гехтія: колюча бромелієва розетка — вузьке жорстке листя дугою, з гачкуватими білими зубцями, бронзове на сонці */
function hechtia(c: Ctx, adult: boolean) {
  const r = random(101)
  const one = (x: number, y: number, s: number, seed: number) => {
    const q = random(seed)
    const leaves: Leaf3[] = []
    const n = Math.round(24 * s)
    for (let i = 0; i < n; i++) {
      const k = i / n
      leaves.push({ phi: i * GOLDEN + q() * 0.2, el: 0.15 + (1 - k) * 1.05, len: (46 + q() * 10) * s * (0.7 + k * 0.4), wide: 15 * s, bend: -0.8 - k * 0.5, color: mix('#7c9e62', '#a88252', q() * 0.4), shape: 'agave', teeth: '#f3ead2', tip: '#c27a4e', groove: true })
    }
    rosette3(c, leaves, x, y)
  }
  castShadow(c, 5, -2, adult ? 62 : 26, adult ? 13 : 7, 0.42)
  if (adult) {
    one(-34, -4, 0.78, 3)
    one(30, -2, 0.7, 5)
    one(-2, 4, 1, 7)
  } else one(0, -2, 0.55, 7)
  void r
}

const PAINT: Record<GardenId, (c: Ctx, adult: boolean, time: number) => void> = {
  agave, yucca, opuntia, dasylirion, beaucarnea, fouquieria, echinocactus, mammillaria, pinyon, oak, sedum, hechtia,
}

// ---------- Укриття й сухі рослини ----------

/** Агроволокно на зиму: біле напівпрозоре полотно, підв'язане шпагатом, низькі — притиснуті камінцями */
function fleece(c: Ctx, id: GardenId, stage: GardenStage) {
  const [w0, h0] = GARDEN_SIZE[id][stage]
  const tree = TREES.has(id) && stage === 'adult'
  const w = w0 * 0.48 + 6
  const top = tree ? -h0 - 6 : -h0 * 0.86 - 4
  const bottom = tree ? -h0 * 0.42 : 6
  const tie = tree ? bottom + 10 : -Math.min(h0 * 0.3, 14)
  const r = random(id.length * 7 + (stage === 'adult' ? 3 : 0))
  const pts: P2[] = [[-w * 0.92, bottom], [-w * 1.02, (top + bottom) * 0.55], [-w * 0.8, top + (bottom - top) * 0.12], [-w * 0.3, top], [w * 0.32, top - 2], [w * 0.82, top + (bottom - top) * 0.14], [w * 1.02, (top + bottom) * 0.55], [w * 0.94, bottom], [w * 0.4, bottom + 5], [-w * 0.4, bottom + 4]]
  if (tree) pts.splice(8, 2, [w * 0.24, tie], [w * 0.5, bottom + 18], [0, tie + 4], [-w * 0.52, bottom + 16], [-w * 0.22, tie])
  const cloth = blob(pts)
  fill(c, cloth, down(c, top, bottom, 'rgba(252,253,255,.9)', 'rgba(236,242,248,.84)', 'rgba(214,224,236,.86)'))
  inside(c, cloth, () => {
    // Складки й світло на тканині
    for (let i = 0; i < 7; i++) {
      const x = -w * 0.8 + (i / 6) * w * 1.6 + (r() - 0.5) * 8
      line(c, blob([[x * 0.6, top + 6], [x * 0.95, (top + bottom) / 2], [x, bottom]], false), 2.2, 'rgba(150,168,192,.28)')
      line(c, blob([[x * 0.6 + 3, top + 8], [x * 0.95 + 3, (top + bottom) / 2], [x + 3, bottom]], false), 1.4, 'rgba(255,255,255,.55)')
    }
    fill(c, oval(-w * 0.35, top + (bottom - top) * 0.3, w * 0.4, (bottom - top) * 0.25), 'rgba(255,255,255,.35)')
    fill(c, box(w * 0.2, top, w, bottom - top + 20), 'rgba(120,140,170,.12)')
  })
  line(c, cloth, 1.3, 'rgba(110,128,150,.75)')
  // Шпагат
  const y = tree ? tie : bottom - Math.min(14, (bottom - top) * 0.25)
  const tw = tree ? w * 0.28 : w * 0.95
  line(c, blob([[-tw, y - 1], [0, y + 3], [tw, y - 1]], false), 1.8, '#a97f4a')
  line(c, blob([[tw * 0.1, y + 2], [tw * 0.22, y + 9], [tw * 0.12, y + 14]], false), 1.2, '#a97f4a')
  if (!tree) for (const s of [-1, 1]) {
    const [x, yy] = [s * w * 0.85, bottom + 1]
    fill(c, oval(x, yy, 7, 4.4), '#a49a8c')
    fill(c, oval(x - 1.6, yy - 1.4, 3.6, 2), 'rgba(255,255,255,.35)')
    line(c, oval(x, yy, 7, 4.4), 1, 'rgba(70,60,55,.6)')
  }
}
/** Сухе листя, що осипалось довкола загиблої рослини */
function litter(c: Ctx, id: GardenId, stage: GardenStage) {
  const [w] = GARDEN_SIZE[id][stage]
  const r = random(w)
  for (let i = 0; i < 9; i++) at(c, (r() - 0.5) * w * 0.9, 2 + r() * 6, () => leaf(c, 0, 0, 6 + r() * 5, 3.4, 0, mix('#b08a5c', '#8a6a48', r()), { width: 0.6 }), 1, r() * TAU)
}

/**
 * Рослина саду: низ у (0, 0), ≈ GARDEN_SIZE завбільшки. time — для легкого вітру (кактуси не хитаються).
 * frost — під агроволокном, dead — засохла.
 */
export function paintGardenPlant(c: Ctx, id: string, stage: GardenStage, time = 0, o: { frost?: boolean; dead?: boolean } = {}) {
  c.save()
  const k = o.frost ? 0 : gardenSway(id, time, o.dead)
  if (k) c.transform(1, 0, k, 1, 0, 0)
  paintGardenStill(c, id, stage, o, time)
  c.restore()
}
/** Нахил від вітру в мить time (0 — стоїть рівно): для c.transform(1, 0, k, 1, 0, 0) з низом рослини в (0, 0) */
export function gardenSway(id: string, time: number, dead = false) {
  const amp = SWAY[isGarden(id) ? id : 'agave'] * (dead ? 0.3 : 1)
  return amp ? (Math.sin(time * 1.3 + id.length) + 0.4 * Math.sin(time * 2.9)) * amp : 0
}
/** Те саме без вітру — щоб намалювати один раз і потім лише хитати готову картинку */
export function paintGardenStill(c: Ctx, id: string, stage: GardenStage, o: { frost?: boolean; dead?: boolean } = {}, time = 0) {
  const key: GardenId = isGarden(id) ? id : 'agave'
  const adult = stage === 'adult'
  c.save()
  if (o.dead) {
    // Засохла: бура, трохи осіла й нахилилась
    c.transform(1, 0, -0.05, 0.9, 0, 0)
    withTone(true, () => PAINT[key](c, adult, 0))
  } else PAINT[key](c, adult, time)
  c.restore()
  if (o.dead) litter(c, key, stage)
  if (o.frost) fleece(c, key, stage)
}

/** Межі малюнка рослини навколо (0, 0) — для кешу (листки агави звисають і вперед, нижче основи) */
export function gardenBounds(id: string, stage: GardenStage): readonly [number, number, number, number] {
  const [w, h] = GARDEN_SIZE[isGarden(id) ? id : 'agave'][stage]
  return [-w / 2 - 40, -h - 40, w + 80, h + 92]
}
