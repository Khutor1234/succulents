/** Теплиця зовні: чотири розміри — від маленької з грядками поруч до оранжереї з куполом. Двері завжди на тому самому місці. */
import { INK, across, alpha, blob, box, clamp, down, fill, glow, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import type { Ctx, P2 } from './ink'
import { TAU, at, crate, decorPlant, dots, floorShadow, foliage, inkFor, label, lantern, leaf, panel, potStack, slab, snowCap, stringLights, wood } from './props'
import type { DecorKind } from './props'
import type { SceneLook } from './scene'
import { METAL as GREEN, bricks, glassPane, icicles } from './yardHouses'
import { FRAME_PAINT, type GreenhouseFrame } from './greenhouseLook'

type Look = SceneLook & { level: number; size?: 1 | 2 | 3 | 4; /** колір рам; без нього — світлі рами з зеленою оздобою */ frame?: GreenhouseFrame }
const KINDS: readonly DecorKind[] = ['aloe', 'cactus', 'rosette', 'opuntia', 'jade', 'trail', 'snake', 'barrel', 'euphorbia']
const POTS = ['#c96f45', '#e9dcc3', '#5f95a8', '#d88e8a', '#e0a94b'] as const
const GOLD = '#e3bd62'
const CX = 304

/** Кольори рам поточного малюнка (задає greenhouseFacade) */
let TRIM = GREEN
let BAR = '#e9f2e6'
let DOOR = '#e6efe2'
let PORCH: string | null = null
let COLUMN: string | null = null
function bar(c: Ctx, a: P2, b: P2, w: number) {
  const p = poly([a, b], false)
  line(c, p, w + 2, inkFor(TRIM))
  line(c, p, w, BAR)
}
const gleams = (c: Ctx, x0: number, x1: number, y0: number, y1: number, a = 0.28) => {
  for (let x = x0 + 20; x < x1; x += 92) for (const [d, w] of [[0, 26], [34, 7]]) fill(c, poly([[x + d + 40, y0], [x + d + 40 + w, y0], [x + d + w - 10, y1], [x + d - 10, y1]]), `rgba(255,255,255,${a})`)
}
const finial = (c: Ctx, x: number, y: number, s = 1) => at(c, x, y, () => {
  slab(c, -4, -12, 8, 14, TRIM, { r: 2 })
  solid(c, oval(0, -17, 6), GOLD, [-6, -23, 12, 12], { width: 1.8 })
  line(c, poly([[0, -23], [0, -31]], false), 2.2, GOLD)
}, s)

/** Скляна стіна з рослинами на цегляному низі: від x0 до x1 */
function glassWall(c: Ctx, o: Look, x0: number, x1: number, eave: number, arched = false) {
  const { night } = o
  const w = x1 - x0
  glassPane(c, box(x0, eave, w, -46 - eave), eave, -46, night, () => {
    c.fillStyle = night ? 'rgba(150,96,50,.25)' : down(c, eave, -46, 'rgba(70,120,110,.12)', 'rgba(50,90,80,.34)')
    c.fillRect(x0, eave, w, -46 - eave)
    c.fillStyle = '#9a7450'
    c.fillRect(x0, -122, w, 5)
    fill(c, box(x0, -117, w, 8), 'rgba(60,40,40,.22)')
    const n = Math.floor(w / 34)
    const full = Math.min(1, 0.45 + o.level * 0.07)
    for (let i = 0; i < n; i++) if ((i * 7) % n < n * full) decorPlant(c, x0 + 20 + i * 34, -122, 0.62, KINDS[(i * 4 + 2) % 9], { pot: POTS[(i + 2) % 5], seed: i + 3 })
    for (let i = 0; i < n; i++) decorPlant(c, x0 + 19 + i * 34, -42, 0.86, KINDS[(i * 2 + 1) % 9], { pot: POTS[i % 5], seed: i + 8, bloom: '#f2b04a' })
    for (let x = x0 + 56; x < x1 - 30; x += 120) {
      line(c, poly([[x, eave], [x, eave + 12]], false), 1.6, '#4a4038')
      fill(c, oval(x, eave + 18, 46), glow(c, x, eave + 18, 46, `rgba(255,250,200,${night ? 0.9 : 0.4})`, 'rgba(255,230,140,0)'))
      fill(c, oval(x, eave + 17, 6, 7), night ? '#fffbe0' : '#f6ecc8')
    }
    gleams(c, x0, x1, eave, -46, 0.24)
    fill(c, box(x0, eave, w, 16), down(c, eave, eave + 16, 'rgba(40,60,60,.3)', 'rgba(40,60,60,0)'))
  })
  bricks(c, x0, -46, w, 46, o.size === 4 ? '#c08a6c' : undefined)
  fill(c, box(x0, -12, w, 12), down(c, -12, 0, 'rgba(60,50,50,0)', 'rgba(60,50,50,.35)'))
  slab(c, x0 - 5, -52, w + 10, 9, '#efe6d2', { r: 2 })
  const step = w / Math.round(w / 50)
  if (arched) for (let x = x0; x < x1 - 1; x += step) {
    const p = new Path2D()
    p.ellipse(x + step / 2, eave + 24, step / 2 - 2, 22, 0, Math.PI, TAU)
    line(c, p, 5, inkFor(TRIM))
    line(c, p, 2.8, BAR)
  }
  for (let i = 0, x = x0; x <= x1 + 1; i++, x += step) bar(c, [x, eave], [x, -52], i % 4 ? 2.6 : 5)
  for (const y of [-148, -100]) bar(c, [x0, y], [x1, y], 2)
}
/** Схил даху зі скла між гребенем і карнизом */
function glassRoof(c: Ctx, o: Look, x0: number, x1: number, eave: number, ridge: number) {
  const s = (eave - ridge) * 0.4
  glassPane(c, poly([[x0 - 10, eave], [x0 + s - 10, ridge], [x1 - s + 10, ridge], [x1 + 10, eave]]), ridge, eave, o.night, () => {
    const r = random(4)
    for (let x = x0; x < x1 + 20; x += 34) fill(c, oval(x, eave + 8 - r() * 12, 26, 14 + r() * 18), alpha(r() < 0.6 ? '#6f9f73' : '#8fb58a', 0.6))
    gleams(c, x0, x1, ridge, eave, 0.34)
  })
  const n = Math.round((x1 - x0) / 46)
  const top = (k: number): P2 => [x0 + s - 10 + k * (x1 - x0 - 2 * s + 20), ridge]
  const low = (k: number): P2 => [x0 - 10 + k * (x1 - x0 + 20), eave]
  for (let i = 1; i < n; i++) bar(c, top(i / n), low(i / n), 2.2)
  for (const k of [0.36, 0.7]) bar(c, [x0 - 10 + s * (1 - k), ridge + (eave - ridge) * k], [x1 + 10 - s * (1 - k), ridge + (eave - ridge) * k], 1.8)
  bar(c, low(0), top(0), 4.6)
  bar(c, low(1), top(1), 4.6)
  slab(c, x0 + s - 20, ridge - 7, x1 - x0 - 2 * s + 40, 9, TRIM, { r: 3 })
  slab(c, x0 - 14, eave - 5, x1 - x0 + 28, 10, TRIM, { r: 3 })
}
const cresting = (c: Ctx, x0: number, x1: number, y: number) => {
  for (let x = x0 + 8; x < x1 - 4; x += 19) { line(c, oval(x, y - 5, 6, 5), 2.2, TRIM); fill(c, oval(x + 9.5, y - 5, 1.8), GOLD) }
}
/** Скляний купол на барабані */
function dome(c: Ctx, o: Look, x: number, y: number, rx: number, h: number, ribs: number) {
  const shape = new Path2D()
  shape.moveTo(x - rx, y)
  shape.bezierCurveTo(x - rx * 1.04, y - h * 0.62, x - rx * 0.5, y - h * 0.93, x, y - h)
  shape.bezierCurveTo(x + rx * 0.5, y - h * 0.93, x + rx * 1.04, y - h * 0.62, x + rx, y)
  shape.closePath()
  glassPane(c, shape, y - h, y, o.night, () => {
    for (let i = -3; i < 4; i++) for (let k = 0; k < 2; k++) leaf(c, x, y + 4, rx * 0.85, rx * 0.2, -1.57 + i * 0.36 + k * 0.14, i % 2 ? '#6f9f73' : '#8fb58a', { width: 0.8 })
    fill(c, blob([[x - rx * 0.72, y - h * 0.2], [x - rx * 0.6, y - h * 0.6], [x - rx * 0.24, y - h * 0.84], [x - rx * 0.42, y - h * 0.5], [x - rx * 0.5, y - h * 0.12]]), 'rgba(255,255,255,.5)')
  })
  inside(c, shape, () => {
    for (let i = 1; i < ribs; i++) {
      const k = (i / ribs) * 2 - 1
      const p = new Path2D()
      p.moveTo(x + rx * k, y)
      p.bezierCurveTo(x + rx * 1.04 * k, y - h * 0.62, x + rx * 0.5 * k, y - h * 0.93, x, y - h)
      line(c, p, 4, inkFor(TRIM))
      line(c, p, 2.2, BAR)
    }
    for (const k of [0.34, 0.66]) { const p = new Path2D(); p.ellipse(x, y - h * k + 5, rx * (1.02 - k * 0.42), 7, 0, Math.PI, TAU); line(c, p, 3.6, inkFor(TRIM)); line(c, p, 1.9, BAR) }
  })
  line(c, shape, 6, inkFor(TRIM))
  line(c, shape, 3.4, BAR)
  slab(c, x - rx - 8, y - 5, rx * 2 + 16, 10, TRIM, { r: 3 })
  for (let i = 0; i < rx / 7; i++) fill(c, oval(x - rx + 4 + i * 14, y, 2), GOLD)
  if (o.season === 'winter') at(c, x, y - h * 0.8, () => snowCap(c, -rx * 0.56, 8, rx * 1.12, h * 0.26, 4))
  finial(c, x, y - h + 4, rx > 70 ? 1.15 : 0.8)
}
/** Ґанок із дверима — однаковий у всіх розмірів */
function porch(c: Ctx, o: Look, color = TRIM) {
  const { night, season } = o
  const [l, r, pe, pk] = [238, 370, -188, -252]
  fill(c, poly([[l + 8, 0], [l + 8, pe], [CX, pk], [r + 16, pe], [r + 16, 0]]), 'rgba(40,40,60,.22)')
  const gable = poly([[l, 0], [l, pe], [CX, pk], [r, pe], [r, 0]])
  fill(c, gable, across(c, l, r, '#fbfaf0', '#eef3e8', '#d5ddd0'))
  line(c, gable, 3, inkFor(TRIM))
  const win = poly([[l + 16, pe - 2], [CX, pk + 18], [r - 16, pe - 2]])
  glassPane(c, win, pk, pe, night, () => {
    const cols = ['#e58c7a', '#f2c25a', '#7fb88a', '#6fb0c4', '#c79bc6']
    if ((o.size ?? 1) > 2) for (let i = 0; i < 5; i++) { const a = (k: number): P2 => [CX + Math.cos(Math.PI + (k / 5) * Math.PI) * 70, pe - 2 + Math.sin(Math.PI + (k / 5) * Math.PI) * 60]; fill(c, poly([[CX, pe - 2], a(i), a(i + 1)]), alpha(cols[i], 0.8)) }
  })
  line(c, win, 2, inkFor(TRIM))
  for (let i = 0; i < 5; i++) { const a = Math.PI + ((i + 0.5) / 5) * Math.PI; line(c, poly([[CX, pe - 2], [CX + Math.cos(a) * 48, pe - 2 + Math.sin(a) * 40]], false), 2, TRIM) }
  for (const s of [-1, 1]) solid(c, poly([[CX, pk - 10], [CX + s * 78, pe + 2], [CX + s * 78, pe + 14], [CX, pk + 4]]), color, [226, pk - 10, 156, 80], { width: 2.4 })
  solid(c, oval(CX, pk - 12, 7), GOLD, [297, pk - 19, 14, 14], { width: 2 })
  slab(c, 250, -172, 108, 172, color, { r: [8, 8, 0, 0], width: 2.6 })
  for (const d of [0, 1]) {
    const x = 257 + d * 48
    slab(c, x, -164, 46, 162, DOOR, { r: 2, width: 1.8, depth: 0.2 })
    const g = box(x + 6, -156, 34, 98, 2)
    glassPane(c, g, -156, -58, night, () => {
      decorPlant(c, x + 10 + d * 24, -56, 0.8, d ? 'aloe' : 'opuntia', { pot: '#c96f45' })
      fill(c, poly([[x + 22, -156], [x + 34, -156], [x + 16, -58], [x + 4, -58]]), 'rgba(255,255,255,.35)')
    })
    line(c, g, 1.8, inkFor(TRIM))
    bar(c, [x + 23, -156], [x + 23, -58], 1.6)
    bar(c, [x + 6, -108], [x + 40, -108], 1.6)
    panel(c, x + 6, -50, 34, 40, '#cfdccb')
    slab(c, d ? x + 3 : x + 38, -96, 5, 20, '#d9b25c', { r: 2, width: 1.4 })
  }
  at(c, CX, -128, () => {
    const cols = { spring: ['#8fbf75', '#f3a9bd'], summer: ['#6fa35a', '#f2c25a'], autumn: ['#c98a3e', '#c94f2e'], winter: ['#4f8069', '#d9483c'] }[season]
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; leaf(c, Math.cos(a) * 12, Math.sin(a) * 12, 11, 7, a + 1.1, i % 4 ? cols[0] : tint(cols[0], 0.2), { width: 0.8 }) }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; fill(c, oval(Math.cos(a) * 15, Math.sin(a) * 15, 3), cols[1]); line(c, oval(Math.cos(a) * 15, Math.sin(a) * 15, 3), 0.9, shade(cols[1], 0.6)) }
  })
  slab(c, 240, -8, 128, 10, '#cfc4ae', { r: 3 })
  lantern(c, 384, -108, 0.8, night)
  if (season === 'winter') for (const s of [-1, 1]) at(c, CX + s * 40, (pk + pe) / 2 - 4, () => snowCap(c, -44, 2, 88, 11, 4), 1, s * 0.69)
}
/** Виткі троянди по куту: низ у (x, 0) */
function climber(c: Ctx, o: Look, x: number, h: number, s: 1 | -1, seed: number) {
  if (o.season === 'winter') return
  const r = random(seed)
  const green = o.season === 'autumn' ? '#c98a3e' : '#6da058'
  line(c, blob([[x, 0], [x + s * 5, -h * 0.4], [x - s * 3, -h * 0.7], [x + s * 10, -h]], false), 4, '#7a5a40')
  const balls = Array.from({ length: 9 }, (_, i) => ({ x: x + s * (4 + Math.sin(i * 1.4) * 7), y: -10 - (i * h) / 8.6, r: 15 - i * 0.8 + r() * 3 }))
  foliage(c, balls, green, seed, { dab: 3.6, width: 1.6, accents: ['#f3a7b4', '#fff0ee', '#e8738c'], accentEvery: 6 })
}
/** Грядки й парничок на місці, куди теплиця ще виросте */
function kitchenGarden(c: Ctx, o: Look) {
  const snow = o.season === 'winter'
  for (const [i, y] of [-58, -18].entries()) {
    const [x, w] = [-18 + i * 4, 132]
    floorShadow(c, x, y + 4, w, 24, 0.26)
    fill(c, box(x, y - 22, w, 20), snow ? '#f3f7fb' : '#75533e')
    if (!snow) {
      dots(c, 60, i + 2, [x, y - 22, w, 18], ['#5d4232', '#97755a', '#b39a7c'], [1, 2.4])
      for (let k = 0; k < 7; k++) {
        const px = x + 14 + k * 17.5
        if (i) for (const a of [-2.5, -1.9, -1.57, -1.2, -0.6]) leaf(c, px, y - 6, 17, 9, a, k % 2 ? '#8dbb68' : '#a9b86a', { width: 1 })
        else { for (const a of [-2.1, -1.57, -1]) leaf(c, px, y - 8, 22, 5, a, '#6fa35a', { width: 0.9 }); if (o.season !== 'spring') solid(c, oval(px, y - 10, 5), '#e2684a', [px - 5, y - 15, 10, 10], { width: 1.3 }) }
      }
    } else snowCap(c, x + 4, y - 12, w - 8, 12, i + 3)
    wood(c, x - 3, y - 6, w + 6, 13, { color: '#c08a58', size: 7, seed: i + 40 })
  }
  // Табличка з назвою грядки
  slab(c, 92, -112, 5, 40, '#b27744', { r: 1, width: 1.6 })
  slab(c, 66, -124, 56, 20, '#fff6df', { r: 3, width: 1.8, depth: 0.14 })
  label(c, 'грядка', 94, -113.5, 13, '#4f7a52', { italic: true })
  crate(c, -22, -82, 40, 24, { color: '#c9955e', slats: 2 })
  potStack(c, 40, -84, 24, 3)
}

/** Низ ліворуч у (0, 0); до 400 завширшки, двері — посередині на x = 304 */
export function greenhouseFacade(c: Ctx, o: Look) {
  const paint = o.frame && o.frame !== 'white' ? FRAME_PAINT[o.frame] : null
  TRIM = paint?.trim ?? GREEN
  BAR = paint?.bar ?? '#e9f2e6'
  DOOR = paint?.door ?? '#e6efe2'
  PORCH = paint?.trim ?? null
  COLUMN = paint?.bar ?? null
  const size = o.size ?? 1
  const { night, season } = o
  const snow = season === 'winter'
  const lvl = clamp(o.level, 1, 10)
  if (size === 1) {
    kitchenGarden(c, o)
    floorShadow(c, 134, 0, 268, 40, 0.4)
    glassRoof(c, o, 134, 400, -180, -266)
    glassWall(c, o, 134, 400, -180)
    slab(c, 120, -185, 294, 10, TRIM, { r: 3 })
    porch(c, o)
    if (snow) { snowCap(c, 166, -268, 208, 16, 3); snowCap(c, 124, -182, 100, 14, 2); icicles(c, 126, -175, 108, 5) }
    if (lvl >= 2) stringLights(c, [[124, -176], [236, -176]], 7, night)
    return
  }
  floorShadow(c, 0, 0, 404, 40, 0.42)
  if (size === 2) {
    glassRoof(c, o, 0, 400, -196, -306)
    cresting(c, 30, 374, -308)
    for (const x of [26, 374]) finial(c, x, -306, 0.9)
    const vent = poly([[150, -294], [222, -294], [228, -320], [144, -320]])
    fill(c, vent, night ? '#ffe9a6' : '#e2f5f0')
    line(c, vent, 4.4, inkFor(TRIM))
    line(c, vent, 2.2, BAR)
    glassWall(c, o, 0, 400, -196)
    slab(c, -14, -201, 428, 10, TRIM, { r: 3 })
    porch(c, o)
    climber(c, o, 2, 130, 1, 5)
    stringLights(c, [[-8, -192], [116, -192], [232, -192]], 7, night)
    if (snow) { snowCap(c, 18, -310, 364, 20, 3); for (const [x, w] of [[-12, 60], [70, 90], [196, 40]] as const) snowCap(c, x, -198, w, 16, w); icicles(c, -10, -191, 240, 5) }
    return
  }
  if (size === 3) {
    // Ліхтар-надбудова на гребені
    glassPane(c, box(96, -352, 208, 46), -352, -306, night, () => gleams(c, 90, 300, -352, -300, 0.35))
    for (let i = 0; i <= 8; i++) bar(c, [96 + i * 26, -352], [96 + i * 26, -306], 2.4)
    glassRoof(c, o, 96, 304, -350, -384)
    cresting(c, 100, 300, -388)
    for (const x of [100, 300]) finial(c, x, -386, 0.9)
    glassRoof(c, o, 0, 400, -206, -310)
    glassWall(c, o, 0, 400, -206, true)
    slab(c, -16, -212, 432, 12, TRIM, { r: 3, detail: () => { for (let i = 0; i < 21; i++) fill(c, oval(-6 + i * 21, -206, 2.4), GOLD) } })
    for (const x of [-6, 394]) { slab(c, x - 6, -206, 13, 206, (COLUMN ?? '#f3eedb'), { r: 1, width: 2, depth: 0.4 }); slab(c, x - 9, -214, 19, 9, GOLD, { r: 2, width: 1.8 }) }
    porch(c, o, (PORCH ?? '#3f7565'))
    climber(c, o, 8, 190, 1, 5)
    climber(c, o, 392, 96, -1, 9)
    stringLights(c, [[2, -198], [120, -198], [232, -198]], 8, night)
    if (snow) { snowCap(c, 108, -390, 184, 16, 3); snowCap(c, 46, -312, 60, 14, 4); snowCap(c, 300, -312, 54, 14, 4); for (const [x, w] of [[-14, 70], [80, 110]] as const) snowCap(c, x, -208, w, 15, w); icicles(c, -10, -200, 240, 5) }
    return
  }
  // Оранжерея: павільйон ліворуч, крило й ротонда з куполом над входом
  const drum = (x0: number, x1: number, y0: number, y1: number) => {
    glassPane(c, box(x0, y0, x1 - x0, y1 - y0), y0, y1, night, () => gleams(c, x0 - 30, x1, y0, y1, 0.3))
    const n = Math.round((x1 - x0) / 19)
    for (let i = 0; i <= n; i++) bar(c, [x0 + ((x1 - x0) * i) / n, y0], [x0 + ((x1 - x0) * i) / n, y1], 2.2)
  }
  glassRoof(c, o, 60, 220, -206, -272)
  cresting(c, 80, 208, -276)
  glassWall(c, o, 0, 400, -206, true)
  drum(-4, 88, -232, -206)
  dome(c, o, 42, -232, 46, 66, 6)
  slab(c, 188, -236, 226, 34, (COLUMN ?? '#f3eedb'), { r: 2, width: 2.2, depth: 0.3 })
  drum(198, 404, -232, -208)
  dome(c, o, 301, -236, 104, 130, 8)
  slab(c, -16, -211, 432, 11, TRIM, { r: 3 })
  for (const x of [-4, 88, 196, 404]) {
    slab(c, x - 7, -206, 14, 206, (COLUMN ?? '#f6f0de'), { r: 1, width: 2, depth: 0.45, detail: () => fill(c, box(x - 1, -206, 2, 206), 'rgba(120,110,90,.25)') })
    slab(c, x - 10, -216, 20, 11, GOLD, { r: 2, width: 1.8 })
    slab(c, x - 10, -8, 20, 9, '#d9cdb6', { r: 2, width: 1.8 })
  }
  porch(c, o, (PORCH ?? '#3f7565'))
  // Вази з агавами обабіч входу й віконниця з назвою
  for (const x of [222, 392]) at(c, x, 2, () => {
    solid(c, blob([[-13, -34], [-10, -16], [-4, -9], [-10, 0], [10, 0], [4, -9], [10, -16], [13, -34]]), '#efe6d2', [-14, -34, 28, 34], { width: 2 })
    if (snow) snowCap(c, -14, -33, 28, 9, 2)
    else for (let i = 0; i < 9; i++) leaf(c, 0, -33, 27 - Math.abs(i - 4) * 2, 7, -2.85 + i * 0.32, i % 2 ? '#6fa58a' : '#8fbd9a', { width: 1 })
  })
  climber(c, o, 92, 150, 1, 5)
  stringLights(c, [[2, -198], [84, -198]], 6, night)
  stringLights(c, [[96, -198], [192, -198]], 6, night)
  if (snow) { snowCap(c, 92, -274, 92, 13, 3); snowCap(c, -12, -208, 98, 12, 5); snowCap(c, 92, -208, 98, 12, 6); icicles(c, -10, -199, 230, 5) }
  fill(c, poly([[238, 2], [370, 2], [380, 12], [228, 12]]), '#d9cdb6')
  line(c, poly([[238, 2], [370, 2], [380, 12], [228, 12]]), 1.8, alpha(INK, 0.7))
}
