import { across, alpha, blob, box, type Ctx, down, fill, glow, INK, inside, line, mix, oval, type P2, type Paint, poly, random, shade, solid, tint } from './ink'

/** Спільні деталі малюнків товарів і шкідників: банки, мішки, купки, листя. Усе — в полі 100×100. */

export type Area = readonly [number, number, number, number]
export const inkOf = (color: string) => mix(INK, shade(color, 0.8), 0.35)

/** Намалювати зі зсувом, поворотом і масштабом */
export function at(c: Ctx, x: number, y: number, rot: number, draw: () => void, scale = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  if (scale !== 1) c.scale(scale, scale)
  draw()
  c.restore()
}
/** Шлях SVG — для форм із прямими й кривими разом */
export const svg = (d: string) => new Path2D(d)

/** Кругла в перерізі річ (пляшка, горщик): світла смуга ліворуч, темний край праворуч */
export function turned(c: Ctx, path: Path2D, color: string, b: Area, o: { detail?: () => void; width?: number; depth?: number } = {}) {
  const { detail, width = 2.2, depth = 1 } = o
  const [x, y, w, h] = b
  const [dark, light] = [shade(color, 0.9), tint(color, 0.85)]
  fill(c, path, color)
  inside(c, path, () => {
    detail?.()
    const all = box(x - 3, y - 3, w + 6, h + 6)
    fill(c, all, across(c, x, x + w, alpha(dark, 0.26 * depth), alpha(light, 0.42 * depth), alpha(color, 0), alpha(dark, 0.1 * depth), alpha(dark, 0.5 * depth)))
    fill(c, all, down(c, y, y + h, alpha(light, 0.14 * depth), alpha(color, 0), alpha(dark, 0.22 * depth)))
  })
  if (width) line(c, path, width, inkOf(color))
}
/** Відблиск */
export const gloss = (c: Ctx, x: number, y: number, w: number, h: number, a = 0.7) => fill(c, box(x, y, w, h, w / 2), `rgba(255,255,255,${a})`)

/** Трубка, дріт, ніжка: темний край, колір і світла смужка */
export function tube(c: Ctx, path: Path2D, width: number, color: string, edge = 2.2) {
  if (edge) line(c, path, width + edge, inkOf(color))
  line(c, path, width, color)
  c.save()
  c.translate(-width * 0.18, -width * 0.18)
  line(c, path, width * 0.28, alpha(tint(color, 0.8), 0.6))
  c.restore()
}

/** Короткий напис */
export function text(c: Ctx, s: string, x: number, y: number, size: number, color: string) {
  c.font = `800 ${size}px "Bricolage Grotesque", "DM Sans", sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(s, x, y)
}

// ---------- Купки сипкого ----------

export interface Grain {
  path: Path2D
  paint: (c: Ctx) => void
}
export type GrainMaker = (x: number, y: number, s: number, r: () => number) => Grain
/** Спершу всі контури, потім зерна — щоб темний край був лише зовні й між ними тонкий */
export function grains(c: Ctx, list: Grain[], color: string, edge = 2.6) {
  for (const g of list) line(c, g.path, edge, inkOf(color))
  for (const g of list) g.paint(c)
}
/** Гірка: середина, низ, ширина, висота */
export function heap(c: Ctx, [cx, base, w, h]: Area, s: number, seed: number, color: string, make: GrainMaker) {
  const r = random(seed)
  const list: Grain[] = []
  const rows = Math.max(2, Math.round(h / (s * 0.62)))
  for (let i = 0; i <= rows; i++) {
    const f = 1 - i / rows
    const half = (w / 2) * Math.sqrt(1 - f * 0.97)
    const n = Math.max(1, Math.round((half * 2) / (s * 0.95)))
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0 : (k / (n - 1)) * 2 - 1
      const bow = (1 - u * u) * h * 0.1
      list.push(make(cx + u * half + (r() - 0.5) * s * 0.5, base - f * h + bow + (r() - 0.5) * s * 0.3, s * (0.82 + r() * 0.36), r))
    }
  }
  fill(c, blob([[cx - w / 2, base], [cx - w * 0.3, base - h * 0.62], [cx, base - h], [cx + w * 0.3, base - h * 0.62], [cx + w / 2, base], [cx, base + 2]]), shade(color, 0.55))
  grains(c, list, color)
}
const ring = (x: number, y: number, s: number, n: number, r: () => number, rough: number): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + r() * 0.5
    const d = (s / 2) * (1 - rough + r() * rough * 1.5)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9] as P2
  })

/** Торф: темні грудочки й волокна */
export const peatGrain: GrainMaker = (x, y, s, r) => {
  const col = mix('#3f2820', '#7a4f35', r())
  const path = blob(ring(x, y, s * 1.15, 7, r, 0.45))
  const a = r() * 3.14
  const fibre = r() < 0.4 ? blob([[x - Math.cos(a) * s * 0.7, y - Math.sin(a) * s * 0.5], [x + (r() - 0.5) * 2, y - 1], [x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.4]], false) : null
  return {
    path,
    paint: (c) => {
      fill(c, path, col)
      fill(c, oval(x - s * 0.14, y - s * 0.16, s * 0.2, s * 0.13), alpha('#b98560', 0.55))
      if (fibre) line(c, fibre, 0.9, '#c2925f')
    },
  }
}
/** Пемза: світлий округлий камінець із дірочками */
export const pumiceGrain: GrainMaker = (x, y, s, r) => {
  const col = mix('#f1e6d0', '#cfc3b2', r())
  const path = blob(ring(x, y, s * 1.12, 8, r, 0.22))
  const pits = Array.from({ length: Math.round(s * 0.9) }, () => [x + (r() - 0.5) * s * 0.74, y + (r() - 0.5) * s * 0.66, s * (0.035 + r() * 0.06)] as const)
  return {
    path,
    paint: (c) =>
      solid(c, path, col, [x - s / 2, y - s / 2, s, s], {
        width: 0,
        depth: 0.6,
        detail: () => {
          for (const [px, py, d] of pits) {
            fill(c, oval(px + 0.25, py + 0.35, d * 1.25, d), '#fffaf0')
            fill(c, oval(px, py, d * 1.1, d * 0.85), '#86766a')
          }
        },
      }),
  }
}
/** Перліт: білі легкі кульки */
export const perliteGrain: GrainMaker = (x, y, s, r) => {
  const path = blob(ring(x, y, s * 1.08, 9, r, 0.1))
  return {
    path,
    paint: (c) => {
      fill(c, path, glow(c, x - s * 0.16, y - s * 0.2, s * 0.72, '#ffffff', '#fbfdfd', '#bccbd6'))
      fill(c, oval(x + s * 0.12, y + s * 0.14, s * 0.08, s * 0.06), 'rgba(120,140,160,.45)')
    },
  }
}
/** Цеоліт: гострі сіро-зелені уламки з гранями */
export const zeoliteGrain: GrainMaker = (x, y, s, r) => {
  const col = mix('#8fae9b', '#b9c5ae', r())
  const pts = ring(x, y, s * 1.2, 6, r, 0.28)
  const path = poly(pts)
  const mid: P2 = [x - s * 0.08 + r(), y - s * 0.1]
  return {
    path,
    paint: (c) => {
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length]
        const lit = ((x - (p[0] + q[0]) / 2) + (y - (p[1] + q[1]) / 2)) / s
        fill(c, poly([mid, p, q]), lit > 0 ? tint(col, lit * 0.9) : shade(col, -lit * 0.65))
      })
      for (const p of pts) line(c, poly([mid, p], false), 0.45, alpha('#47594f', 0.5))
    },
  }
}
/** Гранули препаратів: col — колір, long — витягнуті паличкою */
export const pellet = (col: string, long = 1): GrainMaker => (x, y, s, r) => {
  const a = r() * Math.PI
  const path = oval(x, y, (s / 2) * long, s / 2.2, long > 1 ? a : 0)
  return {
    path,
    paint: (c) => {
      solid(c, path, r() < 0.5 ? col : tint(col, 0.14), [x - s / 2, y - s / 2, s, s], { width: 0, depth: 0.6 })
      fill(c, oval(x - s * 0.14, y - s * 0.16, s * 0.13, s * 0.08), 'rgba(255,255,255,.65)')
    },
  }
}

// ---------- Мішки ----------

/** Відкритий мішок: задній край, вміст, перед із провислим краєм */
export function openBag(c: Ctx, [x, y, w, h]: Area, color: string, o: { contents: () => void; front?: () => void; rim?: string; cloth?: boolean }) {
  const m = x + w / 2
  const back = oval(m, y + 1, w / 2 - 1, 8)
  solid(c, back, shade(color, 0.45), [x, y - 7, w, 16], { width: 2.2 })
  o.contents()
  const belly = o.cloth ? 5 : 1
  const front = svg(`M${x},${y} Q${m},${y + 15} ${x + w},${y} C${x + w + belly},${y + h * 0.35} ${x + w + belly * 1.3},${y + h * 0.75} ${x + w - 1},${y + h - 2} Q${m},${y + h + 5} ${x + 1},${y + h - 2} C${x - belly * 1.3},${y + h * 0.75} ${x - belly},${y + h * 0.35} ${x},${y} Z`)
  solid(c, front, color, [x - 4, y, w + 8, h], {
    width: 2.4,
    depth: 0.5,
    detail: () => {
      if (o.cloth) {
        for (let i = -h; i < w + h; i += 2.6) {
          line(c, poly([[x + i, y], [x + i - h * 0.12, y + h + 6]], false), 0.5, alpha(shade(color, 0.7), 0.35))
          if (i < h) line(c, svg(`M${x - 8},${y + i} q${w / 2 + 8},9 ${w + 16},0`), 0.5, alpha(tint(color, 0.8), 0.6))
        }
      } else {
        // Складки плівки
        for (const [dx, k] of [[0.12, 0.5], [0.3, 0.3], [0.86, 0.6]]) line(c, svg(`M${x + w * dx},${y + 8} q3,${h * k * 0.5} -2,${h * k}`), 1.6, alpha(tint(color, 0.9), 0.35))
      }
    },
  })
  o.front?.()
  if (o.rim) tube(c, svg(`M${x},${y} Q${m},${y + 15} ${x + w},${y}`), 4.4, o.rim)
}

// ---------- Етикетки ----------

/** Заборонний знак: кого засіб прибирає */
export function banned(c: Ctx, x: number, y: number, r: number, draw: () => void) {
  fill(c, oval(x, y, r), '#fff8e8')
  at(c, x, y, 0, draw, r / 10)
  line(c, poly([[x - r * 0.68, y - r * 0.68], [x + r * 0.68, y + r * 0.68]], false), r * 0.2, '#d1402f')
  line(c, oval(x, y, r), r * 0.22, '#d1402f')
}
/** Прості силуети шкідників для етикеток, поле ±8 */
export function sign(c: Ctx, kind: 'mite' | 'bug' | 'gnat' | 'slug', col = '#3b2a24') {
  if (kind === 'slug') {
    fill(c, blob([[-8, 4], [-7, 0], [-2, -3], [3, -2], [5, -4.5], [7.5, -3], [7, 2], [8, 4]]), col)
    for (const dx of [0, 2.4]) line(c, poly([[5 + dx, -3], [5.4 + dx * 1.5, -7]], false), 1, col)
    return
  }
  if (kind === 'gnat') {
    for (const s of [-1, 1]) fill(c, oval(s * 4, 1.5, 2, 5.4, s * -0.7), alpha(col, 0.45))
    fill(c, oval(0, 2, 1.3, 5), col)
  } else fill(c, kind === 'mite' ? oval(0, 0.6, 4, 4.8) : oval(0, 1, 3.3, 5), col)
  fill(c, oval(0, -4.6, 1.9), col)
  const legs = kind === 'mite' ? [-1.05, -0.4, 0.35, 1] : [-0.7, 0.1, 0.8]
  for (const s of [-1, 1]) for (const a of legs) line(c, blob([[s * 2, a * 2.4], [s * 6, a * 4.4 - 1], [s * 8, a * 7 + 1.4]], false), 1, col)
}
/** Паперова етикетка з кольоровою смугою */
export function label(c: Ctx, [x, y, w, h]: Area, band: string, draw?: () => void) {
  const p = box(x, y, w, h, 2)
  fill(c, p, '#fff6e0')
  inside(c, p, () => {
    fill(c, box(x, y, w, h * 0.16), band)
    fill(c, box(x, y + h * 0.87, w, h * 0.13), band)
    draw?.()
    fill(c, box(x, y, w, h), across(c, x, x + w, 'rgba(90,60,40,.1)', 'rgba(255,255,255,.2)', 'rgba(90,60,40,0)', 'rgba(90,60,40,.26)'))
  })
  line(c, p, 1.1, alpha(INK, 0.75))
}
export function drop(c: Ctx, x: number, y: number, s: number, col = '#7cc6dc', width = 1.1) {
  const p = svg(`M${x},${y - s} C${x + s * 0.3},${y - s * 0.4} ${x + s * 0.68},${y} ${x + s * 0.62},${y + s * 0.4} A${s * 0.63},${s * 0.6} 0 1 1 ${x - s * 0.62},${y + s * 0.4} C${x - s * 0.68},${y} ${x - s * 0.3},${y - s * 0.4} ${x},${y - s} Z`)
  solid(c, p, col, [x - s, y - s, s * 2, s * 2], { width, depth: 0.6 })
  fill(c, oval(x - s * 0.22, y + s * 0.22, s * 0.13, s * 0.22, 0.4), 'rgba(255,255,255,.9)')
}

// ---------- Рослини ----------

export interface LeafOptions {
  tip?: string
  width?: number
  /** Візерунок усередині: листок росте від (0,0) угору до (0,-len) */
  detail?: () => void
}
export const leafShape = (len: number, w: number) =>
  svg(`M${-w * 0.3},0 C${-w * 0.6},${-len * 0.25} ${-w * 1.2},${-len * 0.55} ${-w * 0.82},${-len * 0.78} Q${-w * 0.45},${-len * 0.93} 0,${-len} Q${w * 0.45},${-len * 0.93} ${w * 0.82},${-len * 0.78} C${w * 1.2},${-len * 0.55} ${w * 0.6},${-len * 0.25} ${w * 0.3},0 Q0,${w * 0.25} ${-w * 0.3},0 Z`)
/** М'ясистий листок із кінчиком */
export function leaf(c: Ctx, x: number, y: number, len: number, w: number, rot: number, color: string, o: LeafOptions = {}) {
  at(c, x, y, rot, () => {
    const p = leafShape(len, w)
    fill(c, p, down(c, 0, -len, shade(color, 0.42), color, tint(color, 0.22)))
    inside(c, p, () => {
      fill(c, leafShape(len * 0.94, w * 0.52), alpha(tint(color, 0.7), 0.24))
      fill(c, svg(`M${w * 0.15},0 Q${w * 1.1},${-len * 0.5} 0,${-len} L${w * 1.6},${-len} V0 Z`), alpha(shade(color, 0.8), 0.2))
      o.detail?.()
      if (o.tip) fill(c, box(-w * 1.4, -len - 1, w * 2.8, len * 0.3), down(c, -len, -len * 0.7, alpha(o.tip, 0.95), alpha(o.tip, 0)))
    })
    line(c, p, o.width ?? 1.7, inkOf(color))
  })
}
/** Розетка сукулента; flat — наскільки сплюснута */
export function succulent(c: Ctx, x: number, y: number, r: number, color: string, o: { tip?: string; flat?: number; width?: number; leafDetail?: (ring: number, i: number, len: number, w: number) => void } = {}) {
  const { tip = '#d9788a', flat = 0.82, width = r < 40 ? 0.5 + r * 0.032 : 1.8 } = o
  c.save()
  c.translate(x, y)
  c.scale(1, flat)
  const rings = r < 9 ? [[7, 1, 0.34], [5, 0.66, 0.3], [3, 0.36, 0.2]] : r < 40 ? [[8, 1, 0.3], [6, 0.7, 0.28], [4, 0.42, 0.21], [2, 0.2, 0.12]] : [[9, 1, 0.29], [8, 0.8, 0.27], [6, 0.58, 0.24], [4, 0.38, 0.18], [3, 0.2, 0.11]]
  rings.forEach(([n, len, w], k) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + (k % 2) * 0.5) / n) * Math.PI * 2 + k * 0.2
      leaf(c, 0, 0, r * len, r * w, a, mix(shade(color, r < 40 ? 0.02 : 0.16), tint(color, 0.28), k / (rings.length - 1)), { tip, width, detail: o.leafDetail && (() => o.leafDetail!(k, i, r * len, r * w)) })
    }
  })
  c.restore()
}

/** Глиняний чи інший горщик: середина, верх, ширина, висота; back — малювати до рослини, front — після */
export function pot(c: Ctx, cx: number, top: number, w: number, h: number, color: string, o: { inner?: Paint; detail?: () => void } = {}) {
  const rim = h * 0.26
  const [a, b] = [w * 0.43, w * 0.31]
  turned(c, svg(`M${cx - a},${top + rim * 0.7} L${cx - b},${top + h - 2} Q${cx},${top + h + w * 0.07} ${cx + b},${top + h - 2} L${cx + a},${top + rim * 0.7} Z`), color, [cx - a, top, a * 2, h], {
    detail: () => {
      o.detail?.()
      fill(c, svg(`M${cx - a},${top + rim * 0.7} h${a * 2} v${rim * 0.5} Q${cx},${top + rim * 1.2 + w * 0.17} ${cx - a},${top + rim * 1.2} Z`), alpha(shade(color, 0.9), 0.38))
    },
  })
  turned(c, svg(`M${cx - w / 2},${top} L${cx - w / 2 + 1},${top + rim} Q${cx},${top + rim + w * 0.13} ${cx + w / 2 - 1},${top + rim} L${cx + w / 2},${top} Z`), tint(color, 0.06), [cx - w / 2, top, w, rim + 4])
  const mouth = oval(cx, top, w / 2, w * 0.12)
  fill(c, mouth, color)
  line(c, mouth, 2.2, inkOf(color))
  fill(c, oval(cx, top + 0.5, w / 2 - 2.6, w * 0.12 - 1.7), o.inner ?? shade(color, 0.62))
}
