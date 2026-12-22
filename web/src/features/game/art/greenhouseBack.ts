import {
  across, alpha, blob, box, castShadow, type Ctx, down, fill, glow, INK, inside, lerp, line, mix, oval, type P2, PAL, planks, poly, random, shade, solid, tint,
} from './ink'
import { glassSheen, outside } from './greenhouseView'
import { at, dots, inkFor, leaf, rosette as leafRosette, slab, snowCap, stringLights, TAU } from './props'
import type { SceneLook } from './scene'
import { FRAME_PAINT, type GreenhouseLook } from './greenhouseLook'

/** Теплиця: скляна стіна й підлога для чотирьох розмірів (меблі — у greenhouse.ts, прикраси — у greenhouseDecor.ts) */

export const W = 1160
export const WALL = 236
/** 1 — затишна проста … 4 — ботанічна оранжерея */
export type Size = 1 | 2 | 3 | 4
/** Доріжка посередині: від і до */
export const AISLE = [W / 2 - 54, W / 2 + 54] as const

/** Розетка для декору (справжні рослини гравця малює plant.ts) */
export function rosette(c: Ctx, x: number, y: number, r: number, color: string, flat = 0.62) {
  leafRosette(c, x, y, r * 1.12, color, { flat, rings: r < 9 ? 2 : 3, tip: tint(color, 0.45), seed: Math.round(x), width: r < 9 ? 0.5 : 0.75 })
}
export function clayPot(c: Ctx, x: number, y: number, w: number, h: number, color: string = PAL.terracotta) {
  solid(c, poly([[x - w * 0.42, y - h * 0.8], [x + w * 0.42, y - h * 0.8], [x + w * 0.32, y], [x - w * 0.32, y]]), color, [x - w / 2, y - h, w, h], { width: 2 })
  fill(c, box(x - w * 0.42, y - h * 0.74, w * 0.84, h * 0.1), alpha(shade(color, 0.8), 0.35))
  solid(c, box(x - w / 2, y - h, w, h * 0.28, 3), color, [x - w / 2, y - h, w, h * 0.28], { width: 2 })
}

export function bricks(c: Ctx, x: number, y: number, w: number, h: number, seed: number, color = '#c4714c') {
  const r = random(seed)
  const bh = h / Math.max(1, Math.round(h / 12))
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  fill(c, box(x, y, w, h), '#cfae8d')
  for (let row = 0; row * bh < h - 1; row++)
    for (let bx = x - (row % 2) * 15; bx < x + w; bx += 30) {
      const col = mix(mix(color, shade(color, 0.3), r() * 0.8), tint(color, 0.45), r() * 0.45)
      const by = y + row * bh + 0.8
      fill(c, box(bx + 0.8, by, 28.4, bh - 1.6, 2), down(c, by, by + bh, tint(col, 0.1), col, shade(col, 0.16)))
      c.fillStyle = alpha('#fff0d0', 0.26)
      c.fillRect(bx + 3, by + 0.6, 24, 1.2)
      if (r() < 0.2) fill(c, oval(bx + 5 + r() * 18, by + bh * 0.5, 1.6 + r() * 2, 1), alpha(shade(color, 0.7), 0.3))
    }
  c.restore()
}

// ---------- Зелень на стіні ----------

type Trail = 'pearls' | 'fern' | 'trail' | 'bloom'
/** Кашпо, що звисає зі стелі, з довгими пагонами */
export function hanging(c: Ctx, x: number, y: number, color: string, kind: Trail, seed: number, top = 4) {
  const r = random(seed)
  for (const s of [-1, 0, 1]) line(c, poly([[x + s * 20, y - 2], [x, top]], false), 1.4, alpha('#6b5140', 0.85))
  const basket = () => solid(c, blob([[x - 23, y - 6], [x + 23, y - 6], [x + 18, y + 14], [x, y + 21], [x - 18, y + 14]]), '#d09a62', [x - 23, y - 6, 46, 28], {
    width: 2, depth: 0.5,
    detail: () => {
      for (let j = 0; j < 5; j++) for (let i = -4; i < 5; i++) {
        const p = box(x + i * 8 - 4 + (j % 2) * 4, y - 5 + j * 5.4, 7, 4.4, 2)
        fill(c, p, (i + j) % 2 ? '#e2b27a' : '#c48d55')
        line(c, p, 0.7, 'rgba(110,70,38,.45)')
      }
    },
  })
  basket()
  const strands = kind === 'fern' ? 17 : 12
  for (let i = 0; i < strands; i++) {
    const t = i / (strands - 1) - 0.5
    const len = 38 + r() * 46
    const x0 = x + t * 38
    const x1 = x0 + t * (kind === 'fern' ? 78 : 24)
    const y1 = y + (kind === 'fern' ? len * 0.55 - 24 * (1 - Math.abs(t) * 2) : len)
    const bend = (x0 + x1) / 2 + t * 22
    const point = (k: number) => [lerp(lerp(x0, bend, k), lerp(bend, x1, k), k), lerp(lerp(y - 6, y - 14, k), lerp(y - 14, y1, k), k)] as const
    line(c, blob([point(0), point(0.35), point(0.7), point(1)], false), 1.3, shade(color, 0.45))
    for (let k = 0.1; k <= 1; k += kind === 'fern' ? 0.085 : 0.1) {
      const [px, py] = point(k)
      const col = mix(tint(color, 0.34), shade(color, 0.24), r())
      if (kind === 'pearls') {
        fill(c, oval(px, py, 3.7), shade(color, 0.5))
        fill(c, oval(px, py, 3), col)
        fill(c, oval(px - 1, py - 1.1, 1), 'rgba(255,255,255,.75)')
      } else for (const s of [-1, 1]) leaf(c, px, py, kind === 'fern' ? 10 - k * 4 : 8.5, kind === 'fern' ? 4 : 5.5, kind === 'fern' ? (s < 0 ? 2.4 : 0.7) : s < 0 ? 2.1 : 1, col, { width: 0.4 })
      if (kind === 'bloom' && r() < 0.34) flower(c, px, py, 3.6, ['#f08fa6', '#fff2ee', '#f7c768'][Math.floor(r() * 3)])
    }
  }
}
export function flower(c: Ctx, x: number, y: number, q: number, color: string) {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x; fill(c, oval(x + Math.cos(a) * q * 0.62, y + Math.sin(a) * q * 0.55, q * 0.52, q * 0.46), i < 3 ? color : shade(color, 0.12)) }
  fill(c, oval(x, y, q * 0.3), '#ffd870')
}
/** Плющ чи троянда, що спускається згори: кут стіни, арка, шпалера */
export function ivy(c: Ctx, x: number, y: number, side: 1 | -1, seed: number, o: { strands?: number; long?: number; gap?: number; bloom?: string } = {}) {
  const { strands = 6, long = 110, gap = 18, bloom } = o
  const r = random(seed)
  for (let s = 0; s < strands; s++) {
    const len = long * (0.55 + r() * 0.6)
    const spread = s * gap + 6
    const pts = Array.from({ length: 6 }, (_, i) => [x + side * (spread + Math.sin(i * 1.3 + s) * 7), y + (len * i) / 5] as const)
    line(c, blob(pts, false), 1.8, '#5d6b3c')
    for (let i = 0; i < len / 6.5; i++) {
      const k = Math.min(4.99, (i / (len / 6.5)) * 5)
      const j = Math.floor(k)
      const px = lerp(pts[j][0], pts[j + 1][0], k - j) + (r() - 0.5) * 16
      const py = lerp(pts[j][1], pts[j + 1][1], k - j)
      const z = 4.4 + r() * 4
      const col = mix('#3f7c46', '#a9c867', r() * 0.8)
      const p = blob([[px, py - z], [px + z, py - z * 0.2], [px + z * 0.5, py + z * 0.5], [px, py + z * 1.2], [px - z * 0.5, py + z * 0.5], [px - z, py - z * 0.2]])
      fill(c, p, col)
      fill(c, oval(px - z * 0.3, py - z * 0.2, z * 0.36, z * 0.24, -0.5), alpha(tint(col, 0.7), 0.55))
      line(c, p, 0.9, alpha(shade(col, 0.8), 0.7))
      if (bloom && r() < 0.13) flower(c, px, py, 5.4, bloom)
    }
  }
}

// ---------- Скляна стіна ----------

const FRAMES = { 1: '#ecdcb8', 2: '#eef0dd', 3: '#8fb39c', 4: '#f3ecd9' } as const
/** Колір рам: вибраний гравцем або звичний для розміру */
function frameOf(size: Size, look?: GreenhouseLook) {
  const f = look?.frame
  if (f && f !== 'white') return { bar: FRAME_PAINT[f].bar, trim: FRAME_PAINT[f].trim, chosen: true }
  return { bar: f === 'white' && size === 3 ? '#eef0e4' : FRAMES[size], trim: f === 'white' && size === 3 ? '#6f8f80' : '#4c7a62', chosen: false }
}
/** Вітраж у півкрузі: пелюстки кольорового скла й свинцеві шви */
function stained(c: Ctx, x: number, y: number, rx: number, ry: number, night: boolean, colors: readonly string[], n: number, ink: string) {
  const ring = (k: number) => {
    const p = new Path2D()
    p.ellipse(x, y, rx * k, ry * k, 0, Math.PI, TAU)
    p.closePath()
    return p
  }
  const pt = (k: number, a: number): P2 => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]
  inside(c, ring(1), () => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
      const [a, b] = [Math.PI + (i / n) * Math.PI, Math.PI + ((i + 1) / n) * Math.PI]
      const [k0, k1] = j ? [0.38, 0.74] : [0.74, 1]
      const p = new Path2D()
      p.moveTo(...pt(k0, a))
      p.lineTo(...pt(k1, a))
      if (j) p.quadraticCurveTo(...pt(k1 * 1.22, (a + b) / 2), ...pt(k1, b))
      else p.ellipse(x, y, rx, ry, 0, a, b)
      p.lineTo(...pt(k0, b))
      p.closePath()
      const col = colors[(i + j * 2) % colors.length]
      fill(c, p, alpha(night ? tint(col, 0.1) : tint(col, 0.2), night ? 0.5 : 0.62))
      line(c, p, 1.7, ink)
    }
    fill(c, ring(0.38), alpha('#ffe08a', 0.75))
    for (let i = 0; i < 7; i++) line(c, poly([[x, y], pt(0.38, Math.PI + ((i + 0.5) / 7) * Math.PI)], false), 1.4, ink)
    fill(c, poly([[x - rx * 0.3, y], [x + rx * 0.02, y], [x + rx * 0.5, y - ry], [x + rx * 0.2, y - ry]]), 'rgba(255,255,255,.22)')
  })
  line(c, ring(0.38), 2, ink)
  line(c, ring(1), 2.4, ink)
}
const GLASS = ['#e58c7a', '#f2c25a', '#7fb88a', '#6fb0c4', '#c79bc6'] as const

/** Ряд арок: усе поза арками — мальоване дерево або метал із заокругленими кутами */
function arcade(c: Ctx, color: string, bays: readonly (readonly [x: number, w: number, top: number])[], spring: number) {
  const face = box(0, 0, W, spring)
  for (const [x, w, top] of bays) {
    face.moveTo(x + w - 7, spring)
    face.ellipse(x + w / 2, spring, w / 2 - 7, spring - top, 0, TAU, Math.PI, true)
    face.closePath()
  }
  c.fillStyle = down(c, 0, spring, shade(color, 0.16), color, tint(color, 0.18))
  c.fill(face, 'evenodd')
  for (const [x, w, top] of bays) {
    const rim = new Path2D()
    rim.ellipse(x + w / 2, spring, w / 2 - 7, spring - top, 0, Math.PI, TAU)
    line(c, rim, 8.6, inkFor(color))
    line(c, rim, 5.4, tint(color, 0.18))
    const inner = new Path2D()
    inner.ellipse(x + w / 2, spring, w / 2 - 12, spring - top - 5, 0, Math.PI, TAU)
    line(c, inner, 1.2, alpha(shade(color, 0.6), 0.6))
  }
}
function pillar(c: Ctx, x: number, w: number, y0: number, y1: number, color: string, gold = false) {
  slab(c, x - w / 2, y0, w, y1 - y0, color, { r: 1, width: 1.9, depth: 0.42, detail: () => { for (const k of [0.3, 0.55]) fill(c, box(x - w / 2 + w * k, y0, 1.6, y1 - y0), alpha(shade(color, 0.6), 0.3)) } })
  for (const y of [y0, y1 - 8]) slab(c, x - w / 2 - 3, y, w + 6, 8, gold ? '#dcb45c' : tint(color, 0.15), { r: 2, width: 1.7 })
}

/** Вітражна смуга ромбиками між y0 і y1 */
function quarries(c: Ctx, y0: number, y1: number, night: boolean) {
  const h = y1 - y0
  for (let x = -h / 2, i = 0; x < W; x += h * 0.8, i++) {
    const p = poly([[x, y0 + h / 2], [x + h * 0.4, y0], [x + h * 0.8, y0 + h / 2], [x + h * 0.4, y1]])
    fill(c, p, alpha(tint(GLASS[i % 5], night ? 0.05 : 0.25), night ? 0.5 : 0.66))
    line(c, p, 1.6, '#4b6355')
    fill(c, oval(x + h * 0.4, y0 + h / 2, 3), alpha('#ffe08a', 0.8))
  }
}
export function wall(c: Ctx, o: SceneLook, size: Size, /** куплений вітраж */ glass = false, look?: GreenhouseLook) {
  const paint = frameOf(size, look)
  const frame = paint.bar
  const ink = inkFor(size === 3 || paint.chosen ? paint.trim : frame)
  const glassH = WALL - 44
  inside(c, box(0, 0, W, WALL), () => {
    outside(c, o, W, WALL)
    glassSheen(c, o, W, WALL)
  })
  const beam = (x: number, y: number, w: number, h: number) => slab(c, x, y, w, h, frame, { r: 1.5, width: 1.8, depth: 0.3 })
  if (glass && size <= 2) for (let x = 0; x < W; x += 116) stained(c, x + 58, 92, 52, 76, o.night, (x / 116) % 2 ? GLASS : ['#f2c25a', '#e58c7a', '#7fb88a', '#c79bc6'], 7, '#4b6355')
  if (glass && size >= 3) quarries(c, size === 3 ? 96 : 110, 146, o.night)
  if (size <= 2) {
    for (let x = 58; x < W; x += 116) line(c, poly([[x, 96], [x, glassH]], false), 2.6, alpha(tint(frame, 0.2), 0.9))
    if (size === 2) for (let x = 0; x < W; x += 116) {
      const arch = new Path2D()
      arch.ellipse(x + 58, 92, 53, 66, 0, Math.PI, TAU)
      const fan = new Path2D()
      fan.ellipse(x + 58, 92, 20, 24, 0, Math.PI, TAU)
      for (const p of [arch, fan]) { line(c, p, 6, ink); line(c, p, 3.6, frame) }
      for (const a of [-2.3, -1.57, -0.84]) { const p = poly([[x + 58 + Math.cos(a) * 20, 92 + Math.sin(a) * 24], [x + 58 + Math.cos(a) * 53, 92 + Math.sin(a) * 66]], false); line(c, p, 4.4, ink); line(c, p, 2.2, frame) }
      if ((x / 116) % 3 === 1) stained(c, x + 58, 92, 20, 24, o.night, ['#f2c25a', '#e58c7a', '#7fb88a'], 4, '#5c6b58')
    }
    for (let x = 0; x <= W; x += 116) beam(Math.min(W - 11, Math.max(0, x - 5.5)), 0, 11, glassH)
    beam(0, 90, W, 8)
    beam(0, 0, W, 13)
  } else {
    const bays = size === 3
      ? Array.from({ length: 5 }, (_, i) => [i * 232, 232, 22] as const)
      : ([[0, 197, 34], [197, 197, 34], [394, 372, 4], [766, 197, 34], [963, 197, 34]] as const)
    const spring = size === 3 ? 92 : 106
    for (const [x, w, top] of bays) {
      const big = w > 300
      stained(c, x + w / 2, spring, w / 2 - 9, spring - top - 2, o.night, GLASS, big ? 11 : 7, '#4b6355')
      const n = big ? 5 : size === 3 ? 4 : 3
      for (let i = 1; i < n; i++) { const p = poly([[x + (w * i) / n, spring], [x + (w * i) / n, glassH]], false); line(c, p, 6, ink); line(c, p, 3.4, frame) }
    }
    arcade(c, frame, bays, spring)
    for (const [x] of bays.slice(1)) pillar(c, x, size === 3 ? 13 : 17, spring - 8, glassH, frame, size === 4)
    for (const x of [8, W - 8]) pillar(c, x, 16, spring - 8, glassH, frame, size === 4)
    beam(0, spring - 3, W, 6)
    beam(0, 148, W, 5)
    slab(c, -4, -4, W + 8, 12, size === 4 && !paint.chosen ? '#dcb45c' : paint.trim, { r: 0, width: 2 })
    // Медальйони між арками
    for (const [x] of bays.slice(1)) {
      solid(c, oval(x, 34, 12), size === 4 ? '#4f8a78' : '#e7efdf', [x - 12, 22, 24, 24], { width: 1.8 })
      leafRosette(c, x, 34, 9, size === 4 ? '#b5d6b4' : '#86ad8c', { flat: 0.95, rings: 2 })
    }
  }
  bricks(c, 0, WALL - 44, W, 44, 3, size === 4 ? '#b9866a' : '#c4714c')
  if (size >= 3) for (let x = 10; x < W; x += 58) {
    // Кахлі в цоколі
    const p = box(x, WALL - 34, 42, 24, 3)
    solid(c, p, size === 4 ? '#f1e7d0' : '#6fa394', [x, WALL - 34, 42, 24], { width: 1.6, depth: 0.22, detail: () => {
      fill(c, poly([[x + 21, WALL - 32], [x + 38, WALL - 22], [x + 21, WALL - 12], [x + 4, WALL - 22]]), size === 4 ? '#5f9486' : '#f0e4c8')
      fill(c, oval(x + 21, WALL - 22, 5, 4), '#dc9a5c')
    } })
  }
  slab(c, -4, WALL - 54, W + 8, 13, size >= 3 ? '#f2e8d2' : '#d9b583', { r: 3, width: 2, detail: () => { if (size < 3) planks(c, -4, WALL - 54, W + 8, 13, { size: 13, color: '#d9b583', seed: 8 }) } })
  fill(c, box(0, WALL - 41, W, 12), down(c, WALL - 41, WALL - 29, 'rgba(60,30,30,.4)', 'rgba(60,30,30,0)'))
  fill(c, box(0, WALL - 8, W, 8), down(c, WALL - 8, WALL, 'rgba(60,30,30,0)', 'rgba(60,30,30,.3)'))
  if (o.season === 'winter') for (let x = 5; x < W; x += 116) snowCap(c, x + 6, WALL - 53, 94, 8, x)
  sill(c, o)
  const lush = [0, 4, 7, 6, 7][size]
  ivy(c, 0, 4, 1, 21, { strands: lush, bloom: size > 1 && o.season !== 'winter' ? '#f3a7b4' : undefined, long: size === 1 ? 92 : 120 })
  ivy(c, W, 4, -1, 34, { strands: lush - 1, bloom: size > 1 && o.season !== 'winter' ? '#fff1ea' : undefined, long: size === 1 ? 80 : 112 })
  const baskets: readonly (readonly [number, number, string, Trail])[] = {
    1: [[404, 70, '#7fae5c', 'pearls'], [758, 66, '#8bb39a', 'trail']] as const,
    2: [[348, 62, '#8bb39a', 'trail'], [464, 80, '#7fae5c', 'pearls'], [580, 60, '#5f9c63', 'fern'], [696, 80, '#79a868', 'bloom'], [812, 64, '#93ae84', 'trail']] as const,
    3: [[378, 100, '#7fae5c', 'pearls'], [580, 78, '#5f9c63', 'fern'], [782, 100, '#79a868', 'bloom'], [464, 64, '#8bb39a', 'trail'], [696, 64, '#8bb39a', 'trail']] as const,
    4: [[330, 84, '#79a868', 'bloom'], [448, 96, '#7fae5c', 'pearls'], [712, 96, '#8bb39a', 'trail'], [826, 82, '#5f9c63', 'fern']] as const,
  }[size]
  baskets.forEach(([x, y, color, kind], i) => hanging(c, x, y, color, kind, 7 + i))
  if (size === 4) chandelier(c, 580, 76, o.night)
  const pegs = size === 4 ? [[8, 14], [197, 12], [394, 16]] as const : Array.from({ length: 6 }, (_, i) => [(i * W) / 5, 12] as const)
  stringLights(c, pegs, 11, o.night)
  if (size === 4) stringLights(c, [[766, 16], [963, 12], [W - 8, 14]], 11, o.night)
  if (size === 2) bunting(c, 120, 1040)
}

/** Різнобарвні прапорці вздовж верхньої балки */
function bunting(c: Ctx, x0: number, x1: number) {
  const cols = ['#e58c7a', '#f6e7c4', '#7fb08f', '#f2c25a', '#8cb9c6']
  const span = (x1 - x0) / 4
  for (let s = 0; s < 4; s++) {
    const y = (k: number) => 16 + 4 * 17 * k * (1 - k)
    const p = new Path2D()
    p.moveTo(x0 + s * span, y(0))
    p.quadraticCurveTo(x0 + (s + 0.5) * span, 16 + 34, x0 + (s + 1) * span, y(1))
    line(c, p, 1.6, '#8a6a4a')
    for (let i = 0; i < 8; i++) {
      const k = (i + 0.5) / 8
      const [x, yy] = [x0 + (s + k) * span, y(k)]
      const col = cols[(i + s) % 5]
      solid(c, poly([[x - 9, yy - 1], [x + 9, yy], [x + 1, yy + 17]]), col, [x - 9, yy, 18, 17], { width: 1.4, detail: () => { if (i % 2) dots(c, 5, i + s, [x - 7, yy + 1, 14, 9], ['#fff8e6'], [1, 1.5], 1) } })
    }
  }
}
/** Дрібниці на підвіконні: пташка, слоїк із водою й живцем, свічка, листівки на шибці */
function sill(c: Ctx, o: SceneLook) {
  const y = WALL - 52
  // Листівки
  for (const [x, yy, rot, col] of [[516, 122, -0.1, '#f7d9b0'], [541, 130, 0.09, '#cfe3d8']] as const) at(c, x, yy, () => {
    slab(c, -10, -13, 20, 26, '#fffaf0', { r: 1, width: 1.3, depth: 0.1 })
    fill(c, box(-8, -11, 16, 15), col)
    leafRosette(c, 0, -3, 5.6, x < 530 ? '#c98297' : '#6f9f88', { rings: 2, flat: 0.95 })
    fill(c, box(-5, -16, 10, 5), 'rgba(240,214,150,.85)')
  }, 1, rot)
  // Живець у склянці з водою
  at(c, 474, y, () => {
    leaf(c, 0, -12, 24, 9, -1.9, '#7aa96a')
    leaf(c, 0, -12, 22, 9, -1.1, '#93bd7c')
    leaf(c, 0, -12, 18, 8, -1.5, '#a6cb8a')
    const jar = box(-8, -18, 16, 18, 4)
    fill(c, jar, 'rgba(214,240,244,.75)')
    fill(c, box(-7, -11, 14, 10, 3), 'rgba(120,186,204,.6)')
    for (const k of [-3, 1, 4]) line(c, blob([[0, -11], [k, -6], [k * 1.2, -2]], false), 0.9, '#fff7e0')
    line(c, jar, 1.5, '#5d8089')
  })
  // Слоїк із ґудзиками насіння й свічка
  at(c, 640, y, () => {
    slab(c, -7, -16, 14, 16, '#e9c98e', { r: 3, width: 1.5, detail: () => dots(c, 22, 4, [-7, -12, 14, 12], ['#8a5a33', '#b9824e', '#f2dfae'], [1, 1.7], 1) })
    slab(c, -8, -20, 16, 5, '#c9775a', { r: 1.5, width: 1.4 })
    slab(c, 16, -12, 10, 12, '#fff4dc', { r: 2, width: 1.4 })
    if (o.night) { fill(c, oval(21, -18, 22), glow(c, 21, -18, 22, 'rgba(255,200,100,.75)', 'rgba(255,190,90,0)')); fill(c, oval(21, -16, 2, 4), '#ffd870') }
    else line(c, poly([[21, -12], [21, -15]], false), 1.2, INK)
  })
  // Синичка заглядає знадвору
  at(c, 604, y, () => {
    line(c, poly([[7, -9], [17, -14]], false), 4, '#5f7f86')
    solid(c, oval(0, -9, 9, 8), '#f0cf62', [-9, -17, 18, 16], { width: 1.5 })
    fill(c, blob([[-1, -15], [9, -12], [8, -6], [1, -8]]), '#7d9da0')
    solid(c, oval(-5, -17, 6, 5.6), '#3d4c56', [-11, -23, 12, 12], { width: 1.3 })
    fill(c, oval(-6, -15.6, 3.8, 2.6), '#fffaf0')
    fill(c, poly([[-11, -17], [-15, -15.4], [-11, -14.6]]), '#4a4038')
    fill(c, oval(-7, -18, 1), '#fff')
    for (const k of [-2, 2]) line(c, poly([[k, -2], [k, 0]], false), 1.2, '#4a4038')
  })
}
/** Люстра-тераріум: скляний багатогранник із садком усередині й лампочками */
function chandelier(c: Ctx, x: number, y: number, night: boolean) {
  line(c, poly([[x, 0], [x, y - 44]], false), 3, '#a88440')
  fill(c, oval(x, y, 120), glow(c, x, y, 120, `rgba(255,226,150,${night ? 0.65 : 0.34})`, 'rgba(255,214,130,0)'))
  const gem: P2[] = [[x, y - 46], [x + 40, y - 26], [x + 52, y + 8], [x + 28, y + 34], [x - 28, y + 34], [x - 52, y + 8], [x - 40, y - 26]]
  fill(c, poly(gem), night ? 'rgba(255,236,180,.42)' : 'rgba(228,248,244,.62)')
  inside(c, poly(gem), () => {
    fill(c, blob([[x - 60, y + 40], [x - 46, y + 12], [x, y + 18], [x + 46, y + 10], [x + 60, y + 40]]), '#7b5a44')
    dots(c, 40, 3, [x - 46, y + 14, 92, 18], ['#d9c8a8', '#a08a72', '#8fae6a'], [1.4, 3])
    leafRosette(c, x - 20, y + 10, 18, '#8fbfae', { tip: '#e8a598' })
    leafRosette(c, x + 20, y + 11, 16, '#c994b0', { tip: '#f3cdd6' })
    for (let i = 0; i < 7; i++) leaf(c, x + 1, y + 12, 27 - Math.abs(i - 3) * 3, 6, -2.6 + i * 0.35, '#73a878', { width: 1 })
  })
  const gold = '#cfa550'
  const edges: P2[][] = [[...gem, gem[0]], [gem[6], gem[1]], [gem[5], [x - 16, y + 4], [x + 16, y + 4], gem[2]], [gem[6], [x - 16, y + 4], gem[4]], [gem[1], [x + 16, y + 4], gem[3]], [gem[0], [x - 16, y + 4]], [gem[0], [x + 16, y + 4]]]
  for (const [w, col] of [[4, '#6a4c24'], [2, gold]] as const) for (const e of edges) line(c, poly(e, false), w, col)
  fill(c, poly([[x - 30, y - 24], [x - 14, y - 32], [x - 26, y + 2], [x - 44, y + 2]]), 'rgba(255,255,255,.4)')
  for (const s of [-1, 1]) for (const k of [1, 2]) {
    const [bx, by] = [x + s * (38 + k * 26), y + 2 - k * 4]
    line(c, blob([[x + s * 46, y - 8], [x + s * (44 + k * 12), y + 18], [bx, by + 6]], false), 2.6, '#a88440')
    fill(c, oval(bx, by - 4, 22), glow(c, bx, by - 4, 22, 'rgba(255,226,140,.85)', 'rgba(255,214,120,0)'))
    fill(c, oval(bx, by - 4, 5.4, 7), '#fff3c4')
    line(c, oval(bx, by - 4, 5.4, 7), 1.2, '#b98a3c')
    slab(c, bx - 4, by + 2, 8, 6, gold, { r: 2, width: 1.3 })
  }
}

// ---------- Підлога ----------

/** Тепле каміння різної ширини */
function flagstones(c: Ctx, h: number, base: string, seed: number) {
  const r = random(seed)
  fill(c, box(0, WALL, W, h - WALL), shade(base, 0.2))
  const th = 41
  for (let row = 0; WALL + row * th < h; row++) {
    const y = WALL + row * th
    for (let x = -r() * 50; x < W; ) {
      const w = 54 + r() * 58
      const col = mix(mix(base, '#d7a884', r() * 0.34), '#fbeed2', r() * 0.4)
      const p = box(x + 1.4, y + 1.4, w - 2.8, th - 2.8, 6 + r() * 5)
      fill(c, p, down(c, y, y + th, tint(col, 0.14), col, shade(col, 0.05)))
      line(c, poly([[x + 9, y + 3.4], [x + w - 12, y + 3.4]], false), 1.5, alpha('#fffbe8', 0.5))
      line(c, poly([[x + 7, y + th - 3.4], [x + w - 8, y + th - 3.4], [x + w - 3.6, y + th - 9]], false), 1.6, alpha('#8a5f48', 0.2))
      for (let i = 0; i < 4; i++) fill(c, oval(x + 8 + r() * (w - 16), y + 6 + r() * (th - 12), 0.8 + r() * 1.6, 0.8), alpha('#8a5f48', 0.22))
      if (r() < 0.1) {
        const cx = x + 12 + r() * (w - 28)
        line(c, blob([[cx, y + 2], [cx + 6, y + 14], [cx + 1, y + 24], [cx + 5, y + 32]], false), 1, alpha('#8a5f48', 0.34))
      }
      x += w
    }
  }
}
/** Кахель у шаховому порядку: великі плитки й маленькі ромби на стиках */
function tiles(c: Ctx, h: number, size: Size, night: boolean) {
  const r = random(44)
  const [a, b, dot] = size === 4 ? ['#efe4cf', '#dfe3cf', '#6f9e8e'] : ['#f0dcb9', '#e6c39d', '#6fa394']
  const dim = (x: string) => (night ? mix(x, '#a08a80', 0.35) : x)
  const [tw, th] = [58, 42]
  fill(c, box(0, WALL, W, h - WALL), dim('#c9ad8c'))
  for (let row = 0; WALL + row * th < h; row++) for (let col = 0; col * tw < W; col++) {
    const [x, y] = [col * tw, WALL + row * th]
    const k = mix((row + col) % 2 ? a : b, '#fff8e6', r() * 0.28)
    fill(c, box(x + 0.8, y + 0.8, tw - 1.6, th - 1.6, 2), down(c, y, y + th, dim(tint(k, 0.12)), dim(k)))
    line(c, poly([[x + 4, y + 2.4], [x + tw - 6, y + 2.4]], false), 1.2, 'rgba(255,255,244,.5)')
    if (r() < 0.12) fill(c, oval(x + tw * r(), y + th * r(), 12, 4, -0.4), 'rgba(255,255,255,.12)')
  }
  for (let row = 0; WALL + row * th < h; row++) for (let col = 0; col * tw <= W; col++) {
    const [x, y] = [col * tw, WALL + row * th]
    const d = poly([[x, y - 7], [x + 9, y], [x, y + 7], [x - 9, y]])
    fill(c, d, dim((row + col) % 3 ? dot : '#cf8560'))
    line(c, d, 0.9, alpha('#5a4a40', 0.4))
  }
}
/** Мексиканська теракотова плитка (сальтільо): квадрати теплих відтінків, світлі шви, плями випалу */
function terracotta(c: Ctx, h: number, dim: (x: string) => string) {
  const r = random(61)
  const [tw, th] = [56, 40]
  fill(c, box(0, WALL, W, h - WALL), dim('#e2cfb2'))
  for (let row = 0; WALL + row * th < h; row++) for (let col = 0; col * tw < W; col++) {
    const [x, y] = [col * tw + (row % 2 ? 0 : 0), WALL + row * th]
    const k = mix(mix('#c7744c', '#dc9a68', r()), '#b35f3e', r() * 0.3)
    const p = box(x + 2, y + 2, tw - 4, th - 4, 3)
    fill(c, p, down(c, y, y + th, dim(tint(k, 0.12)), dim(k), dim(shade(k, 0.06))))
    // Плями випалу й дрібні ямки глини
    if (r() < 0.55) fill(c, oval(x + 8 + r() * (tw - 16), y + 8 + r() * (th - 16), 6 + r() * 10, 3 + r() * 5, r()), alpha(dim(shade(k, 0.3)), 0.25))
    for (let i = 0; i < 5; i++) fill(c, oval(x + 5 + r() * (tw - 10), y + 5 + r() * (th - 10), 0.9, 0.7), alpha('#6e3a24', 0.35))
    line(c, poly([[x + 5, y + 3.6], [x + tw - 7, y + 3.6]], false), 1.3, 'rgba(255,236,210,.35)')
    line(c, poly([[x + 4, y + th - 3], [x + tw - 4, y + th - 3]], false), 1.4, alpha('#6e3a24', 0.25))
  }
}
/** Дерев'яний настил: довгі дошки впоперек, стики врозбіг і цвяхи */
function deck(c: Ctx, h: number, dim: (x: string) => string) {
  const r = random(62)
  planks(c, 0, WALL, W, h - WALL, { size: 27, color: dim('#c08d5c'), seed: 62, gap: 2.2 })
  for (let y = WALL; y < h; y += 27) {
    for (let x = r() * 300; x < W; x += 260 + r() * 220) {
      fill(c, box(x, y, 2.2, 27), alpha('#4f3020', 0.55))
      for (const dx of [-6, 8]) for (const dy of [7, 20]) fill(c, oval(x + dx, y + dy, 1.4), alpha('#3f2a20', 0.6))
    }
  }
  fill(c, box(0, WALL, W, h - WALL), across(c, 0, W, 'rgba(255,240,200,.08)', 'rgba(255,240,200,0)', 'rgba(60,30,20,.08)'))
}
/** Річкова галька в розчині: щільні овальні камінчики різних кольорів */
function pebbles(c: Ctx, h: number, dim: (x: string) => string) {
  const r = random(63)
  fill(c, box(0, WALL, W, h - WALL), dim('#cbbfa8'))
  const cols = ['#9a9590', '#b8ab98', '#7f7a76', '#c9bba4', '#a08670', '#d6cdbd', '#8a8f8c', '#b39478'].map(dim)
  for (let y = WALL + 5; y < h + 6; y += 8.5) for (let x = (y % 17) * 0.7; x < W + 10; x += 15 + r() * 6) {
    const [px, py, rx, ry] = [x + r() * 4, y + r() * 3, 6 + r() * 3.4, 3.6 + r() * 1.6]
    const col = cols[Math.floor(r() * cols.length)]
    const rot = (r() - 0.5) * 0.9
    fill(c, oval(px + 1, py + 1.4, rx, ry, rot), 'rgba(70,55,45,.32)')
    fill(c, oval(px, py, rx, ry, rot), col)
    fill(c, oval(px - rx * 0.3, py - ry * 0.35, rx * 0.45, ry * 0.35, rot), 'rgba(255,252,240,.32)')
  }
}
/** Візерунчаста смуга кахлю впоперек теплиці */
function tileBand(c: Ctx, y: number, x0: number, x1: number) {
  const n = Math.round((x1 - x0) / 30)
  const w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    const x = x0 + i * w
    const p = box(x + 0.6, y, w - 1.2, 25, 2)
    fill(c, p, i % 2 ? '#6fa394' : '#f3e5c8')
    const ink = i % 2 ? '#f3e5c8' : '#c9775a'
    for (const a of [0.8, 2.35, 3.95, 5.5]) leaf(c, x + w / 2, y + 12.5, 11, 6, a, ink, { width: 0.6, tip: ink })
    fill(c, oval(x + w / 2, y + 12.5, 2.4), '#f2c25a')
    line(c, p, 1, 'rgba(80,60,50,.4)')
  }
  for (const yy of [y - 4, y + 25]) fill(c, box(x0, yy, x1 - x0, 4), '#4f8272')
}

function aisle(c: Ctx, o: SceneLook, size: Size, h: number) {
  const [a, b] = AISLE
  const top = WALL + 74
  const w = b - a
  for (let i = 0; i < 6; i++) fill(c, box(a - 2 - i * 2, top - i, w + 4 + i * 4, h - top, 6), 'rgba(80,45,40,.045)')
  const dim = (x: string) => (o.night ? mix(x, '#8a746c', 0.3) : x)
  if (size <= 2) {
    planks(c, a, top, w, h - top, { size: 23, color: dim('#c8955f'), seed: 4 })
    for (let y = top; y < h; y += 23) for (const x of [a + 9, b - 9]) fill(c, oval(x, y + 11, 1.5), 'rgba(70,40,30,.5)')
    for (const x of [a, b - 7]) planks(c, x, top, 7, h - top, { size: 7, vertical: true, color: dim('#a8733f'), seed: 5 })
    line(c, box(a, top, w, h), 2, alpha(shade(PAL.wood, 0.7), 0.7))
  }
  if (size === 2) {
    // Ткана доріжка з китицями
    const [x0, x1, y0, y1] = [a + 17, b - 17, top + 34, h - 92]
    fill(c, box(x0 - 1, y0 + 3, x1 - x0 + 5, y1 - y0 + 3), 'rgba(60,30,30,.28)')
    c.save()
    c.beginPath()
    c.rect(x0, y0, x1 - x0, y1 - y0)
    c.clip()
    fill(c, box(x0, y0, x1 - x0, y1 - y0), dim('#f0e2c2'))
    const cols = ['#c9674c', '#6f9d86', '#e0ab4e', '#5f93a3'].map(dim)
    for (let y = y0, i = 0; y < y1; y += 63, i++) {
      fill(c, box(x0, y, w, 8), cols[i % 4])
      fill(c, box(x0, y + 11, w, 2.4), cols[(i + 1) % 4])
      for (let k = 0; k < 5; k++) fill(c, poly([[x0 + 7 + k * 15, y + 28], [x0 + 14 + k * 15, y + 36], [x0 + 7 + k * 15, y + 44], [x0 + k * 15, y + 36]]), cols[(i + 2 + (k % 2)) % 4])
      fill(c, box(x0, y + 50, w, 2.4), cols[(i + 1) % 4])
    }
    c.strokeStyle = 'rgba(90,55,40,.13)'
    c.lineWidth = 1
    c.beginPath()
    for (let y = y0; y < y1; y += 3) { c.moveTo(x0, y); c.lineTo(x1, y) }
    c.stroke()
    fill(c, box(x0, y0, x1 - x0, y1 - y0), across(c, x0, x1, 'rgba(255,245,210,.22)', 'rgba(255,245,210,0)', 'rgba(80,40,40,.16)'))
    c.restore()
    for (const [y, s] of [[y0, -1], [y1, 1]]) for (let x = x0 + 2; x < x1; x += 5) line(c, poly([[x, y], [x + 1, y + s * 9]], false), 1.6, '#e7d3aa')
    line(c, box(x0, y0, x1 - x0, y1 - y0), 1.6, 'rgba(90,55,40,.6)')
  }
  if (size === 3) {
    fill(c, box(a, top, w, h - top), dim('#e9d7b4'))
    const t = 27
    const x0 = W / 2 - t * 1.5
    for (let y = top, j = 0; y < h; y += t, j++) for (let i = 0; i < 3; i++) {
      const [x, cx, cy] = [x0 + i * t, x0 + i * t + t / 2, y + t / 2]
      const odd = (i + j) % 2
      fill(c, box(x + 0.5, y + 0.5, t - 1, t - 1, 1.5), dim(odd ? '#f4e8cc' : '#cf8560'))
      const ink = dim(odd ? '#5f9486' : '#f6e6c6')
      for (const k of [0, 1, 2, 3]) fill(c, oval(cx + Math.cos((k * TAU) / 4 + 0.785) * 6.4, cy + Math.sin((k * TAU) / 4 + 0.785) * 6.4, 5.6, 2.8, (k * TAU) / 4 + 0.785), ink)
      fill(c, oval(cx, cy, 2.3), dim('#e6b04c'))
      for (const [dx, dy] of [[0, 0], [t, 0], [0, t], [t, t]]) fill(c, oval(x + dx, y + dy, 3), ink)
    }
    for (const x of [a, b - 13]) {
      fill(c, box(x, top, 13, h - top), dim('#4f8272'))
      for (let y = top + 8; y < h; y += 18) fill(c, poly([[x + 6.5, y - 6], [x + 11, y], [x + 6.5, y + 6], [x + 2, y]]), dim('#f0dfb6'))
    }
    line(c, box(a, top, w, h), 2, 'rgba(70,60,50,.6)')
  }
  if (size === 4) mosaic(c, a, top, w, h - top, dim)
}
/** Мозаїчна доріжка: хвилі камінців і великі квіти-сукуленти */
function mosaic(c: Ctx, x: number, y: number, w: number, h: number, dim: (x: string) => string) {
  const r = random(71)
  const cx = x + w / 2
  fill(c, box(x, y, w, h), dim('#b7a58c'))
  const q = 9
  for (let j = 0; j * q < h; j++) for (let i = 0; i * q < w; i++) {
    const px = x + i * q
    const py = y + j * q
    const edge = Math.min(px - x, x + w - q - px)
    const wave = Math.abs(px + q / 2 - cx - Math.sin((py - y) / 40) * 22)
    const col = edge < q * 0.9 ? '#3f7a6e' : edge < q * 1.9 ? '#e0b45c' : wave < 7 ? '#6fa9b4' : wave < 14 ? '#a9d0cf' : '#f3e9d2'
    fill(c, box(px + 0.6 + r() * 0.5, py + 0.6 + r() * 0.5, q - 1.6, q - 1.6, 1.6), dim(mix(col, r() < 0.5 ? '#ffffff' : '#8a6a52', r() * 0.16)))
  }
  for (let k = y + 100; k < y + h - 110; k += 126) {
    const petals = Math.round((k - y) / 126) % 2 ? ['#c9677a', '#eeb0b4', '#f8dccb'] : ['#5f9486', '#9cc7a8', '#e2ecc8']
    fill(c, oval(cx, k, 43, 37), dim('#6b5a4c'))
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; fill(c, oval(cx + Math.cos(a) * 39, k + Math.sin(a) * 33, 3.9, 3.3), dim(i % 2 ? '#e0b45c' : '#3f7a6e')) }
    fill(c, oval(cx, k, 34, 28.5), dim('#f6ecd6'))
    for (const [n, d, l, p] of [[10, 18, 13, petals[0]], [8, 11, 11, petals[1]], [6, 5, 8, petals[2]]] as const) for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + d
      at(c, cx + Math.cos(a) * d, k + Math.sin(a) * d * 0.86, () => { fill(c, poly([[l, 0], [0, l * 0.46], [-l * 0.6, 0], [0, -l * 0.46]]), dim(mix(p, '#ffffff', r() * 0.18))); line(c, poly([[l, 0], [0, l * 0.46], [-l * 0.6, 0], [0, -l * 0.46]]), 0.9, 'rgba(90,70,60,.5)') }, 1, a)
    }
    fill(c, oval(cx, k, 3.6), dim('#f2c25a'))
  }
  line(c, box(x, y, w, h), 2.2, 'rgba(70,60,50,.65)')
}

export function floor(c: Ctx, o: SceneLook, h: number, size: Size, rows: readonly number[], look?: GreenhouseLook) {
  const r = random(17)
  const kind = look?.floor ?? 'brick'
  const dim = (x: string) => (o.night ? mix(x, '#8a7a80', 0.35) : x)
  if (kind === 'terracotta') terracotta(c, h, dim)
  else if (kind === 'wood') deck(c, h, dim)
  else if (kind === 'pebble') pebbles(c, h, dim)
  else if (size <= 2) flagstones(c, h, o.night ? '#b59d8a' : size === 1 ? '#e6cca4' : '#ecd2a8', 17)
  else tiles(c, h, size, o.night)
  if (size === 3 && kind === 'brick') for (const y of rows) tileBand(c, y + 52, 22, W - 22)
  // Мох і травинки між каменями, найбільше — попід стінами
  if ((size <= 2 && kind === 'brick') || kind === 'pebble') for (let i = 0; i < h / 8; i++) {
    const row = Math.floor(r() * ((h - WALL) / 41))
    const x = r() < 0.42 ? 18 + r() * 60 : r() < 0.7 ? W - 18 - r() * 60 : r() * W
    const y = WALL + row * 41 + (r() - 0.5) * 3
    const col = mix('#7d9a52', '#a8b865', r())
    for (let k = 0; k < 4; k++) fill(c, oval(x + (r() - 0.5) * 18, y + (r() - 0.5) * 3, 3 + r() * 5, 1.6 + r() * 1.6), alpha(col, 0.5))
    if (r() < 0.3) for (const d of [-3, 0, 3]) line(c, blob([[x, y + 1], [x + d * 0.6, y - 4], [x + d * 1.6, y - 8]], false), 1.3, alpha(shade(col, 0.15), 0.85))
  }
  aisle(c, o, size, h)
  sun(c, o, h, size)
  // Затінок біля стін і в кутках
  fill(c, box(0, WALL, W, 46), down(c, WALL, WALL + 46, 'rgba(70,35,45,.42)', 'rgba(70,35,45,.12)', 'rgba(70,35,45,0)'))
  fill(c, box(0, WALL, 90, h), across(c, 16, 90, 'rgba(70,40,50,.30)', 'rgba(70,40,50,0)'))
  fill(c, box(W - 90, WALL, 90, h), across(c, W - 90, W - 16, 'rgba(70,40,50,0)', 'rgba(70,40,50,.34)'))
  fill(c, box(0, h - 90, W, 60), down(c, h - 90, h - 30, 'rgba(70,40,50,0)', 'rgba(70,40,50,.22)'))
  sides(c, o, h, size, look)
  front(c, o, h, size, look)
}

/** Сонце крізь скляний дах: вікна світла, сітка рам і тіні листя */
function sun(c: Ctx, o: SceneLook, h: number, size: Size) {
  const k = o.night ? 0.16 : o.season === 'winter' ? 0.36 : 0.58
  const light = o.night ? '170,190,255' : '255,246,200'
  c.save()
  c.beginPath()
  c.rect(16, WALL, W - 32, h - WALL)
  c.clip()
  for (let y = WALL + 14, j = 0; y < h; y += 420, j++) for (let i = -1; i < 8; i++) {
    const x = i * 174 + (j % 2) * 70 + 40
    const g = down(c, y, y + 330, `rgba(${light},${k * (j ? 0.62 : 1)})`, `rgba(${light},${k * 0.3})`, `rgba(${light},0)`)
    for (const [dx, w] of [[0, 46], [52, 46], [104, 22]]) for (const [a, b] of [[0, 92], [98, 200], [206, 330]])
      fill(c, poly([[x + dx - a * 0.42, y + a], [x + dx + w - a * 0.42, y + a], [x + dx + w - b * 0.42, y + b], [x + dx - b * 0.42, y + b]]), g)
  }
  if (size >= 3 && !o.night) {
    // Кольорові зайчики від вітражів
    const r = random(9)
    for (let i = 0; i < 44; i++) {
      const [x, y, q] = [60 + r() * (W - 120), WALL + 40 + r() * 270, 9 + r() * 15]
      fill(c, poly([[x, y - q * 0.6], [x + q, y - q * 0.1], [x + q * 0.3, y + q * 0.7], [x - q * 0.8, y + q * 0.3]]), alpha(GLASS[i % 5], 0.2))
    }
  }
  const r = random(28)
  for (let i = 0; i < h / 130; i++) {
    const s = i % 2 ? 1 : -1
    at(c, W / 2 + s * (250 + r() * 280), 330 + r() * (h - 420), () => {
      for (let j = 0; j < 8; j++) fill(c, oval(14 + j * 11, (j % 2 ? 9 : -9), 13, 5.4, j % 2 ? 0.7 : -0.7), 'rgba(96,60,70,.085)')
      line(c, blob([[0, 0], [50, -4], [104, 2]], false), 3, 'rgba(96,60,70,.08)')
    }, 1, r() * TAU)
  }
  c.restore()
}

/** Бічні стіни в розрізі: рами зі склом і цегляний низ */
function sides(c: Ctx, o: SceneLook, h: number, size: Size, look?: GreenhouseLook) {
  const frame = frameOf(size, look).bar
  for (const x of [0, W - 18]) {
    fill(c, box(x, WALL - 40, 18, h), o.night ? '#6b7cab' : down(c, WALL, h, '#cfe9e6', '#b4d8cf'))
    for (let y = WALL; y < h; y += 46) fill(c, poly([[x, y + 22], [x + 18, y + 4], [x + 18, y + 14], [x, y + 32]]), 'rgba(255,255,255,.4)')
    for (let y = WALL - 6; y < h; y += 126) slab(c, x - 2, y, 22, 10, frame, { r: 1, width: 1.7 })
    for (const k of [0, 14]) slab(c, x + k, WALL - 54, 4.4, h - WALL + 54, frame, { r: 0, width: 1.5, depth: 0.2 })
  }
}

/** Передня стінка — низька цегла з отвором дверей; над нею — короби з квітами й ліхтарі */
function front(c: Ctx, o: SceneLook, h: number, size: Size, look?: GreenhouseLook) {
  const jamb = frameOf(size, look)
  const door = 66
  const r = random(51)
  // Поріг і смужка двору за дверима
  fill(c, box(W / 2 - door, h - 22, door * 2, 22), o.season === 'winter' ? '#e8eff5' : down(c, h - 22, h, '#cdbb98', o.season === 'autumn' ? '#c9b76a' : '#a2c873'))
  slab(c, W / 2 - door, h - 28, door * 2, 12, '#cfc1a8', { r: 2, width: 1.8, detail: () => dots(c, 40, 6, [W / 2 - door, h - 28, door * 2, 12], ['#b3a38a', '#e6dcc6'], [0.8, 1.6]) })
  for (const s of [0, 1]) {
    const [x, w] = s ? [W / 2 + door, W / 2 - door] : [0, W / 2 - door]
    bricks(c, x, h - 28, w, 28, 6 + s, size === 4 ? '#b9866a' : '#c4714c')
    fill(c, box(x, h - 28, w, 8), down(c, h - 28, h - 20, 'rgba(60,30,30,.35)', 'rgba(60,30,30,0)'))
    slab(c, x, h - 40, w, 14, size >= 3 ? '#f2e8d2' : '#e6d0a6', { r: 3, width: 2 })
    if (size >= 2) for (let fx = x + (s ? 190 : 30); fx < x + w - (s ? 60 : 190); fx += 170) {
      // Довгий горщик із квітами на парапеті
      for (let i = 0; i < 15; i++) leaf(c, fx + 8 + i * 8, h - 44, 13 + r() * 7, 6, -1.57 + (r() - 0.5) * 1.5, mix('#5f9a58', '#a9c86f', r()), { width: 0.9 })
      if (o.season !== 'winter') for (let i = 0; i < 9; i++) flower(c, fx + 10 + i * 13, h - 52 - r() * 8, 5.2, ['#f08fa6', '#fff6ee', '#f2b84a'][i % 3])
      slab(c, fx, h - 46, 128, 13, size === 2 ? '#c9775a' : size === 3 ? '#5f9486' : '#f6efde', { r: 3, width: 1.8, detail: () => { for (let i = 0; i < 12; i++) fill(c, oval(fx + 8 + i * 10.5, h - 39, 2), 'rgba(255,246,220,.7)') } })
    }
  }
  // Одвірки
  for (const s of [-1, 1]) {
    const x = W / 2 + s * (door + 2)
    slab(c, x - 8, h - 66, 16, 66, jamb.chosen ? jamb.bar : size >= 3 ? '#4f8272' : '#b9824e', { r: 2, width: 2.2, depth: 0.45 })
    slab(c, x - 11, h - 72, 22, 9, size === 4 ? '#dcb45c' : size === 3 ? '#8fb39c' : '#dcae78', { r: 3, width: 2 })
    if (size >= 3) {
      fill(c, oval(x, h - 84, 34), glow(c, x, h - 84, 34, `rgba(255,224,140,${o.night ? 0.8 : 0.35})`, 'rgba(255,214,120,0)'))
      solid(c, oval(x, h - 83, 9.5, 10.5), o.night ? '#fff0b8' : '#fdf3d4', [x - 10, h - 94, 20, 21], { width: 1.8 })
    } else {
      clayPot(c, x, h - 71, 22, 17, size === 2 ? '#7fa9b5' : PAL.terracotta)
      leafRosette(c, x, h - 92, 13, s < 0 ? '#9ac08c' : '#cf94a4', { tip: '#eab3a4' })
    }
  }
  // Килимок
  const [mx, my] = [W / 2 - 47, h - 72]
  castShadow(c, W / 2 + 2, h - 49, 60, 26, 0.3)
  slab(c, mx, my, 94, 42, size >= 3 ? '#4f8272' : '#b8764a', {
    r: 6, width: 2, depth: 0.22,
    detail: () => {
      dots(c, 200, 3, [mx, my, 94, 42], ['rgba(255,240,210,.22)', 'rgba(60,30,30,.16)'], [0.8, 1.6], 1)
      line(c, box(mx + 6, my + 6, 82, 30, 4), 2, alpha('#f3dcae', 0.85))
      leafRosette(c, W / 2, my + 21, 15, '#a3c590', { tip: '#f0b2a2', flat: 0.8 })
    },
  })
  if (o.season === 'autumn') for (let i = 0; i < 9; i++) at(c, W / 2 - 100 + r() * 200, h - 50 - r() * 46, () => leaf(c, 0, 0, 10, 6, 0, ['#d9752f', '#f0b548', '#b9502f'][i % 3], { width: 0.9 }), 1, r() * TAU)
  if (o.season === 'winter') for (let i = 0; i < 8; i++) fill(c, oval(W / 2 - 60 + r() * 120, h - 30 - r() * 34, 8 + r() * 8, 3 + r() * 3), 'rgba(250,252,255,.8)')
}
