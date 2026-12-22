/** Бібліотека рослин: високі шафи з книжками, стіл із гербарієм, картотека, глобус, письмовий стіл із листами. */
import type { Ctx, P2 } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, glow, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import { TAU, at, boardTop, decorPlant, floorShadow, label, leaf, moving, panel, rosette, shine, slab, still, wood } from './props'
import type { Prop, Scene, SceneLook } from './scene'
import { armchair, floorLamp, sideTable, sleepingCat } from './shopFurniture'
import { LIB_DOOR, LIB_H, LIB_W, LIB_WALL, WINDOW, libraryNight, paintLibraryBack } from './libraryRoom'

/** Де стати, увійшовши з подвір'я */
export const LIBRARY_ENTRY = { x: 500, y: 672 } as const

const WOOD = '#8a5a38'
const SPINES = ['#4f7a6a', '#c9775a', '#d9b25c', '#e9dcc0', '#5b6f8f', '#8a5a6e', '#7d9a6c'] as const
const GREENS = ['#4f8a5f', '#6fa37a', '#8fbf8a', '#3f6f5a', '#a9c98f'] as const

/** Ряд книжок на полиці від x0 до x1, низ на y */
function books(c: Ctx, x0: number, x1: number, y: number, seed: number, o: { palette?: readonly string[]; pots?: boolean; echeveria?: boolean } = {}) {
  const r = random(seed)
  const pal = o.palette ?? SPINES
  let x = x0
  while (x < x1 - 10) {
    const k = r()
    if (o.pots && k < 0.1 && x < x1 - 36) {
      decorPlant(c, x + 15, y, 0.5, (['rosette', 'trail', 'jade', 'cactus'] as const)[Math.floor(r() * 4)], { pot: ['#c96f45', '#e9dcc3', '#5f95a8'][Math.floor(r() * 3)], seed: Math.round(x) })
      x += 32
      continue
    }
    if (k < 0.2 && x < x1 - 42) {
      // Стосик книжок лежма
      for (let i = 0; i < 3; i++) slab(c, x + 2 + i * 1.5, y - 7 - i * 7, 34 - i * 3, 7, pal[Math.floor(r() * pal.length)], { r: 1, width: 1.2 })
      x += 40
      continue
    }
    const w = 8 + r() * 7
    const h = 30 + r() * 12
    const col = pal[Math.floor(r() * pal.length)]
    const lean = k > 0.93 ? 0.16 : 0
    at(c, x + (lean ? 6 : 0), y, () => {
      slab(c, 0, -h, w, h, col, { r: 1.2, width: 1.2, depth: 0.45 })
      fill(c, box(1.6, -h + 5, w - 3.2, 1.6), alpha('#fff3d0', 0.75))
      fill(c, box(1.6, -8, w - 3.2, 1.6), alpha('#fff3d0', 0.75))
      if (o.echeveria && w > 11) rosette(c, w / 2, -h / 2, w * 0.36, tint(col, 0.5), { rings: 2, flat: 0.95, width: 0.4 })
    }, 1, lean)
    x += w + 0.8 + (lean ? 8 : 0)
  }
}

/** Висока шафа з книжками: низ ліворуч у (x, base) */
function bookcase(c: Ctx, x: number, base: number, w: number, h: number, seed: number, title: string, o: { echeveria?: boolean } = {}) {
  floorShadow(c, x, base, w, 30, 0.4)
  slab(c, x, base - h, w, h, WOOD, { r: 3, width: 2.4, depth: 0.35 })
  const shelves = 4
  const sh = (h - 46) / shelves
  for (let s = 0; s < shelves; s++) {
    const y = base - h + 32 + s * sh
    fill(c, box(x + 10, y, w - 20, sh - 8, 2), down(c, y, y + sh, '#3f2820', '#5f3e2a'))
    books(c, x + 13, x + w - 13, y + sh - 8, seed + s * 7, { pots: s % 2 === 1, echeveria: o.echeveria, palette: o.echeveria ? GREENS : undefined })
    fill(c, box(x + 10, y, w - 20, 10), down(c, y, y + 10, 'rgba(30,15,15,.45)', 'rgba(30,15,15,0)'))
    wood(c, x + 6, y + sh - 8, w - 12, 8, { color: '#a87348', width: 1.6 })
  }
  // Карниз із табличкою
  wood(c, x - 8, base - h - 8, w + 16, 16, { color: '#a87348', r: 4 })
  slab(c, x + w / 2 - 46, base - h - 5, 92, 22, '#f4e8cf', { r: 3, width: 1.6, depth: 0.12 })
  label(c, title, x + w / 2, base - h + 6, 12, '#4f3a2a', { italic: true, max: 84 })
  wood(c, x + 4, base - 14, w - 8, 14, { color: shade(WOOD, 0.2) })
}

/** Пересувна драбина на латунній рейці */
function ladder(c: Ctx, x: number, top: number, base: number) {
  line(c, poly([[x - 70, top], [x + 70, top]], false), 4, '#a88440')
  for (const [a, b] of [[[x - 10, top], [x - 34, base]], [[x + 18, top], [x - 6, base]]] as [P2, P2][]) { line(c, poly([a, b], false), 7.6, INK); line(c, poly([a, b], false), 4.8, '#b9824e') }
  for (let k = 0.12; k < 0.98; k += 0.11) {
    const y = top + (base - top) * k
    const l = x - 10 - 24 * k
    line(c, poly([[l, y], [l + 28, y]], false), 5.4, INK)
    line(c, poly([[l, y], [l + 28, y]], false), 3, '#d9a86a')
  }
  for (const xx of [x - 34, x - 6]) fill(c, oval(xx, base, 4), '#4a3a30')
}

/** Стіл із великим розгорнутим гербарієм */
function herbariumTable(c: Ctx, x: number, base: number, w: number) {
  floorShadow(c, x, base, w, 50, 0.4)
  for (const px of [x + 8, x + w - 22]) wood(c, px, base - 70, 14, 70, { color: shade(WOOD, 0.1), vertical: true, seed: px })
  wood(c, x + 4, base - 72, w - 8, 18, { color: WOOD })
  boardTop(c, x - 6, base - 128, w + 12, 54, { color: '#b9824e', lip: 10, seed: 33 })
  // Розгорнутий гербарій
  const [bx, by] = [x + w / 2, base - 104]
  castShadow(c, bx + 4, by + 12, 118, 14, 0.36)
  const pages = blob([[bx - 112, by + 16], [bx - 106, by - 20], [bx - 50, by - 26], [bx, by - 18], [bx + 50, by - 26], [bx + 106, by - 20], [bx + 112, by + 16], [bx, by + 20]])
  fill(c, blob([[bx - 118, by + 20], [bx - 112, by - 16], [bx, by - 12], [bx + 112, by - 16], [bx + 118, by + 20], [bx, by + 25]]), '#4f6a5c')
  solid(c, pages, '#fbf2dc', [bx - 112, by - 26, 224, 46], { width: 1.8, depth: 0.2 })
  line(c, poly([[bx, by - 18], [bx, by + 20]], false), 1.4, alpha(INK, 0.4))
  // Притиснуті рослини й підписи
  at(c, bx - 56, by - 2, () => {
    for (let i = 0; i < 9; i++) leaf(c, 0, 0, 15, 8, (i / 9) * TAU, i % 2 ? '#8fb597' : '#a7c9a0', { width: 0.6, tip: '#d99a8e' })
    line(c, poly([[-26, 15], [26, 15]], false), 1, alpha(INK, 0.4))
  })
  at(c, bx + 52, by - 4, () => {
    line(c, blob([[0, 14], [2, 0], [-2, -14]], false), 1.2, '#7d8a5c')
    for (let i = 0; i < 6; i++) leaf(c, 0, 10 - i * 4.5, 12 - i, 5, i % 2 ? -0.4 : -2.7, '#9ab884', { width: 0.6 })
    for (let k = 0; k < 3; k++) line(c, poly([[18, -10 + k * 6], [34, -10 + k * 6]], false), 0.9, alpha(INK, 0.35))
  })
  slab(c, bx - 74, by + 7, 34, 7, '#fff8e6', { r: 1, width: 0.9, depth: 0.05 })
  // Лупа, чорнило, перо, засушений листок і горщик
  at(c, x + 44, base - 108, () => {
    line(c, poly([[8, 8], [22, 20]], false), 5, '#6a4630')
    fill(c, oval(0, 0, 12), 'rgba(210,240,240,.6)')
    line(c, oval(0, 0, 12), 2.6, '#a88440')
    fill(c, oval(-4, -4, 3, 2), 'rgba(255,255,255,.8)')
  })
  slab(c, x + w - 64, base - 118, 16, 14, '#2f3f4f', { r: 3, width: 1.5 })
  line(c, blob([[x + w - 56, base - 118], [x + w - 46, base - 138], [x + w - 34, base - 150]], false), 2, '#f4e8cf')
  leaf(c, x + 30, base - 88, 18, 9, -0.3, '#d9a05a', { width: 0.8 })
  decorPlant(c, x + w - 28, base - 82, 0.52, 'rosette', { pot: '#e9dcc3', seed: 7 })
}

/** Стілець спинкою до нас */
function chair(c: Ctx, x: number, base: number) {
  castShadow(c, x + 3, base - 2, 24, 7, 0.38)
  for (const k of [-16, 11]) slab(c, x + k, base - 34, 5, 34, shade(WOOD, 0.1), { r: 1, width: 1.6 })
  slab(c, x - 20, base - 40, 40, 9, '#a87348', { r: 3, width: 1.8 })
  for (const k of [-17, 13]) slab(c, x + k, base - 86, 5, 48, WOOD, { r: 2, width: 1.6 })
  slab(c, x - 20, base - 90, 40, 12, '#a87348', { r: 5, width: 1.8 })
  slab(c, x - 13, base - 74, 26, 6, '#c9775a', { r: 3, width: 1.4 })
}

/** Картотека з шухлядками: низ ліворуч у (x, base) */
function cardCatalogue(c: Ctx, x: number, base: number) {
  const [w, h] = [150, 110]
  floorShadow(c, x, base, w, 30, 0.4)
  slab(c, x, base - h, w, h, '#9a6a40', { r: 3, width: 2.2, depth: 0.35 })
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
    const [dx, dy] = [x + 8 + i * 27.5, base - h + 10 + j * 23]
    const open = i === 3 && j === 1
    panel(c, dx, dy + (open ? 4 : 0), 24, 19, open ? '#b9824e' : '#a87348', 2)
    slab(c, dx + 6, dy + 4 + (open ? 4 : 0), 12, 6, '#f4e8cf', { r: 1, width: 0.8, depth: 0.05 })
    fill(c, oval(dx + 12, dy + 14 + (open ? 4 : 0), 2), '#d9b25c')
    if (open) for (let k = 0; k < 4; k++) slab(c, dx + 3 + k * 1.2, dy - 8 + k * 2, 18, 10, k % 2 ? '#fff8e6' : '#f1e3c6', { r: 1, width: 0.8, depth: 0.05 })
  }
  wood(c, x - 6, base - h - 8, w + 12, 10, { color: '#b9824e', r: 3 })
  for (const k of [10, w - 18]) slab(c, x + k, base - 6, 8, 8, '#5a3b28', { r: 1, width: 1.4 })
  decorPlant(c, x + 30, base - h - 8, 0.62, 'trail', { pot: '#e9dcc3', seed: 3 })
  // Стос карток і олівець зверху
  slab(c, x + 76, base - h - 16, 32, 8, '#fff8e6', { r: 1, width: 1.2, depth: 0.05 })
  slab(c, x + 78, base - h - 22, 30, 7, '#f1e3c6', { r: 1, width: 1.2, depth: 0.05 })
  line(c, poly([[x + 114, base - h - 12], [x + 136, base - h - 18]], false), 3, '#d9b25c')
}

/** Глобус на дерев'яній ніжці: низ у (x, base) */
function globe(c: Ctx, x: number, base: number) {
  castShadow(c, x + 4, base - 2, 30, 8, 0.4)
  for (const s of [-1, 1]) for (const [lw, col] of [[5, INK], [3, '#8a5a38']] as const) line(c, poly([[x, base - 40], [x + s * 20, base]], false), lw, col)
  slab(c, x - 4, base - 52, 8, 16, '#8a5a38', { r: 2, width: 1.6 })
  const g = oval(x, base - 84, 30)
  fill(c, g, down(c, base - 114, base - 54, '#a9d2d4', '#5f9aa8'))
  inside(c, g, () => {
    for (const [px, py, pts] of [[x - 18, base - 96, [[0, 0], [14, -6], [22, 6], [12, 20], [2, 14]]], [x + 8, base - 80, [[0, 0], [12, -4], [16, 10], [6, 24], [-2, 12]]], [x - 6, base - 66, [[0, 0], [10, 2], [6, 8]]]] as const)
      fill(c, blob(pts.map(([a, b]) => [px + a, py + b] as P2)), '#d9c48a')
    fill(c, oval(x - 9, base - 96, 14, 9), 'rgba(255,255,255,.35)')
    fill(c, oval(x + 12, base - 74, 30, 30), 'rgba(30,50,70,.22)')
  })
  line(c, g, 2, '#3f5a62')
  const ring = new Path2D()
  ring.ellipse(x, base - 84, 37, 37, 0.35, Math.PI * 0.6, Math.PI * 2.4)
  line(c, ring, 5, INK)
  line(c, ring, 3, '#d9b25c')
}

/** Письмовий стіл із листами й щоденником: низ ліворуч у (x, base) */
function writingDesk(c: Ctx, x: number, base: number, w: number, night: boolean) {
  floorShadow(c, x, base, w, 44, 0.4)
  slab(c, x + 4, base - 74, 64, 74, WOOD, { r: 2, width: 2, depth: 0.4 })
  for (let i = 0; i < 3; i++) { panel(c, x + 10, base - 68 + i * 22, 52, 18, '#9a6a40'); fill(c, oval(x + 36, base - 59 + i * 22, 2.4), '#d9b25c') }
  slab(c, x + w - 16, base - 74, 12, 74, WOOD, { r: 2, width: 2 })
  boardTop(c, x - 4, base - 116, w + 8, 40, { color: '#b9824e', lip: 9, seed: 44 })
  // Лампа банкіра
  const [lx, ly] = [x + 40, base - 96]
  if (night) fill(c, oval(lx, ly - 8, 70), glow(c, lx, ly - 8, 70, 'rgba(255,222,140,.7)', 'rgba(255,210,110,0)'))
  slab(c, lx - 12, ly - 4, 24, 6, '#a88440', { r: 2, width: 1.5 })
  line(c, poly([[lx, ly - 4], [lx, ly - 22]], false), 3, '#a88440')
  solid(c, blob([[lx - 24, ly - 20], [lx - 20, ly - 32], [lx + 20, ly - 32], [lx + 24, ly - 20]]), '#3f7a5c', [lx - 24, ly - 32, 48, 12], { width: 1.8 })
  fill(c, box(lx - 22, ly - 21, 44, 3), night ? '#fff0b8' : '#f4e3bf')
  shine(c, lx - 14, ly - 30, 3, 14, 0.5)
  // Щоденник, стос листів, конверт із маркою, перо
  const [dx, dy] = [x + 110, base - 96]
  solid(c, blob([[dx - 34, dy + 6], [dx - 30, dy - 14], [dx, dy - 12], [dx + 30, dy - 14], [dx + 34, dy + 6], [dx, dy + 8]]), '#fbf2dc', [dx - 34, dy - 14, 68, 22], { width: 1.6 })
  fill(c, box(dx - 1, dy - 14, 2, 22), '#c9775a')
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) line(c, poly([[dx + s * 6, dy - 8 + i * 3.6], [dx + s * 26, dy - 8 + i * 3.6]], false), 0.8, alpha(INK, 0.4))
  rosette(c, dx + 20, dy - 2, 5, '#8fb597', { rings: 2, flat: 0.9, width: 0.4 })
  for (let i = 0; i < 4; i++) at(c, x + w - 46, dy + 2 - i * 4, () => slab(c, -18, -8, 36, 16, i % 2 ? '#fff8e6' : '#f1e3c6', { r: 1, width: 1, depth: 0.06 }), 1, (i - 1.5) * 0.08)
  at(c, x + w - 46, dy - 14, () => {
    line(c, poly([[-18, -8], [0, 2], [18, -8]], false), 1, alpha(INK, 0.5))
    slab(c, 8, -6, 7, 8, '#c9775a', { r: 1, width: 0.8 })
    fill(c, oval(-2, 2, 4), '#b3423a')
  }, 1, 0.12)
  line(c, blob([[dx + 36, dy - 4], [dx + 52, dy - 24], [dx + 64, dy - 38]], false), 2, '#f4e8cf')
  leaf(c, dx + 54, dy - 26, 16, 6, -0.95, '#f4e8cf', { width: 0.6 })
}

export function libraryScene(o: SceneLook & { decor?: readonly string[] }): Scene {
  const W = LIB_WALL
  const props: Prop[] = [
    still(W + 26, [10, 0, 320, 260], (c) => bookcase(c, 24, W + 26, 282, 222, 5, 'Довідник')),
    still(W + 27, [190, 20, 150, 240], (c) => ladder(c, 268, 30, W + 24)),
    still(W + 26, [676, 0, 320, 260], (c) => bookcase(c, 694, W + 26, 282, 222, 21, 'Ехеверії', { echeveria: true })),
    // Підвіконня з подушками, рослинами й котом
    still(W + 14, [WINDOW.x - 30, 170, WINDOW.w + 60, 70], (c) => {
      const { x, w } = WINDOW
      floorShadow(c, x - 10, W + 14, w + 20, 18, 0.35)
      wood(c, x - 14, W - 20, w + 28, 34, { color: WOOD })
      boardTop(c, x - 18, W - 34, w + 36, 16, { color: '#c9775a', lip: 6, seed: 3 })
      for (const [px, col] of [[x + 6, '#e3c38a'], [x + w - 34, '#6f9d86']] as const) solid(c, blob([[px, W - 30], [px + 4, W - 52], [px + 28, W - 54], [px + 32, W - 32]]), col, [px, W - 54, 32, 24], { width: 1.6 })
      decorPlant(c, x + 56, W - 32, 0.6, 'aloe', { pot: '#c96f45', seed: 4 })
      decorPlant(c, x + 134, W - 32, 0.6, 'barrel', { pot: '#e9dcc3', bloom: '#e8849a', seed: 5 })
    }),
    moving(W + 15, [WINDOW.x + 70, W - 70, 60, 50], (c, t) => sleepingCat(c, WINDOW.x + 100, W - 30, Math.sin(t * 1.6))),
    still(470, [300, 300, 400, 190], (c) => herbariumTable(c, 336, 470, 328)),
    still(472, [270, 370, 60, 110], (c) => chair(c, 300, 470)),
    still(472, [670, 370, 60, 110], (c) => chair(c, 700, 470)),
    still(500, [40, 340, 180, 170], (c) => cardCatalogue(c, 52, 500)),
    still(560, [180, 440, 100, 130], (c) => globe(c, 236, 558)),
    still(560, [700, 420, 280, 150], (c) => writingDesk(c, 726, 560, 236, o.night)),
    still(600, [800, 480, 60, 120], (c) => chair(c, 830, 600)),
    still(668, [0, 500, 110, 185], (c) => floorLamp(c, 44, 668, o.night)),
    still(720, [30, 600, 200, 145], (c) => {
      armchair(c, 106, 716)
      sideTable(c, 192, 722)
    }),
    // Великий вазон і стоси книжок біля дверей
    still(732, [860, 560, 130, 180], (c) => {
      castShadow(c, 930, 728, 40, 11, 0.4)
      decorPlant(c, 926, 732, 1.5, 'snake', { pot: '#5f95a8', style: 'zig', seed: 8 })
    }),
    still(730, [600, 650, 120, 90], (c) => {
      castShadow(c, 646, 728, 42, 9, 0.38)
      for (let i = 0; i < 5; i++) slab(c, 616 + (i % 2) * 4, 722 - i * 9, 56 - i * 2, 9, SPINES[(i * 3) % 7], { r: 1, width: 1.3 })
      decorPlant(c, 690, 730, 0.6, 'opuntia', { pot: '#e0a94b', seed: 2 })
    }),
    still(730, [330, 640, 90, 100], (c) => {
      castShadow(c, 376, 728, 30, 9, 0.38)
      decorPlant(c, 372, 732, 0.95, 'euphorbia', { pot: '#d88e8a', style: 'stripe' })
    }),
    // Порошинки в промені з вікна
    moving(800, [380, 200, 300, 220], (c, time) => {
      if (o.night) return
      for (let i = 0; i < 10; i++) {
        const k = (time * 0.03 + i * 0.37) % 1
        fill(c, oval(420 + i * 22 + Math.sin(time * 0.4 + i) * 10, 380 - k * 150, 1.5), alpha('#fff4c4', 0.75 * Math.sin(k * Math.PI)))
      }
    }),
  ]
  if (o.night) props.push(libraryNight())
  const [a, b] = LIB_DOOR
  return {
    w: LIB_W,
    h: LIB_H,
    around: o.night ? '#1d2038' : '#33453f',
    back: (c) => paintLibraryBack(c, o),
    props,
    walls: [
      [0, 0, LIB_W, W + 6],
      [0, 0, 14, LIB_H],
      [LIB_W - 14, 0, 14, LIB_H],
      [0, 730, a, 30],
      [b, 730, LIB_W - b, 30],
      [20, W, 290, 26],
      [690, W, 290, 26],
      [WINDOW.x - 20, W, WINDOW.w + 40, 14],
      [330, 418, 340, 52],
      [278, 452, 44, 18], [678, 452, 44, 18],
      [52, 466, 150, 34],
      [218, 544, 40, 16],
      [722, 518, 244, 42],
      [812, 584, 38, 16],
      [14, 654, 208, 80],
      [880, 706, 96, 28],
      [606, 706, 96, 26],
      [348, 712, 50, 22],
    ],
    spots: [
      { id: 'guide', label: 'Довідник', area: [24, 4, 282, 244], stand: { x: 150, y: 276, dir: 'up' } },
      { id: 'echeverias', label: 'Ехеверії', area: [694, 4, 282, 244], stand: { x: 836, y: 276, dir: 'up' } },
      { id: 'album', label: 'Альбом рослин', area: [330, 340, 340, 132], stand: { x: 500, y: 494, dir: 'up' } },
      { id: 'story', label: 'Щоденник теплиці', area: [720, 440, 248, 122], stand: { x: 760, y: 586, dir: 'up' } },
      { id: 'exit', label: 'До подвір’я', area: [430, 684, 140, 76], stand: { x: 500, y: 722, dir: 'down' } },
    ],
  }
}
