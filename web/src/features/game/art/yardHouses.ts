/** Подвір'я: теплиця зовні, крамниця зовні й речі між ними (криниця, лавка, тачка, скринька…). */
import type { SceneLook } from './scene'
import type { Ctx, P2 } from './ink'
import { INK, PAL, across, alpha, blob, box, castShadow, clamp, down, fill, glow, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import { TAU, at, boardTop, crate, decorPlant, dots, floorShadow, foliage, inkFor, label, lantern, leaf, panel, pot, potStack, rosette, slab, snowCap, stringLights, wateringCan, wood } from './props'
import type { DecorKind } from './props'

// ---------- Теплиця ----------

const METAL = '#4f8068'
function bar(c: Ctx, a: P2, b: P2, w: number, color = '#e9f2e6') {
  const p = poly([a, b], false)
  line(c, p, w + 2, inkFor(METAL))
  line(c, p, w, color)
}
/** Цегляна кладка */
function bricks(c: Ctx, x: number, y: number, w: number, h: number, color = '#b9694a') {
  slab(c, x, y, w, h, color, {
    r: 1, depth: 0.25,
    detail: () => {
      const r = random(Math.round(x + w))
      c.fillStyle = '#d9b79a'
      c.fillRect(x, y, w, h)
      for (let j = 0; j * 9 < h; j++) for (let i = -1; i * 21 < w; i++) fill(c, box(x + i * 21 + (j % 2) * 10, y + j * 9 + 1, 19, 7.4, 1.4), r() < 0.5 ? tint(color, r() * 0.2) : shade(color, r() * 0.2))
    },
  })
}
/** Скло з рослинами за ним */
function glassPane(c: Ctx, path: Path2D, y0: number, y1: number, night: boolean, draw?: () => void) {
  fill(c, path, night ? down(c, y0, y1, '#fff0b4', '#ffd67c') : down(c, y0, y1, '#e6f6f2', '#b9dfd8', '#9fcdc4'))
  inside(c, path, () => {
    draw?.()
    fill(c, path, night ? 'rgba(255,220,130,.2)' : 'rgba(214,240,236,.34)')
  })
}
/** Низ ліворуч у (0, 0); 400 завширшки, двері — посередині на x = 304 */
export function greenhouseFacade(c: Ctx, o: SceneLook & { level: number }) {
  const { night, season } = o
  const lvl = clamp(o.level, 1, 10)
  floorShadow(c, 0, 0, 404, 40, 0.4)
  const eave = -196
  const ridge = -306
  // Дах: схил із шибок
  const roof = poly([[-10, eave], [34, ridge], [366, ridge], [410, eave]])
  glassPane(c, roof, ridge, eave, night, () => {
    const r = random(4)
    for (let i = 0; i < 12; i++) fill(c, oval(20 + i * 34, eave + 8 - r() * 12, 26, 14 + r() * 18), alpha(i % 3 ? '#6f9f73' : '#8fb58a', 0.6))
    for (const k of [40, 190, 300]) fill(c, poly([[k + 50, ridge], [k + 84, ridge], [k + 30, eave], [k - 10, eave]]), 'rgba(255,255,255,.3)')
  })
  const top = (k: number): P2 => [34 + k * 332, ridge]
  const low = (k: number): P2 => [-10 + k * 420, eave]
  for (let i = 1; i < 9; i++) bar(c, top(i / 9), low(i / 9), 2.2)
  for (const k of [0.36, 0.7]) bar(c, [34 - 44 * k, ridge + (eave - ridge) * k], [366 + 44 * k, ridge + (eave - ridge) * k], 1.8)
  // Відкрита кватирка
  const vent = poly([[150, ridge + 12], [222, ridge + 12], [228, ridge - 14], [144, ridge - 14]])
  fill(c, vent, night ? '#ffe9a6' : '#e2f5f0')
  line(c, vent, 4.4, inkFor(METAL))
  line(c, vent, 2.2, '#e9f2e6')
  bar(c, [-10, eave], [34, ridge], 4.6)
  bar(c, [410, eave], [366, ridge], 4.6)
  slab(c, 24, ridge - 7, 352, 9, METAL, { r: 3 })
  for (let i = 0; i < 12; i++) line(c, oval(42 + i * 28.8, ridge - 12, 6, 5), 2.2, METAL)
  for (const x of [26, 374]) { slab(c, x - 4, ridge - 22, 8, 18, METAL, { r: 2 }); fill(c, oval(x, ridge - 25, 5), '#e3bd62'); line(c, oval(x, ridge - 25, 5), 1.5, INK) }
  // Стіна: скло з рослинами, цегляна основа
  const wallBox = box(0, eave, 400, 150)
  glassPane(c, wallBox, eave, -46, night, () => {
    c.fillStyle = night ? 'rgba(150,96,50,.25)' : 'rgba(70,110,100,.2)'
    c.fillRect(0, eave, 400, 150)
    const kinds: DecorKind[] = ['aloe', 'cactus', 'rosette', 'opuntia', 'jade', 'trail', 'snake', 'barrel', 'euphorbia']
    const pots = ['#c96f45', '#e9dcc3', '#5f95a8', '#d88e8a', '#e0a94b']
    const n = Math.min(9, 4 + lvl)
    // Верхня полиця
    c.fillStyle = '#9a7450'
    c.fillRect(0, -122, 250, 5)
    for (let i = 0; i < Math.min(7, 2 + lvl); i++) decorPlant(c, 22 + i * 35, -122, 0.62, kinds[(i * 4 + 2) % 9], { pot: pots[(i + 2) % 5], seed: i + 3 })
    for (let i = 0; i < n; i++) decorPlant(c, 20 + i * (n > 7 ? 27 : 33), -42, 0.86, kinds[(i * 2 + 1) % 9], { pot: pots[i % 5], seed: i + 8, bloom: '#f2b04a' })
    decorPlant(c, 382, -42, 0.95, 'snake', { pot: '#5f95a8' })
    for (const x of [64, 196]) { line(c, poly([[x, eave], [x, eave + 12]], false), 1.6, '#4a4038'); if (night) fill(c, oval(x, eave + 18, 46), glow(c, x, eave + 18, 46, 'rgba(255,250,200,.9)', 'rgba(255,230,140,0)')); fill(c, oval(x, eave + 17, 6, 7), night ? '#fffbe0' : '#f6ecc8') }
    for (let i = 0; i < 5; i++) fill(c, poly([[i * 80 + 30, eave], [i * 80 + 46, eave], [i * 80 + 4, -46], [i * 80 - 12, -46]]), 'rgba(255,255,255,.22)')
  })
  bricks(c, 0, -46, 400, 46)
  slab(c, -5, -52, 410, 9, '#efe6d2', { r: 2 })
  for (let i = 0; i <= 8; i++) if (i < 5 || i === 8) bar(c, [i * 50, eave], [i * 50, -52], i % 4 ? 2.6 : 5)
  for (const y of [-148, -100]) bar(c, [0, y], [248, y], 2)
  slab(c, -14, eave - 5, 428, 10, METAL, { r: 3 })
  // Ґанок із дверима
  const [l, r, pe, pk] = [238, 370, -188, -252]
  fill(c, poly([[l + 8, 0], [l + 8, pe], [304, pk], [r + 16, pe], [r + 16, 0]]), 'rgba(40,40,60,.18)')
  const gable = poly([[l, 0], [l, pe], [304, pk], [r, pe], [r, 0]])
  fill(c, gable, '#eef3e8')
  line(c, gable, 3, inkFor(METAL))
  const win = poly([[l + 16, pe - 2], [304, pk + 18], [r - 16, pe - 2]])
  glassPane(c, win, pk, pe, night)
  line(c, win, 2, inkFor(METAL))
  for (let i = 0; i < 5; i++) { const a = Math.PI + ((i + 0.5) / 5) * Math.PI; line(c, poly([[304, pe - 2], [304 + Math.cos(a) * 48, pe - 2 + Math.sin(a) * 40]], false), 2, METAL) }
  for (const s of [-1, 1]) { const p = poly([[304, pk - 10], [304 + s * 78, pe + 2], [304 + s * 78, pe + 14], [304, pk + 4]]); solid(c, p, METAL, [226, pk - 10, 156, 80], { width: 2.4 }) }
  solid(c, oval(304, pk - 12, 7), '#e3bd62', [297, pk - 19, 14, 14], { width: 2 })
  // Двері
  slab(c, 250, -172, 108, 172, METAL, { r: [8, 8, 0, 0], width: 2.6 })
  for (const d of [0, 1]) {
    const x = 257 + d * 48
    slab(c, x, -164, 46, 162, '#e6efe2', { r: 2, width: 1.8, depth: 0.2 })
    const g = box(x + 6, -156, 34, 98, 2)
    glassPane(c, g, -156, -58, night, () => { decorPlant(c, x + 10 + d * 24, -56, 0.8, d ? 'aloe' : 'opuntia', { pot: '#c96f45' }) })
    line(c, g, 1.8, inkFor(METAL))
    bar(c, [x + 23, -156], [x + 23, -58], 1.6)
    bar(c, [x + 6, -108], [x + 40, -108], 1.6)
    panel(c, x + 6, -50, 34, 40, '#cfdccb')
    slab(c, d ? x + 3 : x + 38, -96, 5, 20, '#d9b25c', { r: 2, width: 1.4 })
  }
  // Вінок на дверях
  at(c, 304, -128, () => {
    const cols = { spring: ['#8fbf75', '#f3a9bd'], summer: ['#6fa35a', '#f2c25a'], autumn: ['#c98a3e', '#c94f2e'], winter: ['#4f8069', '#d9483c'] }[season]
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; leaf(c, Math.cos(a) * 12, Math.sin(a) * 12, 11, 7, a + 1.1, i % 4 ? cols[0] : tint(cols[0], 0.2), { width: 0.8 }) }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; fill(c, oval(Math.cos(a) * 15, Math.sin(a) * 15, 3), cols[1]); line(c, oval(Math.cos(a) * 15, Math.sin(a) * 15, 3), 0.9, shade(cols[1], 0.6)) }
  })
  slab(c, 240, -8, 128, 10, '#cfc4ae', { r: 3 })
  lantern(c, 384, -108, 0.8, night)
  if (lvl >= 2) stringLights(c, [[-8, eave + 4], [116, eave + 4], [232, eave + 4]], 7, night)
  if (season === 'winter') {
    snowCap(c, 18, ridge - 4, 364, 20, 3)
    for (const [x, w] of [[-12, 60], [70, 90], [196, 40]] as const) snowCap(c, x, eave - 2, w, 16, w)
    for (const s of [-1, 1]) at(c, 304 + s * 40, (pk + pe) / 2 - 4, () => snowCap(c, -44, 2, 88, 11, 4), 1, s * 0.69)
    icicles(c, -10, eave + 5, 240, 5)
  }
}
function icicles(c: Ctx, x: number, y: number, w: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < w / 11; i++) {
    const [px, h] = [x + i * 11 + r() * 5, 6 + r() * 17]
    const p = poly([[px - 2.8, y], [px + 2.8, y], [px, y + h]])
    fill(c, p, down(c, y, y + h, '#ffffff', '#b5d3ea'))
    line(c, p, 0.9, '#8aa9c6')
  }
}

// ---------- Крамниця ----------

/** Черепиця на схилі даху */
function tiles(c: Ctx, p: Path2D, x: number, y: number, w: number, h: number, color: string) {
  inside(c, p, () => {
    const r = random(6)
    c.fillStyle = shade(color, 0.35)
    c.fillRect(x, y, w, h)
    for (let j = 0; j * 15 < h + 12; j++) for (let i = -1; i * 22 < w + 22; i++) {
      const [tx, ty] = [x + i * 22 + (j % 2) * 11, y + j * 15 - 8]
      const col = r() < 0.55 ? tint(color, r() * 0.22) : shade(color, r() * 0.24)
      const t = box(tx, ty, 21, 20, [0, 0, 9, 9])
      fill(c, t, down(c, ty, ty + 20, shade(col, 0.26), col, tint(col, 0.12)))
      line(c, t, 1.2, alpha(shade(color, 0.85), 0.6))
    }
    c.fillStyle = across(c, x, x + w, 'rgba(255,230,180,.16)', 'rgba(60,30,60,0)', 'rgba(60,30,60,.22)')
    c.fillRect(x, y, w, h)
  })
}
/** Низ ліворуч у (0, 0); 390 завширшки, двері — посередині на x = 80 */
export function shopFacade(c: Ctx, o: SceneLook) {
  const { night, season } = o
  floorShadow(c, 0, 0, 394, 40, 0.4)
  const wall = '#f5e2bd'
  const eave = -208
  const ridge = -344
  // Димар
  bricks(c, 306, ridge - 34, 36, 70, '#b0604a')
  slab(c, 301, ridge - 41, 46, 10, '#e2d3bb', { r: 2 })
  if (season === 'winter') snowCap(c, 301, ridge - 40, 46, 12, 2)
  // Стіна
  slab(c, 0, eave, 390, 208, wall, {
    r: 1, width: 2.8, depth: 0.26,
    detail: () => {
      const r = random(15)
      for (let i = 0; i < 60; i++) line(c, blob([[r() * 390, eave + r() * 208], [r() * 390, eave + r() * 208]].map(([x, y], k, a) => [k ? a[0][0] + 12 : x, k ? a[0][1] + 2 : y] as P2), false), 1.4, 'rgba(190,150,100,.22)')
      c.fillStyle = down(c, eave, eave + 44, 'rgba(80,45,50,.42)', 'rgba(80,45,50,0)')
      c.fillRect(0, eave, 390, 44)
    },
  })
  // Кам'яний цоколь
  slab(c, -3, -34, 396, 34, '#bfb09a', {
    r: 2,
    detail: () => { const r = random(3); for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) { const p = box(-4 + i * 32 + j * 14, -33 + j * 17, 29 + r() * 3, 15, 5); fill(c, p, tint(shade('#bfb09a', r() * 0.18), r() * 0.25)); line(c, p, 1.2, 'rgba(90,70,60,.45)') } },
  })
  for (const x of [-2, 380]) wood(c, x, eave, 12, 208, { color: '#9a663c', vertical: true, seed: x + 5 })
  // Дах
  const roof = poly([[-28, eave + 8], [26, ridge], [364, ridge], [418, eave + 8]])
  const rc = season === 'winter' ? '#b5675a' : '#c4624a'
  tiles(c, roof, -28, ridge, 446, 144, rc)
  line(c, roof, 3, inkFor(rc))
  slab(c, 20, ridge - 7, 350, 12, shade(rc, 0.14), { r: 5 })
  wood(c, -32, eave + 4, 454, 11, { color: '#9a663c' })
  if (season === 'winter') {
    const s = blob([[20, ridge - 6], [60, ridge - 13], [195, ridge - 15], [330, ridge - 13], [370, ridge - 6], [385, ridge + 34], [350, ridge + 28], [318, ridge + 50], [270, ridge + 32], [216, ridge + 46], [160, ridge + 30], [112, ridge + 50], [70, ridge + 32], [34, ridge + 48], [5, ridge + 36]])
    fill(c, s, down(c, ridge - 18, ridge + 54, '#ffffff', '#f2f7fb', '#c6d7e6'))
    line(c, s, 1.8, '#7389a6')
  }
  // Мансардне віконце
  solid(c, poly([[56, eave - 26], [56, eave - 72], [90, eave - 104], [124, eave - 72], [124, eave - 26]]), tint(wall, 0.15), [56, eave - 104, 68, 78], { width: 2.4 })
  for (const s of [-1, 1]) solid(c, poly([[90, eave - 116], [90 + s * 46, eave - 72], [90 + s * 40, eave - 64], [90, eave - 101]]), shade(rc, 0.12), [44, eave - 116, 92, 52], { width: 2.2 })
  const att = oval(90, eave - 58, 20)
  fill(c, att, night ? down(c, eave - 78, eave - 38, '#fff2b8', '#ffcf72') : down(c, eave - 78, eave - 38, '#cdeaec', '#93bfc6'))
  line(c, att, 5.6, inkFor(wall))
  line(c, att, 3, '#fff8e6')
  bar(c, [90, eave - 78], [90, eave - 38], 2, '#fff8e6')
  bar(c, [70, eave - 58], [110, eave - 58], 2, '#fff8e6')
  if (season === 'winter') for (const s of [-1, 1]) at(c, 90 + s * 22, eave - 96, () => snowCap(c, -30, 3, 60, 9, 5), 1, s * 0.77)
  // Вивіска
  for (const x of [186, 340]) line(c, poly([[x, eave - 34], [x, eave - 8]], false), 5, '#5a3d2b')
  const [sx, sy, sw, sh] = [146, eave - 88, 236, 62]
  fill(c, box(sx + 4, sy + 6, sw, sh, 10), 'rgba(50,20,40,.32)')
  wood(c, sx, sy, sw, sh, { color: '#3f7565', size: 21, r: 10, width: 3, depth: 0.3 })
  line(c, box(sx + 6, sy + 6, sw - 12, sh - 12, 6), 1.8, '#eccb7c')
  rosette(c, sx + 38, sy + 33, 21, '#9ccba0', { tip: '#f0a391', flat: 0.94 })
  label(c, 'Крамниця', sx + 143, sy + 34, 33, 'rgba(20,40,35,.7)', { max: 152 })
  label(c, 'Крамниця', sx + 142, sy + 32, 33, '#fff3d0', { max: 152 })
  if (season === 'winter') snowCap(c, sx + 2, sy + 3, sw - 4, 12, 9)
  // Вітрина
  const [wx, wy, ww, wh] = [160, -142, 212, 96]
  slab(c, wx - 9, wy - 9, ww + 18, wh + 18, '#8a5a38', { r: 3, width: 2.6 })
  const pane = box(wx, wy, ww, wh, 2)
  fill(c, pane, night ? down(c, wy, wy + wh, '#ffe6a0', '#ffc46a') : down(c, wy, wy + wh, '#6d8f8a', '#a9c6b8'))
  inside(c, pane, () => {
    if (!night) { c.fillStyle = 'rgba(255,220,150,.28)'; c.fillRect(wx, wy, ww, wh) }
    wood(c, wx, wy + 44, ww, 6, { color: '#b9824e', width: 1.4 })
    const items = [['rosette', '#e9dcc3'], ['cactus', '#5f95a8'], ['trail', '#d88e8a'], ['aloe', '#c96f45'], ['barrel', '#e0a94b'], ['jade', '#8a7aa8']] as const
    items.forEach(([k, p], i) => decorPlant(c, wx + 20 + i * 34.4, wy + 44, 0.5, k, { pot: p, seed: i + 4, bloom: '#e8849a' }))
    wood(c, wx - 4, wy + wh - 12, ww + 8, 14, { color: '#c99a62' })
    const row = [['opuntia', '#c96f45'], ['snake', '#e9dcc3'], ['rosette', '#5f95a8'], ['euphorbia', '#d88e8a'], ['lithops', '#7d9a6c'], ['aloe', '#e0a94b']] as const
    row.forEach(([k, p], i) => decorPlant(c, wx + 21 + i * 34, wy + wh - 8, 0.56, k, { pot: p, seed: i + 9, color: i === 2 ? '#c08aa8' : undefined }))
    for (const [k, w] of [[24, 34], [70, 12], [150, 40]]) fill(c, poly([[wx + k + 40, wy], [wx + k + 40 + w, wy], [wx + k + w - 14, wy + wh], [wx + k - 14, wy + wh]]), 'rgba(255,255,255,.15)')
  })
  line(c, pane, 2, '#5a3a26')
  for (const k of [1 / 3, 2 / 3]) slab(c, wx + ww * k - 3, wy, 6, wh, '#8a5a38', { r: 0, width: 1.4 })
  // Смугастий навіс
  const n = 11
  const [ax, aw, ay] = [wx - 24, ww + 48, wy - 42]
  fill(c, poly([[wx - 12, wy + 2], [wx + ww + 12, wy + 2], [wx + ww + 12, wy + 18], [wx - 12, wy + 18]]), 'rgba(60,30,40,.3)')
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? '#fff4da' : '#d9664a'
    const [t0, t1, b0, b1] = [ax + 14 + (i * (aw - 28)) / n, ax + 14 + ((i + 1) * (aw - 28)) / n, ax + (i * aw) / n, ax + ((i + 1) * aw) / n]
    const s = poly([[t0, ay], [t1, ay], [b1, ay + 36], [b0, ay + 36]])
    fill(c, s, down(c, ay, ay + 36, shade(col, 0.1), tint(col, 0.12), col))
    line(c, s, 1.5, '#7a4434')
    const f = box(b0, ay + 35, b1 - b0, 15, [0, 0, 10, 10])
    fill(c, f, shade(col, 0.1))
    line(c, f, 1.5, '#7a4434')
  }
  slab(c, ax + 10, ay - 5, aw - 20, 8, '#8a5a38', { r: 2 })
  if (season === 'winter') snowCap(c, ax + 8, ay + 2, aw - 16, 12, 6)
  // Ящик із квітами під вітриною
  const cols = { spring: ['#f3a9bd', '#ffe27a', '#ffffff'], summer: ['#e0604a', '#f6b23e', '#ffffff'], autumn: ['#b5486a', '#e08a35', '#f2c25a'], winter: ['#d9483c', '#d9483c', '#f4f8fb'] }[season]
  foliage(c, Array.from({ length: 9 }, (_, i) => ({ x: wx + 12 + i * 23.5, y: -37 - (i % 2) * 5, r: 13 })), season === 'winter' ? '#4f8069' : '#6f9f58', 21, { dab: 3.6, accents: cols, accentEvery: 3, width: 1.8 })
  wood(c, wx - 8, -34, ww + 16, 22, { color: '#b5764a', size: 11 })
  // Двері з ґанком
  slab(c, 22, -178, 116, 178, '#8a5a38', { r: [46, 46, 0, 0], width: 2.8 })
  const door = box(30, -169, 100, 169, [40, 40, 0, 0])
  solid(c, door, '#4f8a86', [30, -169, 100, 169], { width: 2, detail: () => { for (let i = 1; i < 5; i++) line(c, poly([[30 + i * 20, -169], [30 + i * 20, 0]], false), 1.6, 'rgba(30,60,64,.35)') } })
  const dw = box(46, -152, 68, 72, [28, 28, 3, 3])
  fill(c, dw, night ? down(c, -152, -80, '#fff0b0', '#ffc970') : down(c, -152, -80, '#c4e2df', '#7fa9a6'))
  inside(c, dw, () => { decorPlant(c, 98, -78, 0.6, 'cactus', { pot: '#c96f45' }); fill(c, poly([[72, -152], [90, -152], [62, -80], [44, -80]]), 'rgba(255,255,255,.25)') })
  line(c, dw, 4.6, '#2f5350')
  line(c, dw, 2.2, '#f0dfb6')
  slab(c, 56, -106, 48, 18, '#fff4da', { r: 3, width: 1.5, depth: 0.1 })
  line(c, poly([[62, -106], [80, -118], [98, -106]], false), 1.3, '#6a4a36')
  label(c, 'Відчинено', 80, -96.4, 8.6, '#b44d2a', { max: 41 })
  panel(c, 44, -66, 72, 48, '#4f8a86')
  rosette(c, 80, -41, 17, '#6fa39d', { flat: 0.9 })
  fill(c, oval(120, -74, 4.4), '#e3bd62')
  line(c, oval(120, -74, 4.4), 1.5, INK)
  slab(c, 14, -8, 132, 12, '#cfc4ae', { r: 3 })
  slab(c, 38, -2, 84, 7, '#a9784a', { r: 2, width: 1.5 })
  lantern(c, 12, -112, 0.8, night)
  if (season === 'winter') icicles(c, 144, eave + 15, 240, 8)
}

// ---------- Речі на подвір'ї ----------

/** Криниця з дашком; низ по центру в (0, 0) */
export function well(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 12, -6, 84, 24, 0.42)
  for (const x of [-46, 36]) wood(c, x, -142, 10, 112, { color: '#9a663c', vertical: true, seed: x + 60 })
  // Кільце: темний отвір, вода, каміння
  solid(c, oval(0, -50, 56, 18), '#b3a690', [-56, -68, 112, 36])
  fill(c, oval(0, -50, 44, 12.5), '#3b4a55')
  fill(c, oval(0, -46, 40, 9), season === 'winter' ? '#cfe2ee' : '#6fa3b8')
  fill(c, oval(-10, -47, 14, 2.4), 'rgba(255,255,255,.5)')
  wood(c, -42, -120, 84, 9, { color: '#b9824e', r: 4 })
  for (let i = 0; i < 5; i++) line(c, poly([[-9 + i * 4.4, -121], [-7 + i * 4.4, -110]], false), 2.6, '#d9bd8c')
  line(c, poly([[1, -112], [1, -84]], false), 2, '#b99a68')
  line(c, blob([[-12, -70], [-10, -84], [14, -84], [15, -70]], false), 1.8, '#4f5a58')
  solid(c, poly([[-13, -72], [16, -72], [12, -49], [-9, -49]]), '#b98350', [-13, -72, 29, 23], { width: 1.8, detail: () => { for (const y of [-68, -55]) { c.fillStyle = '#7d8c88'; c.fillRect(-14, y, 32, 3) } } })
  line(c, blob([[46, -116], [60, -116], [60, -100]], false), 4, '#5c6a66')
  const front = new Path2D()
  front.moveTo(-56, -50)
  front.bezierCurveTo(-54, -27, 54, -27, 56, -50)
  front.lineTo(54, -12)
  front.bezierCurveTo(50, 8, -50, 8, -54, -12)
  front.closePath()
  solid(c, front, '#b3a690', [-56, -50, 112, 54], {
    detail: () => {
      const r = random(9)
      for (let j = 0; j < 4; j++) for (let i = -3; i < 4; i++) {
        const x = i * 21 + (j % 2) * 10 - 8
        const y = -40 + j * 13 + (1 - (x / 56) ** 2) * 14 - 8
        const p = box(x, y, 19, 11.5, 4)
        fill(c, p, r() < 0.5 ? tint('#b3a690', r() * 0.35) : shade('#b3a690', r() * 0.2))
        line(c, p, 1.3, 'rgba(80,66,60,.5)')
      }
      if (season !== 'winter') dots(c, 26, 3, [-52, -16, 40, 18], ['#7f9f5c', '#93b36c'], [2, 4])
    },
  })
}
/** Дашок криниці малюється окремо, щоб обрізати дошки по схилу */
export function wellRoof(c: Ctx, season: SceneLook['season']) {
  const roof = poly([[-70, -132], [-46, -178], [46, -178], [70, -132]])
  tiles(c, roof, -70, -178, 140, 46, '#8a7358')
  line(c, roof, 2.8, INK)
  wood(c, -50, -184, 100, 9, { color: '#9a663c', r: 4 })
  if (season === 'winter') { snowCap(c, -56, -164, 112, 24, 4); icicles(c, -60, -131, 120, 4) }
}
/** Лавка; низ по центру */
export function gardenBench(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 8, -6, 86, 20, 0.4)
  const col = '#c9834e'
  for (const x of [-64, 55]) slab(c, x, -68, 9, 64, '#4f5f5a', { r: 3 })
  for (const y of [-72, -56]) wood(c, -72, y, 144, 12, { color: col, r: 3 })
  for (const x of [-62, 53]) slab(c, x, -26, 9, 26, '#4f5f5a', { r: 2 })
  boardTop(c, -74, -42, 148, 16, { color: col, lip: 7, seed: 12 })
  if (season === 'winter') { snowCap(c, -72, -68, 144, 12, 5); return }
  // Подушка й книжка
  solid(c, blob([[-64, -36], [-60, -60], [-40, -64], [-28, -56], [-30, -34], [-46, -30]]), season === 'autumn' ? '#c95a3c' : '#6f9fae', [-64, -64, 36, 34], { width: 2, detail: () => { for (const k of [-58, -48, -38]) line(c, poly([[k, -66], [k + 3, -28]], false), 2, 'rgba(255,245,220,.5)') } })
  slab(c, 34, -36, 26, 5, '#4f8a6f', { r: 1, width: 1.5 })
  slab(c, 36, -41, 23, 5, '#e9c25a', { r: 1, width: 1.5 })
}
export function mailbox(c: Ctx, x: number, y: number, snow: boolean) {
  castShadow(c, x + 4, y - 1, 24, 7, 0.4)
  wood(c, x - 4, y - 62, 8, 62, { color: '#9a663c', vertical: true })
  solid(c, box(x - 23, y - 92, 46, 32, [16, 16, 3, 3]), '#d15f45', [x - 23, y - 92, 46, 32], { depth: 0.45 })
  fill(c, box(x - 15, y - 78, 30, 4, 2), '#6a2c20')
  slab(c, x - 8, y - 83, 18, 9, '#fff6dc', { r: 1, width: 1.2, depth: 0.1 })
  line(c, poly([[x + 23, y - 76], [x + 29, y - 76], [x + 29, y - 96]], false), 3.4, INK)
  fill(c, box(x + 27, y - 100, 13, 9, 1), '#f2c25a')
  line(c, box(x + 27, y - 100, 13, 9, 1), 1.4, INK)
  if (snow) snowCap(c, x - 25, y - 84, 50, 13, 3)
}
export function streetLamp(c: Ctx, x: number, y: number, lit: boolean, snow: boolean) {
  castShadow(c, x + 5, y - 1, 24, 7, 0.42)
  const m = '#3f5650'
  solid(c, poly([[x - 11, y], [x - 7, y - 16], [x + 7, y - 16], [x + 11, y]]), m, [x - 11, y - 16, 22, 16], { width: 2 })
  slab(c, x - 3.5, y - 112, 7, 98, m, { r: 1, width: 2 })
  slab(c, x - 7, y - 76, 14, 5, m, { r: 2, width: 1.6 })
  for (const s of [-1, 1]) line(c, blob([[x, y - 92], [x + s * 10, y - 98], [x + s * 13, y - 110]], false), 2.6, m)
  if (lit) fill(c, oval(x, y - 132, 54), glow(c, x, y - 132, 54, 'rgba(255,230,150,.7)', 'rgba(255,210,110,0)'))
  lantern(c, x, y - 108, 1.15, lit, m)
  if (snow) snowCap(c, x - 15, y - 143, 30, 12, 2)
}
/** Тачка з горщиками; колесо ліворуч, низ по центру */
export function wheelbarrow(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 6, -4, 92, 20, 0.42)
  line(c, poly([[34, -20], [38, 0]], false), 9, INK)
  line(c, poly([[34, -20], [38, 0]], false), 5.6, '#9a663c')
  const kinds: [number, DecorKind, string][] = [[-32, 'aloe', '#c96f45'], [0, 'opuntia', '#e9dcc3'], [30, 'rosette', '#5f95a8']]
  if (season === 'winter') { potStack(c, -22, -44, 36, 3); potStack(c, 18, -44, 34, 2, '#b9623c') } else kinds.forEach(([x, k, p], i) => decorPlant(c, x, -40, 0.92, k, { pot: p, seed: i + 2 }))
  solid(c, poly([[-64, -54], [54, -54], [40, -18], [-44, -18]]), '#5f948c', [-64, -54, 118, 36], { width: 2.6, depth: 0.45, detail: () => { c.fillStyle = 'rgba(255,255,240,.2)'; c.fillRect(-64, -54, 120, 6) } })
  for (const [w, col] of [[8, INK], [5, '#b9824e']] as const) line(c, poly([[-58, -14], [40, -22], [94, -44]], false), w, col)
  slab(c, 86, -50, 18, 9, '#c9583c', { r: 4, width: 1.8 })
  solid(c, oval(-60, -15, 16), '#4a4440', [-76, -31, 32, 32], { width: 2.4 })
  fill(c, oval(-60, -15, 9.4), '#d9c8a8')
  for (let i = 0; i < 3; i++) at(c, -60, -15, () => line(c, poly([[-9, 0], [9, 0]], false), 2, '#6a5a4c'), 1, (i * Math.PI) / 3)
  fill(c, oval(-60, -15, 2.6), INK)
  if (season === 'winter') snowCap(c, -62, -50, 114, 9, 8)
}
/** Діжка для дощової води */
export function rainBarrel(c: Ctx, x: number, y: number, season: SceneLook['season']) {
  castShadow(c, x + 6, y - 3, 38, 11, 0.42)
  const p = blob([[x - 23, y - 64], [x - 30, y - 34], [x - 24, y - 3], [x, y + 2], [x + 24, y - 3], [x + 30, y - 34], [x + 23, y - 64]])
  solid(c, p, '#a8703f', [x - 30, y - 66, 60, 68], {
    width: 2.6, depth: 0.45,
    detail: () => {
      for (const k of [-17, -6, 6, 17]) line(c, blob([[x + k * 0.8, y - 66], [x + k * 1.1, y - 34], [x + k * 0.85, y]], false), 1.6, 'rgba(60,34,24,.45)')
      for (const k of [-52, -16]) { c.fillStyle = '#75837e'; c.fillRect(x - 32, y + k, 64, 6); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - 32, y + k, 64, 1.6) }
    },
  })
  const o = oval(x, y - 64, 23, 7)
  fill(c, o, season === 'winter' ? '#dbe9f3' : '#6fa3b8')
  fill(c, oval(x - 6, y - 65, 8, 1.6), 'rgba(255,255,255,.6)')
  line(c, o, 2.4, INK)
}
/** Куточок садівниці: ящик, лійка, горщики */
export function gardenCorner(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 30, -3, 80, 14, 0.36)
  crate(c, -34, 0, 54, 32, { color: '#c9955e' })
  for (const [x, k] of [[-20, 'rosette'], [5, 'barrel']] as const) decorPlant(c, x, -26, 0.5, k, { pot: PAL.terracotta, bloom: '#e8849a' })
  for (let i = 0; i < 2; i++) wood(c, -33, -20 + i * 11, 52, 8, { color: '#c9955e', seed: i + 70, width: 1.6 })
  wateringCan(c, 60, 2, 0.95, '#6d9aa5')
  pot(c, 100, 4, 34, 28, '#c96f45')
  if (season === 'winter') snowCap(c, 84, -22, 32, 10, 2)
  else leaf(c, 100, -22, 18, 9, -1.3, '#7fae7c')
}
/** Теплі прямокутники світла на землі від вікон */
export function doorLight(c: Ctx, x: number, y: number, w: number) {
  fill(c, poly([[x - w / 2, y], [x + w / 2, y], [x + w * 0.85, y + 70], [x - w * 0.85, y + 70]]), down(c, y, y + 70, 'rgba(255,214,120,.55)', 'rgba(255,214,120,0)'))
}
/** Пташина купальня з горобчиком */
export function birdBath(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 6, -3, 36, 10, 0.42)
  const s = '#c4b8a4'
  solid(c, poly([[-19, 0], [-14, -9], [14, -9], [19, 0]]), s, [-19, -9, 38, 9], { width: 2 })
  solid(c, blob([[-9, -8], [-5, -26], [-9, -44], [9, -44], [5, -26], [9, -8]]), s, [-9, -44, 18, 36], { width: 2 })
  solid(c, blob([[-36, -58], [-22, -44], [0, -40], [22, -44], [36, -58]]), s, [-36, -58, 72, 18], { width: 2.2 })
  const bowl = oval(0, -58, 36, 10)
  fill(c, bowl, tint(s, 0.3))
  line(c, bowl, 2.2, INK)
  fill(c, oval(0, -57, 29, 7), season === 'winter' ? '#f4f9fd' : '#7fb4c8')
  line(c, oval(2, -56, 14, 3), 1.2, 'rgba(255,255,255,.75)')
  at(c, -20, -62, () => {
    line(c, poly([[8, -6], [19, -11]], false), 5, '#6a4a38')
    solid(c, oval(0, -7, 10, 8), '#a87850', [-10, -15, 20, 16], { width: 1.7 })
    fill(c, oval(-3, -4, 6, 4.4), '#f3e2c6')
    solid(c, oval(-7, -15, 6.4, 6), '#8d5f40', [-13, -21, 13, 12], { width: 1.6 })
    fill(c, oval(-9, -13, 3.2, 2.8), '#f3e2c6')
    fill(c, poly([[-13, -15], [-18, -13], [-13, -12]]), '#e0a03c')
    fill(c, oval(-9, -16, 1.2), INK)
  })
}
