/** Подвір'я: небо, пагорби, земля, доріжка, дерево, квіти — усе живе й те, що змінюється з порами року. */
import type { Season } from '../engine/types'
import type { SceneLook } from './scene'
import type { Ctx, P2 } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, glow, inside, lerp, line, mix, oval, poly, random, shade, solid, tint } from './ink'
import { TAU, at, dots, foliage, inkFor, leaf, rosette, slab, snowCap, wood } from './props'
import type { Ball } from './props'

/** Ширина подвір'я: праворуч від бібліотеки — східне крило з лабораторією й виставкою (yardWing.ts) */
export const YARD_W = 2480
/** Скільки разів подвір'я ширше за перше (1780): стільки ж більше травинок, квітів, ялинок */
export const WIDE = YARD_W / 1780
export const YARD_H = 820
/** Лінія паркану: далі — лише краєвид */
export const FENCE = 244

export const LAND: Record<Season, { sky: readonly [string, string]; far: string; mid: string; near: string; grass: string; blades: readonly string[]; tree: string; accents: readonly string[]; bush: string }> = {
  spring: { sky: ['#8fcfe8', '#eaf6ec'], far: '#b4d3c4', mid: '#a4cb8c', near: '#93c072', grass: '#a2c873', blades: ['#86b45a', '#b9d98a', '#79a852'], tree: '#eba9bd', accents: ['#fff3f5', '#f7cfd9', '#d97f9c', '#a9c877'], bush: '#7fae5e' },
  summer: { sky: ['#6fc0e6', '#dcf2ee'], far: '#a3c8ba', mid: '#8dbb78', near: '#7cad5e', grass: '#97bf67', blades: ['#76a64c', '#b1d27e', '#6a9a46'], tree: '#6fa550', accents: ['#e0604a', '#8fc068', '#a9d07c'], bush: '#5f9650' },
  autumn: { sky: ['#9ccbd8', '#fdeccb'], far: '#c3bda0', mid: '#d3ab62', near: '#c49b50', grass: '#c9b76a', blades: ['#ab984c', '#ddcd86', '#b58a45'], tree: '#dd8437', accents: ['#f4bc4c', '#c94f2e', '#f09a45', '#a8542c'], bush: '#b98b3e' },
  winter: { sky: ['#a9c6dd', '#f3f1ee'], far: '#bfd0de', mid: '#d3e0ea', near: '#e2ebf2', grass: '#e8eff5', blades: ['#d3e0ea', '#ffffff', '#c6d6e4'], tree: '#8a6a54', accents: ['#ffffff'], bush: '#5c8272' },
}

// ---------- Небо й далина ----------

function fir(c: Ctx, x: number, y: number, h: number, color: string, snow: boolean) {
  for (let i = 0; i < 3; i++) {
    const t = y - h + i * h * 0.24
    const w = h * (0.18 + i * 0.09)
    const p = blob([[x, t], [x + w * 0.5, t + h * 0.26], [x + w, t + h * 0.42], [x, t + h * 0.46], [x - w, t + h * 0.42], [x - w * 0.5, t + h * 0.26]])
    fill(c, p, shade(color, 0.1 * (2 - i)))
    if (snow) fill(c, blob([[x, t], [x + w * 0.46, t + h * 0.25], [x, t + h * 0.2], [x - w * 0.46, t + h * 0.25]]), '#f6fafd')
  }
}
export const MOON: P2 = [800, 58]
function sky(c: Ctx, { season, night }: SceneLook) {
  const l = LAND[season]
  c.fillStyle = night ? down(c, 0, 230, '#3a4d96', '#7283c4', '#c9a9c4') : down(c, 0, 230, l.sky[0], mix(l.sky[0], l.sky[1], 0.6), l.sky[1])
  c.fillRect(0, 0, YARD_W, 260)
  const [mx, my] = MOON
  if (night) {
    dots(c, 110, 14, [0, 0, YARD_W, 130], ['#ffffff', '#fff0c8', '#e3e9ff'], [0.8, 2.1], 1)
    fill(c, oval(mx, my, 90), glow(c, mx, my, 90, 'rgba(255,250,225,.6)', 'rgba(255,246,214,.15)', 'rgba(255,246,214,0)'))
    fill(c, oval(mx, my, 27), '#fffbe6')
    for (const [dx, dy, r] of [[-8, -6, 5], [7, 4, 7], [-3, 11, 3.6], [12, -10, 3]]) fill(c, oval(mx + dx, my + dy, r), 'rgba(214,200,170,.5)')
  } else {
    fill(c, oval(mx, my, 110), glow(c, mx, my, 110, 'rgba(255,244,190,.9)', 'rgba(255,240,180,.28)', 'rgba(255,240,180,0)'))
    fill(c, oval(mx, my, 25), season === 'winter' ? '#fff8e2' : '#ffe9a0')
  }
  const clouds = [[520, 60, 1], [820, 92, 0.7], [760, 36, 0.8], [1120, 96, 0.6], [120, 60, 1.1], [1330, 40, 0.9], [1720, 76, 0.8], [2060, 46, 1], [2370, 92, 0.7]] as const
  for (const [x, y, s] of clouds) at(c, x, y, () => {
    const puffs = [[-44, 8, 17], [-24, -3, 22], [2, -11, 26], [28, -2, 21], [48, 8, 15]]
    c.globalAlpha = night ? 0.3 : 0.95
    for (const [a, b, r] of puffs) fill(c, oval(a, b + 4, r, r * 0.82), night ? '#8f9bd0' : mix(l.sky[0], '#d9d3dc', 0.6))
    for (const [a, b, r] of puffs) fill(c, oval(a - 2, b - 1, r * 0.94, r * 0.76), night ? '#b9c2ea' : '#ffffff')
    c.globalAlpha = 1
  }, s)
}
function hills(c: Ctx, { season, night }: SceneLook) {
  const l = LAND[season]
  const cold = (col: string, k: number) => (night ? mix(col, '#5a66a8', k) : col)
  const ridge = (pts: readonly P2[], col: string, top: number) => fill(c, blob([[-60, 300], ...pts, [YARD_W + 60, 300]]), down(c, top, 260, tint(col, 0.22), col, shade(col, 0.1)))
  ridge([[-30, 150], [180, 112], [420, 146], [660, 106], [900, 138], [1150, 100], [1400, 134], [1560, 108], [1720, 130], [1880, 116], [2060, 104], [2260, 136], [2440, 110], [2620, 122]], cold(l.far, 0.6), 100)
  // Далекі лісочки й хатинки
  const r = random(17)
  for (let i = 0; i < 60 * WIDE; i++) { const x = r() * YARD_W; fir(c, x, 160 + r() * 8, 16 + r() * 15, cold(season === 'winter' ? '#7f9fae' : '#7ba690', 0.5), season === 'winter') }
  ridge([[-30, 176], [220, 156], [500, 178], [760, 152], [1020, 176], [1300, 150], [1540, 174], [1700, 154], [1880, 170], [2100, 150], [2320, 178], [2620, 160]], cold(l.mid, 0.45), 150)
  for (const [x, y, s, roof] of [[508, 178, 1, '#c96f52'], [556, 184, 0.8, '#8f7aa0'], [1012, 180, 0.95, '#c98a4a'], [1630, 178, 0.9, '#8f7aa0'], [2210, 182, 1, '#c96f52'], [2252, 186, 0.75, '#c98a4a']] as const) at(c, x, y, () => {
    slab(c, -15, -16, 30, 17, cold('#fff3dc', 0.3), { r: 0, width: 1.3 })
    solid(c, poly([[-19, -15], [-11, -30], [11, -30], [19, -15]]), cold(season === 'winter' ? '#eef4f9' : roof, 0.3), [-19, -30, 38, 15], { width: 1.3 })
    for (const k of [-8, 3]) fill(c, box(k, -11, 5, 6), night ? '#ffdf8a' : '#7fa3b0')
  }, s)
  for (const [x, y, q] of [[600, 190, 15], [470, 188, 13], [880, 186, 16], [1048, 190, 14], [790, 190, 12], [1980, 188, 15], [2330, 190, 13]] as const) {
    if (season === 'winter') fir(c, x, y + 6, q * 3, cold('#7c9a94', 0.4), true)
    else foliage(c, [{ x: x - q * 0.5, y, r: q * 0.8 }, { x: x + q * 0.6, y: y + 2, r: q * 0.7 }, { x, y: y - q * 0.7, r: q * 0.85 }], cold(season === 'autumn' ? '#d99a4c' : l.mid, 0.4), x, { dab: 3.4, width: 1 })
  }
  ridge([[-30, 206], [260, 192], [620, 206], [900, 194], [1240, 206], [1540, 192], [1880, 204], [2200, 192], [2620, 204]], cold(l.near, 0.3), 190)
}

// ---------- Земля ----------

/** Точки вздовж плавної лінії з кроком step; y рахуємо «як на плані», щоб крок був рівний і в глибину */
export const FLAT = 0.68
function walk(points: readonly P2[], step: number): { x: number; y: number; a: number }[] {
  const raw: P2[] = []
  const g = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24
    const f = (d: 0 | 1) => 0.5 * (2 * g(i)[d] + (g(i + 1)[d] - g(i - 1)[d]) * t + (2 * g(i - 1)[d] - 5 * g(i)[d] + 4 * g(i + 1)[d] - g(i + 2)[d]) * t * t + (3 * g(i)[d] - g(i - 1)[d] - 3 * g(i + 1)[d] + g(i + 2)[d]) * t * t * t)
    raw.push([f(0), f(1) / FLAT])
  }
  raw.push([g(points.length - 1)[0], g(points.length - 1)[1] / FLAT])
  const out: { x: number; y: number; a: number }[] = []
  let left = 0
  for (let i = 1; i < raw.length; i++) {
    const [p, q] = [raw[i - 1], raw[i]]
    const d = Math.hypot(q[0] - p[0], q[1] - p[1])
    const a = Math.atan2(q[1] - p[1], q[0] - p[0])
    while (left < d) { const t = left / d; out.push({ x: lerp(p[0], q[0], t), y: lerp(p[1], q[1], t), a }); left += step }
    left -= d
  }
  return out
}
export function stone(c: Ctx, x: number, y: number, rx: number, ry: number, rot: number, color: string, r: () => number) {
  const n = 7
  const pts = Array.from({ length: n }, (_, i): P2 => { const a = (i / n) * TAU; const k = 0.88 + r() * 0.2; return [x + Math.cos(a + rot) * rx * k * 1.04, y + Math.sin(a + rot) * ry * k] })
  const p = blob(pts)
  c.save()
  c.translate(1.2, 3)
  fill(c, p, 'rgba(70,52,48,.5)')
  c.restore()
  fill(c, p, down(c, y - ry, y + ry, tint(color, 0.28), color, shade(color, 0.12)))
  line(c, p, 1.1, alpha(shade(color, 0.75), 0.55))
}
export const STONES = ['#cbbfab', '#bfb3a2', '#d6c8b0', '#b5aca2', '#cdb8a0', '#c4bdb0'] as const
/** Бруківка: ряди каменів уздовж доріжки */
function cobbles(c: Ctx, points: readonly P2[], width: number, season: Season) {
  const r = random(31)
  const rows = walk(points, 21)
  const col = LAND[season].grass
  c.save()
  c.scale(1, FLAT)
  const p = new Path2D()
  rows.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)))
  line(c, p, width + 26, alpha(shade(col, 0.35), 0.22))
  line(c, p, width + 14, shade(col, 0.2))
  line(c, p, width + 2, season === 'winter' ? '#b9b7bd' : '#9d8a72')
  rows.forEach((q, i) => {
    const n = 5
    for (let k = 0; k < n; k++) {
      const off = ((k + (i % 2 ? 0.25 : -0.25)) / (n - 1) - 0.5) * width
      if (Math.abs(off) > width * 0.56) continue
      const x = q.x - Math.sin(q.a) * off + (r() - 0.5) * 3
      const y = q.y + Math.cos(q.a) * off + (r() - 0.5) * 3
      stone(c, x, y, 10.6 + r() * 1.6, 9.6 + r() * 2, q.a, season === 'winter' ? mix(STONES[Math.floor(r() * 6)], '#dfe6ee', 0.35) : STONES[Math.floor(r() * 6)], r)
    }
  })
  c.restore()
  // Трава (чи сніг) по краях і між каменями
  rows.forEach((q) => {
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      const off = s * (width * 0.56 + r() * 9)
      const [x, y] = [q.x - Math.sin(q.a) * off + (r() - 0.5) * 14, (q.y + Math.cos(q.a) * off) * FLAT]
      if (season === 'winter') fill(c, oval(x, y, 8 + r() * 12, 4 + r() * 4), r() < 0.5 ? '#f7fafd' : '#e3ecf4')
      else tuft(c, x, y + 2, 5 + r() * 4, LAND[season].blades, r)
    }
    if (season === 'winter' && r() < 0.4) fill(c, oval(q.x + (r() - 0.5) * width * 0.8, (q.y + (r() - 0.5) * width * 0.6) * FLAT, 5 + r() * 12, 2 + r() * 4), 'rgba(250,252,255,.85)')
  })
}
export function tuft(c: Ctx, x: number, y: number, h: number, cols: readonly string[], r: () => number) {
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * h * 0.42
    const p = new Path2D()
    p.moveTo(x + dx * 0.4, y)
    p.quadraticCurveTo(x + dx * 0.6, y - h * 0.6, x + dx * 1.3, y - h * (0.8 + r() * 0.4))
    line(c, p, 1.7, cols[Math.floor(r() * cols.length)])
  }
}
/** Окремі плити, що ведуть до криниці й лавки */
function steps(c: Ctx, points: readonly P2[], season: Season) {
  const r = random(8)
  for (const q of walk(points, 46)) {
    const [x, y] = [q.x + (r() - 0.5) * 8, q.y * FLAT]
    fill(c, oval(x, y + 2, 23, 11), alpha(shade(LAND[season].grass, 0.5), 0.35))
    stone(c, x, y, 19 + r() * 3, 8.6 + r() * 1.5, r() * 0.4, season === 'winter' ? '#cfd3da' : STONES[Math.floor(r() * 6)], r)
    if (season === 'winter') fill(c, oval(x - 6, y - 2, 10, 4), '#f8fbfd')
  }
}
const PATH: readonly P2[] = [[344, 430], [346, 496], [430, 556], [600, 580], [760, 576], [900, 554], [984, 500], [994, 430]]
/** Відгалуження до бібліотеки */
const LIB_PATH: readonly P2[] = [[930, 556], [1060, 598], [1220, 610], [1390, 598], [1520, 560], [1572, 500], [1577, 430]]
/** Східне крило: до лабораторії (двері x 2040) і виставки (x 2306) */
const EAST_PATH: readonly P2[] = [[1560, 530], [1700, 536], [1880, 548], [2010, 520], [2040, 480], [2040, 430]]
const EXPO_PATH: readonly P2[] = [[1960, 540], [2120, 560], [2260, 536], [2304, 486], [2306, 430]]

function ground(c: Ctx, { season }: SceneLook) {
  const l = LAND[season]
  const r = random(77)
  c.fillStyle = down(c, 206, YARD_H, tint(l.grass, 0.14), l.grass, shade(l.grass, 0.1))
  c.fillRect(0, 206, YARD_W, YARD_H)
  // Світлі й темні плями, далекі — дрібніші
  for (let i = 0; i < 92 * WIDE; i++) {
    const y = 240 + r() * 590
    const s = 0.5 + (y - 240) / 600
    fill(c, oval(r() * YARD_W, y, (50 + r() * 90) * s, (10 + r() * 16) * s), alpha(r() < 0.5 ? tint(l.grass, 0.45) : shade(l.grass, 0.4), season === 'winter' ? 0.16 : 0.13))
  }
  if (season === 'winter') {
    // Замети й іскри
    for (let i = 0; i < 26 * WIDE; i++) {
      const [x, y, w] = [r() * YARD_W, 290 + r() * 520, 50 + r() * 80]
      line(c, blob([[x - w, y], [x - w * 0.3, y - 7], [x + w * 0.3, y - 4], [x + w, y + 3]], false), 3, 'rgba(160,184,210,.35)')
      line(c, blob([[x - w, y - 3], [x - w * 0.3, y - 10], [x + w * 0.3, y - 7], [x + w, y]], false), 3, 'rgba(255,255,255,.9)')
    }
    dots(c, 160 * WIDE, 5, [0, 260, YARD_W, 560], ['#ffffff'], [0.8, 1.8], 1)
    return
  }
  for (let i = 0; i < 810 * WIDE; i++) { const y = 252 + r() * 570; tuft(c, r() * YARD_W, y, (3.6 + r() * 4) * (0.65 + (y - 250) / 900), l.blades, r) }
  const petals = { spring: ['#ffffff', '#ffe27a', '#f3a9bd'], summer: ['#ffffff', '#ffd452', '#b59ad0'], autumn: ['#dd8437', '#f2b84a', '#c2502f'] }[season]
  for (let i = 0; i < 196 * WIDE; i++) {
    const [x, y] = [r() * YARD_W, 262 + r() * 550]
    const col = petals[Math.floor(r() * 3)]
    if (season === 'autumn') leaf(c, x, y, 7 + r() * 4, 5, r() * TAU, col, { width: 0.8 })
    else {
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; fill(c, oval(x + Math.cos(a) * 2.4, y + Math.sin(a) * 1.9, 1.7, 1.4), col) }
      fill(c, oval(x, y, 1.3, 1.1), col === '#ffffff' ? '#f2b63c' : '#fff3c4')
    }
  }
}
/** Сліди на снігу */
function footprints(c: Ctx, points: readonly P2[]) {
  walk(points, 22).forEach((q, i) => {
    const s = i % 2 ? 1 : -1
    const x = q.x - Math.sin(q.a) * 7 * s
    const y = (q.y + Math.cos(q.a) * 7 * s) * FLAT
    at(c, x, y, () => {
      fill(c, oval(0, 0, 5.6, 3), '#a9bfd6')
      fill(c, oval(-6.5, 0, 2.6, 2.2), '#a9bfd6')
      line(c, blob([[-6, 2.6], [0, 3.6], [5, 2]], false), 1.1, '#ffffff')
    }, 1, Math.atan2(Math.sin(q.a) * FLAT, Math.cos(q.a)))
  })
}
function fence(c: Ctx, { season }: SceneLook) {
  const white = '#fdf6e6'
  c.fillStyle = down(c, FENCE - 4, FENCE + 12, 'rgba(60,50,60,.28)', 'rgba(60,50,60,0)')
  c.fillRect(0, FENCE - 4, YARD_W, 16)
  for (const y of [FENCE - 36, FENCE - 15]) slab(c, -6, y, YARD_W + 12, 6, shade(white, 0.1), { r: 0, width: 1.5 })
  for (let i = 0; i * 17 < YARD_W; i++) {
    const x = i * 17 + 2
    const p = poly([[x, FENCE], [x, FENCE - 42], [x + 5.5, FENCE - 50], [x + 11, FENCE - 42], [x + 11, FENCE]])
    fill(c, p, down(c, FENCE - 50, FENCE, white, white, shade(white, 0.22)))
    line(c, p, 1.5, '#8f7f72')
    if (season === 'winter') snowCap(c, x - 1, FENCE - 43, 13, 7, i)
  }
}
/** Квіти вздовж паркану */
function border(c: Ctx, season: Season) {
  const r = random(12)
  const cols = { spring: ['#f3a9bd', '#ffe27a', '#ffffff', '#c9a3d6'], summer: ['#b08ccb', '#e0604a', '#ffd452', '#ffffff'], autumn: ['#d98a3c', '#b5486a', '#f2c25a', '#a85a8a'], winter: [] }[season]
  if (season === 'winter') { for (let i = 0; i < 32 * WIDE; i++) fill(c, oval(i * 60 + r() * 30, FENCE + 4, 34 + r() * 24, 7 + r() * 3), i % 2 ? '#f6fafd' : '#edf3f8'); return }
  for (let i = 0; i < 300 * WIDE; i++) {
    const x = r() * YARD_W
    const y = FENCE + 2 + r() * 12
    const h = 10 + r() * 15
    const col = cols[Math.floor(x / 55 + r() * 1.3) % cols.length]
    line(c, blob([[x, y], [x + 1, y - h * 0.5], [x + (r() - 0.5) * 5, y - h]], false), 1.6, shade(LAND[season].bush, 0.2))
    fill(c, oval(x, y - h, 3.5, 3), shade(col, 0.22))
    fill(c, oval(x - 0.6, y - h - 0.8, 2.7, 2.2), col)
  }
  for (let i = 0; i < 235 * WIDE; i++) tuft(c, r() * YARD_W, FENCE + 6 + r() * 10, 7 + r() * 6, LAND[season].blades, r)
}
export function paintYardBack(c: Ctx, o: SceneLook) {
  sky(c, o)
  hills(c, o)
  ground(c, o)
  fence(c, o)
  border(c, o.season)
  steps(c, [[596, 520], [592, 470], [590, 400]], o.season)
  steps(c, [[772, 518], [790, 460], [800, 384]], o.season)
  if (o.season === 'winter') { footprints(c, [[430, 600], [560, 660], [720, 690], [860, 660], [900, 590]]); footprints(c, [[960, 560], [1010, 630], [1000, 690]]) }
  cobbles(c, EXPO_PATH, 80, o.season)
  cobbles(c, EAST_PATH, 72, o.season)
  cobbles(c, LIB_PATH, 76, o.season)
  cobbles(c, PATH, 88, o.season)
}

// ---------- Дерево ----------

/** Стовбур із гілками; низ по центру в (0, 0) */
export function treeTrunk(c: Ctx, season: Season) {
  const bark = season === 'winter' ? '#86695a' : '#8d6446'
  castShadow(c, 20, 0, 150, 30, 0.3)
  castShadow(c, 4, -2, 44, 12, 0.4)
  const limbs: [P2[], number][] = [[[[0, -90], [-28, -124], [-66, -150]], 14], [[[2, -90], [34, -128], [70, -146]], 13], [[[0, -100], [4, -150], [-8, -196]], 13]]
  if (season === 'winter') limbs.push([[[-40, -134], [-60, -170], [-58, -200]], 6], [[[-66, -150], [-94, -156], [-114, -176]], 6], [[[44, -134], [52, -172], [74, -200]], 6], [[[70, -146], [100, -150], [116, -172]], 6], [[[2, -160], [22, -186], [24, -214]], 5], [[[-4, -170], [-26, -192], [-30, -216]], 5])
  for (const [pts, w] of limbs) line(c, blob(pts, false), w + 5, inkFor(bark))
  const trunk = blob([[-32, 2], [-19, -12], [-15, -50], [-18, -96], [0, -112], [18, -96], [15, -50], [20, -13], [36, 2], [14, -2], [4, 4], [-10, -2]])
  line(c, trunk, 5, inkFor(bark))
  for (const [pts, w] of limbs) line(c, blob(pts, false), w, bark)
  if (season === 'winter') {
    const tips: P2[] = [[-114, -176], [-58, -200], [-30, -216], [24, -214], [74, -200], [116, -172], [-8, -196], [-84, -158], [88, -148]]
    for (const [x, y] of tips) for (const d of [-0.55, 0.1, 0.6]) {
      const a = Math.atan2(y + 110, x) + d
      const twig = blob([[x - Math.cos(a) * 5, y - Math.sin(a) * 5], [x + Math.cos(a) * 12, y + Math.sin(a) * 12], [x + Math.cos(a) * 25 + d * 5, y + Math.sin(a) * 25 - 5]], false)
      line(c, twig, 4.6, inkFor(bark))
      line(c, twig, 2.2, bark)
    }
  }
  solid(c, trunk, bark, [-32, -112, 68, 114], {
    width: 0, depth: 0.5,
    detail: () => { const r = random(3); for (let i = 0; i < 16; i++) { const x = -16 + r() * 32; const y = -100 + r() * 80; line(c, blob([[x, y], [x + 2, y + 10], [x - 1, y + 22]], false), 1.6, alpha(shade(bark, 0.6), 0.5)) } },
  })
  fill(c, oval(5, -62, 5, 7), shade(bark, 0.75))
  line(c, oval(5, -62, 6.4, 8.6), 1.6, shade(bark, 0.5))
  if (season === 'winter') {
    for (const [x, y, w, rot] of [[-66, -158, 40, 0.5], [-100, -166, 30, 0.6], [52, -148, 44, -0.35], [96, -160, 34, -0.5], [-4, -202, 18, 0]] as const) at(c, x, y, () => snowCap(c, -w / 2, 2, w, 8, w), 1, rot)
    // Снігур
    solid(c, oval(82, -160, 9, 8), '#6d7683', [73, -168, 18, 16], { width: 1.6 })
    fill(c, oval(79, -158, 6, 6), '#d9553c')
    fill(c, oval(76, -167, 5.4, 5), '#3f4550')
    fill(c, poly([[71, -167], [66, -165], [71, -164]]), '#e0a94b')
    line(c, poly([[90, -158], [101, -153]], false), 4, '#3f4550')
  }
  // Шпаківня
  wood(c, -47, -136, 26, 26, { color: '#d39a5f', size: 9, r: 1, width: 1.8 })
  solid(c, poly([[-52, -134], [-34, -150], [-16, -134]]), '#c9584a', [-52, -150, 36, 16], { width: 1.8 })
  fill(c, oval(-34, -124, 5), INK)
  line(c, poly([[-34, -115], [-34, -110]], false), 2, INK)
}
export const CROWN: readonly Ball[] = [
  { x: -70, y: -150, r: 42 }, { x: 72, y: -148, r: 42 }, { x: -96, y: -178, r: 34 }, { x: 98, y: -176, r: 33 }, { x: -34, y: -166, r: 42 }, { x: 36, y: -164, r: 43 },
  { x: -58, y: -206, r: 42 }, { x: 60, y: -204, r: 42 }, { x: 0, y: -196, r: 46 }, { x: -22, y: -234, r: 36 }, { x: 26, y: -232, r: 36 },
]
export function treeCrown(c: Ctx, season: Season) {
  const l = LAND[season]
  foliage(c, CROWN, l.tree, 41, { dab: season === 'spring' ? 5 : 5.6, accents: l.accents, accentEvery: season === 'summer' ? 26 : 3 })
}

// ---------- Квіти й городина ----------

/** Клумба: земля в кам'яному обідку; центр у (x, y) */
export function bed(c: Ctx, x: number, y: number, rx: number, ry: number, season: Season) {
  const r = random(Math.round(x))
  castShadow(c, x + 6, y + 6, rx * 1.12, ry * 1.25, 0.3)
  const p = oval(x, y, rx, ry)
  fill(c, p, season === 'winter' ? '#dfe9f2' : '#80604a')
  inside(c, p, () => {
    if (season === 'winter') { fill(c, oval(x - 8, y - 6, rx * 0.9, ry * 0.8), '#fbfdff'); return }
    dots(c, Math.round(rx * 1.6), 4, [x - rx, y - ry, rx * 2, ry * 2], ['#6a4c3a', '#97755a', '#b39a7c', '#5d4232'], [1.2, 3])
    fill(c, oval(x, y - ry * 0.95, rx, ry * 0.5), 'rgba(50,30,30,.28)')
  })
  const n = Math.round((rx + ry) / 9.5)
  const rim = Array.from({ length: n }, (_, i) => (i / n) * TAU).sort((a, b) => Math.sin(a) - Math.sin(b))
  for (const a of rim) {
    const [sx, sy] = [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
    stone(c, sx, sy - 3, 12 + r() * 3, 8.6 + r() * 2, 0, STONES[Math.floor(r() * 6)], r)
    if (season === 'winter') fill(c, oval(sx - 1, sy - 9, 9.5, 4), '#fafcfe')
  }
}
const stalk = (c: Ctx, x: number, y: number, h: number, w: number, color: string, lean = 0) => {
  const p = blob([[x, y], [x + lean * 0.3, y - h * 0.5], [x + lean, y - h]], false)
  line(c, p, w + 2, inkFor(color))
  line(c, p, w, color)
}
export function tulip(c: Ctx, x: number, y: number, h: number, color: string, lean: number) {
  const g = '#6fa35a'
  leaf(c, x, y, h * 0.62, 8, -1.95, g)
  leaf(c, x, y, h * 0.56, 8, -1.15, tint(g, 0.12))
  stalk(c, x, y, h, 2.4, g, lean)
  at(c, x + lean, y - h, () => {
    solid(c, blob([[-7, 0], [-8, -10], [-4, -17], [0, -13], [4, -17], [8, -10], [7, 0], [0, 4]]), color, [-8, -17, 16, 21], { width: 1.5, depth: 0.45 })
    line(c, blob([[-2, 2], [-4, -7], [0, -13], [4, -7], [2, 2]], false), 1.1, alpha(shade(color, 0.6), 0.6))
  })
}
export function sunflower(c: Ctx, x: number, y: number, h: number, lean: number) {
  const g = '#6d9b4c'
  stalk(c, x, y, h, 4.4, g, lean)
  leaf(c, x + lean * 0.3, y - h * 0.34, 27, 17, -0.35, g)
  leaf(c, x + lean * 0.4, y - h * 0.5, 25, 16, Math.PI + 0.4, tint(g, 0.1))
  at(c, x + lean, y - h, () => {
    for (const [n, q, col] of [[13, 24, '#e8a22e'], [13, 20, '#f8c945']] as const) for (let i = 0; i < n; i++) leaf(c, 0, 0, q, 9, (i / n) * TAU + q, col, { width: 1 })
    solid(c, oval(0, 0, 10.5), '#6f4429', [-10.5, -10.5, 21, 21], { width: 1.6 })
    dots(c, 26, 2, [-7, -7, 14, 14], ['#4a2c1c', '#a06a3c', '#c98f4a'], [0.8, 1.4], 1)
  })
}
export function lavender(c: Ctx, x: number, y: number, s: number, seed: number) {
  const r = random(seed)
  castShadow(c, x + 4, y, 30 * s, 8 * s, 0.35)
  for (let i = 0; i < 19; i++) {
    const a = (i - 9) * 0.085
    const h = (34 + r() * 14) * s
    const [tx, ty] = [x + Math.sin(a) * h * 1.1, y - Math.cos(a) * h]
    line(c, blob([[x + (i - 9) * 1.1, y], [lerp(x, tx, 0.6), lerp(y, ty, 0.55)], [tx, ty]], false), 1.5, i % 2 ? '#7f9f6c' : '#698c5c')
    for (let k = 0; k < 5; k++) {
      fill(c, oval(tx - Math.sin(a) * k * 3.4, ty + k * 3.4, 3.1 - k * 0.1, 2.5), k % 2 ? '#9a7cc0' : '#b79ada')
      if (k === 0) fill(c, oval(tx, ty - 1.4, 1.5), '#d9c5f0')
    }
  }
}
export function pumpkin(c: Ctx, x: number, y: number, s: number, color = '#e0812f') {
  castShadow(c, x + 5 * s, y - 2, 34 * s, 10 * s, 0.4)
  at(c, x, y, () => {
    for (const [k, rx] of [[-17, 12], [17, 12], [-9, 14], [9, 14], [0, 13]]) solid(c, oval(k, -16, rx, 17), mix(color, shade(color, 0.3), Math.abs(k) / 40), [k - rx, -33, rx * 2, 34], { width: 1.8, depth: 0.45 })
    solid(c, blob([[-4, -30], [-3, -39], [3, -43], [6, -40], [3, -36], [4, -30]]), '#7d9a52', [-4, -43, 10, 13], { width: 1.6 })
    const v = blob([[4, -32], [14, -38], [20, -32], [26, -35]], false)
    line(c, v, 1.8, '#7d9a52')
  }, s)
}
/** Велика агава просто в землі */
export function agave(c: Ctx, x: number, y: number, s: number, color: string, tip = '#c98a6a') {
  castShadow(c, x + 5 * s, y - 2, 48 * s, 13 * s, 0.42)
  at(c, x, y - 4, () => {
    const n = 15
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - 7) - Math.abs(a - 7))
    for (const i of order) {
      const a = lerp(-3.2, 0.06, i / (n - 1))
      leaf(c, (i - 7) * 0.8, 0, 46 - Math.abs(i - 7) * 0.6, 14, a, i % 2 ? color : tint(color, 0.14), { tip, width: 1.5 })
    }
    for (const a of [-2.2, -0.95, -1.57]) leaf(c, 0, 1, 33, 13, a, tint(color, 0.24), { tip, width: 1.5 })
  }, s)
}
export function groundRosette(c: Ctx, x: number, y: number, r: number, color: string, tip: string) {
  castShadow(c, x + 3, y + r * 0.3, r * 1.2, r * 0.6, 0.4)
  rosette(c, x, y - r * 0.15, r, color, { tip, flat: 0.72, seed: Math.round(x) })
}
export function snowman(c: Ctx, x: number, y: number) {
  castShadow(c, x + 10, y - 4, 56, 15, 0.34)
  const snow = '#f4f8fc'
  for (const [dy, rx, ry] of [[-26, 36, 30], [-70, 26, 23]]) solid(c, oval(x, y + dy, rx, ry), snow, [x - rx, y + dy - ry, rx * 2, ry * 2], { width: 2.2, depth: 0.55 })
  for (const [pts] of [[[[x - 22, y - 74], [x - 42, y - 88], [x - 56, y - 92]]], [[[x + 22, y - 74], [x + 42, y - 84], [x + 54, y - 98]]]] as P2[][][]) line(c, blob(pts, false), 3.4, '#6d4c38')
  solid(c, oval(x, y - 104, 20, 18), snow, [x - 20, y - 122, 40, 36], { width: 2.2, depth: 0.5 })
  slab(c, x - 21, y - 94, 42, 9, '#4f8a6f', { r: 4, width: 1.8 })
  slab(c, x + 6, y - 90, 10, 26, '#4f8a6f', { r: 3, width: 1.8 })
  for (const k of [-7, 7]) fill(c, oval(x + k, y - 107, 2.2, 2.8), INK)
  solid(c, poly([[x - 1, y - 104], [x - 19, y - 99], [x, y - 98]]), '#e58435', [x - 19, y - 104, 19, 7], { width: 1.3 })
  for (const k of [-78, -66]) fill(c, oval(x, y + k, 2.4), INK)
  // Капелюх — горщик
  solid(c, poly([[x - 17, y - 119], [x + 17, y - 119], [x + 13, y - 142], [x - 13, y - 142]]), '#c96f45', [x - 17, y - 142, 34, 23], { width: 2 })
  slab(c, x - 20, y - 123, 40, 8, '#d17a50', { r: 2, width: 2 })
  leaf(c, x + 8, y - 140, 15, 9, -1, '#7fae7c')
  leaf(c, x + 6, y - 140, 13, 8, -2, '#8fbd85')
}
export function smallFir(c: Ctx, x: number, y: number, h: number, snow: boolean) {
  castShadow(c, x + 6, y - 2, h * 0.42, h * 0.11, 0.4)
  slab(c, x - 5, y - h * 0.14, 10, h * 0.14, '#7a5640', { r: 0, width: 1.8 })
  const col = '#4f8069'
  for (let i = 2; i >= 0; i--) {
    const t = y - h + i * h * 0.25
    const w = h * (0.17 + i * 0.095)
    const b = t + h * 0.38
    const p = blob([[x, t], [x + w * 0.45, t + h * 0.22], [x + w, b - 3], [x + w * 0.5, b + 3], [x, b], [x - w * 0.5, b + 3], [x - w, b - 3], [x - w * 0.45, t + h * 0.22]])
    solid(c, p, shade(col, i * 0.07), [x - w, t, w * 2, h * 0.4], { width: 2, depth: 0.45 })
    if (snow) snowCap(c, x - w * 0.62, t + h * 0.22, w * 1.24, h * 0.2, i + 3)
  }
}
