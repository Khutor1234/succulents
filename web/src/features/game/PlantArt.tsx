import { memo, useId, useMemo } from 'react'
import type { PlantLook } from './look'
import { HEALTHY, type PlantCondition, type PotKind } from './plantArtTypes'

export type { PlantCondition, PlantPest, PotKind } from './plantArtTypes'

/*
 * Рослина в горщику, намальована кодом з її ознак. Кожен листок рахується в просторі (напрям, нахил, вигин, увігнутість)
 * і проєктується на екран — тому розетка виглядає об'ємною. Усе — прості контури <path> без фільтрів.
 */

// ---------- Дрібні помічники ----------

type P2 = [number, number]
type P3 = [number, number, number]
type Rnd = () => number

const RAD = Math.PI / 180
const GOLDEN = 137.508 * RAD
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const n1 = (v: number) => String(Math.round(v * 10) / 10)
const n2 = (v: number) => Math.round(v * 100) / 100
const pt = (p: P2) => `${n1(p[0])} ${n1(p[1])}`
const along = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const dist = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Сталі «випадкові» числа — та сама рослина завжди однакова */
function random(seed: number): Rnd {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

function rgb(hex: string): P3 {
  const v = parseInt(hex.slice(1), 16)
  return Number.isNaN(v) ? [128, 150, 110] : [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}
const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
function mix(a: string, b: string, t: number) {
  const x = rgb(a)
  const y = rgb(b)
  const k = clamp(t)
  return hex(x.map((v, i) => lerp(v, y[i], k)))
}
const light = (c: string) => {
  const [r, g, b] = rgb(c)
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255
}
/** Тінь — насичена, з холодним відтінком; світло — тепле */
const darker = (c: string, t: number) => {
  const [r, g, b] = rgb(c)
  return mix(c, hex([r * 0.28 + 10, g * 0.3 + 14, b * 0.36 + 20]), t)
}
const lighter = (c: string, t: number) => mix(c, '#fffbe8', t)

/** Плавна лінія через точки (Catmull–Rom → Безьє), без початкового M */
function smooth(p: P2[]) {
  let d = ''
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i]
    const b = p[i]
    const c = p[i + 1]
    const e = p[i + 2] ?? c
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return d
}
const line = (p: P2[]) => `M${pt(p[0])}${smooth(p)}`
const closed = (a: P2[], b: P2[]) => `M${pt(a[0])}${smooth(a)}L${pt(b[0])}${smooth(b)}Z`
/** Еліпс контуром; rot — у градусах */
function oval(x: number, y: number, rx: number, ry = rx, rot = 0) {
  const c = Math.cos(rot * RAD) * rx
  const s = Math.sin(rot * RAD) * rx
  const arc = `A${n2(rx)} ${n2(ry)} ${Math.round(rot)} 1 1 `
  return `M${n2(x - c)} ${n2(y - s)}${arc}${n2(x + c)} ${n2(y + s)}${arc}${n2(x - c)} ${n2(y - s)}Z`
}

// ---------- Полотно ----------

interface Mark {
  d: string
  fill?: string
  stroke?: string
  w?: number
  o?: number
}
type Stops = [number, string][]
interface Grad {
  id: string
  href?: string
  v?: number[]
  radial?: boolean
  stops?: Stops
}

class Canvas {
  marks: Mark[] = []
  grads = new Map<string, Grad>()
  uid: string
  constructor(uid: string) {
    this.uid = uid
  }
  add(d: string, fill?: string, stroke?: string, w?: number, o?: number) {
    if (d) this.marks.push({ d, fill, stroke, w, o })
  }
  private def(key: string, make: (id: string) => Grad) {
    let g = this.grads.get(key)
    if (!g) {
      g = make(`${this.uid}g${this.grads.size}`)
      this.grads.set(key, g)
    }
    return g
  }
  /** Градієнт у напрямку кута: кольори спільні, окремо лише напрям (їх 8) */
  linear(key: string, angle: number, stops: () => Stops) {
    const base = this.def(key, (id) => ({ id, stops: stops() }))
    const k = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8
    const c = Math.cos((k * Math.PI) / 4)
    const s = Math.sin((k * Math.PI) / 4)
    const m = Math.max(Math.abs(c), Math.abs(s)) * 2
    const g = this.def(`${key}/${k}`, (id) => ({ id, href: base.id, v: [0.5 - c / m, 0.5 - s / m, 0.5 + c / m, 0.5 + s / m].map(n2) }))
    return `url(#${g.id})`
  }
  radial(key: string, stops: () => Stops) {
    return `url(#${this.def(key, (id) => ({ id, radial: true, stops: stops() })).id})`
  }
}

// ---------- Листок ----------

/** Півширина листка вздовж довжини — частка від найбільшої */
const U = [0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.96, 1]
const PROFILE: Record<PlantLook['leaf'], { w: number[]; ratio: number; sharp?: boolean; solid?: boolean; cup: number }> = {
  round: { w: [0.34, 0.42, 0.66, 0.9, 1, 0.84, 0.48, 0], ratio: 0.43, cup: 0.3 },
  spoon: { w: [0.34, 0.34, 0.48, 0.78, 1, 0.86, 0.48, 0], ratio: 0.31, cup: 0.35 },
  oval: { w: [0.45, 0.62, 0.9, 1, 0.94, 0.7, 0.4, 0], ratio: 0.27, cup: 0.12 },
  pointed: { w: [0.6, 0.78, 0.98, 1, 0.77, 0.42, 0.13, 0], ratio: 0.29, sharp: true, cup: 0.4 },
  narrow: { w: [0.8, 0.92, 1, 0.9, 0.66, 0.36, 0.12, 0], ratio: 0.115, sharp: true, cup: 0.4 },
  finger: { w: [0.55, 0.74, 0.92, 1, 1, 0.82, 0.47, 0], ratio: 0.15, solid: true, cup: 0 },
  tube: { w: [0.55, 0.6, 0.64, 0.68, 0.78, 0.94, 1.1, 1.14], ratio: 0.13, solid: true, cup: 0 },
  bead: { w: [0.2, 0.62, 0.92, 1, 0.92, 0.68, 0.38, 0], ratio: 0.4, solid: true, cup: 0 },
  window: { w: [0.75, 0.88, 1, 0.98, 0.82, 0.5, 0.2, 0], ratio: 0.23, sharp: true, cup: 0.15 },
}
/** Закруглений листок з кінчиком — звужується до нього плавно */
const TIPPED = [1, 1, 1, 0.98, 0.93, 0.8, 0.5, 0]

/** Хвилястий край: контур рівномірно ділиться на точки, які по черзі виходять назовні й усередину; folds — складочки від западин */
function frill(outline: P2[], depth: number, period: number, r: Rnd) {
  const fine: P2[] = []
  for (let i = 0; i < outline.length - 1; i++) {
    const [a, b, c, e] = [outline[i - 1] ?? outline[i], outline[i], outline[i + 1], outline[i + 2] ?? outline[i + 1]]
    for (const t of [0, 0.25, 0.5, 0.75])
      fine.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t ** 3)) as P2)
  }
  fine.push(outline[outline.length - 1])
  const total = fine.slice(1).reduce((s, p, i) => s + dist(fine[i], p), 0)
  const count = Math.max(8, Math.round((total / period) * 2))
  // Куди «назовні» — залежить від напрямку обходу контуру
  const area = fine.reduce((s, p, i) => s + p[0] * fine[(i + 1) % fine.length][1] - p[1] * fine[(i + 1) % fine.length][0], 0)
  const side = area < 0 ? -1 : 1
  const out: P2[] = []
  let folds = ''
  let walked = 0
  let j = 0
  for (let i = 0; i <= count; i++) {
    const want = (total * clamp(i + (i % count ? (r() - 0.5) * 0.7 : 0), 0, count)) / count
    while (j < fine.length - 2 && walked + dist(fine[j], fine[j + 1]) < want) walked += dist(fine[j], fine[++j])
    const l = dist(fine[j], fine[j + 1]) || 1
    const p = along(fine[j], fine[j + 1], clamp((want - walked) / l))
    const n: P2 = [(side * (fine[j + 1][1] - fine[j][1])) / l, (-side * (fine[j + 1][0] - fine[j][0])) / l]
    // Біля основи край рівний
    const z = depth * clamp(Math.sin((Math.PI * i) / count) * 1.9 - 0.45) * (i % 2 ? 1 : -0.8) * (0.45 + r() * 0.8)
    const q: P2 = [p[0] + n[0] * z, p[1] + n[1] * z]
    // Гребінь хвилі закруглений — дві точки поруч
    const flat = (total / count) * 0.3
    if (i % 2 && i < count) out.push([q[0] + n[1] * side * flat, q[1] - n[0] * side * flat], [q[0] - n[1] * side * flat, q[1] + n[0] * side * flat])
    else out.push(q)
    if (i % 2 === 0 && z < -0.3) folds += `M${pt(q)}L${pt([q[0] - n[0] * depth * 2.4, q[1] - n[1] * depth * 2.4])}`
  }
  return { out, folds }
}

/** Скільки деталей: 2 — великий листок, 0 — крихітний */
type Detail = 0 | 1 | 2

interface LeafSpec {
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
  /** Нахил усієї головки вбік */
  tilt?: number
  /** Лежить у площині екрана (кут — e0) */
  flat?: boolean
  /** 0 — молодий у центрі, 1 — найстаріший */
  age: number
  detail: Detail
}

class Plant {
  c: Canvas
  look: PlantLook
  s: PlantCondition
  r: Rnd
  body: string
  edge: string
  contour: string
  varieg: string
  blush: string
  /** Місця на видимих листках — для шкідників */
  spots: { p: P2; a: number; r: number }[] = []
  private tipColor: string
  private hair = ''
  private tips = ''
  /** Опіки й зморшки намистинок — теж одним контуром */
  scorch = ''
  wrinkles = ''

  constructor(c: Canvas, look: PlantLook, s: PlantCondition, r: Rnd) {
    this.c = c
    this.look = look
    this.s = s
    this.r = r
    const f = look.farina
    this.body = this.tone(mix(look.color, '#eff5fb', [0, 0.1, 0.22, 0.36][f]))
    this.varieg = this.tone(look.variegationColor)
    this.blush = this.tone(look.stress)
    this.edge = this.tone(mix(look.edge, look.stress, s.stress * 0.6))
    const rim = look.variegation === 'margin' ? this.varieg : this.body
    this.contour = light(this.body) < 0.34 && rim === this.body ? lighter(rim, 0.24) : darker(rim, f > 1 ? 0.27 : 0.38)
    this.tipColor = look.edgeWidth ? this.edge : mix(this.blush, '#8c2f2a', 0.2)
  }

  /** Загальний стан у кольорі: бліда без світла, тьмяна від посухи, бура — загинула */
  tone(c: string) {
    const s = this.s
    let x = mix(c, '#e3efb4', s.stretch * 0.36)
    x = mix(x, '#b09a78', s.dry * 0.22)
    if (s.dead) x = mix(x, light(c) > 0.5 ? '#a68a66' : '#6f5640', 0.84)
    return x
  }

  between(a: number, b: number) {
    return lerp(a, b, this.r())
  }

  /** Кольори листка від основи до кінчика */
  private stops(kind: string, tier: number): Stops {
    const { look, s } = this
    let c = kind === 'v' ? this.varieg : this.body
    const dark = light(c) < 0.3
    // Молода серединка світліша, а в темних рослин — зеленкувата
    c = tier < 0.34 ? (dark ? mix(c, '#8c9a56', 0.3) : lighter(c, 0.12)) : tier > 0.67 ? darker(c, 0.07) : c
    if (kind === 'soggy') {
      c = mix(c, '#d9c25a', 0.45 + s.soggy * 0.3)
      return [
        [0, mix(c, '#9c7a2e', 0.45)],
        [0.5, lighter(c, 0.22)],
        [1, mix(c, '#b08f3c', 0.35)],
      ]
    }
    if (kind === 'rot')
      return [
        [0, '#1d1512'],
        [0.45, mix(c, '#2d1f18', 0.9)],
        [0.8, mix(c, '#6b4a2c', 0.65)],
        [1, mix(c, '#8f7038', 0.4)],
      ]
    const st = s.stress * (tier < 0.34 ? 0.75 : 1)
    const own = look.edgeWidth * 0.07 + look.tip * 0.03
    const end = mix(mix(c, this.edge, own), this.blush, 0.06 + st * 0.84)
    return [
      [0, mix(darker(c, dark ? 0.35 : look.farina > 1 ? 0.4 : 0.5), this.blush, st * 0.1)],
      [0.34, mix(c, this.blush, clamp(st * 1.3 - 0.55) * 0.9)],
      [0.66, mix(lighter(c, dark ? 0.1 : 0.16), this.blush, clamp(st * 1.4 - 0.22) * 0.8)],
      [1, end],
    ]
  }

  private fill(kind: string, age: number, angle: number) {
    const tier = kind === 'soggy' || kind === 'rot' ? 0.5 : age < 0.34 ? 0.1 : age > 0.67 ? 0.9 : 0.5
    return this.c.linear(`${kind}${tier}`, angle, () => this.stops(kind, tier))
  }

  /** Точки листка на екрані: краї, серединка, півширина й наскільки кінець дивиться на нас */
  private shape(q: LeafSpec) {
    const { look, s } = this
    const f = PROFILE[look.leaf]
    const half = q.len * f.ratio * (q.wide ?? 1) * (1 - s.dry * 0.32) * (s.dead ? 0.6 : 1)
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
        const b = mid[Math.min(mid.length - 1, i + 1)]
        const l = dist(a, b) || 1
        const nx = -(b[1] - a[1]) / l
        const ny = (b[0] - a[0]) / l
        left.push([mid[i][0] + nx * w, mid[i][1] + ny * w])
        right.push([mid[i][0] - nx * w, mid[i][1] - ny * w])
        return
      }
      const up = (f.cup * w * w) / (half || 1)
      const p: P3 = [m.p[0] + m.n[0] * up, m.p[1] + m.n[1] * up, m.p[2] + m.n[2] * up]
      left.push(see([p[0] - sn * w, p[1] + cs * w, p[2]]))
      right.push(see([p[0] + sn * w, p[1] - cs * w, p[2]]))
    })
    return { left, right, mid, half, facing }
  }

  /** Один листок з усіма ознаками */
  leaf(spec: LeafSpec) {
    const { c, look, s, r } = this
    const f = PROFILE[look.leaf]
    const soggy = s.soggy > 0.05 && spec.age > 1 - s.soggy * 0.42
    const rotten = s.rot > 0.05 && spec.age > 1 - s.rot * 0.42
    const q = soggy || rotten ? { ...spec, e0: spec.e0 - 0.28, e1: spec.e1 - 0.65 } : spec
    const { left, right, mid, half, facing } = this.shape(q)
    const n = mid.length - 1
    const tip = mid[n]
    const big = q.detail === 2
    const tube = look.leaf === 'tube'
    const kind = rotten ? 'rot' : soggy ? 'soggy' : 'b'
    const dark = light(this.body) < 0.34
    // Листок дивиться просто на нас — градієнт знизу вгору
    const angle = dist(mid[0], tip) < half * 0.8 ? -Math.PI / 2 : Math.atan2(tip[1] - mid[0][1], tip[0] - mid[0][0])
    const before = mid[n - 2]
    const tl = dist(before, tip) || 1
    const ta: P2 = [(tip[0] - before[0]) / tl, (tip[1] - before[1]) / tl]

    // Контур: закруглений кінець — одна плавна лінія, гострий — кут
    let d: string
    let folds = ''
    if (look.ruffle && q.detail && !f.solid) {
      const f2 = frill([...left.slice(0, n), tip, ...right.slice(0, n).reverse()], half * (0.05 + look.ruffle * 0.03), half * [0, 0.82, 0.66, 0.54][look.ruffle], r)
      d = `${line(f2.out)}Z`
      folds = f2.folds
    } else if (tube) d = closed(left, [...right].reverse())
    else if (f.sharp || (look.tip && !f.solid)) {
      const ext = q.len * (f.sharp ? 0.015 : 0.03) * (1 + look.tip)
      const point: P2 = [tip[0] + ta[0] * ext, tip[1] + ta[1] * ext]
      d = `${line([...left.slice(0, n), point])}${smooth([point, ...right.slice(0, n).reverse()])}Z`
      if (look.tip && kind === 'b' && (q.detail || look.tip > 1)) {
        const k = q.len * (0.037 + look.tip * 0.034)
        const a = along(point, left[n - 1], clamp(k / (dist(point, left[n - 1]) || 1), 0, 0.95))
        const b = along(point, right[n - 1], clamp(k / (dist(point, right[n - 1]) || 1), 0, 0.95))
        this.tips += `M${pt(a)}L${pt(point)}L${pt(b)}Z`
      }
    } else d = `${line([...left.slice(0, n), tip, ...right.slice(0, n).reverse()])}Z`

    const ew = look.edgeWidth
    const healthy = kind === 'b'
    const margin = look.variegation === 'margin' && healthy
    const w = healthy && ew ? [0, 0.65, 1.1, 1.8][ew] * clamp(q.len / 32, 0.42, 1) : big ? 0.55 : 0.4
    const stroke = kind === 'rot' ? '#1a1310' : kind === 'soggy' ? '#a98638' : ew ? this.edge : this.contour
    c.add(d, this.fill(margin ? 'v' : kind, q.age, angle), stroke, w, soggy ? 0.86 : undefined)

    /** Той самий листок, лише вужчий — частка k від ширини */
    const inner = (from: number, to: number, k: number) => {
      const a: P2[] = []
      const b: P2[] = []
      for (let i = from; i <= to; i++) {
        a.push(along(mid[i], left[i], k))
        b.push(along(mid[i], right[i], k))
      }
      return `${line([...a, along(mid[to], mid[Math.min(n, to + 1)], 0.6), ...b.reverse()])}Z`
    }
    if (margin) c.add(inner(0, n - 2, 0.62), this.fill('b', q.age, angle))
    if (look.variegation === 'center' && healthy) c.add(inner(0, n - 2, 0.52), this.fill('v', q.age, angle), undefined, undefined, 0.95)
    if (look.variegation === 'streaks' && healthy && (q.detail || r() < 0.5)) {
      // Інколи світла пів листка, здебільшого — поздовжні смуги
      if (r() < 0.22) c.add(closed(mid, [...(r() < 0.5 ? left : right)].reverse()), this.fill('v', q.age, angle))
      else {
        let m = ''
        for (let i = big ? 3 : 2; i > 0; i--) {
          const e = r() < 0.5 ? left : right
          const k = this.between(0.05, 0.75)
          const t = this.between(0.1, 0.24)
          const a: P2[] = []
          const b: P2[] = []
          const end = n - 1 - Math.floor(r() * 2)
          for (let j = Math.floor(r() * 2); j <= end; j++) {
            a.push(along(mid[j], e[j], k))
            b.push(along(mid[j], e[j], Math.min(0.97, k + (j === end ? 0 : t))))
          }
          m += closed(a, b.reverse())
        }
        c.add(m, this.fill('v', q.age, angle))
      }
    }

    // Тінь на половині, дальшій від світла (світло — згори ліворуч)
    const m = Math.floor(n * 0.6)
    const lit = (left[m][0] - right[m][0]) * 0.6 + (left[m][1] - right[m][1]) * 0.8 < 0
    const shade = lit ? right : left
    const sun = lit ? left : right
    if (big ? half > 2.5 : q.detail && half > 3.2 && !margin && !tube) {
      const keel = f.solid ? mid.map((p, i) => along(p, shade[i], 0.3)) : mid
      c.add(closed(keel, [...shade].reverse()), darker(this.body, 0.75), undefined, undefined, dark ? 0.2 : 0.13)
    }
    if (big) c.add(folds, undefined, darker(this.body, 0.8), 0.6, dark ? 0.4 : 0.28)
    if (look.leaf === 'window' && q.detail && healthy) {
      // Прозоре «віконце» з темними жилками
      c.add(inner(Math.floor(n * 0.45), n - 1, 0.74), mix(this.body, '#eaf7d2', 0.6), undefined, undefined, 0.72)
      let v = ''
      for (const [e, k] of [[left, 0.4], [left, 0], [right, 0.4]] as const) {
        const p: P2[] = []
        for (let i = Math.floor(n * 0.35); i <= n - 1; i++) p.push(along(mid[i], e[i], k))
        v += line(p)
      }
      c.add(v, undefined, darker(this.body, 0.3), 0.45, 0.8)
    }
    if (tube) {
      // Розтруб на кінці
      const rx = half * 1.14
      const ry = rx * clamp(Math.abs(facing) * 0.9 + 0.2, 0.3, 0.95)
      const hole = healthy ? darker(mix(this.body, this.blush, 0.08 + s.stress * 0.4), 0.45) : '#7a5f30'
      c.add(oval(tip[0], tip[1], rx, ry, Math.atan2(ta[1], ta[0]) / RAD + 90), hole, ew ? this.edge : mix(this.blush, this.body, 0.35), q.detail ? 0.9 : 0.6)
    }
    // Відблиск; наліт — матовий: замість блиску широка світла пляма з пилком
    if ((big || (f.solid && q.detail)) && !s.dead && kind !== 'rot') {
      const powder = look.farina > 1
      const from = Math.floor(n * 0.35)
      const to = n - 1 - (tube ? 1 : 0)
      const a: P2[] = []
      const b: P2[] = []
      for (let i = from; i <= to; i++) {
        const open = i === from || i >= n - 1 ? 0 : powder ? 0.34 : 0.15
        a.push(along(mid[i], sun[i], 0.5 - open))
        b.push(along(mid[i], sun[i], 0.5 + open))
      }
      let g = closed(a, b.reverse())
      if (powder)
        for (let i = 0; i < look.farina * 3; i++) {
          const j = 1 + Math.floor(r() * (n - 2))
          const p = along(mid[j], r() < 0.6 ? sun[j] : shade[j], this.between(0.1, 0.85))
          g += oval(p[0], p[1], this.between(0.3, 0.62))
        }
      c.add(g, '#ffffff', undefined, undefined, (look.fuzz ? 0.18 : powder ? 0.34 : 0.3) * (dark ? 0.6 : 1))
    }
    if (look.bumps && q.detail && q.age > 0.12 && !s.dead) {
      let hi = ''
      let lo = ''
      const count = Math.round((big ? 4 : 1) + look.bumps * (big ? 4 : 1.4))
      for (let i = 0; i < count; i++) {
        const j = Math.floor(lerp(n * 0.35, n - 0.6, (i + r() * 0.8) / count))
        const p = along(mid[j], i % 2 ? left[j] : right[j], this.between(0.02, 0.74))
        const z = clamp(half * this.between(0.045, 0.125) * (0.75 + look.bumps * 0.25), 0.4, 1.9)
        lo += oval(p[0] + z * 0.3, p[1] + z * 0.45, z * 1.12, z * 0.95)
        hi += oval(p[0], p[1], z, z * 0.82)
      }
      c.add(lo, darker(this.body, 0.55), undefined, undefined, 0.55)
      c.add(hi, mix(lighter(this.body, 0.38), this.blush, 0.12 + s.stress * 0.3))
    }
    if (s.dry > 0.15 && q.detail) {
      let v = ''
      for (const [e, k] of [[left, 0.45], [right, 0.12], [right, 0.6]] as const) {
        const p: P2[] = []
        for (let i = 1; i <= n - 1; i++) p.push(along(mid[i], e[i], clamp(k + this.between(-0.12, 0.12))))
        v += line(p)
      }
      c.add(v, undefined, darker(this.body, 0.5), 0.5, 0.25 + s.dry * 0.45)
    }
    if (s.burn > 0.05 && q.age > 0.15 && q.detail && r() < 0.2 + s.burn * 0.4) {
      const j = Math.round(n * this.between(0.55, 0.8))
      const p = along(mid[j], sun[j], 0.25)
      const k = Math.min(half, dist(mid[j], sun[j]) * 1.5) * (0.2 + s.burn * 0.32)
      const ring = [0, 1, 2, 3, 4, 5, 0].map((i): P2 => [p[0] + Math.cos(i * 1.047) * k * (i % 2 ? 0.75 : 1.1), p[1] + Math.sin(i * 1.047) * k * (i % 3 ? 0.72 : 0.95)])
      c.add(`${line(ring)}Z`, '#d8b488', '#8f6038', 0.6, 0.95)
    }
    if (look.fuzz && (q.detail || r() < 0.6)) {
      const long = (0.9 + look.fuzz * 0.6) * (big ? 1 : 0.7)
      for (const e of [left, right])
        for (let i = 1; i < n; i += big || look.fuzz > 1 ? 1 : 2)
          for (const k of big ? [0, 0.33, 0.67] : look.fuzz > 2 ? [0, 0.5] : [0]) {
            const p = along(e[i], e[i + 1], k)
            const o = along(mid[i], mid[i + 1], k)
            const z = dist(o, p) || 1
            const lean = this.between(-0.1, 0.9)
            const l = long * this.between(0.6, 1.25)
            const v: P2 = [(p[0] - o[0]) / z + ta[0] * lean, (p[1] - o[1]) / z + ta[1] * lean]
            this.hair += `M${pt(p)}L${pt([p[0] + v[0] * l, p[1] + v[1] * l])}`
          }
    }
    this.spots.push({ p: mid[Math.round(n * 0.72)], a: angle, r: half })
  }

  /** Пушок, кінчики, позначки намистинок — одним контуром на кілька листків */
  flush() {
    const { look, s } = this
    this.c.add(this.tips, s.stress > 0.4 ? mix(this.tipColor, look.stress, 0.5) : this.tipColor)
    this.c.add(this.hair, undefined, mix('#ffffff', this.body, 0.12), 0.32, 0.9)
    this.c.add(this.wrinkles, undefined, darker(this.body, 0.55), 0.45, 0.3 + s.dry * 0.45)
    this.c.add(this.scorch, '#d8b488', '#8f6038', 0.5)
    this.tips = this.hair = this.wrinkles = this.scorch = ''
  }

  /** Розетка: від зовнішніх листків до серединки. path — витягнуте стебло, уздовж якого розкидане листя */
  rosette(x: number, y: number, R: number, o: { n?: number; cam?: number; tilt?: number; detail?: Detail; old?: number; wild?: number; path?: P2[] } = {}) {
    const { look, s, r } = this
    const solid = PROFILE[look.leaf].solid
    const slim = (look.leaf === 'narrow' || solid) && !o.n ? 1.15 : 1
    const n = Math.max(4, Math.round((o.n ?? [10, 15, 22, 31][look.density]) * slim * (1 - s.stretch * 0.3) * (s.dead ? 0.75 : 1)))
    const cam = o.cam ?? 52 * RAD
    const start = r() * 6.28
    const ball = look.density === 3 && look.leaf !== 'narrow' ? 10 : 0
    const droop = s.dry * 8 + s.stretch * 22 + (s.dead ? 22 : 0)
    const wild = o.wild ?? 0
    const curl = look.leaf === 'pointed' || look.leaf === 'narrow' || solid ? 12 : 26 + ball
    if (!o.path) this.c.add(oval(x, y, R * 0.17, R * 0.13), darker(this.body, 0.6))
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const e = lerp(-4 + ball * 0.8, 74, t ** 1.1) - droop * (1 - t * 0.6) + (solid ? 10 : 0)
      const j = wild ? this.between(-wild, wild) : this.between(-0.05, 0.05)
      const up = t * R * 0.2
      let at: P2 = [x, y - up * Math.cos(cam)]
      if (o.path) {
        const q = clamp(t * 1.25) * (o.path.length - 1)
        const i0 = Math.floor(q)
        at = along(o.path[i0], o.path[Math.min(o.path.length - 1, i0 + 1)], q % 1)
        at[1] -= up * 0.5
      }
      const th = start + i * GOLDEN + j * 1.4
      const r0 = R * 0.07 * (1 - t)
      const detail = o.detail ?? 2
      this.leaf({
        x: at[0] + Math.cos(th) * r0,
        y: at[1] + Math.sin(th) * r0 * Math.sin(cam),
        th,
        e0: (e + wild * this.between(-25, 25)) * RAD,
        e1: (e + curl * (1 - t * 0.7) + s.dry * 22 + wild * this.between(-40, 30)) * RAD,
        len: R * (1 - 0.74 * t ** 1.25) * (1 + j),
        wide: (1 + 0.38 * t) * (1 + wild * this.between(-0.5, 0.6)),
        cam,
        tilt: o.tilt,
        age: (1 - t) * (o.old ?? 1),
        detail: detail === 2 && t > 0.86 ? 1 : detail,
      })
      if (i % 6 === 5 || i === n - 1) this.flush()
    }
  }

  /** Стебло; гниль — чорна знизу */
  stem(p: P2[], w: number) {
    const { c, s } = this
    const bark = s.dead ? '#6d5540' : mix(mix(this.body, '#a58a63', 0.62), '#cfd79a', s.stretch * 0.4)
    c.add(line(p), undefined, darker(bark, 0.35), w)
    c.add(line(p.map(([x, y]): P2 => [x - w * 0.14, y])), undefined, lighter(bark, 0.12), w * 0.52)
    if (s.rot > 0.05) c.add(line(p.slice(0, Math.max(2, Math.ceil(p.length * (0.35 + s.rot * 0.5))))), undefined, '#1e1512', w + 0.6, 0.95)
  }
}

// ---------- Види росту ----------

const CX = 60
const SOIL = 96

/** Шлях стебла, що нахиляється до світла (ліворуч) */
const bend = (x: number, y: number, h: number, lean: number) => [0, 0.25, 0.5, 0.75, 1].map((t): P2 => [x - lean * t * t, y - h * t])

function drawRosette(p: Plant, k: number, o: { pups?: boolean; n?: number; lift?: number }) {
  const { look, s, r } = p
  const R = 46 * k
  const h = s.stretch * 36 * k + (o.lift ?? 0) + s.rot * 3 + 16.5 * k
  const path = bend(CX, SOIL - 1, h, s.stretch * 13 + s.rot * 4)
  const top = path[4]
  const pups = o.pups ? [[-38, -3, 0.4], [39, -1, 0.42], [-25, 10, 0.34], [27, 12, 0.32]] : []
  const pup = ([dx, dy, z]: number[]) => p.rosette(CX + dx * k, SOIL + dy * k - 3, R * z * 1.12, { n: 7 + look.density, detail: 1, tilt: dx * 0.01, old: 0.8 })
  pups.slice(0, 2).forEach(pup)
  p.stem(path, 5.2 * k)
  if (look.monstrose)
    // Кілька точок росту, листя різного розміру
    for (const [dx, dy, z] of [[-15, 2, 0.66], [15, -3, 0.7], [1, 7, 0.62]]) p.rosette(top[0] + dx * k, top[1] + dy * k, R * z * (0.9 + r() * 0.25), { n: 11 + look.density * 2, wild: 0.55, tilt: dx * 0.018 })
  else p.rosette(top[0], top[1], R * (1 - s.stretch * 0.22), { n: o.n, tilt: -s.stretch * 0.3, path: s.stretch > 0.15 ? path.slice(1) : undefined })
  pups.slice(2).forEach(pup)
}

/** Гребінчаста форма: хвилястий гребінь з рядами дрібного листя */
function drawCrest(p: Plant, k: number) {
  const { look, s, r } = p
  const h = (15 + s.stretch * 22) * k
  const ridge = (t: number): P2 => [CX + 38 * k * t - s.stretch * 8, SOIL - h - 9 * k * (1 - t * t) + Math.sin(t * 7 + 0.6) * 4.2 * k]
  const bark = p.tone(mix(look.color, '#a58a63', 0.5))
  const pts = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((t) => ridge(t * 0.94))
  const foot = (z: number): P2[] => [[CX + 10 * k * z, SOIL + 2], [CX + 22 * k * z, SOIL - h * 0.45]]
  p.c.add(`${line([...foot(-1), ...pts, ...foot(1).reverse()])}Z`, s.rot > 0.05 ? mix(bark, '#1e1512', 0.4 + s.rot * 0.6) : bark, darker(bark, 0.3), 0.6)
  const size = { round: 0.8, spoon: 0.95, oval: 0.95, pointed: 0.95, narrow: 1.15, finger: 0.95, tube: 1, bead: 0.6, window: 0.95 }[look.leaf]
  // Ряди: кількість, довжина, нахил, до глядача чи назад, нижче гребеня, вік
  const rows: [number, number, number, number, number, number][] = [
    [12, 23, 42, -1, 0, 0.8],
    [12, 27, -22, 1, 4, 0.9],
    [13, 19, 22, 1, 1.5, 0.5],
    [14, 12, 46, 1, -1, 0.2],
  ]
  rows.forEach(([n0, len, up, side, down, age], row) => {
    const n = Math.round(n0 * (0.72 + look.density * 0.1))
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * 2 - 1
      const [x, y] = ridge(t * 0.97)
      const e = up * RAD - s.dry * 0.15 - (s.dead ? 0.4 : 0)
      p.leaf({ x, y: y + down * k, th: side * (90 - t * 68) * RAD, e0: e, e1: e + 0.35, len: len * size * k * (0.88 + ((i * 7 + row * 3) % 5) * 0.05), wide: 1.05, cam: 40 * RAD, age: age * (0.62 + r() * 0.5), detail: row === 3 ? 0 : 1 })
    }
    p.flush()
  })
}

/** Кущик: гілочки з розетками на кінцях */
function drawBush(p: Plant, k: number) {
  const { look, s } = p
  // Головки: зсув убік, висота, розмір
  const all = [[-5, 56, 0.86], [-26, 42, 0.92], [21, 47, 0.94], [-35, 20, 0.84], [35, 24, 0.86], [1, 33, 1], [-17, 15, 0.84], [18, 14, 0.84]]
  const heads = all.slice(0, look.density > 1 || look.clumping ? 8 : 6)
  const at = heads.map(([x, h]): P2 => [CX + x * k - s.stretch * h * 0.22, SOIL - h * k * (1 + s.stretch * 0.5) - s.rot * 2])
  const fork: P2 = [CX - s.stretch * 3, SOIL - 11 * k]
  for (const a of at.slice(0, 5)) p.stem([fork, [lerp(fork[0], a[0], 0.6), lerp(fork[1], a[1], 0.35)], a], 2.8 * k)
  p.stem([[CX + 1, SOIL + 1], [CX + 0.5, SOIL - 6 * k], fork], 6.5 * k)
  const n = [6, 7, 8, 9][look.density]
  const R = (look.leaf === 'narrow' ? 27 : 24.5) * k
  at.forEach((a, i) => p.rosette(a[0], a[1], R * heads[i][2] * (1 - s.stretch * 0.15), { n, cam: 40 * RAD, tilt: (heads[i][0] / 34) * 0.45 - s.stretch * 0.3, detail: 1, old: heads[i][1] < 20 ? 1 : 0.75, wild: look.monstrose ? 0.5 : 0 }))
}

/** Стовпчики: листя ярусами вздовж стебла */
function drawColumn(p: Plant, k: number) {
  const { look, s, r } = p
  const all = [[-16, 52, 0.9], [17, 45, 0.88], [0, 63, 1], [-27, 32, 0.78], [28, 27, 0.78]]
  for (const [dx, h0, z] of all.slice(0, look.clumping ? 5 : 3)) {
    const h = h0 * k * (1 + s.stretch * 0.35)
    const path = [0, 0.33, 0.66, 1].map((t): P2 => [CX + dx * k * (0.8 + t * 0.35) - s.stretch * 12 * t * t, SOIL - h * t])
    p.stem(path, 3.4 * k * z)
    const len = 16 * k * z * (look.leaf === 'narrow' ? 1.25 : 1)
    const levels = Math.max(3, Math.round((h / (8.8 - look.density * 0.9)) * (1 - s.stretch * 0.35)))
    for (let i = 0; i < levels; i++) {
      const t = (i + 0.4) / levels
      const q = t * 3
      const [x, y] = along(path[Math.floor(q)], path[Math.min(3, Math.floor(q) + 1)], q % 1)
      const top = i === levels - 1
      const small = 1 - clamp(t - 0.7) * 0.9
      const dirs = top ? [-90, 0, 180, 45, 135] : i % 2 ? [145, 35, 90] : [180, 0, 90]
      for (const a of dirs) p.leaf({ x, y, th: (a + r() * 14 - 7 + (look.monstrose ? r() * 70 - 35 : 0)) * RAD, e0: (top ? 48 : 16) * RAD, e1: (top ? 78 : 40) * RAD, len: len * small * (top ? 0.8 : 1), wide: 1.5, cam: 42 * RAD, age: 1 - t, detail: a === 90 || (top && a > 0 && a < 180) ? 1 : 0 })
    }
    p.flush()
  }
}

/** Килимок: багато крихітних розеток */
function drawMat(p: Plant, k: number) {
  const { look, s, r } = p
  const count = [10, 11, 12, 13][look.density]
  const heads = Array.from({ length: count }, (_, i) => {
    const d = Math.sqrt((i + 0.5) / count)
    const a = i * GOLDEN
    return [CX + Math.cos(a) * d * 34 * k, SOIL - 3 * k + Math.sin(a) * d * 13 * k - (1 - d * d) * 7 * k - s.stretch * 14 * (0.6 + r() * 0.5), 0.85 + r() * 0.3]
  }).sort((a, b) => a[1] - b[1])
  p.c.add(oval(CX, SOIL - 3 * k, 27 * k, 8 * k), darker(p.body, 0.4))
  for (const [x, y, z] of heads) {
    if (s.stretch > 0.2) p.stem([[x + 2, SOIL], [x + 1, (SOIL + y) / 2], [x, y]], 1.6)
    if (look.leaf === 'bead') {
      // Головка з кульок: кільце й верхівка
      const old = y > SOIL - 6 ? 1 : 0.6
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 + x * 9) * RAD
        bead(p, x + Math.cos(a) * 4.9 * k, y + Math.sin(a) * 3.5 * k, 3.4 * k * z, old)
      }
      for (const [dx, dy, q] of [[-1.7, -2, 2.7], [1.9, -1.6, 2.6], [0, -3.8, 2]]) bead(p, x + dx * k, y + dy * k, q * k * z, 0.1)
      p.flush()
    } else
      p.rosette(x, y, 13.5 * k * z, { n: look.density > 1 ? 7 : 6, detail: 0, cam: 48 * RAD, tilt: (x - CX) * 0.013, old: y > SOIL - 6 ? 1 : 0.6, wild: look.monstrose ? 0.4 : 0 })
  }
}

/** Намистинка: кулька */
function bead(p: Plant, x: number, y: number, r: number, age: number) {
  const { c, look, s } = p
  const bad = (s.soggy > 0.05 && age > 1 - s.soggy * 0.6) || (s.rot > 0.05 && age > 1 - s.rot * 0.5)
  const pale = look.variegation !== 'none' && p.r() < 0.4
  const base = bad ? (s.rot > s.soggy ? '#3a2a1f' : '#cdb453') : mix(pale ? p.varieg : p.body, p.blush, s.stress * 0.5)
  const fill = c.radial(`o${bad}${pale}`, () => [
    [0, lighter(base, 0.42)],
    [0.5, base],
    [1, mix(darker(base, 0.3), p.blush, 0.12 + s.stress * 0.75)],
  ])
  c.add(oval(x, y, r * (1 - s.dry * 0.3), r), fill, look.edgeWidth ? p.edge : p.contour, 0.35 + look.edgeWidth * 0.2, bad ? 0.88 : undefined)
  if (s.dry > 0.15) for (const u of [-0.35, 0.05, 0.42]) p.wrinkles += `M${n1(x + u * r * 0.7)} ${n1(y - r * 0.7)}q${n1(u * r * 0.9)} ${n1(r * 0.7)} 0 ${n1(r * 1.4)}`
  if (s.burn > 0.05 && p.r() < s.burn * 0.5) p.scorch += oval(x - r * 0.2, y - r * 0.25, r * 0.55, r * 0.42, 20)
  p.spots.push({ p: [x, y], a: 0, r })
}

/** Звисає через край горщика */
function drawTrailing(p: Plant, k: number) {
  const { look, s, r } = p
  const beads = look.leaf === 'bead'
  const size = beads ? 3.5 : look.leaf === 'narrow' ? 15 : 12.5
  const step = (beads ? 4.4 : 8.4) * (1.35 - look.density * 0.15) * (1 + s.stretch * 0.7)
  // Пагони: звідки звисають і як далеко
  const tails = [[-26, 34], [27, 38], [-16, 22], [17, 26], [-34, 18], [35, 15], [1, 15]].slice(0, look.density > 1 ? 7 : 5)
  let marks = ''
  let shine = ''
  const ball = (x: number, y: number, z: number, age: number, vein: boolean) => {
    bead(p, x, y, z, age)
    shine += oval(x - z * 0.35, y - z * 0.4, z * 0.22)
    if (vein) marks += `M${n1(x + z * 0.4)} ${n1(y - z * 0.75)}q${n1(z * 0.35)} ${n1(z * 0.7)} 0 ${n1(z * 1.4)}`
  }
  for (const [dx, down] of tails) {
    const d = down * lerp(0.25, 1, k) * (1 + s.stretch * 0.2)
    const x1 = CX + dx * 1.12
    const pts: P2[] = [[CX + dx * 0.5, SOIL - 8], [CX + dx * 0.86, SOIL - 7], [x1, SOIL + 2], [x1 + Math.sign(dx) * 1.5, SOIL + 4 + d * 0.5], [x1 + (r() - 0.5) * 5, Math.min(134, SOIL + 4 + d)]]
    p.c.add(line(pts), undefined, mix(p.body, '#7d6a48', 0.5), beads ? 0.9 : 1.8)
    const where: [P2, number, number][] = []
    for (let i = 0; i < 4; i++) {
      const m = Math.max(1, Math.round(dist(pts[i], pts[i + 1]) / step))
      for (let j = 0; j < m; j++) where.push([along(pts[i], pts[i + 1], j / m), Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), (i + j / m) / 4])
    }
    if (beads)
      where.forEach(([[x, y], a, t], i) => {
        const side = i % 2 ? 1 : -1
        ball(x - Math.sin(a) * side * 2.3, y + Math.cos(a) * side * 2, size * (0.8 + r() * 0.4) * (t > 0.85 ? 0.8 : 1), 1 - t, true)
        if (i === where.length - 1) ball(pts[4][0], pts[4][1], size * 0.72, 0.2, true)
      })
    // Знизу вгору, як черепиця: верхні листки лягають на нижні
    else
      for (const [[x, y], a, t] of where.reverse()) {
        const z = size * (t > 0.85 ? 0.8 : 1) * (0.92 + r() * 0.16)
        for (const side of look.density > 2 ? [-1, 1, 0] : [-1, 1]) p.leaf({ x, y, th: 0, e0: -a - side * 0.85, e1: -a - side * 0.35, len: z * (side ? 1 : 0.85), wide: 1.1, cam: 0, flat: true, age: 1 - t, detail: side ? 0 : 1 })
      }
    p.flush()
  }
  // Пишна верхівка в горщику
  const kt = Math.max(0.6, k)
  if (beads) {
    for (let i = 0; i < 24; i++) {
      const d = Math.sqrt((24 - i) / 24)
      ball(CX + Math.cos(i * GOLDEN) * d * 27 * kt, SOIL - 7 + Math.sin(i * GOLDEN) * d * 8 - (1 - d) * 7, size * (0.85 + r() * 0.4), d * 0.6, false)
    }
    p.flush()
    p.c.add(marks, undefined, darker(p.body, 0.35), 0.4, 0.55)
    p.c.add(shine, '#ffffff', undefined, undefined, 0.6)
  } else for (const [dx, dy] of [[-17, -8], [17, -8], [0, -13], [-7, -3], [12, -2]]) p.rosette(CX + dx * kt, SOIL + dy, size * 1.25, { n: 9, detail: 0, cam: 56 * RAD, tilt: dx * 0.02, old: 0.7 })
}

/** Листок, що вкорінюється: лежить на ґрунті, з корінцями й маленькою розеткою */
function drawLeafCutting(p: Plant, size: number) {
  const x = CX + 1
  const y = SOIL - 4
  let roots = ''
  for (let i = 0; i < 4 + size * 3; i++) roots += `M${n1(x)} ${y + 1}q${n1(-3 - i * 1.3)} ${n1(1 + (i % 3))} ${n1(-4 - i * 1.8 - size * 3)} ${n1(3 + (i % 3) * 1.6)}`
  p.c.add(roots, undefined, '#e79a93', 0.8)
  p.leaf({ x, y, th: 0, e0: 4 * RAD, e1: 26 * RAD, len: p.look.leaf === 'bead' ? 13 : 27, wide: 1.15, cam: 0, flat: true, age: 0.5, detail: 2 })
  p.flush()
  p.rosette(x - 3, y - 1, 5 + size * 9, { n: 7 + Math.round(size * 4), detail: size > 0.5 ? 1 : 0, old: 0.5 })
}

/** Живець кущика чи звислої рослини: гілочка з голим низом */
function drawBranch(p: Plant, k: number) {
  const path = bend(CX + 2, SOIL, 34 * k, 3)
  p.stem(path, 4.4 * k)
  const len = 23 * k * (p.look.leaf === 'bead' ? 0.6 : 1)
  for (const [i, th] of [[2, 180], [2, 0], [3, 150], [3, 30]]) p.leaf({ x: path[i][0], y: path[i][1], th: th * RAD, e0: 20 * RAD, e1: 45 * RAD, len, cam: 30 * RAD, age: 0.7, detail: 1 })
  p.rosette(path[4][0], path[4][1], len * 1.15, { n: 8, cam: 34 * RAD, detail: 1, old: 0.6 })
}

// ---------- Цвіт, шкідники, горщик ----------

/** Вигнутий квітконіс із дзвониками; pods — сухі зірочки-коробочки */
function drawStalk(p: Plant, x: number, y: number, top: number) {
  const { c, look, r, s } = p
  const green = mix(mix(p.body, '#8a9a55', 0.4), look.stress, 0.22)
  const h = Math.max(30, y - top)
  const pts: P2[] = [[x, y], [x + 5, y - h * 0.4], [x + 11, y - h * 0.78], [x + 20, y - h * 0.98], [x + 31, y - h * 0.93], [x + 39, y - h * 0.76]]
  c.add(line(pts), undefined, darker(green, 0.25), 2)
  c.add(line(pts), undefined, lighter(green, 0.15), 1)
  const bracts = pts.slice(1, 3).map((a) => oval(a[0] + 2.4, a[1] + 4, 3, 1.4, -35) + oval(a[0] - 2.2, a[1] - 3, 3, 1.4, 215))
  c.add(bracts.join(''), lighter(green, 0.12), darker(green, 0.2), 0.4)
  let calyx = ''
  let shine = ''
  let stars = ''
  const places = [[2, 0.5], [3, 0], [3, 0.55], [4, 0.05], [4, 0.6], [5, 0]]
  places.forEach(([i, t], j) => {
    const a = along(pts[i], pts[Math.min(5, i + 1)], t)
    if (s.pods && (!s.bloom || j < 3)) {
      const cy = a[1] + 5
      stars += `M${pt(a)}V${n1(cy)}`
      const ray = (g: number, z: number) => `${n1(a[0] + Math.cos(g) * z)} ${n1(cy + Math.sin(g) * z)}`
      for (let q = 0; q < 5; q++) {
        const g = (q * 72 - 90) * RAD
        stars += `M${n1(a[0])} ${n1(cy)}L${ray(g - 0.4, 2.6)}L${ray(g, 5)}L${ray(g + 0.4, 2.6)}Z`
      }
      return
    }
    const z = j === 5 ? 0.8 : j === 4 ? 0.95 : 1.15
    const q = ((j - 2.5) * -5 + (r() - 0.5) * 8) * RAD
    const at = (dx: number, dy: number) => pt([a[0] + (dx * Math.cos(q) - dy * Math.sin(q)) * z, a[1] + (dx * Math.sin(q) + dy * Math.cos(q)) * z])
    const bell = `M${at(-1.6, 2.2)}C${at(-4.6, 4)} ${at(-3.8, 8)} ${at(-3.9, 10.6)}L${at(-1.9, 9.4)}L${at(0, 11.2)}L${at(1.9, 9.4)}L${at(3.9, 10.6)}C${at(3.8, 8)} ${at(4.6, 4)} ${at(1.6, 2.2)}Z`
    c.add(bell, c.linear('flower', Math.PI / 2, () => [[0, darker(look.flower, 0.08)], [0.5, lighter(look.flower, 0.12)], [1, mix(look.flower, '#ffe9a8', 0.62)]]), darker(look.flower, 0.28), 0.5)
    shine += `M${at(-1.6, 4.4)}L${at(-1.7, 8)}`
    calyx += `M${pt(a)}L${at(0, 2)}M${at(-2.6, 3.8)}L${at(0, 1.2)}L${at(2.6, 3.8)}`
  })
  c.add(shine, undefined, '#ffffff', 1, 0.45)
  c.add(calyx, undefined, green, 1.1)
  c.add(stars, '#b98d5c', '#7a5633', 0.5)
}

/** Надгризені місця */
function bites(p: Plant, at: { p: P2 }[]) {
  let d = ''
  for (const { p: [x, y] } of at) d += oval(x - 1.6, y, 1.9) + oval(x + 1, y - 1.2, 2.1) + oval(x + 1.4, y + 1.4, 1.5)
  p.c.add(d, mix(p.body, '#4a3722', 0.75), mix(p.body, '#f2e2b4', 0.6), 0.5)
}

function drawPest(p: Plant) {
  const { c, r } = p
  const pest = p.s.pest
  // Видимі місця: кінці листків, розкидані по всій рослині
  const spots = p.spots.filter((q) => q.p[1] < 104).sort((a, b) => a.p[0] - b.p[0])
  if (!pest || !spots.length) return
  const some = (n: number) => Array.from({ length: n }, (_, i) => spots[Math.floor(((i + 0.5) / n) * spots.length)])
  if (pest === 'mealybug' || pest === 'rootMealybug') {
    // Біла «вата» на листі або на ґрунті біля коріння
    const root = pest === 'rootMealybug'
    const at: P2[] = root ? [[36, 97], [43, 101], [52, 103], [67, 103.5], [76, 101], [84, 97]] : some(7).map((q) => q.p)
    let wool = ''
    let under = ''
    let fringe = ''
    let body = ''
    let lines = ''
    for (const [x, y] of at) {
      const turn = root ? r() * 60 - 30 : r() * 120 - 60
      // Грудочка вати поруч і сам червець — овальний, з торочками
      for (let i = 0; i < 4; i++) {
        const [a, b] = [x + 2.6 + r() * 3 - 1.5, y + 1 + r() * 2.4 - 1.2]
        under += oval(a, b + 0.4, 1.9, 1.6)
        wool += oval(a, b, 1.5, 1.2)
      }
      under += oval(x, y + 0.3, 3.3, 2.3, turn)
      body += oval(x, y, 2.5, 1.5, turn)
      const c0 = Math.cos(turn * RAD)
      const s0 = Math.sin(turn * RAD)
      const at0 = (u: number, v: number) => `${n1(x + u * c0 - v * s0)} ${n1(y + u * s0 + v * c0)}`
      for (let i = 0; i < 10; i++) fringe += `M${at0(Math.cos(i * 0.628) * 2, Math.sin(i * 0.628) * 1.2)}L${at0(Math.cos(i * 0.628) * 3.4, Math.sin(i * 0.628) * 2.4)}`
      for (const u of [-1.1, 0, 1.1]) lines += `M${at0(u, -1)}L${at0(u, 1)}`
    }
    c.add(under, '#59627a', undefined, undefined, 0.4)
    c.add(wool, '#ffffff')
    c.add(fringe, undefined, '#ffffff', 0.6)
    c.add(body, root ? '#e6eefa' : '#f6f1f5')
    c.add(lines, undefined, root ? '#8ea3c2' : '#b3a3b5', 0.45)
  } else if (pest === 'aphid') {
    let body = ''
    let legs = ''
    for (const q of some(5))
      for (const [dx, dy, a] of [[0, 0, 30], [3.6, 1.6, 70], [-2.4, 3, -20]]) {
        const [x, y] = [q.p[0] + dx, q.p[1] + dy]
        body += oval(x, y, 1.75, 1.15, a) + oval(x + Math.cos(a * RAD) * 1.8, y + Math.sin(a * RAD) * 1.8, 0.75)
        legs += `M${n1(x - 1.3)} ${n1(y - 1.7)}l2.6 3.4M${n1(x + 1.3)} ${n1(y - 1.7)}l-2.6 3.4`
      }
    c.add(legs, undefined, '#2f4420', 0.4)
    c.add(body, light(p.body) > 0.45 ? '#4f7a2c' : '#b6d65a', '#2f4420', 0.35)
  } else if (pest === 'spiderMite') {
    const q = some(6)
    let web = ''
    q.forEach((a, i) => {
      for (const b of q.slice(i + 1, i + 3)) {
        const m = along(a.p, b.p, 0.5)
        web += `M${pt(a.p)}Q${n1(m[0])} ${n1(m[1] + 5)} ${pt(b.p)}M${pt(a.p)}Q${n1(m[0] - 3)} ${n1(m[1] - 5)} ${pt(b.p)}`
      }
    })
    c.add(web, undefined, '#8d949c', 0.9, 0.35)
    c.add(web, undefined, '#ffffff', 0.5, 0.95)
    let dots = ''
    let pale = ''
    for (const a of some(9)) {
      dots += oval(a.p[0] + r() * 4 - 2, a.p[1] + r() * 4 - 2, 0.95) + oval(a.p[0] + r() * 6 - 3, a.p[1] + r() * 5 - 2, 0.75)
      for (let i = 0; i < 4; i++) pale += oval(a.p[0] + r() * 7 - 3.5, a.p[1] + r() * 6 - 3, 0.45)
    }
    c.add(pale, '#f3e6a6')
    c.add(dots, '#c8321f', '#6d160e', 0.25)
  } else if (pest === 'scale') {
    let shell = ''
    let hi = ''
    for (const q of some(9)) {
      const a = Math.round(q.a / RAD)
      shell += oval(q.p[0], q.p[1], 2.3, 1.7, a)
      hi += oval(q.p[0] - 0.5, q.p[1] - 0.6, 0.9, 0.55, a)
    }
    c.add(shell, '#8a5630', '#4a2b16', 0.5)
    c.add(hi, '#d7a56d')
  } else if (pest === 'thrips') {
    let scar = ''
    let bugs = ''
    for (const { p: [x, y] } of some(8)) {
      scar += `M${n1(x - 3)} ${n1(y - 1)}q2 -2.4 4 -.4t3 .6q-1 2.4 -3.4 1.6t-3.6 -1.8Z`
      bugs += oval(x + 1.6, y + 2.2, 2, 0.6, -35)
    }
    c.add(scar, '#dcd9cf', '#a69f8c', 0.35, 0.95)
    c.add(bugs, '#2b2320', '#f0d58a', 0.25)
  } else if (pest === 'fungusGnat' || pest === 'whitefly') {
    const white = pest === 'whitefly'
    const at: P2[] = white ? [...some(4).map((q) => q.p), [18, 46], [103, 38], [88, 24], [34, 28], [109, 62]] : [[24, 88], [40, 99], [98, 85], [80, 100], [107, 68], [14, 70], [62, 102]]
    let wings = ''
    let body = ''
    for (const [x, y] of at) {
      wings += white ? `M${n1(x)} ${n1(y - 1.8)}l-3.4 5.2q2.1 1 3.4 -1.8q1.3 2.8 3.4 1.8Z` : oval(x - 1.9, y - 1.3, 2.1, 0.95, 35) + oval(x + 1.9, y - 1.3, 2.1, 0.95, -35)
      body += white ? oval(x, y - 1.1, 0.85, 1.3) : `${oval(x, y + 0.5, 0.8, 1.7)}M${n1(x - 1.6)} ${n1(y + 3)}L${n1(x)} ${n1(y + 0.6)}L${n1(x + 1.6)} ${n1(y + 3)}L${n1(x)} ${n1(y + 1.4)}Z`
    }
    c.add(wings, white ? '#ffffff' : '#dfe6ea', white ? '#717e86' : '#66717a', 0.5, 0.95)
    c.add(body, white ? '#ecc94f' : '#26211f')
  } else if (pest === 'slug') {
    c.add('M22 137q4 -9 5 -18t6 -13', undefined, '#c3dcd9', 2.2, 0.6)
    c.add('M25 106q-1 -4 4 -5.4q6 -2 13 -1.6q5 .2 6.6 -3.4q1.6 -2.2 3.6 -.8q2.2 1.8 .6 5q-2.4 5.4 -9.6 6.2z', '#a5805c', '#5f432c', 0.6)
    c.add('M50 95l-.6 -4.4M52 95.4l2 -4', undefined, '#5f432c', 0.8)
    c.add(oval(49.4, 90.4, 0.8) + oval(54.1, 91.1, 0.8), '#3a2a1d')
    c.add('M29 102.4q6 -2 12 -1.4', undefined, '#d9ba94', 1.2, 0.8)
    bites(p, some(3))
  } else {
    bites(p, some(5))
    const [x, y] = some(3)[1].p
    const X = n1(x)
    const Y = n1(y)
    c.add(`M${X} ${Y}m-4 -3l3 3l-3.6 2.6M${X} ${Y}m1 -4l.6 4l.4 4M${X} ${Y}m5 -3l-2 3l2 3M${X} ${Y}m-5.4 0q-2.4 0 -3.4 1.8`, undefined, '#1c1716', 0.8)
    c.add(oval(x + 1.2, y, 4, 2.7) + oval(x - 3, y, 1.8, 1.6), '#3b312d', '#14100f', 0.5)
    c.add(`M${X} ${Y}m-2 0h7M${X} ${Y}m0 -1.4h3.4M${X} ${Y}m0 1.4h3.4`, undefined, '#8a7a68', 0.4)
  }
}

function drawPot(c: Canvas, pot: PotKind, wet: number) {
  c.add(oval(60, 136.6, 27, 2.6), '#2b2018', undefined, undefined, 0.16)
  const rim = (rx: number, ry: number, face: string, edge: string) => c.add(oval(60, 95, rx, ry), face, edge, 0.6)
  if (pot === 'terracotta') {
    const clay = c.linear('clay', 0, () => [[0, '#d98f68'], [0.3, '#e0a07a'], [0.7, '#c67a53'], [1, '#a35d3d']])
    c.add('M34 101L39.6 133.4Q40 137 45 137.4Q60 139 75 137.4Q80 137 80.4 133.4L86 101Z', clay)
    c.add('M34.6 104.5Q60 113.5 85.4 104.5L84.9 107.6Q60 116.5 35.1 107.6Z', '#7d4227', undefined, undefined, 0.35)
    c.add('M29.5 95V102.6Q30 104.6 34 105.8Q60 112.6 86 105.8Q90 104.6 90.5 102.6V95Z', clay, '#a5613f', 0.4)
    c.add('M33 101V103M44.5 114L47.5 130', undefined, '#ffe3cd', 2, 0.35)
    rim(30.5, 9.2, '#d08760', '#eab08d')
  } else if (pot === 'ceramic') {
    const glaze = c.linear('glaze', 0, () => [[0, '#a9c3b9'], [0.28, '#cfe0d6'], [0.7, '#93b3a8'], [1, '#6c8f86']])
    c.add('M30 95C28 112 32 130 40 135.4Q44 138 60 138T80 135.4C88 130 92 112 90 95Z', glaze, '#6c8f86', 0.4)
    c.add('M31 118C33 128 36 133 40 135.4Q44 138 60 138T80 135.4C84 133 87 128 89 118Q74 125.5 60 122.5T31 118Z', '#f4ead8', undefined, undefined, 0.92)
    c.add([[45, 131], [54, 128], [63, 133], [71, 129], [79, 126], [38, 125]].map(([x, y]) => oval(x, y, 0.65)).join(''), '#b58f6b')
    c.add('M35 103C34.4 108 35 113 36.4 116', undefined, '#ffffff', 2.4, 0.5)
    rim(30, 9, '#b9d0c6', '#e6f0ea')
  } else {
    // Білий гранчастий горщик, як у теплиці
    c.add('M29.5 95L38 135Q38.4 137 41 137.2L50 138.2L44.5 103Z', '#dddad6')
    c.add('M44 102L50 138.2H70L76 102Z', '#f7f5f1')
    c.add('M90.5 95L82 135Q81.6 137 79 137.2L70 138.2L75.5 103Z', '#c9c5c2')
    c.add('M29.5 95L30.4 99.4L44.6 106.8H75.4L89.6 99.4L90.5 95Z', '#ffffff', '#cfcac5', 0.5)
    c.add('M44.6 106.8L50 138M75.4 106.8L70 138', undefined, '#bcb6b1', 0.5)
    c.add('M29.5 94.6L34 89.4L46.5 86.2H73.5L86 89.4L90.5 94.6L75.5 103.4H44.5Z', '#fdfcfa', '#cfcac5', 0.6)
  }
  // Ґрунт з камінчиками; залитий — темний і блискучий
  c.add(oval(60, 95, 26.6, 7.2), mix('#75614e', '#33271f', wet))
  const g = random(7)
  for (const [k, tone] of ['#c9c0ae', '#a8a092', '#e2dacb', '#9c7158'].entries()) {
    let d = ''
    for (let i = 0; i < 17; i++) {
      const a = (i * 4 + k) * GOLDEN
      const q = Math.sqrt((i + 0.6) / 17) * 0.95
      const z = 1.2 + g() * 0.9
      d += `M${n1(60 + Math.cos(a) * q * 25 - z)} ${n1(95 + Math.sin(a) * q * 6.3)}l${n1(z * 0.7)} ${n1(-z * 0.75)}l${n1(z)} ${n1(z * 0.2)}l${n1(z * 0.45)} ${n1(z * 0.7)}l${n1(-z * 1.2)} ${n1(z * 0.45)}Z`
    }
    c.add(d, mix(tone, '#54463a', wet * 0.55))
  }
  if (wet > 0.3) c.add(oval(48, 97.6, 7, 1.3, 4) + oval(74, 94.4, 5, 1, -5), '#d9ecf2', undefined, undefined, wet * 0.5)
}

// ---------- Усе разом ----------

/** Розмір рослини за віком: щойно й найбільша */
const SCALE: Record<PlantCondition['stage'], P2> = { leaf: [1, 1], seedling: [0.26, 0.46], cutting: [0.5, 0.64], young: [0.48, 0.76], adult: [0.82, 1.03] }

function paint(look: PlantLook, s: PlantCondition, seed: number, pot: PotKind, uid: string) {
  const c = new Canvas(uid)
  const p = new Plant(c, look, s, random(seed))
  const size = clamp(s.size)
  const [a, b] = SCALE[s.stage]
  const k = lerp(a, b, size) * (s.dead ? 0.86 : 1)
  if (pot !== 'none') {
    drawPot(c, pot, Math.max(s.soggy, s.rot * 0.8))
    c.add(oval(CX, SOIL, 22 * Math.min(1, k + 0.1), 5.4 * Math.min(1, k + 0.2)), '#2a1d14', undefined, undefined, 0.3)
  }
  if (s.rot > 0.05) c.add(oval(CX + 1, SOIL + 1, 10 + s.rot * 12, 3 + s.rot * 2.6), '#1d1411', undefined, undefined, 0.75)

  if ((s.stage === 'adult' || s.stage === 'young') && !s.dead && (s.bloom || s.pods)) {
    const low = look.growth === 'mat' || look.growth === 'trailing'
    drawStalk(p, CX + 4 * k, SOIL - (low ? 8 : look.growth === 'rosette' ? 14 : 34) * k, low ? 34 : 9)
  }
  if (s.stage === 'leaf') drawLeafCutting(p, size)
  else if (s.stage === 'seedling') drawRosette(p, k, { n: 6 + Math.round(size * 4) })
  else if (s.stage === 'cutting' && look.growth !== 'rosette' && !look.crest) drawBranch(p, k)
  else if (s.stage === 'cutting') drawRosette(p, k, { n: 11 + look.density, lift: 13 })
  else if (look.crest) drawCrest(p, k)
  else if (look.growth === 'bush') drawBush(p, k)
  else if (look.growth === 'column') drawColumn(p, k)
  else if (look.growth === 'mat') drawMat(p, k)
  else if (look.growth === 'trailing') drawTrailing(p, k)
  else drawRosette(p, k, { pups: look.clumping && s.stage === 'adult' })

  if (s.soggy > 0.3 || s.dead) {
    // Опале листя
    const fallen = new Plant(c, look, { ...s, soggy: s.dead ? 0 : 1, rot: 0 }, random(seed + 5))
    for (const [x, y, e] of [[35, 99, 170], [85, 100, 12]]) fallen.leaf({ x, y, th: 0, e0: e * RAD, e1: (e + (e > 90 ? -18 : 18)) * RAD, len: look.leaf === 'bead' ? 7 : 11, wide: 0.9, cam: 0, flat: true, age: 1, detail: 1 })
    fallen.flush()
  }
  drawPest(p)
  return c
}

export interface PlantArtProps {
  look: PlantLook
  condition?: Partial<PlantCondition>
  /** Стале число — щоб однакові рослини трохи різнились */
  seed?: number
  pot?: PotKind
  className?: string
  title?: string
}

export const PlantArt = memo(function PlantArt({ look, condition, seed, pot = 'plastic', className, title }: PlantArtProps) {
  const uid = `pa${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  // Новий об'єкт з тими самими значеннями не перемальовує рослину
  const key = JSON.stringify([look, condition ?? {}])
  const art = useMemo(() => {
    const [l, s] = JSON.parse(key) as [PlantLook, Partial<PlantCondition>]
    return paint(l, { ...HEALTHY, ...s }, seed ?? hash(JSON.stringify(l)), pot, uid)
  }, [key, seed, pot, uid])
  return (
    <svg viewBox="0 0 120 140" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {title && <title>{title}</title>}
      <defs>
        {[...art.grads.values()].map((g) => {
          const stops = g.stops?.map(([at, color]) => <stop key={at} offset={at} stopColor={color} />)
          if (g.radial)
            return (
              <radialGradient key={g.id} id={g.id} cx="0.38" cy="0.34" r="0.72">
                {stops}
              </radialGradient>
            )
          return (
            <linearGradient key={g.id} id={g.id} href={g.href && `#${g.href}`} x1={g.v?.[0]} y1={g.v?.[1]} x2={g.v?.[2]} y2={g.v?.[3]}>
              {stops}
            </linearGradient>
          )
        })}
      </defs>
      <g transform={pot === 'none' ? `translate(0 ${look.growth === 'trailing' && !look.crest ? 3 : 34})` : undefined}>
        {art.marks.map((m, i) => (
          <path key={i} d={m.d} fill={m.fill} stroke={m.stroke} strokeWidth={m.w} opacity={m.o} />
        ))}
      </g>
    </svg>
  )
})
