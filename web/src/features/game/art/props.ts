/** Спільні «меблі й дрібнички» для всіх місць гри: дошки, мішки, горщики, декоративні рослини, ліхтарі, вивіски. */
import type { Prop, Rect } from './scene'
import type { Ctx, P2, Paint } from './ink'
import { INK, PAL, across, alpha, blob, box, castShadow, down, fill, glow, lerp, line, mix, oval, planks, poly, random, shade, solid, tint } from './ink'

export const TAU = Math.PI * 2

/** Контур у тон речі */
export const inkFor = (color: string) => mix(INK, shade(color, 0.8), 0.35)

/** Нерухома річ */
export const still = (base: number, bounds: Rect, paint: (c: Ctx) => void): Prop => ({ base, bounds, paint })
/** Річ, що рухається */
export const moving = (base: number, bounds: Rect, paint: (c: Ctx, time: number) => void): Prop => ({ base, bounds, paint, live: true })

export function at(c: Ctx, x: number, y: number, draw: () => void, scale = 1, rot = 0) {
  c.save()
  c.translate(x, y)
  if (rot) c.rotate(rot)
  if (scale !== 1) c.scale(scale, scale)
  draw()
  c.restore()
}

/**
 * Складний малюнок, який лише трохи хитається: малюється один раз на прихованому полотні,
 * а далі щокадру — одна картинка. Якщо прихованого полотна немає — малюється щоразу.
 */
export function sprite(bounds: Rect, paint: (c: Ctx) => void, scale = 2): (c: Ctx) => void {
  let image: OffscreenCanvas | null = null
  return (c) => {
    if (typeof OffscreenCanvas === 'undefined') return paint(c)
    if (!image) {
      image = new OffscreenCanvas(Math.ceil(bounds[2] * scale), Math.ceil(bounds[3] * scale))
      const k = image.getContext('2d') as unknown as Ctx
      k.scale(scale, scale)
      k.translate(-bounds[0], -bounds[1])
      paint(k)
    }
    c.drawImage(image, bounds[0], bounds[1], bounds[2], bounds[3])
  }
}

// ---------- Дерево й прості форми ----------

/** Прямокутна річ з кольором, світлом, тінню й контуром */
export function slab(c: Ctx, x: number, y: number, w: number, h: number, color: string, o: { r?: number | number[]; width?: number; depth?: number; detail?: () => void } = {}) {
  solid(c, box(x, y, w, h, o.r ?? 3), color, [x, y, w, h], { width: o.width ?? 2.2, depth: o.depth, detail: o.detail })
}
/** Дерев'яна поверхня з дощок */
export function wood(c: Ctx, x: number, y: number, w: number, h: number, o: { color?: string; size?: number; vertical?: boolean; seed?: number; r?: number | number[]; width?: number; depth?: number } = {}) {
  const color = o.color ?? PAL.wood
  slab(c, x, y, w, h, color, { r: o.r, width: o.width, depth: o.depth, detail: () => planks(c, x, y, w, h, { size: o.size ?? Math.max(w, h), color, vertical: o.vertical, seed: o.seed ?? Math.round(x * 7 + y) }) })
}
/** Стільниця: видно верх (глибина d) і товстий передній край */
export function boardTop(c: Ctx, x: number, y: number, w: number, d: number, o: { color?: string; lip?: number; seed?: number; size?: number; r?: number } = {}) {
  const { color = PAL.woodLight, lip = 8, r = 3 } = o
  wood(c, x, y, w, d + 2, { color: tint(color, 0.18), size: o.size ?? d / 2, seed: o.seed, r: [r, r, 0, 0], depth: 0.2 })
  wood(c, x - 1, y + d, w + 2, lip, { color: shade(color, 0.16), seed: (o.seed ?? 1) + 3, r: [1, 1, 3, 3], depth: 0.25 })
  c.fillStyle = alpha(tint(color, 0.9), 0.7)
  c.fillRect(x + 2, y + d + 0.6, w - 4, 1.4)
}
/** Тінь від меблів: м'яка, зміщена праворуч і до нас */
export function floorShadow(c: Ctx, x: number, base: number, w: number, d = 26, strength = 0.3) {
  for (let i = 0; i < 16; i++) {
    const g = i * 1.3
    fill(c, box(x - 2 - g * 0.5, base - d - g * 0.3, w + 6 + g * 1.8, d + 4 + g, 8 + g), `rgba(50,30,40,${strength / 13})`)
  }
}
/** Фільонка на дверцятах чи панелі */
export function panel(c: Ctx, x: number, y: number, w: number, h: number, color: string, r = 3) {
  fill(c, box(x, y, w, h, r), shade(color, 0.18))
  line(c, box(x, y, w, h, r), 1.4, alpha(shade(color, 0.85), 0.75))
  line(c, poly([[x + 2, y + h - 1], [x + w - 1, y + h - 1], [x + w - 1, y + 2]], false), 1.3, alpha(tint(color, 0.7), 0.7))
}
/** Напис на вивіці, крейдою чи на етикетці */
export function label(c: Ctx, text: string, x: number, y: number, size: number, color: Paint = INK, o: { italic?: boolean; weight?: number; align?: CanvasTextAlign; max?: number } = {}) {
  c.save()
  c.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 700} ${size}px Georgia, 'Times New Roman', serif`
  c.textAlign = o.align ?? 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y, o.max)
  c.restore()
}
export function dots(c: Ctx, n: number, seed: number, b: Rect, colors: readonly string[], size: readonly [number, number], flat = 0.7) {
  const r = random(seed)
  for (let i = 0; i < n; i++) {
    c.fillStyle = colors[Math.floor(r() * colors.length)]
    const s = lerp(size[0], size[1], r())
    c.beginPath()
    c.ellipse(b[0] + r() * b[2], b[1] + r() * b[3], s, s * flat, r() * 3, 0, TAU)
    c.fill()
  }
}
/** Блискуча смужка на склі чи глазурі */
export function shine(c: Ctx, x: number, y: number, h: number, w = 3, a = 0.6) {
  fill(c, box(x, y, w, h, w / 2), `rgba(255,255,245,${a})`)
}

// ---------- Листя ----------

/** Один м'ясистий листок: основа в (x, y), росте під кутом ang (0 — праворуч, −π/2 — вгору) */
export function leaf(c: Ctx, x: number, y: number, len: number, wide: number, ang: number, color: string, o: { tip?: string; width?: number } = {}) {
  c.save()
  c.translate(x, y)
  c.rotate(ang)
  const p = new Path2D()
  p.moveTo(0, -wide * 0.16)
  p.bezierCurveTo(len * 0.35, -wide * 0.75, len * 0.8, -wide * 0.6, len, 0)
  p.bezierCurveTo(len * 0.8, wide * 0.6, len * 0.35, wide * 0.75, 0, wide * 0.16)
  p.closePath()
  fill(c, p, across(c, 0, len, shade(color, 0.32), color, o.tip ?? tint(color, 0.3)))
  const s = new Path2D()
  s.moveTo(len * 0.2, -wide * 0.12)
  s.quadraticCurveTo(len * 0.55, -wide * 0.36, len * 0.85, -wide * 0.1)
  line(c, s, Math.max(0.7, wide * 0.1), alpha(tint(color, 0.85), 0.6))
  line(c, p, o.width ?? 1.2, inkFor(color))
  c.restore()
}
/** Розетка сукулента (вигляд трохи згори), центр у (x, y) */
export function rosette(c: Ctx, x: number, y: number, r: number, color: string, o: { tip?: string; seed?: number; rings?: number; flat?: number; wide?: number; width?: number } = {}) {
  const { rings = 3, flat = 0.66, wide = 0.62, width = 1.1 } = o
  const rnd = random(o.seed ?? 1)
  c.save()
  c.translate(x, y)
  c.scale(1, flat)
  for (let k = 0; k < rings; k++) {
    const R = r * (1 - k / (rings + 0.35))
    const n = 8 - k
    const list = Array.from({ length: n }, (_, i) => (i / n) * TAU + k * 0.42 + rnd() * 0.12).sort((a, b) => Math.sin(a) - Math.sin(b))
    for (const a of list) {
      const lit = 0.5 - 0.5 * Math.cos(a + 0.8)
      leaf(c, Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12 - k * r * 0.1, R, R * wide, a, mix(shade(color, 0.14), tint(color, 0.2), lit * 0.6 + k * 0.2), { tip: o.tip, width })
    }
  }
  fill(c, oval(0, -rings * r * 0.1, r * 0.1), tint(color, 0.5))
  c.restore()
}
export interface Ball { x: number; y: number; r: number }
/** Крона чи кущ із круглих шапок листя; світло згори ліворуч */
export function foliage(c: Ctx, balls: readonly Ball[], color: string, seed: number, o: { dab?: number; accents?: readonly string[]; accentEvery?: number; width?: number } = {}) {
  const { dab = 4.5, accents, accentEvery = 6, width = 2.4 } = o
  const r = random(seed)
  const dark = shade(color, 0.42)
  const bumps = (b: Ball, grow: number) => {
    const n = Math.max(7, Math.round(b.r / 3.4))
    const p = new Path2D()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      p.moveTo(b.x + Math.cos(a) * b.r * 0.86 + b.r * 0.24 + grow, b.y + Math.sin(a) * b.r * 0.86)
      p.arc(b.x + Math.cos(a) * b.r * 0.86, b.y + Math.sin(a) * b.r * 0.86, b.r * 0.24 + grow, 0, TAU)
    }
    p.moveTo(b.x + b.r * 0.92, b.y)
    p.arc(b.x, b.y, b.r * 0.92, 0, TAU)
    return p
  }
  for (const b of balls) fill(c, bumps(b, width), inkFor(dark))
  for (const b of balls) {
    fill(c, bumps(b, 0), dark)
    c.save()
    c.clip(bumps(b, 0))
    c.fillStyle = glow(c, b.x - b.r * 0.3, b.y - b.r * 0.4, b.r * 1.35, tint(color, 0.22), color, alpha(color, 0))
    c.fillRect(b.x - b.r * 1.3, b.y - b.r * 1.3, b.r * 2.6, b.r * 2.6)
    c.restore()
    const n = Math.round((b.r * b.r) / (dab * dab * 1.5))
    for (let i = 0; i < n; i++) {
      const a = r() * TAU
      const d = Math.sqrt(r()) * b.r * 1.02
      const px = b.x + Math.cos(a) * d
      const py = b.y + Math.sin(a) * d
      const lit = (-(px - b.x) * 0.5 - (py - b.y)) / b.r
      const s = dab * (0.7 + r() * 0.6)
      const accent = accents && i % accentEvery === 0
      c.fillStyle = accent ? accents[Math.floor(r() * accents.length)] : lit > 0.15 ? tint(color, 0.1 + lit * 0.4 * r()) : lit > -0.35 ? mix(color, dark, r() * 0.5) : shade(dark, r() * 0.25)
      c.beginPath()
      c.ellipse(px, py, s, s * (accent ? 0.85 : 0.55), -0.6 + r() * 1.2, 0, TAU)
      c.fill()
    }
  }
}
/** Кущик: основа в (x, y) */
export function bush(c: Ctx, x: number, y: number, w: number, h: number, color: string, seed: number, o: { accents?: readonly string[]; accentEvery?: number; snow?: boolean; dab?: number } = {}) {
  castShadow(c, x + w * 0.06, y - 2, w * 0.6, h * 0.2, 0.34)
  const r = Math.min(w * 0.3, h * 0.42)
  const balls: Ball[] = [
    { x: x - w * 0.2, y: y - h + r, r: r * 0.95 }, { x: x + w * 0.16, y: y - h + r * 1.15, r },
    { x: x - w * 0.36 + r * 0.2, y: y - r * 0.95, r: r * 0.92 }, { x: x + w * 0.36 - r * 0.2, y: y - r * 0.9, r: r * 0.9 }, { x: x, y: y - r * 0.95, r },
  ]
  foliage(c, balls, color, seed, o)
  if (o.snow) for (const b of balls.slice(0, 4)) snowCap(c, b.x - b.r * 0.85, b.y - b.r * 0.45, b.r * 1.7, b.r * 0.65, seed + b.x)
}
/** Шапка снігу: нижній край хвилястий */
export function snowCap(c: Ctx, x: number, y: number, w: number, h: number, seed = 1) {
  const r = random(Math.round(seed * 13) + 5)
  const n = Math.max(3, Math.round(w / 16))
  const p = new Path2D()
  p.moveTo(x, y)
  p.bezierCurveTo(x + w * 0.1, y - h, x + w * 0.3, y - h * 1.05, x + w * 0.5, y - h)
  p.bezierCurveTo(x + w * 0.75, y - h * 1.05, x + w * 0.92, y - h * 0.9, x + w, y)
  for (let i = n; i > 0; i--) {
    const x1 = x + (w * (i - 1)) / n
    const dip = h * (0.15 + r() * 0.5)
    p.quadraticCurveTo(x + (w * (i - 0.5)) / n, y + dip * 2, x1, y + (i === 1 ? 0 : h * 0.06))
  }
  p.closePath()
  fill(c, p, down(c, y - h, y + h * 0.6, '#ffffff', '#f1f6fb', '#bccfe3'))
  line(c, p, 1.6, '#7389a6')
}

// ---------- Горщики й рослини для декору ----------

export const POT_COLORS = ['#c96f45', '#e9dcc3', '#5f95a8', '#d88e8a', '#7d9a6c', '#e0a94b', '#8a7aa8'] as const

/** Горщик: низ по центру в (x, y) */
export function pot(c: Ctx, x: number, y: number, w: number, h: number, color: string, o: { style?: 'rim' | 'round' | 'stripe' | 'dots' | 'zig'; soil?: boolean } = {}) {
  const { style = 'rim', soil = true } = o
  const t = w / 2
  const b = w * 0.36
  const body = style === 'round' ? blob([[x - t * 0.86, y - h], [x - t, y - h * 0.5], [x - b, y], [x + b, y], [x + t, y - h * 0.5], [x + t * 0.86, y - h]]) : poly([[x - t * 0.92, y - h * 0.8], [x + t * 0.92, y - h * 0.8], [x + b, y], [x - b, y]])
  const lw = Math.max(1.4, Math.min(2.4, w * 0.05))
  solid(c, body, color, [x - t, y - h, w, h], {
    width: lw, depth: 0.42,
    detail: () => {
      if (style === 'stripe') [0.36, 0.5].forEach((k) => { c.fillStyle = tint(color, 0.6); c.fillRect(x - t, y - h * k, w, h * 0.07) })
      if (style === 'dots') for (let i = 0; i < 12; i++) fill(c, oval(x - t + ((i + 0.5) * w) / 8, y - h * (i % 2 ? 0.25 : 0.5), w * 0.035), tint(color, 0.65))
      if (style === 'zig') line(c, poly(Array.from({ length: 11 }, (_, i): P2 => [x - t + (i * w) / 10, y - h * (i % 2 ? 0.28 : 0.48)]), false), w * 0.04, tint(color, 0.65))
      if (style === 'rim') { c.fillStyle = alpha(shade(color, 0.8), 0.35); c.fillRect(x - t, y - h * 0.78, w, h * 0.12) }
    },
  })
  const top = y - h
  if (style === 'rim') solid(c, box(x - t, top, w, h * 0.24, 2), tint(color, 0.06), [x - t, top, w, h * 0.24], { width: lw, depth: 0.4 })
  const mouth = oval(x, top + 0.5, t * (style === 'rim' ? 0.94 : 0.8), w * 0.12)
  fill(c, mouth, soil ? '#5b4032' : shade(color, 0.6))
  line(c, mouth, lw * 0.8, inkFor(color))
  if (soil) dots(c, 9, Math.round(x + y), [x - t * 0.7, top - w * 0.05, t * 1.4, w * 0.1], ['#d9c8a8', '#a08a72', '#7c5c46'], [w * 0.015, w * 0.03])
  shine(c, x - t * 0.66, y - h * 0.66, h * 0.36, w * 0.06, 0.38)
}

export type DecorKind = 'rosette' | 'cactus' | 'barrel' | 'aloe' | 'jade' | 'trail' | 'snake' | 'opuntia' | 'lithops' | 'euphorbia'
export const DECOR_KINDS: readonly DecorKind[] = ['rosette', 'cactus', 'barrel', 'aloe', 'jade', 'trail', 'snake', 'opuntia', 'lithops', 'euphorbia']

function spines(c: Ctx, pts: readonly P2[], s: number) {
  c.strokeStyle = '#fff3d4'
  c.lineWidth = 0.9 * s
  c.beginPath()
  for (const [x, y] of pts) for (const a of [-2.4, -1.57, -0.7]) { c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 3.6 * s, y + Math.sin(a) * 3.6 * s) }
  c.stroke()
}
/** Стовпчик кактуса з ребрами: низ по центру в (x, y) */
function column(c: Ctx, x: number, y: number, w: number, h: number, color: string, s: number) {
  solid(c, box(x - w / 2, y - h, w, h, [w / 2, w / 2, w * 0.2, w * 0.2]), color, [x - w / 2, y - h, w, h], {
    width: 1.8, depth: 0.45,
    detail: () => { for (const k of [-0.24, 0.02, 0.27]) { c.fillStyle = alpha(shade(color, 0.7), 0.45); c.fillRect(x + w * k - 0.8, y - h + w * 0.2, 1.6, h) } },
  })
  const pts: P2[] = []
  for (let yy = y - h + w * 0.35; yy < y - 3 * s; yy += 8 * s) for (const k of [-0.36, -0.1, 0.16, 0.38]) pts.push([x + w * k, yy])
  spines(c, pts, s)
}
/** Невелика рослина для декору; горщик стоїть у (x, y); s = 1 — горщик ≈ 40 завширшки, уся ≈ 75 заввишки */
export function decorPlant(c: Ctx, x: number, y: number, s: number, kind: DecorKind, o: { pot?: string; style?: 'rim' | 'round' | 'stripe' | 'dots' | 'zig'; color?: string; tip?: string; seed?: number; bare?: boolean; bloom?: string } = {}) {
  const seed = o.seed ?? 3
  const r = random(seed * 31 + 7)
  const ph = o.bare ? 0 : 32
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  if (!o.bare) pot(c, 0, 0, 40, ph, o.pot ?? PAL.terracotta, { style: o.style })
  const t = -ph
  const flower = (fx: number, fy: number, q: number, col: string) => {
    for (let i = 0; i < 6; i++) leaf(c, fx, fy, q, q * 0.6, (i / 6) * TAU, col, { width: 0.7 })
    fill(c, oval(fx, fy, q * 0.28), '#ffe08a')
  }
  switch (kind) {
    case 'rosette': rosette(c, 0, t - 9, 27, o.color ?? '#8fb89a', { tip: o.tip ?? '#e49a8e', seed }); break
    case 'lithops':
      for (const [lx, ly, q] of [[-9, -2, 8], [8, -3, 9], [0, 2, 8]] as const) {
        const col = o.color ?? '#b59a86'
        solid(c, box(lx - q, t + ly - q * 1.1, q * 2, q * 1.5, q * 0.8), col, [lx - q, t + ly - q, q * 2, q * 1.5], { width: 1.5 })
        line(c, poly([[lx, t + ly - q], [lx + 0.5, t + ly - q * 0.3]], false), 1.6, shade(col, 0.7))
      }
      break
    case 'cactus': {
      const col = o.color ?? '#5f9a68'
      c.save()
      line(c, blob([[-5, t - 22], [-15, t - 22], [-17, t - 34]], false), 11, inkFor(col))
      line(c, blob([[-5, t - 22], [-15, t - 22], [-17, t - 34]], false), 7.6, col)
      line(c, blob([[5, t - 14], [15, t - 15], [17, t - 28]], false), 11, inkFor(col))
      line(c, blob([[5, t - 14], [15, t - 15], [17, t - 28]], false), 7.6, shade(col, 0.12))
      c.restore()
      column(c, 0, t + 2, 19, 50, col, 1)
      flower(1, t - 49, 7, o.bloom ?? '#e8849a')
      break
    }
    case 'barrel': {
      const col = o.color ?? '#6fa06a'
      const p = oval(0, t - 14, 20, 18)
      solid(c, p, col, [-20, t - 32, 40, 36], { width: 2, depth: 0.45, detail: () => { for (const k of [-0.8, -0.45, 0, 0.45, 0.8]) line(c, oval(0, t - 14, Math.abs(k) * 20 + 0.5, 18), 1.6, alpha(shade(col, 0.7), 0.5)) } })
      const pts: P2[] = []
      for (const k of [-15, -7, 1, 9, 16]) for (let j = -2; j < 3; j++) pts.push([k, t - 13 + j * 6 * (1 - Math.abs(k) / 50)])
      spines(c, pts, 1)
      if (o.bloom) { flower(-5, t - 30, 6.5, o.bloom); flower(6, t - 31, 6.5, o.bloom) }
      break
    }
    case 'aloe': {
      const col = o.color ?? '#6fa58a'
      const n = 11
      const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - 5) - Math.abs(b - 5))
      for (const i of idx) { const a = lerp(-2.95, -0.2, i / (n - 1)); leaf(c, (i - 5) * 1.4, t + 2, 30 + (i % 3) * 5 + (5 - Math.abs(i - 5)) * 2, 8.5, a, i % 2 ? col : tint(col, 0.12), { tip: o.tip }) }
      break
    }
    case 'snake': {
      const col = o.color ?? '#4f8a68'
      for (let i = 0; i < 8; i++) {
        const a = -1.57 + (i - 3.5) * 0.12 + (r() - 0.5) * 0.08
        const len = 46 + r() * 26
        leaf(c, (i - 3.5) * 3.4, t + 2, len + 3, 12, a, '#e2cf86')
        leaf(c, (i - 3.5) * 3.4, t + 2, len, 8, a, i % 2 ? col : tint(col, 0.14))
      }
      break
    }
    case 'jade': {
      const col = o.color ?? '#6ea36b'
      const twigs: P2[] = [[-15, -24], [14, -27], [-3, -38], [21, -13], [-21, -11]]
      for (const [tx, ty] of twigs) line(c, blob([[0, t + 2], [tx * 0.3, t + ty * 0.5], [tx, t + ty]], false), 4.5, '#8a6748')
      for (const [tx, ty] of twigs) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r(); leaf(c, tx, t + ty, 11, 8.5, a, r() < 0.5 ? col : tint(col, 0.22), { tip: o.tip ?? '#d98a6d', width: 1 }) }
      break
    }
    case 'trail': {
      const col = o.color ?? '#86b184'
      for (let k = 0; k < 9; k++) {
        const sx = -18 + k * 4.5
        const len = 26 + r() * 38
        const out = (k - 4) * 2.2
        line(c, blob([[sx * 0.7, t - 2], [sx + out * 0.6, t + 4], [sx + out, t + len]], false), 1.2, shade(col, 0.5))
        for (let d = 2; d < len; d += 6.2) { const q = 3.5 - (d / len) * 1.1; const bx = sx + out * Math.min(1, d / 20) + (Math.round(d) % 2 ? 2 : -2); solid(c, oval(bx, t + d, q), col, [bx - q, t + d - q, q * 2, q * 2], { width: 0.9 }) }
      }
      for (let i = 0; i < 16; i++) { const bx = -16 + r() * 32; const by = t - 1 - r() * 7; solid(c, oval(bx, by, 3.8), tint(col, 0.1), [bx - 4, by - 4, 8, 8], { width: 0.9 }) }
      break
    }
    case 'opuntia': {
      const col = o.color ?? '#7fa765'
      for (const [px, py, rx, ry, q] of [[-13, -30, 9, 12, -0.4], [14, -27, 8, 11, 0.45], [0, -12, 13, 16, 0], [3, -39, 9, 12, 0.1]] as const) {
        solid(c, oval(px, t + py, rx, ry, q), col, [px - rx, t + py - ry, rx * 2, ry * 2], { width: 1.8 })
        spines(c, [[px - rx * 0.4, t + py - 3], [px + rx * 0.4, t + py - 4], [px, t + py + 4]], 0.9)
      }
      flower(3, t - 51, 6, o.bloom ?? '#f2b04a')
      flower(19, t - 37, 5, o.bloom ?? '#f2b04a')
      break
    }
    case 'euphorbia': {
      const col = o.color ?? '#74a37c'
      column(c, -9, t + 2, 11, 34, shade(col, 0.08), 0.8)
      column(c, 10, t + 2, 11, 28, shade(col, 0.1), 0.8)
      column(c, 0, t + 4, 13, 52, col, 0.9)
      break
    }
  }
  c.restore()
}
/** Стос порожніх горщиків: низ по центру в (x, y) */
export function potStack(c: Ctx, x: number, y: number, w: number, n: number, color: string = PAL.terracotta) {
  for (let i = 0; i < n; i++) pot(c, x + (i % 2 ? 1 : -0.6), y - i * w * 0.27, w, w * 0.78, i % 2 ? color : tint(color, 0.08), { soil: false })
}

// ---------- Господарські речі ----------

/** Відкритий мішок із вмістом: низ по центру в (x, y) */
export function sack(c: Ctx, x: number, y: number, w: number, h: number, o: { cloth?: string; fill: string; grains: readonly string[]; tag?: string; seed?: number; grain?: readonly [number, number] }) {
  const { cloth = '#d8bc8c', seed = 1 } = o
  const body = blob([[x - w * 0.42, y - h * 0.82], [x - w * 0.5, y - h * 0.4], [x - w * 0.46, y - 2], [x, y + 1], [x + w * 0.46, y - 2], [x + w * 0.5, y - h * 0.4], [x + w * 0.42, y - h * 0.82]])
  solid(c, body, cloth, [x - w / 2, y - h, w, h], {
    width: 2.4, depth: 0.42,
    detail: () => {
      c.strokeStyle = alpha(shade(cloth, 0.6), 0.16)
      c.lineWidth = 0.8
      c.beginPath()
      for (let i = 0; i < w + h; i += 4) { c.moveTo(x - w / 2 + i, y - h); c.lineTo(x - w / 2 + i - h * 0.3, y); c.moveTo(x - w / 2, y - h + i); c.lineTo(x + w / 2, y - h + i + 3) }
      c.stroke()
      for (const k of [-0.3, 0.06, 0.34]) line(c, blob([[x + w * k, y - h * 0.7], [x + w * (k * 1.15), y - h * 0.4], [x + w * k * 1.1, y - h * 0.12]], false), 2, alpha(shade(cloth, 0.7), 0.28))
    },
  })
  // Вміст гіркою
  const heap = blob([[x - w * 0.38, y - h * 0.8], [x - w * 0.2, y - h * 0.98], [x + w * 0.04, y - h * 1.06], [x + w * 0.24, y - h * 0.96], [x + w * 0.38, y - h * 0.8], [x, y - h * 0.7]])
  solid(c, heap, o.fill, [x - w * 0.4, y - h * 1.06, w * 0.8, h * 0.36], { width: 1.8, detail: () => dots(c, 70, seed, [x - w * 0.4, y - h * 1.06, w * 0.8, h * 0.36], o.grains, o.grain ?? [1.2, 2.6]) })
  // Закочений край
  const rim = new Path2D()
  rim.ellipse(x, y - h * 0.82, w * 0.43, h * 0.12, 0, 0.05, Math.PI - 0.05)
  line(c, rim, 10, inkFor(cloth))
  line(c, rim, 6.4, tint(cloth, 0.22))
  line(c, rim, 1, alpha(shade(cloth, 0.6), 0.5))
  if (o.tag) {
    slab(c, x - w * 0.36, y - h * 0.5, w * 0.72, h * 0.27, '#fff6df', { r: 2, width: 1.5, depth: 0.12 })
    label(c, o.tag, x, y - h * 0.355, w * 0.178, '#4a352a')
  }
}
/** Ящик із рейок: низ ліворуч у (x, y) */
export function crate(c: Ctx, x: number, y: number, w: number, h: number, o: { color?: string; slats?: number; inside?: string } = {}) {
  const { color = PAL.wood, slats = 3 } = o
  fill(c, box(x, y - h, w, h, 2), o.inside ?? shade(color, 0.75))
  const s = h / slats
  for (let i = 0; i < slats; i++) wood(c, x, y - h + i * s, w, s - 3, { color, seed: i + Math.round(x), r: 2, width: 1.8 })
  for (const px of [x + 2, x + w - 11]) {
    wood(c, px, y - h - 2, 9, h + 2, { color: shade(color, 0.1), vertical: true, seed: Math.round(px), r: 2, width: 1.8 })
    for (let i = 0; i < slats; i++) fill(c, oval(px + 4.5, y - h + (i + 0.4) * s, 1.2), '#4a372c')
  }
}
/** Лійка: низ по центру в (x, y), носик праворуч */
export function wateringCan(c: Ctx, x: number, y: number, s: number, color = '#6d9aa5') {
  at(c, x, y, () => {
    line(c, blob([[-14, -26], [-31, -27], [-30, -8], [-15, -7]], false), 5.6, inkFor(color))
    line(c, blob([[-14, -26], [-31, -27], [-30, -8], [-15, -7]], false), 2.8, tint(color, 0.15))
    solid(c, poly([[12, -10], [36, -33], [40, -29], [14, 0]]), shade(color, 0.1), [12, -33, 28, 33], { width: 2 })
    solid(c, poly([[32, -38], [45, -27], [41, -24], [29, -34]]), tint(color, 0.1), [29, -38, 16, 14], { width: 1.8 })
    slab(c, -17, -30, 34, 30, color, { r: [5, 5, 4, 4], depth: 0.45, detail: () => { c.fillStyle = alpha(shade(color, 0.7), 0.4); c.fillRect(-17, -22, 34, 2); c.fillRect(-17, -7, 34, 2) } })
    fill(c, oval(2, -30, 11, 3), shade(color, 0.75))
    shine(c, -11, -19, 10)
  }, s)
}
/** Плетений кошик: низ по центру */
export function basket(c: Ctx, x: number, y: number, w: number, h: number, color = '#c69a5e') {
  solid(c, poly([[x - w / 2, y - h], [x + w / 2, y - h], [x + w * 0.4, y], [x - w * 0.4, y]]), color, [x - w / 2, y - h, w, h], {
    detail: () => {
      for (let j = 0; j * 6 < h; j++) for (let i = 0; i < w / 7 + 1; i++) {
        const px = x - w / 2 + i * 7 + (j % 2 ? 3.5 : 0)
        fill(c, box(px, y - h + j * 6, 6, 4.6, 2), tint(color, 0.22))
        line(c, box(px, y - h + j * 6, 6, 4.6, 2), 0.8, alpha(shade(color, 0.8), 0.5))
      }
    },
  })
  slab(c, x - w / 2 - 2, y - h - 4, w + 4, 8, shade(color, 0.08), { r: 4, width: 2 })
}
/** Ліхтар зі склом; низ по центру в (x, y), ≈ 26 × 44 */
export function lantern(c: Ctx, x: number, y: number, s: number, lit: boolean, color = '#3d4f4b') {
  at(c, x, y, () => {
    line(c, oval(0, -44, 5, 5), 2.2, color)
    const glass = poly([[-10, -32], [10, -32], [8, -5], [-8, -5]])
    fill(c, glass, lit ? down(c, -32, -5, '#fff3b8', '#ffc861') : down(c, -32, -5, '#dceeea', '#a9c6c2'))
    fill(c, box(-2.4, -15, 4.8, 10, 1), '#fff6e0')
    if (lit) { fill(c, oval(0, -19, 3, 5), '#ff9a3d'); fill(c, oval(0, -18, 1.5, 3), '#fffbe0') }
    line(c, glass, 2.2, color)
    line(c, poly([[0, -32], [0, -5]], false), 1.3, color)
    solid(c, poly([[-13, -31], [0, -41], [13, -31]]), color, [-13, -41, 26, 10], { width: 1.6 })
    slab(c, -11, -6, 22, 6, color, { r: 1, width: 1.6 })
  }, s)
}
/** Підвісна лампа з абажуром: шнур від top до низу абажура в (x, y) */
export function pendantLamp(c: Ctx, x: number, y: number, top: number, s: number, lit: boolean, color = '#3f7a6b') {
  line(c, poly([[x, top], [x, y - 24 * s]], false), 2, '#3b2f2a')
  if (lit) fill(c, oval(x, y, 70 * s), glow(c, x, y, 70 * s, 'rgba(255,224,140,.65)', 'rgba(255,200,100,.2)', 'rgba(255,190,90,0)'))
  at(c, x, y, () => {
    fill(c, oval(0, 1, 8, 7), lit ? '#fff6cf' : '#f3e7c4')
    line(c, oval(0, 1, 8, 7), 1.4, '#8a6a3a')
    const p = blob([[-5, -25], [-10, -17], [-26, -2], [-25, 2], [0, 4], [25, 2], [26, -2], [10, -17], [5, -25]])
    solid(c, p, color, [-26, -25, 52, 29], { depth: 0.5 })
    fill(c, oval(0, 2, 24, 3.6), lit ? '#ffe9a6' : '#e8dcb8')
    line(c, oval(0, 2, 24, 3.6), 1.6, inkFor(color))
    slab(c, -5, -30, 10, 7, '#c99b4e', { r: 2, width: 1.6 })
    shine(c, -13, -14, 8, 3, 0.45)
  }, s)
}
/** Гірлянда з лампочок через точки (провисає між ними) */
export function stringLights(c: Ctx, points: readonly P2[], sag: number, lit: boolean, colors: readonly string[] = ['#ffd27a', '#f6a56b', '#ffe6a8', '#e9958a']) {
  let k = 0
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const p = new Path2D()
    p.moveTo(...a)
    p.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, ...b)
    line(c, p, 1.5, '#4a5a4c')
    const n = Math.max(2, Math.round(Math.abs(b[0] - a[0]) / 26))
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n
      const x = lerp(a[0], b[0], t)
      const y = lerp(a[1], b[1], t) + sag * 4 * t * (1 - t)
      const col = colors[k++ % colors.length]
      fill(c, oval(x, y + 6, lit ? 17 : 11), glow(c, x, y + 6, lit ? 17 : 11, alpha(col, lit ? 0.7 : 0.4), alpha(col, 0)))
      fill(c, box(x - 1.8, y - 1, 3.6, 4, 1), '#4a5a4c')
      fill(c, oval(x, y + 6.4, 3.2, 4.4), tint(col, 0.35))
      line(c, oval(x, y + 6.4, 3.2, 4.4), 0.9, shade(col, 0.5))
    }
  }
}
/** Дерев'яна вивіска з написом; центр у (x, y) */
export function woodSign(c: Ctx, text: string, x: number, y: number, w: number, h: number, o: { color?: string; ink?: string; size?: number } = {}) {
  wood(c, x - w / 2, y - h / 2, w, h, { color: o.color ?? PAL.wood, size: h / 2, r: 5 })
  line(c, box(x - w / 2 + 3.5, y - h / 2 + 3.5, w - 7, h - 7, 3), 1, alpha('#fff0c8', 0.6))
  label(c, text, x, y + 1.6, o.size ?? h * 0.52, alpha('#3a2417', 0.6), { max: w - 12 })
  label(c, text, x, y + 0.4, o.size ?? h * 0.52, o.ink ?? '#fff4d8', { max: w - 12 })
}
/** Цінник на мотузці: мотузка від (x, y) */
export function priceTag(c: Ctx, x: number, y: number, text: string, s = 1, rot = 0.12) {
  at(c, x, y, () => {
    line(c, poly([[0, 0], [0, 10]], false), 1.2, '#8a6a4a')
    solid(c, poly([[-16, 16], [-9, 9], [9, 9], [16, 16], [16, 34], [-16, 34]]), '#fff2d2', [-16, 9, 32, 25], { width: 1.6, depth: 0.12 })
    fill(c, oval(0, 13, 1.8), '#7a5a40')
    label(c, text, 0, 25, 12, '#b44d2a')
  }, s, rot)
}

export interface Pool { x: number; y: number; r: number; flat?: number; /** 0…1 */ power?: number; color?: string }
/**
 * Вечір поверх усього місця разом із людьми: холодна тінь і теплі кола ламп.
 * Фарба множиться на те, що вже намальовано, тому річ жива (дві готові картинки щокадру).
 */
export function nightfall(w: number, h: number, pools: readonly Pool[], o: { dark?: string; edge?: string; center?: readonly [number, number, number] } = {}): Prop {
  const { dark = '#777dbd', edge = '#4f56a0', center = [w / 2, h / 2, Math.max(w, h) * 0.62] } = o
  const spot = (c: Ctx, p: Pool, k: number, ...stops: string[]) => at(c, p.x, p.y, () => {
    c.scale(1, p.flat ?? 1)
    fill(c, oval(0, 0, p.r * k), glow(c, 0, 0, p.r * k, ...stops))
  })
  const shadow = sprite([0, 0, w, h], (c) => {
    c.fillStyle = glow(c, center[0], center[1], center[2], dark, mix(dark, edge, 0.4), edge)
    c.fillRect(0, 0, w, h)
    for (const p of pools) { const a = p.power ?? 1; const col = p.color ?? '#ffe2b0'; spot(c, p, 1, alpha(col, a), alpha(col, a * 0.75), alpha(col, a * 0.28), alpha(col, 0)) }
  }, 0.5)
  const light = sprite([0, 0, w, h], (c) => {
    for (const p of pools) { const a = (p.power ?? 1) * 0.2; spot(c, p, 0.8, `rgba(255,176,72,${a})`, `rgba(255,150,60,${a * 0.4})`, 'rgba(255,140,60,0)') }
  }, 0.5)
  return moving(99999, [0, 0, w, h], (c) => {
    c.save()
    c.globalCompositeOperation = 'multiply'
    shadow(c)
    c.globalCompositeOperation = 'lighter'
    light(c)
    c.restore()
  })
}
