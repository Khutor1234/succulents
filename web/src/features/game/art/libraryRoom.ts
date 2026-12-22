/** Бібліотека: стіни з панелями, високе вікно з краєвидом, паркет ялинкою, килим — усе, що завжди позаду. */
import type { SceneLook } from './scene'
import type { Ctx } from './ink'
import { across, alpha, blob, box, down, fill, glow, inside, line, mix, oval, poly, random, shade, tint } from './ink'
import { TAU, at, dots, foliage, leaf, nightfall, slab, snowCap, wood } from './props'

export const LIB_W = 1000
export const LIB_H = 760
/** Де закінчується задня стіна */
export const LIB_WALL = 220
export const LIB_DOOR: readonly [number, number] = [436, 564]
const FRONT = 736
const PLASTER = '#efe0c2'
const PANEL = '#466d5f'
const TRIM = '#f4e8cf'
/** Вікно посередині задньої стіни */
export const WINDOW = { x: 404, y: 34, w: 192, h: 166 }

const SKY = {
  spring: ['#9fd6e8', '#eef5e2', '#a6cd8e', '#eeb0c3'],
  summer: ['#7fc8e8', '#eaf4dc', '#8fbd75', '#6aa35a'],
  autumn: ['#a9cdd8', '#fbe6c4', '#cdb06a', '#dd8136'],
  winter: ['#aac6dc', '#f2f4f2', '#eaf1f6', '#b9c8d0'],
} as const

function view(c: Ctx, o: SceneLook) {
  const { x, y, w, h } = WINDOW
  const [s0, s1, hill, tree] = SKY[o.season]
  const dim = (col: string) => (o.night ? mix(shade(col, 0.4), '#2a3870', 0.5) : col)
  c.fillStyle = o.night ? down(c, y, y + h, '#1f2c62', '#55639e') : down(c, y, y + h, s0, s1)
  c.fillRect(x, y, w, h)
  if (o.night) {
    dots(c, 30, 4, [x, y, w, h * 0.55], ['#fff6d6'], [0.6, 1.3], 1)
    fill(c, oval(x + 150, y + 46, 34), glow(c, x + 150, y + 46, 34, 'rgba(255,246,214,.55)', 'rgba(255,246,214,0)'))
    fill(c, oval(x + 150, y + 46, 12), '#fff6da')
  } else for (const [cx, cy, k] of [[44, 40, 1], [140, 62, 0.75]]) for (const [dx, dy, r] of [[-14, 3, 9], [0, 0, 12], [14, 3, 9]]) fill(c, oval(x + cx + dx * k, y + cy + dy * k, r * k * 1.2, r * k * 0.8), 'rgba(255,255,255,.9)')
  fill(c, blob([[x - 10, y + h], [x - 10, y + h * 0.66], [x + w * 0.4, y + h * 0.6], [x + w + 10, y + h * 0.7], [x + w + 10, y + h]]), dim(hill))
  // Дерево й верхівка теплиці вдалині
  const tx = x + w * 0.72
  line(c, blob([[tx, y + h], [tx + 2, y + h * 0.7], [tx - 2, y + h * 0.5]], false), 7, dim('#7a5840'))
  if (o.season !== 'winter') foliage(c, [{ x: tx - 18, y: y + h * 0.48, r: 17 }, { x: tx + 17, y: y + h * 0.46, r: 18 }, { x: tx, y: y + h * 0.32, r: 20 }], dim(tree), 8, { dab: 3.4, width: 1.3 })
  else snowCap(c, tx - 26, y + h * 0.46, 52, 14, 3)
  const gx = x + w * 0.24
  const gy = y + h * 0.78
  const g = poly([[gx - 30, gy], [gx - 30, gy - 22], [gx, gy - 40], [gx + 30, gy - 22], [gx + 30, gy]])
  fill(c, g, o.night ? '#ffe39a' : '#eaf7f1')
  line(c, g, 2, dim('#4f7f6c'))
  for (const k of [-15, 0, 15]) line(c, poly([[gx + k, gy], [gx + k, gy - 40 + Math.abs(k) * 0.6]], false), 1.3, dim('#4f7f6c'))
  fill(c, box(x, y + h * 0.86, w, h * 0.14), dim(shade(hill, 0.1)))
  if (o.season === 'winter') dots(c, 40, 12, [x, y, w, h], ['#ffffff'], [1, 2.2], 1)
}

function bigWindow(c: Ctx, o: SceneLook) {
  const { x, y, w, h } = WINDOW
  const shape = new Path2D()
  shape.moveTo(x, y + h)
  shape.lineTo(x, y + w / 2)
  shape.arc(x + w / 2, y + w / 2, w / 2, Math.PI, TAU)
  shape.lineTo(x + w, y + h)
  shape.closePath()
  fill(c, box(x - 16, y - 8, w + 32, h + 22, [w / 2 + 16, w / 2 + 16, 4, 4]), 'rgba(60,40,30,.18)')
  inside(c, shape, () => {
    view(c, o)
    for (const [d, q] of [[30, 30], [72, 9]]) fill(c, poly([[x + d + 40, y], [x + d + 40 + q, y], [x + d + q - 50, y + h], [x + d - 50, y + h]]), 'rgba(255,255,255,.16)')
  })
  for (const [lw, col] of [[11, '#5a4130'], [7, TRIM]] as const) line(c, shape, lw, col)
  const bar = (a: [number, number], b: [number, number]) => { line(c, poly([a, b], false), 6, '#5a4130'); line(c, poly([a, b], false), 3.4, TRIM) }
  bar([x + w / 2, y], [x + w / 2, y + h])
  bar([x, y + 100], [x + w, y + 100])
  for (const a of [-2.4, -0.74]) bar([x + w / 2, y + w / 2], [x + w / 2 + Math.cos(a) * w / 2, y + w / 2 + Math.sin(a) * w / 2])
  const arc = new Path2D()
  arc.arc(x + w / 2, y + w / 2, 30, Math.PI, TAU)
  line(c, arc, 6, '#5a4130')
  line(c, arc, 3.4, TRIM)
  if (o.season === 'winter') for (const k of [0, 1]) snowCap(c, x + 4 + k * (w / 2), y + h - 4, w / 2 - 8, 7, k + 2)
  // Штори
  for (const s of [-1, 1]) {
    const cx = s < 0 ? x - 6 : x + w + 6
    const p = blob([[cx - s * 2, y - 10], [cx + s * 24, y - 10], [cx + s * 20, y + 60], [cx + s * 12, y + 110], [cx + s * 26, y + h + 12], [cx - s * 4, y + h + 12], [cx - s * 8, y + 100], [cx - s * 6, y + 40]])
    fill(c, p, down(c, y, y + h, '#c9775a', '#b3624a'))
    inside(c, p, () => { for (let k = -2; k < 3; k++) line(c, blob([[cx + s * (8 + k * 4), y - 10], [cx + s * (6 + k * 3), y + 80], [cx + s * (10 + k * 4), y + h + 14]], false), 1.6, 'rgba(90,40,30,.28)') })
    line(c, p, 2, '#6e3a2c')
    line(c, blob([[cx - s * 6, y + 100], [cx + s * 14, y + 106], [cx + s * 22, y + 98]], false), 3, '#e3bd62')
  }
  wood(c, x - 40, y - 18, w + 80, 9, { color: '#8a5a38', r: 4 })
  for (const s of [-1, 1]) fill(c, oval(s < 0 ? x - 42 : x + w + 42, y - 13.5, 6), '#e3bd62')
}

/** Бра з тканинним абажуром */
function sconce(c: Ctx, x: number, y: number, lit: boolean) {
  if (lit) fill(c, oval(x, y + 8, 70), glow(c, x, y + 8, 70, 'rgba(255,214,140,.55)', 'rgba(255,200,110,0)'))
  else fill(c, oval(x, y + 8, 40), glow(c, x, y + 8, 40, 'rgba(255,236,190,.28)', 'rgba(255,236,190,0)'))
  slab(c, x - 4, y + 4, 8, 22, '#a88440', { r: 2, width: 1.4 })
  line(c, blob([[x, y + 22], [x + 10, y + 18], [x + 12, y + 8]], false), 2.2, '#a88440')
  slab(c, x - 11, y - 12, 22, 18, lit ? '#ffe3a6' : '#f4e3bf', { r: [3, 3, 6, 6], width: 1.7 })
}

function walls(c: Ctx, o: SceneLook) {
  const r = random(4)
  c.fillStyle = down(c, 0, LIB_WALL, shade(PLASTER, 0.18), PLASTER, tint(PLASTER, 0.15))
  c.fillRect(0, 0, LIB_W, LIB_WALL)
  // Візерунок шпалер: тонкі листочки
  for (let j = 0; j < 6; j++) for (let i = 0; i < 32; i++) at(c, i * 32 + (j % 2) * 16, 22 + j * 24, () => leaf(c, 0, 0, 7, 3.6, -1.57 + (r() - 0.5) * 0.4, '#dccaa1', { width: 0.4, tip: '#e3d3ad' }))
  const top = 150
  c.fillStyle = down(c, top, LIB_WALL, tint(PANEL, 0.08), PANEL, shade(PANEL, 0.2))
  c.fillRect(0, top, LIB_W, LIB_WALL - top)
  for (let x = 12; x < LIB_W; x += 62) {
    fill(c, box(x, top + 12, 50, 44, 3), shade(PANEL, 0.12))
    line(c, box(x, top + 12, 50, 44, 3), 1.5, shade(PANEL, 0.55))
    line(c, poly([[x + 2, top + 55], [x + 49, top + 55], [x + 49, top + 14]], false), 1.3, tint(PANEL, 0.35))
  }
  slab(c, -6, top - 5, LIB_W + 12, 10, TRIM, { r: 0, width: 1.8, depth: 0.15 })
  slab(c, -6, LIB_WALL - 12, LIB_W + 12, 13, TRIM, { r: 0, width: 1.8, depth: 0.15 })
  bigWindow(c, o)
  for (const x of [348, 652]) sconce(c, x, 92, o.night)
  // Карниз під стелею
  wood(c, -6, -6, LIB_W + 12, 20, { color: '#6e4a32', size: 10, seed: 3 })
  c.fillStyle = down(c, 14, 36, 'rgba(50,30,30,.3)', 'rgba(50,30,30,0)')
  c.fillRect(0, 14, LIB_W, 22)
}

/** Паркет ялинкою з темним лаком по краях */
function parquet(c: Ctx, o: SceneLook) {
  const base = o.night ? '#a8805e' : '#c99a68'
  const r = random(12)
  fill(c, box(0, LIB_WALL, LIB_W, LIB_H - LIB_WALL), shade(base, 0.35))
  const [L, T] = [54, 17]
  c.save()
  c.beginPath()
  c.rect(0, LIB_WALL, LIB_W, LIB_H - LIB_WALL)
  c.clip()
  for (let col = -1; col * L * 0.72 < LIB_W + L; col++) for (let row = -2; row * T * 1.42 < LIB_H; row++) {
    const x = col * L * 0.72
    const y = LIB_WALL + row * T * 1.42 + (col % 2) * T * 0.71
    const flip = col % 2 ? 1 : -1
    at(c, x, y, () => {
      const k = mix(base, r() < 0.5 ? '#e0b583' : '#a87348', r() * 0.5)
      fill(c, box(0, 0, L - 1.4, T - 1.4, 1.5), down(c, 0, T, tint(k, 0.1), k))
      line(c, poly([[4, T * 0.4], [L * 0.6, T * 0.45]], false), 0.8, alpha(shade(k, 0.5), 0.3))
    }, 1, flip * 0.785)
  }
  c.restore()
  fill(c, box(0, LIB_WALL, LIB_W, LIB_H - LIB_WALL), glow(c, 500, 470, 600, 'rgba(255,236,190,.22)', 'rgba(255,220,170,.04)', 'rgba(70,36,40,.3)'))
  fill(c, box(0, LIB_WALL, LIB_W, 50), down(c, LIB_WALL, LIB_WALL + 50, 'rgba(50,28,36,.42)', 'rgba(50,28,36,0)'))
  // Сонце з вікна на підлозі
  if (!o.night) for (const [y0, y1, a] of [[236, 300, 0.3], [304, 380, 0.22]] as const) {
    const s = (y: number) => (y - 220) * 0.5
    for (const [d, w] of [[0, 90], [100, 86]]) fill(c, poly([[WINDOW.x + d + s(y0), y0], [WINDOW.x + d + w + s(y0), y0], [WINDOW.x + d + w + s(y1), y1], [WINDOW.x + d + s(y1), y1]]), `rgba(255,244,200,${a})`)
  }
}

function rug(c: Ctx, cx: number, cy: number) {
  const [w, h] = [420, 170]
  const [x, y] = [cx - w / 2, cy - h / 2]
  fill(c, box(x + 6, y + 8, w, h, 8), 'rgba(50,25,30,.22)')
  slab(c, x, y, w, h, '#8c4b42', { r: 6, width: 1.8, depth: 0.12, detail: () => {
    line(c, box(x + 12, y + 12, w - 24, h - 24, 4), 3, '#e3c38a')
    line(c, box(x + 22, y + 22, w - 44, h - 44, 3), 1.4, '#e3c38a')
    fill(c, box(x + 22, y + 22, w - 44, h - 44, 3), '#6f3c3a')
    for (let i = 0; i < 9; i++) at(c, x + 50 + i * 40, y + h / 2, () => {
      fill(c, poly([[0, -26], [16, 0], [0, 26], [-16, 0]]), i % 2 ? '#c98a5a' : '#4f7a6a')
      fill(c, poly([[0, -12], [7, 0], [0, 12], [-7, 0]]), '#e3c38a')
    })
    for (let i = 0; i < w / 16; i++) for (const yy of [y + 5, y + h - 9]) fill(c, poly([[x + i * 16 + 4, yy], [x + i * 16 + 8, yy + 4], [x + i * 16 + 12, yy]]), '#e3c38a')
    c.strokeStyle = 'rgba(40,20,20,.08)'
    c.lineWidth = 1
    c.beginPath()
    for (let k = y; k < y + h; k += 3) { c.moveTo(x, k); c.lineTo(x + w, k) }
    c.stroke()
  } })
  for (const xx of [x - 8, x + w]) for (let k = y + 4; k < y + h - 2; k += 5) line(c, poly([[xx, k], [xx + 8, k]], false), 1.4, '#e3c9a0')
}

function front(c: Ctx, o: SceneLook) {
  const [a, b] = LIB_DOOR
  c.fillStyle = o.night ? '#4a5a86' : o.season === 'winter' ? '#eef4f9' : '#a3c974'
  c.fillRect(a, FRONT, b - a, 40)
  wood(c, a, FRONT - 2, b - a, 12, { color: '#a98a68', r: 0 })
  slab(c, 444, 690, 112, 40, '#5f7a5c', { r: 4, width: 2, depth: 0.15, detail: () => {
    dots(c, 200, 3, [444, 690, 112, 40], ['rgba(255,240,210,.2)', 'rgba(30,40,30,.2)'], [0.8, 1.6])
    for (let i = 0; i < 6; i++) leaf(c, 500, 710, 15, 6, (i / 6) * TAU, '#cfe0b8', { width: 0.6 })
  } })
  const ledge = (x: number, w: number) => {
    c.fillStyle = down(c, FRONT - 20, FRONT, 'rgba(60,35,45,0)', 'rgba(60,35,45,.2)')
    c.fillRect(x, FRONT - 20, w, 20)
    c.fillStyle = PANEL
    c.fillRect(x, FRONT + 8, w, 30)
    slab(c, x, FRONT, w, 9, TRIM, { r: 0, width: 2, depth: 0.12 })
  }
  ledge(-4, a + 4)
  ledge(b, LIB_W - b + 4)
  for (const x of [0, LIB_W - 12]) slab(c, x - 2, -4, 16, LIB_H + 8, TRIM, { r: 0, width: 2, depth: 0.1 })
  for (const [x0, x1] of [[14, 90], [LIB_W - 14, LIB_W - 90]]) { c.fillStyle = across(c, x0, x1, 'rgba(50,28,36,.26)', 'rgba(50,28,36,0)'); c.fillRect(Math.min(x0, x1), LIB_WALL, 76, LIB_H) }
}

export function paintLibraryBack(c: Ctx, o: SceneLook) {
  parquet(c, o)
  rug(c, 500, 430)
  walls(c, o)
  front(c, o)
}

export const libraryNight = () => nightfall(LIB_W, LIB_H, [
  { x: 348, y: 100, r: 170, power: 0.85 }, { x: 652, y: 100, r: 170, power: 0.85 }, { x: 500, y: 120, r: 160, flat: 0.8, power: 0.45, color: '#cfd6ff' },
  { x: 500, y: 400, r: 260, flat: 0.6, power: 0.7 }, { x: 860, y: 470, r: 190, flat: 0.8, power: 0.95 }, { x: 44, y: 560, r: 190, flat: 0.95, power: 0.95 },
  { x: 160, y: 290, r: 180, flat: 0.8, power: 0.45 }, { x: 840, y: 290, r: 180, flat: 0.8, power: 0.45 }, { x: 500, y: 640, r: 240, flat: 0.6, power: 0.5 },
])
