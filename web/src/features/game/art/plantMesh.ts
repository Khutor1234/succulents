import { clamp, type Ctx, lerp, random, rgb } from './ink'

/*
 * Об'ємне листя: сітки листків лягають у буфер глибини, а тоді кожна точка розфарбовується як в ілюстрації —
 * світло згори ліворуч, тінь від верхніх листків, окантовка, строкатість, наліт і тонка лінія в тон листка.
 */

type V3 = readonly [number, number, number]

/** Кольори вздовж листка (від основи до кінчика) у тіні, посередині й на світлі */
export interface Tones {
  dark: Float32Array
  mid: Float32Array
  light: Float32Array
}
export interface Skin {
  tones: Tones
  /** Світла частина строкатого листка */
  pale?: Tones
  variegation: 'none' | 'margin' | 'center' | 'streaks'
  ink: V3
  edge: V3
  /** Ширина окантовки — частка довжини листка; 0 — немає */
  edgeWidth: number
  edgeStrength: number
  tipColor: V3
  /** Довжина кольорового кінчика — частка листка */
  tip: number
  /** Рум'янець від країв */
  blush: V3
  flush: number
  gloss: number
  /** Просвічування тонкого краю */
  glow: number
  farina: number
  wax: V3
  /** Наскільки видно світлу смужку краю */
  rim: number
  /** Прозоре віконце з жилками */
  window?: boolean
  /** Зморшки від посухи */
  dry: number
  /** Намистинка чи крапля: без країв і кінчика */
  ball?: boolean
  slit?: boolean
  /** Розтруб трубчастого листка */
  mouth?: V3
  /** Колір збирається на кінчику (як в agavoides 'Ebony'), а не йде всім краєм */
  tipHeavy?: boolean
}
/** Один листок у шарі */
export interface Part {
  skin: Skin
  len: number
  half: number
  thick: number
  /** Ширина й товщина вздовж листка, частки */
  wide: Float32Array
  seed: number
  /** Скільки строкатості дісталось саме цьому листку, -1..1 */
  bias: number
  /** Опік: де й який завбільшки */
  burn?: V3
  /** Зсув глибини, що не враховується в тінях */
  shift: number
  line: number
  /** Відстань світлої смужки від краю */
  rim: number
  /** Лежить окремо — основа не в тіні */
  flat?: boolean
  /** Точки для шкідників */
  spot?: readonly [number, number, number, number, number]
  /** Свій відтінок листка: множники каналів — щоб листя не було однаковим */
  tint?: V3
  /** Ледь помітні плями на старому листку, 0..1 */
  blotch?: number
}

export const STEPS = 64
/** Найбільша сітка: 60 кілець × 21 точка */
const MAX = 64 * 24
const VX = new Float32Array(MAX)
const VY = new Float32Array(MAX)
const VZ = new Float32Array(MAX)
const VU = new Float32Array(MAX)
const VP = new Float32Array(MAX)
const VL = new Float32Array(MAX)
const VH = new Float32Array(MAX)
/** Наскільки точка дивиться на глядача: 1 — прямо, 0 — боком */
const VV = new Float32Array(MAX)
/** Наскільки точка дивиться в небо — холодний відсвіт згори */
const VS = new Float32Array(MAX)
export const mesh = { VX, VY, VZ, VU, VP }

const unit = (x: number, y: number, z: number): V3 => {
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l]
}
const L = unit(-0.5, -0.66, 0.6)
const H = unit(L[0], L[1], L[2] + 1)
/** Відбите світло знизу праворуч */
const B = unit(0.5, 0.84, 0.15)
/** Небо: угору від рослини, як його бачить камера */
const S = unit(0, -0.6, 0.8)

/** Плавний шум для прожилків і плям */
const NOISE = (() => {
  const r = random(7)
  return Float32Array.from({ length: 257 }, r)
})()
NOISE[256] = NOISE[0]
function noise(x: number) {
  const f = Math.floor(x)
  const t = x - f
  const i = f & 255
  return NOISE[i] + (NOISE[i + 1] - NOISE[i]) * t * t * (3 - 2 * t)
}
const COS = Float32Array.from({ length: 513 }, (_, i) => Math.cos((i / 256) * Math.PI))
const SIN = Float32Array.from({ length: 513 }, (_, i) => Math.abs(Math.sin((i / 256) * Math.PI)))
const GLOSS = Float32Array.from({ length: 257 }, (_, i) => (i / 256) ** 34)
const SHEEN = Float32Array.from({ length: 257 }, (_, i) => (i / 256) ** 7)

/** Буфери — одні на всі рослини, ростуть за потреби */
let room = 0
let Z = new Float32Array(0)
let ID = new Uint16Array(0)
let U = new Float32Array(0)
let P = new Float32Array(0)
let LA = new Float32Array(0)
let NH = new Float32Array(0)
let NV = new Float32Array(0)
let NS = new Float32Array(0)
let INKED = new Uint8Array(0)
let stamp: HTMLCanvasElement | null = null

const HAIR = 65535
/** Світло й тіні: контраст листка, сила й довжина тіні від верхніх листків, крок розмитої висоти */
const TUNE = { kOff: 0.02, kDiv: 0.95, ao: 0.85, off: 4, aoDiv: 0.4, aoLen: 0.03, cell: 2 }

export class Sculpt {
  private w: number
  private h: number
  /** Точок буфера в точці екрана й в одиниці малюнка */
  private ss: number
  private k: number
  private px: number
  /** Зсув униз, коли рослина без горщика */
  dy = 0
  parts: Part[] = []
  hair: number[] = []
  private x0 = 1e9
  private y0 = 1e9
  private x1 = -1
  private y1 = -1

  constructor(w: number, h: number, px: number) {
    this.ss = px < 1.15 ? 3 : 2
    this.px = px
    this.k = px * this.ss
    this.w = w * this.ss
    this.h = h * this.ss
    const size = this.w * this.h
    if (size > room) {
      room = size
      Z = new Float32Array(size)
      ID = new Uint16Array(size)
      U = new Float32Array(size)
      P = new Float32Array(size)
      LA = new Float32Array(size)
      NH = new Float32Array(size)
      NV = new Float32Array(size)
      NS = new Float32Array(size)
      INKED = new Uint8Array(size)
    }
  }
  get empty() {
    return !this.parts.length
  }
  add(part: Part) {
    this.parts.push(part)
    return this.parts.length
  }

  /** Сітка rows × (around + 1), точки вже в mesh; side — з якого боку лицьова сторона */
  /** both — малювати й виворіт (хвилястий край загинається до глядача) */
  surface(id: number, rows: number, around: number, side: number, both = false) {
    const { k } = this
    const n = around + 1
    const total = rows * n
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const c = j * n + i
        const a = j ? c - n : c
        const b = j < rows - 1 ? c + n : c
        const l = i ? c - 1 : c + around - 1
        const r = i < around ? c + 1 : c - around + 1
        const ax = VX[b] - VX[a]
        const ay = VY[b] - VY[a]
        const az = VZ[b] - VZ[a]
        let bx = VX[r] - VX[l]
        let by = VY[r] - VY[l]
        let bz = VZ[r] - VZ[l]
        if (bx * bx + by * by + bz * bz < 1e-6) {
          // На самому кінці кільце стягнуте в точку — беремо сусіднє
          const q = j ? -n : n
          bx = VX[r + q] - VX[l + q]
          by = VY[r + q] - VY[l + q]
          bz = VZ[r + q] - VZ[l + q]
        }
        const nx = (ay * bz - az * by) * side
        const ny = (az * bx - ax * bz) * side
        const nz = (ax * by - ay * bx) * side
        const q = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
        const bounce = (nx * B[0] + ny * B[1] + nz * B[2]) * q
        VL[c] = (nx * L[0] + ny * L[1] + nz * L[2]) * q + (bounce > 0 ? bounce * 0.3 : 0)
        VH[c] = Math.max(0, (nx * H[0] + ny * H[1] + nz * H[2]) * q)
        VV[c] = Math.abs(nz * q)
        VS[c] = Math.max(0, (nx * S[0] + ny * S[1] + nz * S[2]) * q)
      }
    for (let i = 0; i < total; i++) {
      VX[i] *= k
      VY[i] = (VY[i] + this.dy) * k
      const x = VX[i]
      const y = VY[i]
      if (x < this.x0) this.x0 = x
      if (x > this.x1) this.x1 = x
      if (y < this.y0) this.y0 = y
      if (y > this.y1) this.y1 = y
    }
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < around; i++) {
        const c = j * n + i
        this.tri(id, c, c + n, c + 1, side, both)
        this.tri(id, c + n, c + n + 1, c + 1, side, both)
      }
  }

  private tri(id: number, a: number, b: number, c: number, side: number, both: boolean) {
    const ax = VX[a]
    const ay = VY[a]
    const bx = VX[b] - ax
    const by = VY[b] - ay
    const cx = VX[c] - ax
    const cy = VY[c] - ay
    const area = bx * cy - cx * by
    const back = area * side <= 1e-5
    if (back && (!both || Math.abs(area) < 1e-5)) return
    // Виворіт освітлений навпаки й без блиску
    const turn = back ? -0.7 : 1
    const lo = Math.min(0, by, cy) + ay
    const hi = Math.max(0, by, cy) + ay
    const yy0 = Math.max(0, Math.ceil(lo - 0.5))
    const yy1 = Math.min(this.h, Math.ceil(hi - 0.5))
    if (yy0 >= yy1) return
    const q = 1 / area
    const dx = (v0: number, v1: number, v2: number) => ((v1 - v0) * cy - (v2 - v0) * by) * q
    const dy = (v0: number, v1: number, v2: number) => ((v2 - v0) * bx - (v1 - v0) * cx) * q
    const z0 = VZ[a]
    const zx = dx(z0, VZ[b], VZ[c])
    const zy = dy(z0, VZ[b], VZ[c])
    const u0 = VU[a]
    const ux = dx(u0, VU[b], VU[c])
    const uy = dy(u0, VU[b], VU[c])
    const p0 = VP[a]
    const px = dx(p0, VP[b], VP[c])
    const py = dy(p0, VP[b], VP[c])
    const l0 = VL[a]
    const lx = dx(l0, VL[b], VL[c])
    const ly = dy(l0, VL[b], VL[c])
    const h0 = VH[a]
    const hx = dx(h0, VH[b], VH[c])
    const hy = dy(h0, VH[b], VH[c])
    const v0 = VV[a]
    const vx = dx(v0, VV[b], VV[c])
    const vy = dy(v0, VV[b], VV[c])
    const s0 = VS[a]
    const sx = dx(s0, VS[b], VS[c])
    const sy = dy(s0, VS[b], VS[c])
    for (let y = yy0; y < yy1; y++) {
      const ty = y + 0.5 - ay
      // Межі рядка — перетин із трьома сторонами
      let s = 1e9
      let e = -1e9
      for (let i = 0; i < 3; i++) {
        const ex0 = i === 0 ? 0 : i === 1 ? bx : cx
        const ey0 = i === 0 ? 0 : i === 1 ? by : cy
        const ex1 = i === 0 ? bx : i === 1 ? cx : 0
        const ey1 = i === 0 ? by : i === 1 ? cy : 0
        if (ey0 > ty === ey1 > ty) continue
        const x = ex0 + ((ex1 - ex0) * (ty - ey0)) / (ey1 - ey0)
        if (x < s) s = x
        if (x > e) e = x
      }
      const xs = Math.max(0, Math.ceil(ax + s - 0.5))
      const xe = Math.min(this.w, Math.ceil(ax + e - 0.5))
      let tx = xs + 0.5 - ax
      for (let i = y * this.w + xs; i < y * this.w + xe; i++, tx++) {
        const z = z0 + zx * tx + zy * ty
        if (ID[i] && z <= Z[i]) continue
        Z[i] = z
        ID[i] = id
        U[i] = u0 + ux * tx + uy * ty
        P[i] = p0 + px * tx + py * ty
        LA[i] = (l0 + lx * tx + ly * ty) * turn
        NH[i] = back ? 0 : h0 + hx * tx + hy * ty
        NV[i] = v0 + vx * tx + vy * ty
        NS[i] = back ? 0 : s0 + sx * tx + sy * ty
      }
    }
  }

  /** Кулька: намистинка чи крапля на листку */
  ball(id: number, cx: number, cy: number, cz: number, rx: number, ry = rx) {
    const { k } = this
    const X = cx * k
    const Y = (cy + this.dy) * k
    const a = rx * k
    const b = ry * k
    this.x0 = Math.min(this.x0, X - a)
    this.x1 = Math.max(this.x1, X + a)
    this.y0 = Math.min(this.y0, Y - b)
    this.y1 = Math.max(this.y1, Y + b)
    for (let y = Math.max(0, Math.ceil(Y - b)); y < Math.min(this.h, Y + b); y++) {
      const ny = (y + 0.5 - Y) / b
      for (let x = Math.max(0, Math.ceil(X - a)); x < Math.min(this.w, X + a); x++) {
        const nx = (x + 0.5 - X) / a
        const q = 1 - nx * nx - ny * ny
        if (q <= 0) continue
        const nz = Math.sqrt(q)
        const z = cz + nz * rx
        const i = y * this.w + x
        if (ID[i] && z <= Z[i]) continue
        const bounce = nx * B[0] + ny * B[1] + nz * B[2]
        Z[i] = z
        ID[i] = id
        U[i] = 0.5 + ny * 0.49
        P[i] = nx
        LA[i] = nx * L[0] + ny * L[1] + nz * L[2] + (bounce > 0 ? bounce * 0.3 : 0)
        NH[i] = Math.max(0, nx * H[0] + ny * H[1] + nz * H[2])
        NV[i] = nz
        NS[i] = Math.max(0, nx * S[0] + ny * S[1] + nz * S[2])
      }
    }
  }

  /** Волоски: тонкі риски з перевіркою, чи їх не закриває інший листок */
  private hairs(x0: number, y0: number, x1: number, y1: number) {
    const { k, w, hair } = this
    for (let i = 0; i < hair.length; i += 6) {
      const dx = hair[i + 3] * k
      const dy = hair[i + 4] * k
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1
      for (let j = 0; j <= n; j++) {
        const t = j / n
        const x = Math.floor(hair[i] * k + dx * t)
        const y = Math.floor((hair[i + 1] + this.dy) * k + dy * t)
        if (x < x0 || y < y0 || x >= x1 || y >= y1) continue
        const p = y * w + x
        const z = hair[i + 2] + hair[i + 5] * t + 0.35
        if (ID[p] && ID[p] !== HAIR && z < Z[p]) continue
        if (!ID[p]) {
          LA[p] = 0.5
          Z[p] = z
        }
        ID[p] = HAIR
        U[p] = t
      }
    }
  }

  /** Тонкі лінії там, де один листок закриває інший, і довкола всього шару */
  private lines(x0: number, y0: number, x1: number, y1: number) {
    const { w, parts } = this
    const hard = clamp(0.5 * this.px, 0.62, 2.4) * this.ss
    const reach = Math.ceil(hard * 2.4)
    const disc: [number, number, number][] = []
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) disc.push([x, y, Math.hypot(x, y)])
    // Від середини назовні — щоб зупинятись, щойно точки стали далі за радіус
    disc.sort((a, b) => a[2] - b[2])
    const mark = (f: number, b: number) => {
      const own = ID[f]
      if (own === HAIR) return
      const same = ID[b] === own
      const gap = ID[b] ? Z[f] - Z[b] : 9
      if (gap < (same ? 2.2 : 0.08)) return
      // Обрис рослини — ледь помітний; там, де листок лежить на іншому, — м'яка тінь, а не лінія
      const outside = !ID[b]
      const r = outside ? hard * 0.7 : hard * parts[own - 1].line * (same ? 1 : 2.3)
      const power = outside ? 110 : same ? 55 : 170 * clamp(0.3 + gap * 0.9)
      const bx = b % w
      const by = (b - bx) / w
      // Широкі м'які плями сусідніх точок майже однакові — досить кожної другої
      if (!outside && !same && (bx + by) & 1) return
      for (const [dx, dy, d] of disc) {
        if (d > r + 0.5) break
        const f = 1 - d / (r + 0.5)
        const a = outside ? Math.min(1, r - d + 0.5) * power : f * f * power
        if (a <= 0) continue
        const x = bx + dx
        const y = by + dy
        if (x < x0 || y < y0 || x >= x1 || y >= y1) continue
        const t = y * w + x
        if ((ID[t] === own && !same) || (ID[t] && Z[t] > Z[f] - (same ? 0.8 : 0))) continue
        if (INKED[t] < a) INKED[t] = a > power ? power : a
        if (!ID[t]) U[t] = own
      }
    }
    for (let y = y0; y < y1 - 1; y++)
      for (let x = x0, i = y * w + x0; x < x1 - 1; x++, i++) {
        for (let q = 0; q < 2; q++) {
          const j = q ? i + w : i + 1
          if (ID[i] === ID[j] && (ID[i] === 0 || Math.abs(Z[i] - Z[j]) < 1.3)) continue
          if (!ID[j] || (ID[i] && Z[i] > Z[j])) mark(i, j)
          else mark(j, i)
        }
      }
  }

  /** Розмита висота листя — з неї м'яка тінь від верхніх листків */
  private heights(x0: number, y0: number, x1: number, y1: number) {
    const { w, parts } = this
    const cell = Math.max(2, Math.round(this.k * TUNE.cell))
    const cw = Math.ceil((x1 - x0) / cell) + 1
    const ch = Math.ceil((y1 - y0) / cell) + 1
    const a = new Float32Array(cw * ch).fill(-1e6)
    let low = 1e9
    for (let j = 0; j < ch; j++)
      for (let i = 0; i < cw; i++) {
        let s = 0
        let n = 0
        for (let q = 0; q < 4; q++) {
          const x = x0 + Math.floor((i + 0.25 + (q & 1) * 0.5) * cell)
          const y = y0 + Math.floor((j + 0.25 + (q >> 1) * 0.5) * cell)
          if (x >= x1 || y >= y1) continue
          const p = y * w + x
          const id = ID[p]
          if (!id || id === HAIR) continue
          s += Z[p] - parts[id - 1].shift
          n++
        }
        if (n) {
          a[j * cw + i] = s / n
          low = Math.min(low, s / n)
        }
      }
    for (let i = 0; i < a.length; i++) if (a[i] < -1e5) a[i] = low - 3
    const b = new Float32Array(a.length)
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < ch; j++)
        for (let i = 0; i < cw; i++) {
          const o = j * cw
          b[o + i] = (a[o + Math.max(0, i - 2)] + a[o + Math.max(0, i - 1)] * 2 + a[o + i] * 2 + a[o + Math.min(cw - 1, i + 1)] * 2 + a[o + Math.min(cw - 1, i + 2)]) / 8
        }
      for (let j = 0; j < ch; j++) {
        const j0 = Math.max(0, j - 2) * cw
        const j1 = Math.max(0, j - 1) * cw
        const j2 = Math.min(ch - 1, j + 1) * cw
        const j3 = Math.min(ch - 1, j + 2) * cw
        for (let i = 0; i < cw; i++) a[j * cw + i] = (b[j0 + i] + b[j1 + i] * 2 + b[j * cw + i] * 2 + b[j2 + i] * 2 + b[j3 + i]) / 8
      }
    }
    return { a, cw, ch, cell }
  }

  /** Розфарбувати все накопичене й покласти на полотно; see — чи видно точку листка */
  flush(g: Ctx, see: (spot: NonNullable<Part['spot']>, side: boolean) => void) {
    const { w, ss, parts, px } = this
    if (!parts.length) return
    const pad = (Math.ceil(2.4 * px) + 1) * ss
    const X0 = clamp(Math.floor(this.x0 / ss) * ss - pad, 0, this.w)
    const Y0 = clamp(Math.floor(this.y0 / ss) * ss - pad, 0, this.h)
    const X1 = clamp(Math.ceil(this.x1 / ss) * ss + pad, 0, this.w)
    const Y1 = clamp(Math.ceil(this.y1 / ss) * ss + pad, 0, this.h)
    const ow = (X1 - X0) / ss
    const oh = (Y1 - Y0) / ss
    if (ow > 0 && oh > 0) {
      for (const [n, p] of parts.entries()) {
        if (!p.spot) continue
        const [x, y, sx, sy] = p.spot
        const id = n + 1
        const at = (a: number, b: number) => ID[clamp(Math.floor((b + this.dy) * this.k), 0, this.h - 1) * w + clamp(Math.floor(a * this.k), 0, w - 1)]
        if (at(x, y) === id) see(p.spot, at(sx, sy) === id)
      }
      const high = this.heights(X0, Y0, X1, Y1)
      this.lines(X0, Y0, X1, Y1)
      if (this.hair.length) this.hairs(X0, Y0, X1, Y1)
      const el = (stamp ??= document.createElement('canvas'))
      if (el.width < ow || el.height < oh) {
        el.width = Math.max(el.width, ow)
        el.height = Math.max(el.height, oh)
      }
      const s = el.getContext('2d', { willReadFrequently: true })!
      const img = s.createImageData(ow, oh)
      this.shade(img.data, X0, Y0, ow, oh, high)
      s.putImageData(img, 0, 0)
      g.save()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalAlpha = 1
      // Тінь на те, що намальовано раніше
      g.globalCompositeOperation = 'source-atop'
      g.shadowColor = 'rgba(38,20,62,.5)'
      g.shadowBlur = 4 * px
      g.shadowOffsetX = 0.8 * px
      g.shadowOffsetY = 1.8 * px
      g.drawImage(el, 0, 0, ow, oh, X0 / ss, Y0 / ss, ow, oh)
      g.shadowColor = 'transparent'
      g.globalCompositeOperation = 'source-over'
      g.drawImage(el, 0, 0, ow, oh, X0 / ss, Y0 / ss, ow, oh)
      g.restore()
      for (let y = Y0; y < Y1; y++) {
        ID.fill(0, y * w + X0, y * w + X1)
        INKED.fill(0, y * w + X0, y * w + X1)
      }
    }
    this.parts = []
    this.hair = []
    this.x0 = this.y0 = 1e9
    this.x1 = this.y1 = -1
  }

  private shade(out: Uint8ClampedArray, X0: number, Y0: number, ow: number, oh: number, high: { a: Float32Array; cw: number; ch: number; cell: number }) {
    const { w, ss, parts } = this
    const { a: HM, cw, ch, cell } = high
    // Тінь падає вниз праворуч: дивимось, хто вищий угорі ліворуч
    const off = this.k * TUNE.off
    const C = [0, 0, 0]
    const look = (i: number, x: number, y: number) => {
      const id = ID[i]
      if (id === HAIR) {
        C[0] = 250
        C[1] = 247
        C[2] = 232
        return
      }
      const part = parts[id - 1]
      const { skin } = part
      const u = U[i] < 0 ? 0 : U[i] > 1 ? 1 : U[i]
      const ph = P[i]
      // ---- Тінь від верхніх
      let fx = (x - X0 - off) / cell - 0.5
      let fy = (y - Y0 - off * 1.25) / cell - 0.5
      fx = fx < 0 ? 0 : fx > cw - 1.01 ? cw - 1.01 : fx
      fy = fy < 0 ? 0 : fy > ch - 1.01 ? ch - 1.01 : fy
      const ix = fx | 0
      const iy = fy | 0
      const tx = fx - ix
      const ty = fy - iy
      const o = iy * cw + ix
      const hb = (HM[o] * (1 - tx) + HM[o + 1] * tx) * (1 - ty) + (HM[o + cw] * (1 - tx) + HM[o + cw + 1] * tx) * ty
      let ao = (hb - (Z[i] - part.shift) - 0.1) / (TUNE.aoDiv + part.len * TUNE.aoLen)
      ao = ao < 0 ? 0 : ao > 1 ? 1 : ao
      ao = ao * (2 - ao)
      // ---- Світло
      let k = (LA[i] + TUNE.kOff) / TUNE.kDiv
      k = k < 0 ? 0 : k > 1 ? 1 : k
      k = k * k * (3 - 2 * k)
      const nh = GLOSS[(NH[i] * 256) | 0]
      const nv = 1 - NV[i]
      const fr = nv * nv * nv
      const sheen = SHEEN[(NH[i] * 256) | 0]
      const at = ((u * (STEPS - 1)) | 0) * 3
      let v = 0
      let e = 99
      if (!skin.ball) {
        const c = (ph * 256) | 0
        v = COS[c < 0 ? 0 : c > 512 ? 512 : c]
        const av = v < 0 ? -v : v
        const wu = part.wide[(u * (STEPS - 1)) | 0]
        e = wu * (part.half * (1 - av) + part.thick * SIN[c < 0 ? 0 : c > 512 ? 512 : c] * 0.8)
        const end = (1 - u) * part.len
        if (end < e) e = end
        if (!part.flat) k *= 0.38 + 0.62 * (u > 0.55 ? 1 : u * 1.82)
      }
      k *= 1 - ao * TUNE.ao
      const { tones } = skin
      let r: number
      let gg: number
      let b: number
      const lo = k < 0.5
      const t = lo ? k * 2 : k * 2 - 1
      let A = lo ? tones.dark : tones.mid
      let D = lo ? tones.mid : tones.light
      r = A[at] + (D[at] - A[at]) * t
      gg = A[at + 1] + (D[at + 1] - A[at + 1]) * t
      b = A[at + 2] + (D[at + 2] - A[at + 2]) * t
      const { seed } = part
      if (!skin.ball) {
        // Ледь помітні поздовжні волокна — листок живий, а не пластиковий
        const grain = (noise(v * 7 + seed + u * 0.7) - 0.5) * 9
        r += grain
        gg += grain
        b += grain * 0.8
      }
      // ---- Строкатість
      if (skin.pale) {
        let m: number
        if (skin.ball) m = part.bias > 0.1 ? 1 : 0
        else if (skin.variegation === 'streaks') {
          const n = noise(v * 2.1 + seed * 3 + u * 0.5) * 0.62 + noise(v * 7.5 + seed * 5 + u * 1.1) * 0.38
          m = (n + part.bias * 0.2 + v * part.bias * 0.5 - 0.53) * 9 + 0.5
        } else {
          const av = v < 0 ? -v : v
          const wave = (noise(v * 9 + seed * 7 + u) - 0.5) * 0.34 + (noise(u * 3 + seed) - 0.5) * 0.16
          const u4 = u * u * u * u
          m = (av + u4 * 0.4 - 0.64 - wave) * 6.5 + 0.5
          if (skin.variegation === 'center') m = 1 - m
        }
        m = m < 0 ? 0 : m > 1 ? 1 : m
        A = lo ? skin.pale.dark : skin.pale.mid
        D = lo ? skin.pale.mid : skin.pale.light
        r += (A[at] + (D[at] - A[at]) * t - r) * m
        gg += (A[at + 1] + (D[at + 1] - A[at + 1]) * t - gg) * m
        b += (A[at + 2] + (D[at + 2] - A[at + 2]) * t - b) * m
      }
      const lum = 0.5 + k * 0.62
      /** Наскільки тут голий червоний кінчик — без нальоту */
      let bare = 0
      if (skin.ball) {
        if (skin.slit) {
          const d = Math.abs(ph - 0.42 - U[i] * 0.1)
          if (d < 0.1) {
            const m = (1 - d / 0.1) * 0.4
            r *= 1 - m
            gg *= 1 - m * 0.8
            b *= 1 - m
          }
        }
      } else {
        // ---- Віконце: прозора тканина з темними жилками
        if (skin.window && u > 0.36) {
          let m = (u - 0.36) * 2.6
          m = m > 1 ? 1 : m
          const vein = Math.abs(Math.sin(v * 7.5 + noise(u * 4 + seed) * 0.8))
          const glass = m * (vein > 0.3 ? 0.62 : vein * 2)
          r += (222 * lum - r) * glass
          gg += (240 * lum - gg) * glass
          b += (196 * lum - b) * glass
        }
        // ---- Рум'янець і окантовка
        if (skin.flush) {
          const near = 1 - e / (part.half * 0.75)
          let m = (near > 0 ? near * near : 0) * 0.75 + (u > 0.55 ? (u - 0.55) * 1.3 : 0)
          m = (m > 1 ? 1 : m) * skin.flush
          r += (skin.blush[0] * lum - r) * m
          gg += (skin.blush[1] * lum - gg) * m
          b += (skin.blush[2] * lum - b) * m
        }
        if (skin.edgeWidth) {
          // Кольоровий край м'яко тане всередину й густішає до кінчика
          const W = skin.edgeWidth * part.len * (0.45 + 0.75 * u) * (skin.tipHeavy ? 0.6 : 1)
          const q = e / W
          let along = 0.35 + 0.65 * u * u
          if (skin.tipHeavy) {
            // Лише верхня частина краю, густішає до самого кінчика
            const t = (u - 0.68) / 0.3
            along = t <= 0 ? 0 : t >= 1 ? 1 : t * t
          }
          const m = (q < 0.7 ? 1 : 1 / (1 + (q - 0.7) * (q - 0.7) * 1.3)) * skin.edgeStrength * along
          r += (skin.edge[0] * lum - r) * m
          gg += (skin.edge[1] * lum - gg) * m
          b += (skin.edge[2] * lum - b) * m
        }
        if (skin.tip) {
          const z = skin.tip * (skin.tipHeavy ? 1.3 : 1.6)
          let m = (u - 1 + z) / z
          m = m < 0 ? 0 : m > 1 ? 1 : m * m * (3 - 2 * m)
          // Кінчик-колючка — суцільного кольору
          if (skin.tipHeavy && u > 0.95) m = 1
          // Колючка яскрава й не припорошена
          const l = skin.tipHeavy ? (lum < 0.85 ? 0.85 : lum) : lum
          if (skin.tipHeavy) bare = m
          r += (skin.tipColor[0] * l - r) * m
          gg += (skin.tipColor[1] * l - gg) * m
          b += (skin.tipColor[2] * l - b) * m
        }
        if (skin.mouth && u > 0.93) {
          const m = u > 0.985 ? 0.4 : 0.85
          r += (skin.mouth[0] * lum - r) * m
          gg += (skin.mouth[1] * lum - gg) * m
          b += (skin.mouth[2] * lum - b) * m
        }
        // ---- Зморшки
        if (skin.dry > 0.12) {
          const n = noise(v * 11 + seed + noise(u * 5 + seed) * 1.2)
          const m = (n - 0.5) * 1.5 * skin.dry
          r *= 1 + m * 0.5
          gg *= 1 + m * 0.5
          b *= 1 + m * 0.55
        }
        // ---- Опік
        if (part.burn) {
          const du = (u - part.burn[0]) * (part.len / part.half) * 0.5
          const dv = v - part.burn[1]
          const d = Math.sqrt(du * du + dv * dv) + (noise(u * 9 + seed) + noise(v * 5 + seed) - 1) * 0.16
          const q = part.burn[2]
          if (d < q + 0.14 && ph < 1) {
            const m = d < q ? 1 : 1 - (d - q) / 0.14
            const rim = d > q - 0.1 ? 1 : 0
            r += ((rim ? 138 : 214) * (0.7 + lum * 0.35) - r) * m
            gg += ((rim ? 88 : 162) * (0.7 + lum * 0.35) - gg) * m
            b += ((rim ? 52 : 106) * (0.7 + lum * 0.35) - b) * m
          }
        }
      }
      // ---- Світла воскова смужка вздовж потовщеного краю
      if (!skin.ball) {
        const d = 1 - Math.abs(e - part.rim * 1.9) / part.rim
        if (d > 0 && ph < 1) {
          const m = d * skin.rim * (0.3 + k * 0.7)
          r += (tones.light[at] + 26 - r) * m
          gg += (tones.light[at + 1] + 22 - gg) * m
          b += (tones.light[at + 2] + 18 - b) * m
        }
      }
      // ---- Тонкий край і кінчик просвічують теплим світлом
      if (!skin.ball && skin.glow) {
        let m = 1 - e / (part.half * 0.42)
        m = m > 0 ? m * m * skin.glow * (0.55 + (1 - k) * 0.6) : 0
        if (m > 0) {
          r += (skin.blush[0] * 0.35 + 255 * 0.65 - r) * m
          gg += (skin.blush[1] * 0.35 + 236 * 0.65 - gg) * m
          b += (skin.blush[2] * 0.35 + 190 * 0.65 - b) * m
        }
      }
      // ---- Плями: старе листко буває трохи плямистим — притертості, сліди сонця
      if (part.blotch && !skin.ball) {
        const n = noise(u * 4.3 + seed * 2.1 + noise(v * 2.2 + seed) * 1.5) * noise(v * 3.1 + seed * 0.7 + u * 1.3)
        let m = (n - 0.3) * 4
        m = (m < 0 ? 0 : m > 1 ? 1 : m) * part.blotch * 0.26
        r += (skin.blush[0] * 0.5 + r * 0.32 - r) * m
        gg += (skin.blush[1] * 0.5 + gg * 0.32 - gg) * m
        b += (skin.blush[2] * 0.5 + b * 0.32 - b) * m
      }
      // ---- Наліт: білястий, густіший на світлі, рідший біля основи
      if (skin.farina) {
        const cloud = skin.ball ? 0.5 : noise(u * 2.6 + seed) * 0.5 + noise(v * 1.7 + u + seed * 2) * 0.5
        // Пилок розсіює світло: на ребрах, що дивляться вбік, вуаль густіша
        const m = skin.farina * (0.02 + 0.36 * k + 0.26 * sheen + fr * 0.3) * (0.72 + cloud * 0.56) * (1 - bare * 0.85)
        r += (skin.wax[0] - r) * m
        gg += (skin.wax[1] - gg) * m
        b += (skin.wax[2] - b) * m
      }
      if (skin.gloss) {
        const m = (nh * 0.75 + sheen * 0.09 + fr * 0.16) * skin.gloss * (1 - ao * 0.85)
        r += (255 - r) * m
        gg += (252 - gg) * m
        b += (244 - b) * m
      }
      // Холодний відсвіт неба на верхньому боці; на глянцевих — сильніший і більше на ребрах
      const sky = NS[i]
      if (sky > 0.3) {
        const m = (sky - 0.3) * (sky - 0.3) * (0.16 + skin.gloss * 0.3) * (0.4 + fr * 2) * (1 - ao)
        r += (214 - r) * m
        gg += (230 - gg) * m
        b += (248 - b) * m
      }
      if (part.tint) {
        r *= part.tint[0]
        gg *= part.tint[1]
        b *= part.tint[2]
      }
      const dim = 1 - ao * 0.22
      // Дрібне зерно шкірки — щоб листок не був пластиковим
      const px = ((((x * 73856093) ^ (y * 19349663)) >>> 0) % 255) / 255 - 0.5
      const grain = px * 6 + (noise(u * 23 + seed * 1.3 + v * 3) - 0.5) * 7
      C[0] = r * dim + grain
      C[1] = gg * dim + grain
      C[2] = b * dim * (1 + ao * 0.05) + grain * 0.8
    }
    const n2 = ss * ss
    for (let oy = 0; oy < oh; oy++)
      for (let ox = 0; ox < ow; ox++) {
        const x = X0 + ox * ss
        const y = Y0 + oy * ss
        const i0 = y * w + x
        const first = ID[i0]
        let even = true
        let any = first > 0
        for (let dy = 0; dy < ss; dy++)
          for (let dx = 0; dx < ss; dx++) {
            const i = i0 + dy * w + dx
            if (ID[i] !== first || INKED[i]) even = false
            if (ID[i] || INKED[i]) any = true
          }
        if (!any) continue
        const q = (oy * ow + ox) * 4
        if (even) {
          look(i0, x, y)
          out[q] = C[0]
          out[q + 1] = C[1]
          out[q + 2] = C[2]
          out[q + 3] = 255
          continue
        }
        let r = 0
        let gg = 0
        let b = 0
        let a = 0
        for (let dy = 0; dy < ss; dy++)
          for (let dx = 0; dx < ss; dx++) {
            const i = i0 + dy * w + dx
            const inked = INKED[i] / 255
            const id = ID[i]
            if (!id) {
              if (!inked) continue
              // Просвіт між листками — глибока тінь листка, а не чорна лінія
              const { ink, tones } = parts[U[i] - 1].skin
              const q = STEPS * 1.5 - 1.5
              const o = inked * 0.5
              r += (ink[0] + tones.dark[q]) * 0.5 * o
              gg += (ink[1] + tones.dark[q + 1]) * 0.5 * o
              b += (ink[2] + tones.dark[q + 2]) * 0.5 * o
              a += o
              continue
            }
            look(i, x + dx, y + dy)
            if (inked && id !== HAIR) {
              // Тінь від сусіднього листка: темніший тон того ж кольору
              const { ink } = parts[id - 1].skin
              const m = inked * 0.8
              C[0] += (C[0] * 0.32 + ink[0] * 0.22 - C[0]) * m
              C[1] += (C[1] * 0.32 + ink[1] * 0.22 - C[1]) * m
              C[2] += (C[2] * 0.36 + ink[2] * 0.22 - C[2]) * m
            }
            r += C[0]
            gg += C[1]
            b += C[2]
            a++
          }
        if (!a) continue
        out[q] = r / a
        out[q + 1] = gg / a
        out[q + 2] = b / a
        out[q + 3] = (a / n2) * 255
      }
  }
}

/** Розтягнути кілька кольорів на всю довжину листка */
export function spread(stops: readonly (readonly [number, string])[]) {
  const out = new Float32Array(STEPS * 3)
  const c = stops.map(([at, v]) => [at, rgb(v)] as const)
  for (let i = 0; i < STEPS; i++) {
    const u = i / (STEPS - 1)
    let j = 0
    while (j < c.length - 2 && u > c[j + 1][0]) j++
    const [a, p] = c[j]
    const [b, q] = c[Math.min(c.length - 1, j + 1)]
    const t = clamp((u - a) / (b - a || 1))
    for (let n = 0; n < 3; n++) out[i * 3 + n] = lerp(p[n], q[n], t * t * (3 - 2 * t))
  }
  return out
}
