import type { PlantLook } from '../look'
import { clamp, lerp, type P2 } from './ink'

/** Геометрія листка: рахується в просторі (напрям, нахил, вигин, увігнутість) і проєктується на екран */

export const RAD = Math.PI / 180
export const GOLDEN = 137.508 * RAD
type P3 = [number, number, number]

export const along = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
export const dist = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Плавно продовжити контур через точки (перша — там, де перо вже стоїть) */
export function trace(p: Path2D, pts: readonly P2[]) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i]
    const b = pts[i]
    const c = pts[i + 1]
    const d = pts[i + 2] ?? c
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
  }
}
export function curve(pts: readonly P2[]) {
  const p = new Path2D()
  p.moveTo(pts[0][0], pts[0][1])
  trace(p, pts)
  return p
}
/** Смуга між двома лініями */
export function ribbon(a: readonly P2[], b: readonly P2[]) {
  const p = curve(a)
  p.lineTo(b[b.length - 1][0], b[b.length - 1][1])
  trace(p, [...b].reverse())
  p.closePath()
  return p
}

/** Півширина листка вздовж довжини — частка від найбільшої */
const U = [0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.96, 1]
/** Останній номер точки вздовж листка */
export const N = U.length - 1
export const PROFILE: Record<PlantLook['leaf'], { w: number[]; ratio: number; sharp?: boolean; solid?: boolean; cup: number }> = {
  round: { w: [0.36, 0.46, 0.72, 0.94, 1, 0.84, 0.48, 0], ratio: 0.47, cup: 0.26 },
  spoon: { w: [0.3, 0.3, 0.46, 0.8, 1, 0.88, 0.5, 0], ratio: 0.34, cup: 0.3 },
  oval: { w: [0.5, 0.68, 0.93, 1, 0.93, 0.7, 0.4, 0], ratio: 0.3, cup: 0.1 },
  pointed: { w: [0.56, 0.76, 0.97, 1, 0.8, 0.45, 0.14, 0], ratio: 0.32, sharp: true, cup: 0.34 },
  narrow: { w: [0.82, 0.94, 1, 0.9, 0.67, 0.38, 0.13, 0], ratio: 0.13, sharp: true, cup: 0.3 },
  finger: { w: [0.55, 0.76, 0.93, 1, 1, 0.84, 0.49, 0], ratio: 0.18, solid: true, cup: 0 },
  tube: { w: [0.55, 0.6, 0.64, 0.7, 0.82, 1.0, 1.16, 1.2], ratio: 0.14, solid: true, cup: 0 },
  bead: { w: [0.2, 0.62, 0.92, 1, 0.92, 0.68, 0.38, 0], ratio: 0.42, solid: true, cup: 0 },
  window: { w: [0.7, 0.86, 1, 1, 0.88, 0.58, 0.24, 0], ratio: 0.27, sharp: true, cup: 0.1 },
}
/** Закруглений листок з кінчиком — звужується до нього плавно */
const TIPPED = [1, 1, 1, 0.98, 0.94, 0.82, 0.5, 0]

export interface LeafSpec {
  x: number
  y: number
  /** Напрям навколо осі: 0 — праворуч, 90° — до глядача */
  th: number
  /** Нахил над горизонтом біля основи й на кінці */
  e0: number
  e1: number
  len: number
  wide?: number
  /** Нахил камери вниз */
  cam: number
  tilt?: number
  /** Лежить у площині екрана (кут — e0) */
  flat?: boolean
  /** 0 — молодий у центрі, 1 — найстаріший */
  age: number
  /** Освітленість, -1..1 */
  lit?: number
}

/** Точки листка на екрані: краї, серединка, півширина й наскільки кінець дивиться на нас */
export function shapeLeaf(q: LeafSpec, look: PlantLook, slim: number) {
  const f = PROFILE[look.leaf]
  const half = q.len * f.ratio * (q.wide ?? 1) * slim
  const cs = Math.cos(q.th)
  const sn = Math.sin(q.th)
  const ca = Math.cos(q.cam)
  const sa = Math.sin(q.cam)
  const ct = Math.cos(q.tilt ?? 0)
  const st = Math.sin(q.tilt ?? 0)
  const see = (p: P3): P2 => [q.x + p[0] * ct + p[2] * st, q.y + p[1] * sa - (p[2] * ct - p[0] * st) * ca]
  const at: P3 = [0, 0, 0]
  const mid: P2[] = []
  const left: P2[] = []
  const right: P2[] = []
  const axis: { p: P3; n: P3; w: number }[] = []
  let prev = 0
  let facing = 0
  for (const [i, u] of U.entries()) {
    const e = lerp(q.e0, q.e1, u)
    const d = (u - prev) * q.len
    prev = u
    const dir: P3 = q.flat ? [Math.cos(e), 0, Math.sin(e)] : [Math.cos(e) * cs, Math.cos(e) * sn, Math.sin(e)]
    for (let a = 0; a < 3; a++) at[a] += dir[a] * d
    facing = dir[1] * ca + dir[2] * sa
    const w = f.w[i] * (look.tip && !f.solid && !f.sharp ? lerp(1, TIPPED[i], 0.4 + look.tip * 0.2) : 1)
    axis.push({ p: [...at], n: [-Math.sin(e) * cs, -Math.sin(e) * sn, Math.cos(e)], w: w * half })
    mid.push(see(at))
  }
  axis.forEach((m, i) => {
    const { w } = m
    if (f.solid || q.flat) {
      const a = mid[Math.max(0, i - 1)]
      const b = mid[Math.min(N, i + 1)]
      const l = dist(a, b) || 1
      const nx = (-(b[1] - a[1]) / l) * w
      const ny = ((b[0] - a[0]) / l) * w
      left.push([mid[i][0] + nx, mid[i][1] + ny])
      right.push([mid[i][0] - nx, mid[i][1] - ny])
      return
    }
    const up = (f.cup * w * w) / (half || 1)
    const p: P3 = [m.p[0] + m.n[0] * up, m.p[1] + m.n[1] * up, m.p[2] + m.n[2] * up]
    left.push(see([p[0] - sn * w, p[1] + cs * w, p[2]]))
    right.push(see([p[0] + sn * w, p[1] - cs * w, p[2]]))
  })
  return { left, right, mid, half, facing }
}

/** Хвилястий край: точки по черзі виходять назовні й усередину; folds — складочки від западин */
export function frill(outline: P2[], depth: number, period: number, r: () => number) {
  const fine: P2[] = []
  for (let i = 0; i < outline.length - 1; i++) {
    const [a, b, c, e] = [outline[i - 1] ?? outline[i], outline[i], outline[i + 1], outline[i + 2] ?? outline[i + 1]]
    for (const t of [0, 0.25, 0.5, 0.75]) {
      const k = (v: 0 | 1) => 0.5 * (2 * b[v] + (c[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * c[v] - e[v]) * t * t + (3 * b[v] - a[v] - 3 * c[v] + e[v]) * t ** 3)
      fine.push([k(0), k(1)])
    }
  }
  fine.push(outline[outline.length - 1])
  const total = fine.slice(1).reduce((s, p, i) => s + dist(fine[i], p), 0)
  const count = Math.max(8, Math.round((total / period) * 2))
  // Куди «назовні» — залежить від напрямку обходу контуру
  const area = fine.reduce((s, p, i) => s + p[0] * fine[(i + 1) % fine.length][1] - p[1] * fine[(i + 1) % fine.length][0], 0)
  const side = area < 0 ? -1 : 1
  const out: P2[] = []
  const folds: [P2, P2][] = []
  let walked = 0
  let j = 0
  for (let i = 0; i <= count; i++) {
    const want = (total * clamp(i + (i % count ? (r() - 0.5) * 0.5 : 0), 0, count)) / count
    while (j < fine.length - 2 && walked + dist(fine[j], fine[j + 1]) < want) walked += dist(fine[j], fine[++j])
    const l = dist(fine[j], fine[j + 1]) || 1
    const p = along(fine[j], fine[j + 1], clamp((want - walked) / l))
    const n: P2 = [(side * (fine[j + 1][1] - fine[j][1])) / l, (-side * (fine[j + 1][0] - fine[j][0])) / l]
    // Біля основи край рівний
    const z = depth * clamp(Math.sin((Math.PI * i) / count) * 1.9 - 0.45) * (i % 2 ? 1 : -0.8) * (0.6 + r() * 0.6)
    const q: P2 = [p[0] + n[0] * z, p[1] + n[1] * z]
    // Гребінь хвилі закруглений — дві точки поруч
    const flat = (total / count) * 0.3
    if (i % 2 && i < count) out.push([q[0] + n[1] * side * flat, q[1] - n[0] * side * flat], [q[0] - n[1] * side * flat, q[1] + n[0] * side * flat])
    else out.push(q)
    if (i % 2 === 0 && z < -0.3) folds.push([q, [q[0] - n[0] * depth * 3, q[1] - n[1] * depth * 3]])
  }
  return { out, folds }
}
