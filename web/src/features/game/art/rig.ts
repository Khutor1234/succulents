import { INK, mix, shade, tint, type Ctx, type P2, type Paint } from './ink'

/** Спільне для всіх людей і кота: кінцівки з суглобами, обличчя, кеш незмінних контурів і фарб */

const paths = new Map<string, Path2D>()
/** Контур з рядка SVG — розбирається один раз */
export function svg(d: string): Path2D {
  let p = paths.get(d)
  if (!p) paths.set(d, (p = new Path2D(d)))
  return p
}
/** Порахувати один раз, при першому малюванні */
export function once<A extends unknown[], T>(make: (...a: A) => T): (...a: A) => T {
  let v: { it: T } | undefined
  return (...a) => (v ??= { it: make(...a) }).it
}
const inks = new Map<string, string>()
/** Контур у тон речі: темний і теплий */
export function edge(color: string): string {
  let v = inks.get(color)
  if (!v) inks.set(color, (v = mix(INK, shade(color, 0.85), 0.4)))
  return v
}
const tones = new Map<string, [string, string]>()
/** [тінь, світло] для кольору */
export function tone(color: string): [string, string] {
  let v = tones.get(color)
  if (!v) tones.set(color, (v = [shade(color, 0.3), tint(color, 0.42)]))
  return v
}

export function stroke(c: Ctx, p: Path2D, w: number, paint: Paint) {
  c.strokeStyle = paint
  c.lineWidth = w
  c.stroke(p)
}
export function paint(c: Ctx, p: Path2D, color: Paint) {
  c.fillStyle = color
  c.fill(p)
}
/** Заливка з контуром, товщим праворуч унизу (з боку тіні) */
export function shape(c: Ctx, p: Path2D, color: Paint, ink: string, w = 1.8) {
  c.translate(0.45, 0.55)
  stroke(c, p, w, ink)
  c.translate(-0.45, -0.55)
  stroke(c, p, w, ink)
  paint(c, p, color)
}
export function dot(c: Ctx, x: number, y: number, rx: number, ry: number, color: Paint, rot = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, rot, 0, 7)
  c.fillStyle = color
  c.fill()
}

// ---------- Кінцівки ----------

export interface Bone { x: number; y: number; nx: number; ny: number }
const N = 10
/** Плавна лінія через плече—лікоть—кисть (або стегно—коліно—щиколотку) */
export function bones(a: P2, b: P2, d: P2): Bone[] {
  // контрольна точка між «точно через суглоб» і «кут у суглобі» — лікоть округлий, але помітний
  const kx = b[0] + (2 * b[0] - a[0] - d[0]) * 0.28
  const ky = b[1] + (2 * b[1] - a[1] - d[1]) * 0.28
  const out: Bone[] = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const u = 1 - t
    const dx = 2 * u * (kx - a[0]) + 2 * t * (d[0] - kx)
    const dy = 2 * u * (ky - a[1]) + 2 * t * (d[1] - ky)
    const l = Math.hypot(dx, dy) || 1
    out.push({ x: u * u * a[0] + 2 * u * t * kx + t * t * d[0], y: u * u * a[1] + 2 * u * t * ky + t * t * d[1], nx: -dy / l, ny: dx / l })
  }
  return out
}
export function bone(b: Bone[], t: number): Bone {
  const f = Math.min(N - 1e-6, Math.max(0, t * N))
  const i = Math.floor(f)
  const k = f - i
  const [p, q] = [b[i], b[i + 1]]
  return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, nx: p.nx + (q.nx - p.nx) * k, ny: p.ny + (q.ny - p.ny) * k }
}
/** Смуга вздовж кінцівки від t0 до t1; k — частка ширини (−1…1); round — круглі кінці, thin — смуга сходить нанівець (тіні, відблиски) */
export function strip(b: Bone[], t0: number, t1: number, r0: number, r1: number, k0 = -1, k1 = 1, round = true, thin = false): Path2D {
  const p = new Path2D()
  const n = 7
  const at = (i: number, k: number): P2 => {
    const s = bone(b, t0 + ((t1 - t0) * i) / n)
    const r = (r0 + ((r1 - r0) * i) / n) * k
    return [s.x + s.nx * r, s.y + s.ny * r]
  }
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i, k0)
    if (i) p.lineTo(x, y)
    else p.moveTo(x, y)
  }
  if (round) {
    const e = bone(b, t1)
    const a = Math.atan2(-e.ny, -e.nx)
    p.arc(e.x, e.y, r1, a, a + Math.PI)
  }
  for (let i = n; i >= 0; i--) {
    const [x, y] = at(i, thin ? k0 + (k1 - k0) * Math.sin((Math.PI * i) / n) ** 0.5 : k1)
    p.lineTo(x, y)
  }
  if (round) {
    const e = bone(b, t0)
    const a = Math.atan2(e.ny, e.nx)
    p.arc(e.x, e.y, r0, a, a + Math.PI)
  }
  p.closePath()
  return p
}
/** Звідки світло по горизонталі: −1, коли малюнок віддзеркалено */
let light = 1
export const setLight = (v: number) => void (light = v)

/** Частина кінцівки з контуром, тінню з темного боку й відблиском */
export function limb(c: Ctx, b: Bone[], t0: number, t1: number, r0: number, r1: number, color: string, w = 1.8) {
  const [dark, pale] = tone(color)
  shape(c, strip(b, t0, t1, r0, r1), color, edge(color), w)
  const m = bone(b, (t0 + t1) / 2)
  const s = m.nx * 0.62 * light + m.ny * 0.78
  const k = Math.sign(s) || 1
  const f = Math.min(1, Math.abs(s) * 1.6)
  paint(c, strip(b, t0, t1, r0, r1, k, k * (1 - 0.78 * f), false, true), dark)
  paint(c, strip(b, t0 + (t1 - t0) * 0.12, t1 - (t1 - t0) * 0.2, r0, r1, -k * (0.3 + 0.2 * f), -k * 0.74, false, true), pale)
}

/** Де лікоть чи коліно, якщо відомі плече, кисть і довжини кісток; side — у який бік згин. Задалеко — кістки трохи тягнуться. */
export function joint(a: P2, d: P2, l1: number, l2: number, side: number): P2 {
  const dx = d[0] - a[0]
  const dy = d[1] - a[1]
  const D = Math.hypot(dx, dy) || 0.01
  const full = Math.max(l1 + l2, D)
  const [p, q] = [(l1 / (l1 + l2)) * full, (l2 / (l1 + l2)) * full]
  const along = Math.max(-p, Math.min(p, (p * p - q * q + D * D) / (2 * D)))
  const h = Math.sqrt(Math.max(0, p * p - along * along)) * side
  return [a[0] + (dx * along - dy * h) / D, a[1] + (dy * along + dx * h) / D]
}

// ---------- Обличчя ----------

export interface EyeLook { rx: number; ry: number; open: number; lx?: number; ly?: number; iris?: string; out?: number; lash?: number; smile?: boolean; ink?: string }
/** Око; out — де зовнішній куточок (−1 ліворуч, 1 праворуч), lash — довжина вій */
export function eye(c: Ctx, x: number, y: number, o: EyeLook) {
  const { rx, ry, open, lx = 0, ly = 0, iris = '#7a4a24', out = 1, lash = 1, smile = false, ink = '#43231b' } = o
  c.save()
  c.translate(x, y)
  c.lineCap = 'round'
  c.strokeStyle = ink
  if (smile || open < 0.22) {
    const k = smile ? -1 : 1
    c.lineWidth = 1.7
    c.beginPath()
    c.moveTo(-rx, 1.2 - k * 0.8)
    c.quadraticCurveTo(0, 1.2 + k * 4.2, rx, 1.2 - k * 0.8)
    if (lash) {
      c.moveTo(out * rx, 1.2 - k * 0.8)
      c.lineTo(out * (rx + 1.4 * lash), 1.2 - k * 0.8 + (smile ? 1 : 0.6))
    }
    c.stroke()
    c.restore()
    return
  }
  const h = ry * open
  dot(c, 0, 0, rx, h, '#fffaf1')
  // райдужка: темна згори, тепле світло знизу
  const ix = lx * rx * 0.24
  const iy = ly * h * 0.12 + h * 0.04
  const r = rx * 0.8
  dot(c, ix, iy, r, h * 0.93, ink)
  dot(c, ix, iy + h * 0.3, r * 0.82, h * 0.56, iris)
  dot(c, ix, iy + h * 0.62, r * 0.5, h * 0.2, tone(iris)[1])
  dot(c, ix, iy + h * 0.02, r * 0.52, h * 0.5, '#25120f')
  dot(c, ix - r * 0.32, iy - h * 0.4, r * 0.4, h * 0.27, '#ffffff')
  dot(c, ix + r * 0.42, iy + h * 0.38, r * 0.19, h * 0.13, 'rgba(255,255,255,.85)')
  // верхня повіка й вії
  c.lineWidth = 1.45
  c.beginPath()
  c.ellipse(0, 0.2, rx + 0.2, h + 0.2, 0, Math.PI * 1.08, Math.PI * 1.92)
  c.stroke()
  if (lash) {
    c.lineWidth = 1.15
    c.beginPath()
    c.moveTo(out * rx * 0.96, -h * 0.28)
    c.quadraticCurveTo(out * (rx + 0.9 * lash), -h * 0.42, out * (rx + 1.6 * lash), -h * 0.62)
    c.moveTo(out * rx * 0.72, -h * 0.66)
    c.quadraticCurveTo(out * (rx * 0.9 + 0.6 * lash), -h * 0.85, out * (rx * 0.85 + 1.2 * lash), -h * 1.02)
    c.stroke()
  }
  c.lineWidth = 0.7
  c.strokeStyle = 'rgba(90,45,35,.45)'
  c.beginPath()
  c.ellipse(0, 0.2, rx, h, 0, Math.PI * 0.15, Math.PI * 0.85)
  c.stroke()
  c.restore()
}
/** Кліпання: 1 — відкриті; інколи двічі поспіль */
export function blink(time: number, shift = 0): number {
  const t = (time + shift) % 7.3
  const one = (at: number) => Math.max(0, 1 - Math.abs(t - at) / 0.09)
  return 1 - Math.min(1, one(1.2) * 1.2 + one(4.6) * 1.2 + one(4.92) * 1.2)
}
const ramp = (t: number, a: number, b: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
/** Погляд навсібіч, коли нічого не робить: −1…1 */
export function glance(time: number): number {
  const t = time % 11
  return ramp(t, 3, 3.3) * (1 - ramp(t, 4.5, 4.8)) - ramp(t, 6.4, 6.7) * (1 - ramp(t, 7.8, 8.1))
}
/** Рум'янець: м'яка пляма */
export function blush(c: Ctx, x: number, y: number, r: number, color = '235,110,90', a = 0.42) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${color},${a})`)
  g.addColorStop(0.5, `rgba(${color},${a * 0.6})`)
  g.addColorStop(1, `rgba(${color},0)`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
/** Розетка сукулента — прикраса у волоссі, на картузі */
export function rosette(c: Ctx, x: number, y: number, r: number, color = '#8fc3a4', tip = '#e08a96', turn = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  const ink = edge(color)
  for (const [n, k, off] of [[8, 1, 0], [6, 0.7, 0.4], [4, 0.42, 0.1]] as const) {
    const L = r * k
    const p = new Path2D()
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2
      const [s, d] = [Math.sin(a), Math.cos(a)]
      const at = (u: number, v: number): P2 => [u * d - v * s, u * s + v * d]
      const w = (L * 2.1) / n
      const [q1, q2, q3, q4, q5] = [at(L * 0.45, -w * 1.15), at(L * 0.9, -w * 0.9), at(L * 1.08, 0), at(L * 0.9, w * 0.9), at(L * 0.45, w * 1.15)]
      p.moveTo(0, 0)
      p.bezierCurveTo(q1[0], q1[1], q2[0], q2[1], q3[0], q3[1])
      p.bezierCurveTo(q4[0], q4[1], q5[0], q5[1], 0, 0)
    }
    stroke(c, p, r * 0.17, ink)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, L * 1.08)
    g.addColorStop(0, tone(color)[0])
    g.addColorStop(0.45, color)
    g.addColorStop(0.8, tone(color)[1])
    g.addColorStop(1, tip)
    paint(c, p, g)
  }
  c.restore()
}
