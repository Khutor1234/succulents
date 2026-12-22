import type { PlantLook } from '../look'
import { clamp, lerp, type P2 } from './ink'
import { mesh, type Part, STEPS, type Sculpt } from './plantMesh'

/** Геометрія листка: м'ясисте тіло навколо вигнутої осі — з кілем, увігнутістю, хвилями краю й кінчиком */

export const RAD = Math.PI / 180
export const GOLDEN = 137.508 * RAD
type P3 = [number, number, number]

export const along = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
export const dist = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Плавна лінія через точки */
export function curve(pts: readonly P2[]) {
  const p = new Path2D()
  p.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i]
    const b = pts[i]
    const c = pts[i + 1]
    const d = pts[i + 2] ?? c
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
  }
  return p
}

interface Form {
  /** Півширина й товщина — частка довжини та частка півширини */
  ratio: number
  thick: number
  /** Ширина біля основи; де найширше; як закруглюється кінець */
  base: number
  peak: number
  p: number
  q: number
  cup: number
  /** Ребро знизу: 0 — кругле, 1 — гостре */
  keel: number
  /** Вигин догори від основи до кінця */
  curl: number
  solid?: boolean
  flare?: boolean
}
const FORMS: Record<PlantLook['leaf'], Form> = {
  round: { ratio: 0.45, thick: 0.2, base: 0.4, peak: 0.63, p: 2.3, q: 0.5, cup: 0.4, keel: 0.2, curl: 34 },
  spoon: { ratio: 0.35, thick: 0.23, base: 0.34, peak: 0.72, p: 2.2, q: 0.5, cup: 0.46, keel: 0.25, curl: 36 },
  oval: { ratio: 0.35, thick: 0.3, base: 0.5, peak: 0.56, p: 2.1, q: 0.62, cup: 0.3, keel: 0.35, curl: 34 },
  pointed: { ratio: 0.31, thick: 0.34, base: 0.62, peak: 0.42, p: 1.75, q: 0.95, cup: 0.3, keel: 0.75, curl: 24 },
  narrow: { ratio: 0.12, thick: 0.6, base: 0.85, peak: 0.28, p: 1.5, q: 0.95, cup: 0.12, keel: 0.5, curl: 20 },
  finger: { ratio: 0.17, thick: 0.95, base: 0.6, peak: 0.62, p: 2.4, q: 0.5, cup: 0, keel: 0, curl: 24, solid: true },
  tube: { ratio: 0.17, thick: 0.85, base: 0.5, peak: 1, p: 1, q: 1, cup: 0, keel: 0, curl: 18, solid: true },
  bead: { ratio: 0.4, thick: 0.95, base: 0.3, peak: 0.52, p: 2, q: 0.5, cup: 0, keel: 0, curl: 20, solid: true },
  window: { ratio: 0.29, thick: 0.55, base: 0.7, peak: 0.5, p: 2, q: 0.85, cup: 0.04, keel: 0.5, curl: 18 },
}
/** Загнутий листок, як у 'Topsy Turvy': боки донизу, кінець догори й до середини */
const CURLED: Form = { ratio: 0.3, thick: 0.34, base: 0.36, peak: 0.74, p: 2.4, q: 0.5, cup: -0.5, keel: 0.6, curl: 96 }

export interface Body extends Form {
  wide: Float32Array
}
const bodies = new Map<string, Body>()
/** Обриси листка для цих ознак (пам'ятаються) */
export function bodyOf(look: PlantLook): Body {
  const curled = look.leaf === 'spoon' && look.farina === 3 && look.density === 2 && look.tip < 2 && look.variegation === 'none' && look.growth === 'rosette' && !look.ruffle
  const key = `${look.leaf}${look.tip}${curled}${look.growth === 'rosette'}`
  let b = bodies.get(key)
  if (b) return b
  const f = { ...(curled ? CURLED : FORMS[look.leaf]) }
  if (look.leaf === 'tube' && look.growth === 'rosette') {
    // Плаский листок, що лише на кінці згортається в розтруб
    f.ratio = 0.21
    f.thick = 0.8
    f.flare = true
  }
  const sharp = look.leaf === 'pointed' || look.leaf === 'narrow' || look.leaf === 'window'
  const tip = f.solid ? 0 : look.tip
  const end = 1 - tip * (sharp ? 0.012 : 0.026)
  const wide = Float32Array.from({ length: STEPS }, (_, i) => {
    const u = i / (STEPS - 1)
    if (f.flare) return 0.5 + 0.42 * Math.sin(Math.min(1, u / 0.5) * 1.57) - (u > 0.5 ? 0.3 * Math.sin(((u - 0.5) / 0.5) * 2.2) : 0) + (u > 0.82 ? ((u - 0.82) / 0.18) ** 1.6 * 0.36 : 0)
    if (look.leaf === 'tube') return lerp(f.base, 1, u * u * (3 - 2 * u) * 0.5 + (u > 0.7 ? ((u - 0.7) / 0.3) ** 2 * 0.5 : 0))
    const v = u / end
    const x = (v - f.peak) / (1 - f.peak)
    const w = v < f.peak ? lerp(f.base, 1, Math.sin((v / f.peak) * Math.PI * 0.5)) : v < 1 ? (1 - x ** f.p) ** f.q : 0
    // Плечі плавно сходяться в гострий кінчик
    const point = tip ? (sharp ? 0.2 : 0.2 + tip * 0.05) * ((1 - u) / (sharp ? 0.1 : 0.16)) : 0
    return Math.min(1, u > 0.6 ? (w ** 5 + point ** 5) ** 0.2 : w)
  })
  bodies.set(key, (b = { ...f, wide }))
  return b
}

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
}

const AXIS = 16
export interface Grown {
  half: number
  thick: number
  /** Точка на поверхні: u — уздовж, v — упоперек (-1..1) */
  at: (u: number, v: number) => P3
  /** Напрями листка на екрані: уздовж, убік, від поверхні */
  d: P3
  s: P3
  n: P3
}

/** Вісь і напрями листка */
export function grow(q: LeafSpec, body: Body, slim: number): Grown & { ring: (u: number) => { p: P3; n: P3; w: number; t: number } } {
  const half = q.len * body.ratio * (q.wide ?? 1) * slim
  const cs = Math.cos(q.th)
  const sn = Math.sin(q.th)
  const ca = Math.cos(q.cam)
  const sa = Math.sin(q.cam)
  const ct = Math.cos(q.tilt ?? 0)
  const st = Math.sin(q.tilt ?? 0)
  const turn = (x: number, y: number, z: number): P3 => {
    const z1 = z * ct - x * st
    return [x * ct + z * st, y * sa - z1 * ca, y * ca + z1 * sa]
  }
  const dir = (e: number) => (q.flat ? turn(Math.cos(e), 0, Math.sin(e)) : turn(Math.cos(e) * cs, Math.cos(e) * sn, Math.sin(e)))
  const up = (e: number) => (q.flat ? turn(0, 1, 0) : turn(-Math.sin(e) * cs, -Math.sin(e) * sn, Math.cos(e)))
  const side = q.flat ? null : turn(-sn, cs, 0)
  // Вигин — більше ближче до кінця
  const bend = (u: number) => lerp(q.e0, q.e1, u * (0.6 + 0.4 * u))
  const pts: P3[] = [[q.x, q.y, 0]]
  for (let i = 1; i <= AXIS; i++) {
    const a = pts[i - 1]
    const d = dir(bend((i - 0.5) / AXIS))
    const l = q.len / AXIS
    pts.push([a[0] + d[0] * l, a[1] + d[1] * l, a[2] + d[2] * l])
  }
  const thick = half * body.thick
  const ring = (u: number) => {
    const f = clamp(u, 0, 0.9999) * AXIS
    const i = Math.floor(f)
    const a = pts[i]
    const b = pts[i + 1]
    const p: P3 = [lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i), lerp(a[2], b[2], f - i)]
    const w = body.wide[Math.round(clamp(u) * (STEPS - 1))]
    return { p, n: up(bend(u)), w: w * half, t: thick * (body.flare ? w * lerp(0.4, 1, clamp((u - 0.6) / 0.3)) : body.solid ? w : Math.min(1, w ** 0.62 * 1.05)) }
  }
  const s = side ?? ((e) => turn(-Math.sin(e), 0, Math.cos(e)))(bend(0.5))
  return {
    half,
    thick,
    ring,
    d: dir(bend(0.7)),
    s,
    n: up(bend(0.6)),
    at: (u, v) => {
      const { p, n, w, t } = ring(u)
      const lift = body.cup * w * v * v + t * 0.6 * Math.sqrt(Math.max(0, 1 - v * v))
      return [p[0] + s[0] * w * v + n[0] * lift, p[1] + s[1] * w * v + n[1] * lift, p[2] + s[2] * w * v + n[2] * lift]
    },
  }
}

/** Натягнути сітку на листок; повертає точки для волосків: місце й напрям */
export function skinLeaf(sculpt: Sculpt, id: number, part: Part, g: ReturnType<typeof grow>, body: Body, o: { big: number; ruffle: number; tube: boolean; lift: number; phase: number }) {
  const { VX, VY, VZ, VU, VP } = mesh
  const { big, ruffle } = o
  const around = big < 14 ? 8 : ruffle ? 20 : big < 45 ? 12 : 16
  let rows = big < 14 ? 7 : big < 45 ? 11 : 15
  if (ruffle && big > 12) rows = big < 45 ? 32 : 54
  const inner = o.tube ? [0.97, 0.9, 0.78, 0.7] : []
  const { s } = g
  // Хвилі краю — плавні складки, а не зубці
  const waves = 2.6 + ruffle * 0.95
  const amp = [0, 0.08, 0.13, 0.17][ruffle]
  let c = 0
  const put = (u: number, shrink: number, mark: number) => {
    const { p, n, w: w0, t: t1 } = g.ring(u)
    // Хвилястий листок тонший
    const t0 = t1 * (1 - ruffle * 0.17)
    const env = ruffle ? clamp(u * 2.4 - 0.35) * clamp((1 - u) * 9) : 0
    for (let i = 0; i <= around; i++, c++) {
      const a = (i / around) * Math.PI * 2
      const x = Math.cos(a)
      const y = Math.sin(a)
      let w = w0 * shrink
      const t = t0 * shrink
      const ax = Math.abs(x)
      let h = body.solid ? t * y : y > 0 ? t * (0.75 * y) : t * lerp(y, ax - 1, body.keel) * 1.15
      h += body.cup * w * x * x
      if (env) {
        const f = u * waves * Math.PI * 2 + o.phase + (x > 0 ? 1.9 : 0)
        h += part.half * amp * env * ax ** 3.5 * (Math.sin(f) + 0.18 * Math.sin(f * 1.7 + 1))
        w *= 1 + env * ruffle * 0.035 * Math.sin(f + 1.4)
      }
      VX[c] = p[0] + s[0] * w * x + n[0] * h
      VY[c] = p[1] + s[1] * w * x + n[1] * h
      VZ[c] = p[2] + s[2] * w * x + n[2] * h + o.lift
      VU[c] = mark
      VP[c] = (i / around) * 2
    }
  }
  put(0, 0, 0)
  for (let j = 0; j < rows; j++) {
    const u = 1 - (1 - j / (rows - 1)) ** (ruffle ? 1.2 : 1.5)
    put(u, j === rows - 1 && !o.tube ? 0.02 : 1, u)
  }
  for (const u of inner) put(u, u > 0.95 ? 0.84 : u > 0.75 ? 0.66 : 0, u > 0.95 ? 0.97 : 1)
  // З якого боку лицьова сторона сітки
  const m = g.ring(0.5).n
  const { d } = g
  const sign = -((d[1] * s[2] - d[2] * s[1]) * m[0] + (d[2] * s[0] - d[0] * s[2]) * m[1] + (d[0] * s[1] - d[1] * s[0]) * m[2])
  sculpt.surface(id, rows + 1 + inner.length, around, sign > 0 ? 1 : -1, ruffle > 0 && big > 12)
}
