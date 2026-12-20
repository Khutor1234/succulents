/** Крамниця: стіни, вікно, підлога, килим, світло — усе, що завжди позаду. */
import type { SceneLook } from './scene'
import type { Ctx, P2 } from './ink'
import { INK, PAL, across, alpha, blob, box, castShadow, down, fill, glow, inside, line, mix, oval, planks, poly, random, shade, solid, tint } from './ink'
import { TAU, at, decorPlant, dots, foliage, label, leaf, nightfall, pendantLamp, slab, snowCap, stringLights, wood } from './props'
import { ceilingHerbs, floorShine } from './shopDecor'

export const SHOP_W = 1000
export const SHOP_H = 760
/** Де закінчується задня стіна й починається підлога */
export const WALL = 210
/** Проріз дверей у передньому краї */
export const DOOR: readonly [number, number] = [436, 564]
const FRONT = 736
const PAPER = '#f1dcb4'
const PANEL = '#5c8f82'
const TRIM = '#f6ead0'

const SEASON = {
  spring: { leaf: '#8dbb6c', far: '#a9cd90', grass: '#a3c974', sky: ['#a8dcea', '#e6f5ec'] },
  summer: { leaf: '#6ba35a', far: '#8fbd85', grass: '#8fbb62', sky: ['#8fd0ea', '#e2f4f0'] },
  autumn: { leaf: '#e0913f', far: '#d9b06a', grass: '#c2b063', sky: ['#b6d6df', '#fbecd0'] },
  winter: { leaf: '#b5cbd8', far: '#c9dbe6', grass: '#eef4f9', sky: ['#b4cfe2', '#f0f4f6'] },
} as const

/** Краєвид за вікном: те саме подвір'я здалеку */
function outside(c: Ctx, x: number, y: number, w: number, h: number, { season, night }: SceneLook) {
  const s = SEASON[season]
  c.fillStyle = night ? down(c, y, y + h, '#1f2c5c', '#4a5a91', '#8a7fa6') : down(c, y, y + h, s.sky[0], s.sky[1])
  c.fillRect(x, y, w, h)
  const dim = (col: string) => (night ? mix(shade(col, 0.55), '#26356b', 0.45) : col)
  if (night) {
    dots(c, 26, 4, [x, y, w, h * 0.5], ['#ffffff', '#ffeebc'], [0.6, 1.3], 1)
    fill(c, oval(x + w * 0.78, y + 26, 30), glow(c, x + w * 0.78, y + 26, 30, 'rgba(255,246,210,.55)', 'rgba(255,246,210,0)'))
    fill(c, oval(x + w * 0.78, y + 26, 11), '#fff6d8')
  } else for (const [cx, cy, q] of [[0.2, 22, 1], [0.66, 30, 0.8]] as const) for (const [dx, dy, r] of [[-14, 3, 8], [0, 0, 11], [13, 3, 8]]) fill(c, oval(x + w * cx + dx * q, y + cy + dy * q, r * q * 1.2, r * q * 0.8), 'rgba(255,255,255,.85)')
  const hill = (yy: number, a: number, col: string) => fill(c, blob([[x - 20, y + h + 20], [x - 10, y + yy], [x + w * 0.3, y + yy - a], [x + w * 0.65, y + yy + a * 0.4], [x + w + 20, y + yy - a * 0.8], [x + w + 20, y + h + 20]]), col)
  hill(h * 0.6, 12, dim(s.far))
  // Далека теплиця
  const gx = x + w * 0.24
  const gy = y + h * 0.82
  const g = poly([[gx - 34, gy], [gx - 34, gy - 26], [gx, gy - 46], [gx + 34, gy - 26], [gx + 34, gy]])
  fill(c, g, night ? down(c, gy - 46, gy, '#ffe7a0', '#f7c565') : down(c, gy - 46, gy, '#eefaf4', '#b5ddcf'))
  inside(c, g, () => foliage(c, [{ x: gx - 18, y: gy, r: 11 }, { x: gx + 4, y: gy + 1, r: 13 }, { x: gx + 24, y: gy, r: 10 }], night ? '#8a8a4a' : '#6ea070', 5, { dab: 3, width: 1 }))
  for (const k of [-17, 0, 17]) line(c, poly([[gx + k, gy], [gx + k, gy - 46 + Math.abs(k) * 0.6]], false), 1.6, '#f6fbf4')
  line(c, g, 2.4, dim('#4f7f6c'))
  line(c, poly([[gx - 34, gy - 26], [gx + 34, gy - 26]], false), 1.6, dim('#4f7f6c'))
  hill(h * 0.83, 5, dim(s.grass))
  // Дерево й паркан
  const tx = x + w * 0.72
  line(c, blob([[tx, y + h], [tx + 2, y + h * 0.7], [tx - 2, y + h * 0.5]], false), 8, dim('#7a5840'))
  if (season !== 'winter') foliage(c, [{ x: tx - 20, y: y + h * 0.48, r: 18 }, { x: tx + 18, y: y + h * 0.46, r: 19 }, { x: tx - 2, y: y + h * 0.32, r: 21 }], dim(s.leaf), 8, { dab: 3.6, width: 1.4, accents: season === 'spring' ? ['#fbd3dc', '#fff0f3'].map(dim) : undefined, accentEvery: 2 })
  else for (const [bx, by] of [[-24, 0.36], [20, 0.32], [-6, 0.24], [30, 0.5]]) line(c, blob([[tx, y + h * 0.62], [tx + bx * 0.5, y + h * (by + 0.12)], [tx + bx, y + h * by]], false), 3, dim('#8a6d58'))
  for (let px = x + w * 0.42; px < x + w; px += 13) {
    const p = poly([[px, y + h], [px, y + h * 0.82], [px + 4, y + h * 0.77], [px + 8, y + h * 0.82], [px + 8, y + h]])
    fill(c, p, dim('#fffaf0'))
    line(c, p, 1.2, dim('#a89a88'))
  }
  fill(c, box(x + w * 0.4, y + h * 0.88, w * 0.6, 4), dim('#fffaf0'))
  if (season === 'winter') dots(c, 40, 12, [x, y, w, h], ['#ffffff'], [1, 2.2], 1)
}

function shopWindow(c: Ctx, o: SceneLook) {
  const [x, y, w, h] = [34, 36, 212, 116]
  fill(c, box(x - 13, y - 13, w + 30, h + 30, 6), 'rgba(70,40,30,.16)')
  slab(c, x - 11, y - 11, w + 22, h + 20, '#fbf3e0', { r: 5, depth: 0.2 })
  const view = box(x, y, w, h, 3)
  inside(c, view, () => {
    outside(c, x, y, w, h, o)
    fill(c, poly([[x + 20, y], [x + 54, y], [x + 8, y + h], [x - 26, y + h]]), 'rgba(255,255,255,.14)')
    fill(c, poly([[x + 64, y], [x + 74, y], [x + 28, y + h], [x + 18, y + h]]), 'rgba(255,255,255,.12)')
    c.fillStyle = down(c, y, y + 16, 'rgba(60,40,50,.3)', 'rgba(60,40,50,0)')
    c.fillRect(x, y, w, 16)
  })
  line(c, view, 2, '#6b5a48')
  for (const k of [1 / 3, 2 / 3]) slab(c, x + w * k - 3, y, 6, h, '#fbf3e0', { r: 0, width: 1.5 })
  slab(c, x, y + 34, w, 5, '#fbf3e0', { r: 0, width: 1.5 })
  if (o.season === 'winter') for (const k of [0, 1, 2]) snowCap(c, x + 2 + (w / 3) * k, y + h + 1, w / 3 - 5, 7, k + 2)
  wood(c, x - 18, y + h + 3, w + 36, 11, { color: PAL.woodLight })
  // Ламбрекен у смужку
  const n = 9
  const fw = (w + 24) / n
  for (let i = 0; i < n; i++) {
    const fx = x - 12 + i * fw
    solid(c, box(fx, y - 18, fw, 34, [0, 0, fw / 2, fw / 2]), i % 2 ? '#fff3d8' : '#d9775a', [fx, y - 18, fw, 34], { width: 1.6, depth: 0.24 })
  }
  wood(c, x - 18, y - 23, w + 36, 8, { color: PAL.woodDark, r: 4 })
}

function frame(c: Ctx, x: number, y: number, w: number, h: number, color: string, draw: () => void) {
  fill(c, box(x + 3, y + 5, w, h, 2), 'rgba(70,40,30,.2)')
  slab(c, x, y, w, h, color, { r: 2, width: 2 })
  const paper = box(x + 5, y + 5, w - 10, h - 10)
  fill(c, paper, '#fff8e6')
  line(c, paper, 1, shade(color, 0.6))
  inside(c, paper, draw)
  fill(c, poly([[x + 8, y + 5], [x + w * 0.5, y + 5], [x + 5, y + h * 0.6], [x + 5, y + 8]]), 'rgba(255,255,255,.22)')
}

/** Ботанічні аркуші й годинник праворуч від шафи */
function wallThings(c: Ctx) {
  frame(c, 888, 92, 44, 58, '#8a5a33', () => {
    decorPlant(c, 910, 134, 0.5, 'opuntia', { pot: '#b98a5c' })
    label(c, 'Opuntia', 910, 140, 5.5, '#7a6a52', { italic: true })
  })
  frame(c, 940, 74, 42, 50, '#4f7a6c', () => {
    for (let i = 0; i < 9; i++) leaf(c, 961, 96, 13, 7, (i / 9) * TAU, i % 2 ? '#8db597' : '#a7c9a0', { width: 0.8, tip: '#e2a08e' })
    label(c, 'Echeveria', 961, 115, 5.2, '#7a6a52', { italic: true })
  })
  // Годинник
  fill(c, oval(913, 60, 22), 'rgba(70,40,30,.2)')
  solid(c, oval(910, 56, 21), '#c08a4a', [889, 35, 42, 42], { width: 2.4 })
  fill(c, oval(910, 56, 16), '#fff8e4')
  line(c, oval(910, 56, 16), 1.2, '#7a5535')
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fill(c, oval(910 + Math.cos(a) * 12.6, 56 + Math.sin(a) * 12.6, i % 3 ? 0.8 : 1.5), '#6a4a34') }
  line(c, poly([[910, 56], [917, 50]], false), 2.4, INK)
  line(c, poly([[910, 56], [909, 44]], false), 1.7, INK)
  fill(c, oval(910, 56, 2), '#d9662f')
}

function wall(c: Ctx, o: SceneLook) {
  const r = random(9)
  c.fillStyle = down(c, 0, WALL, shade(PAPER, 0.16), PAPER, tint(PAPER, 0.2))
  c.fillRect(0, 0, SHOP_W, WALL)
  // Шпалери: гілочки в шаховому порядку
  for (let j = 0; j < 6; j++) for (let i = 0; i < 30; i++) at(c, i * 36 + (j % 2) * 18, 18 + j * 27, () => {
    line(c, blob([[0, 9], [1, 0], [0, -9]], false), 1, '#c5b98a')
    for (const [ly, a] of [[5, -0.6], [5, -2.5], [-1, -0.7], [-1, -2.4], [-7, -1.57]]) at(c, 0, ly, () => fill(c, oval(4.4, 0, 4, 1.8), j % 2 ? '#d9cf9f' : '#dcc79a'), 1, a)
  }, 1, (r() - 0.5) * 0.3)
  // Панелі знизу
  const top = 158
  c.fillStyle = down(c, top, WALL, tint(PANEL, 0.08), PANEL, shade(PANEL, 0.18))
  c.fillRect(0, top, SHOP_W, WALL - top)
  for (let x = 14; x < SHOP_W; x += 54) {
    fill(c, box(x, top + 9, 44, 28, 3), shade(PANEL, 0.1))
    line(c, box(x, top + 9, 44, 28, 3), 1.6, shade(PANEL, 0.5))
    line(c, poly([[x + 2, top + 36], [x + 43, top + 36], [x + 43, top + 11]], false), 1.4, tint(PANEL, 0.35))
  }
  slab(c, -6, top - 4, SHOP_W + 12, 9, TRIM, { r: 0, width: 1.8, depth: 0.15 })
  slab(c, -6, WALL - 11, SHOP_W + 12, 12, TRIM, { r: 0, width: 1.8, depth: 0.15 })
  shopWindow(c, o)
  wallThings(c)
  // Балка під стелею
  wood(c, -6, -6, SHOP_W + 12, 20, { color: PAL.woodDark, size: 10, seed: 6 })
  c.fillStyle = down(c, 14, 34, 'rgba(60,35,30,.28)', 'rgba(60,35,30,0)')
  c.fillRect(0, 14, SHOP_W, 20)
}

function rug(c: Ctx, x: number, y: number) {
  castShadow(c, x + 4, y + 5, 152, 66, 0.28)
  for (let i = 0; i < 84; i++) { const a = (i / 84) * TAU; line(c, poly([[x + Math.cos(a) * 140, y + Math.sin(a) * 57], [x + Math.cos(a) * 149, y + Math.sin(a) * 62]], false), 1.8, '#e7d8b6') }
  for (const [a, b, col] of [[142, 58, '#86a796'], [128, 51, '#efe1c0'], [120, 47.5, '#86a796'], [98, 38, '#dcb388'], [92, 35.5, '#efe1c0'], [60, 22, '#86a796'], [54, 19.5, '#e9d6ae']] as const) fill(c, oval(x, y, a, b), col)
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; at(c, x + Math.cos(a) * 109, y + Math.sin(a) * 42.5, () => fill(c, poly([[0, -3.6], [5, 0], [0, 3.6], [-5, 0]]), '#f3e7c9')) }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; fill(c, oval(x + Math.cos(a) * 76, y + Math.sin(a) * 29, 7, 3, a), '#9dbba4') }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; fill(c, oval(x + Math.cos(a) * 20, y + Math.sin(a) * 7.4, 15, 4.4, Math.atan2(Math.sin(a) * 0.4, Math.cos(a))), '#9dbba4') }
  inside(c, oval(x, y, 142, 58), () => {
    c.strokeStyle = 'rgba(80,50,40,.07)'
    c.lineWidth = 1
    c.beginPath()
    for (let k = y - 58; k < y + 58; k += 3) { c.moveTo(x - 142, k); c.lineTo(x + 142, k) }
    c.stroke()
  })
  line(c, oval(x, y, 142, 58), 1.8, '#5d7a6c')
}

function floor(c: Ctx, o: SceneLook) {
  const base = '#d9bd92'
  planks(c, 0, WALL, SHOP_W, SHOP_H - WALL, { size: 25, color: base, seed: 21, gap: 1.2 })
  // Стики дощок
  const r = random(5)
  for (let i = 0; i < 22; i++) for (let k = 0; k < 4; k++) {
    const x = r() * SHOP_W
    c.fillStyle = alpha(shade(base, 0.9), 0.4)
    c.fillRect(x, WALL + i * 25, 1.5, 24)
    for (const d of [-5, 6]) fill(c, oval(x + d, WALL + i * 25 + 12, 1.1), alpha(shade(base, 0.9), 0.45))
  }
  c.fillStyle = 'rgba(255,218,158,.22)'
  c.fillRect(0, WALL, SHOP_W, SHOP_H - WALL)
  c.fillStyle = glow(c, 430, 480, 620, 'rgba(255,240,196,.34)', 'rgba(255,226,170,.08)', 'rgba(110,60,60,.2)')
  c.fillRect(0, WALL, SHOP_W, SHOP_H - WALL)
  c.fillStyle = down(c, WALL, WALL + 46, 'rgba(60,35,45,.36)', 'rgba(60,35,45,.1)', 'rgba(60,35,45,0)')
  c.fillRect(0, WALL, SHOP_W, 46)
  for (const [a, b] of [[12, 70], [SHOP_W - 12, SHOP_W - 70]]) {
    c.fillStyle = across(c, a, b, 'rgba(60,35,45,.22)', 'rgba(60,35,45,0)')
    c.fillRect(Math.min(a, b), WALL, 58, SHOP_H)
  }
  rug(c, 500, 566)
  // Сонце з вікна на підлозі
  if (!o.night) for (let i = 0; i < 3; i++) for (const [y0, y1] of [[386, 424], [430, 500]]) {
    const x = 176 + i * 62 + (y0 - 386) * 0.62
    const k = (y1 - y0) * 0.62
    fill(c, poly([[x, y0], [x + 54, y0], [x + 54 + k, y1], [x + k, y1]]), down(c, 386, 500, 'rgba(255,247,210,.5)', 'rgba(255,247,210,.2)'))
  }
}

/** Передня стіна в розрізі, двері й килимок */
function front(c: Ctx, o: SceneLook) {
  const s = SEASON[o.season]
  const [a, b] = DOOR
  c.fillStyle = o.night ? '#4a5a86' : s.grass
  c.fillRect(a, FRONT, b - a, 40)
  wood(c, a, FRONT - 2, b - a, 12, { color: '#a98a68', r: 0 })
  castShadow(c, 502, 712, 74, 20, 0.26)
  for (const [x0, x1] of [[441, 434], [559, 566]]) for (let i = 0; i < 24; i++) line(c, poly([[x0, 691.5 + i * 1.6], [x1, 692 + i * 1.6]], false), 1, '#c79a5e')
  slab(c, 440, 690, 120, 40, '#b98b54', { r: 3, width: 2, depth: 0.15, detail: () => dots(c, 260, 3, [440, 690, 120, 40], ['#a57843', '#cda06a', '#96693a'], [0.8, 1.6]) })
  line(c, box(446, 695, 108, 30, 2), 1.8, '#5e7a5c')
  label(c, 'ВІТАЄМО', 500, 711, 16, '#43553d')
  const ledge = (x: number, w: number) => {
    c.fillStyle = down(c, FRONT - 20, FRONT, 'rgba(60,35,45,0)', 'rgba(60,35,45,.2)')
    c.fillRect(x, FRONT - 20, w, 20)
    c.fillStyle = PANEL
    c.fillRect(x, FRONT + 8, w, 30)
    c.fillStyle = 'rgba(40,30,50,.2)'
    c.fillRect(x, FRONT + 8, w, 7)
    slab(c, x, FRONT, w, 9, TRIM, { r: 0, width: 2, depth: 0.12 })
  }
  ledge(-4, a + 4)
  ledge(b, SHOP_W - b + 4)
  // Бічні стіни в розрізі
  for (const x of [0, SHOP_W - 12]) slab(c, x - 2, -4, 16, SHOP_H + 8, TRIM, { r: 0, width: 2, depth: 0.1 })
}

export function paintShopBack(c: Ctx, o: SceneLook) {
  floor(c, o)
  floorShine(c, o, SHOP_W, WALL, SHOP_H)
  wall(c, o)
  front(c, o)
  ceilingHerbs(c)
  const pegs: P2[] = [[12, 12], [200, 14], [388, 12], [612, 12], [790, 14], [988, 12]]
  stringLights(c, pegs, 9, o.night)
  for (const x of [448, 606]) pendantLamp(c, x, 43, 10, 0.78, o.night)
}

/** Вечір: теплі кола світла від ламп */
export const shopNight = () => nightfall(SHOP_W, SHOP_H, [
  { x: 350, y: 100, r: 190, flat: 0.8, power: 0.5 }, { x: 448, y: 110, r: 190, power: 0.85 }, { x: 606, y: 110, r: 190, power: 0.85 },
  { x: 527, y: 340, r: 270, flat: 0.7, power: 0.8 }, { x: 785, y: 130, r: 150, power: 0.75 }, { x: 44, y: 560, r: 190, flat: 0.95, power: 0.95 },
  { x: 150, y: 250, r: 190, flat: 0.8, power: 0.5 }, { x: 850, y: 420, r: 200, flat: 0.8, power: 0.55 }, { x: 510, y: 590, r: 270, flat: 0.6, power: 0.55 }, { x: 830, y: 660, r: 170, flat: 0.7, power: 0.35 },
])
