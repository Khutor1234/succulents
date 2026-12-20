/**
 * Спільний «пензель» гри «Теплиця»: усе в ній намальовано кодом на полотні (canvas) в одному стилі.
 *
 * Стиль: мультяшна книжкова ілюстрація. Світло — згори ліворуч. Контур темний, теплий, різної товщини (не чорний).
 * Кожна річ: основний колір → м'яка власна тінь праворуч унизу → світла пляма ліворуч угорі → дрібні деталі → контур.
 * Під кожною річчю на підлозі — м'яка тінь (castShadow).
 */
export type Ctx = CanvasRenderingContext2D
export type P2 = readonly [number, number]

/** Контур усього в грі — темно-коричневий, а не чорний */
export const INK = '#3b2a24'

export const PAL = {
  wood: '#b9824e', woodDark: '#8a5a33', woodLight: '#dcae78',
  terracotta: '#c96f45', terracottaDark: '#98492b',
  sand: '#ecd9b6', sandDark: '#cfae7c', cream: '#fff4dc',
  green: '#4f8a5f', greenDark: '#2e5b45', greenLight: '#9cc487',
  glass: '#cfe9e6', metal: '#8fa39a', metalDark: '#5c7068',
  orange: '#d9662f', yellow: '#f2c25a', pink: '#d97f93', blue: '#5b93ad', stone: '#c9bda6', stoneDark: '#9c8f7a',
} as const

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Сталі «випадкові» числа — той самий малюнок щоразу */
export function random(seed: number): () => number {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function rgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1, 7), 16)
  return Number.isNaN(v) ? [128, 150, 110] : [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
export function mix(a: string, b: string, t: number) {
  const y = rgb(b)
  const k = clamp(t)
  return toHex(rgb(a).map((v, i) => lerp(v, y[i], k)))
}
export const alpha = (c: string, a: number) => `rgba(${rgb(c).join(',')},${a})`
/** 0 — чорний, 1 — білий */
export const lightness = (c: string) => {
  const [r, g, b] = rgb(c)
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255
}
/** Тінь: насиченіша й холодніша, а не просто темніша */
export const shade = (c: string, t: number) => {
  const [r, g, b] = rgb(c)
  return mix(c, toHex([r * 0.32 + 8, g * 0.3 + 8, b * 0.42 + 26]), t)
}
/** Світло: тепле */
export const tint = (c: string, t: number) => mix(c, '#fff6d6', t)

// ---------- Контури ----------

/** Плавна замкнена чи відкрита лінія через точки */
export function blob(points: readonly P2[], closed = true): Path2D {
  const p = new Path2D()
  const n = points.length
  const at = (i: number) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)])
  p.moveTo(points[0][0], points[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
  }
  if (closed) p.closePath()
  return p
}
export function poly(points: readonly P2[], closed = true): Path2D {
  const p = new Path2D()
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  if (closed) p.closePath()
  return p
}
export function box(x: number, y: number, w: number, h: number, r: number | number[] = 0): Path2D {
  const p = new Path2D()
  p.roundRect(x, y, w, h, r)
  return p
}
export function oval(x: number, y: number, rx: number, ry = rx, rot = 0): Path2D {
  const p = new Path2D()
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  return p
}

// ---------- Фарба ----------

export type Paint = string | CanvasGradient
export const down = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1)
  stops.forEach((s, i) => g.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, s))
  return g
}
export const across = (c: Ctx, x0: number, x1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(x0, 0, x1, 0)
  stops.forEach((s, i) => g.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, s))
  return g
}
export const glow = (c: Ctx, x: number, y: number, r: number, ...stops: string[]) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  stops.forEach((s, i) => g.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, s))
  return g
}
export function fill(c: Ctx, path: Path2D, paint: Paint) {
  c.fillStyle = paint
  c.fill(path)
}
export function line(c: Ctx, path: Path2D, width = 2.5, paint: Paint = INK) {
  c.strokeStyle = paint
  c.lineWidth = width
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.stroke(path)
}
/** Малювати лише всередині контуру */
export function inside(c: Ctx, path: Path2D, draw: () => void) {
  c.save()
  c.clip(path)
  draw()
  c.restore()
}
/**
 * Річ «як у мультику»: колір, тінь праворуч унизу, світло ліворуч угорі, контур.
 * `b` — межі речі [x, y, w, h]; `detail` малює візерунок усередині (до контуру).
 */
export function solid(c: Ctx, path: Path2D, color: string, b: readonly [number, number, number, number], o: { width?: number; ink?: string; depth?: number; detail?: () => void } = {}) {
  const { width = 2.5, ink = mix(INK, shade(color, 0.8), 0.35), depth = 0.34, detail } = o
  const [x, y, w, h] = b
  fill(c, path, color)
  inside(c, path, () => {
    detail?.()
    const s = c.createLinearGradient(x, y, x + w, y + h)
    s.addColorStop(0, alpha(tint(color, 0.75), depth))
    s.addColorStop(0.35, alpha(color, 0))
    s.addColorStop(0.6, alpha(shade(color, 0.9), 0))
    s.addColorStop(1, alpha(shade(color, 0.9), depth * 1.1))
    c.fillStyle = s
    c.fillRect(x - 4, y - 4, w + 8, h + 8)
  })
  if (width) line(c, path, width, ink)
}
/** М'яка тінь на підлозі під річчю */
export function castShadow(c: Ctx, x: number, y: number, rx: number, ry: number, strength = 0.3) {
  c.save()
  c.translate(x, y)
  c.scale(1, ry / rx)
  c.fillStyle = glow(c, 0, 0, rx, `rgba(50,30,40,${strength})`, `rgba(50,30,40,${strength * 0.75})`, 'rgba(50,30,40,0)')
  c.beginPath()
  c.arc(0, 0, rx, 0, 7)
  c.fill()
  c.restore()
}
/** Дошки з прожилками й сучками — підлога, столи, вивіски */
export function planks(c: Ctx, x: number, y: number, w: number, h: number, o: { size: number; color?: string; vertical?: boolean; seed?: number; gap?: number }) {
  const { size, color = PAL.wood, vertical = false, seed = 1, gap = 1.6 } = o
  const r = random(seed)
  const [len, count] = vertical ? [h, Math.ceil(w / size)] : [w, Math.ceil(h / size)]
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.translate(x, y)
  if (vertical) c.transform(0, 1, 1, 0, 0, 0)
  for (let i = 0; i < count; i++) {
    const base = r() < 0.5 ? tint(color, r() * 0.16) : shade(color, r() * 0.14)
    c.fillStyle = base
    c.fillRect(0, i * size, len, size + 1)
    c.strokeStyle = alpha(shade(color, 0.7), 0.28)
    c.lineWidth = 1
    for (let k = 0; k < 3; k++) {
      const yy = i * size + size * (0.2 + 0.28 * k + r() * 0.1)
      const x0 = r() * len * 0.6
      const x1 = x0 + len * (0.15 + r() * 0.35)
      c.beginPath()
      c.moveTo(x0, yy)
      c.bezierCurveTo(lerp(x0, x1, 0.3), yy + (r() - 0.5) * size * 0.3, lerp(x0, x1, 0.7), yy + (r() - 0.5) * size * 0.3, x1, yy)
      c.stroke()
    }
    if (r() < 0.45) {
      const kx = r() * len
      const ky = (i + 0.5) * size
      c.fillStyle = alpha(shade(color, 0.75), 0.35)
      c.beginPath()
      c.ellipse(kx, ky, size * 0.2, size * 0.1, 0, 0, 7)
      c.fill()
    }
    c.fillStyle = alpha(tint(color, 0.8), 0.35)
    c.fillRect(0, i * size + 0.5, len, 1.4)
    c.fillStyle = alpha(shade(color, 0.95), 0.6)
    c.fillRect(0, (i + 1) * size - gap, len, gap)
  }
  c.restore()
}
