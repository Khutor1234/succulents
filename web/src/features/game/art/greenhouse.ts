import type { DeviceId, Shelf } from '../engine/types'
import { across, alpha, blob, box, castShadow, type Ctx, down, fill, glow, INK, inside, line, oval, PAL, planks, poly, random, shade, solid } from './ink'
import { clayPot, floor, rosette, type Size, W, wall, WALL } from './greenhouseBack'
import { alongAisle, butterfly, floorStories, GROW, growSign, peg, sideGreens, tableStory } from './greenhouseDecor'
import { birdhouse, hammock, radioNotes, seedCabinet } from './greenhouseExtras'
import { at, basket, crate, nightfall, potStack, sack, stringLights, wateringCan } from './props'
import type { Prop, Rect, Scene, SceneLook, Spot } from './scene'
import type { GreenhouseLook } from './greenhouseLook'
import { hospitalBack, hospitalFront, hospitalUnder } from './greenhouseHospital'

/** Теплиця: столи (полиці) у два ряди, робочий стіл, бочка з водою й книжки. Стіна й підлога — greenhouseBack.ts */

export const BENCH = { w: 424, top: 40, depth: 46, step: 102 }
const FIRST = 520
const ROW = 252
const COLS = [86, 650] as const

const benchAt = (i: number) => ({ x: COLS[i % 2], base: FIRST + Math.floor(i / 2) * ROW })
/** Де стоїть горщик: середина його денця; base — край стола */
export function slotAt(shelf: number, slot: number) {
  const b = benchAt(shelf)
  return { x: b.x + 59 + slot * BENCH.step, y: b.base - BENCH.top - 13, base: b.base }
}
/** Де стати, щоб доглянути рослину: поруч, а не перед нею — щоб її було видно */
export function careAt(shelf: number, slot: number) {
  const s = slotAt(shelf, slot)
  const left = slot >= 2
  return { x: s.x + (left ? -54 : 54), y: s.base + 13, dir: left ? ('right' as const) : ('left' as const) }
}

interface Options extends SceneLook {
  shelves: Shelf[]
  devices: DeviceId[]
  /** Розмір теплиці: 1 — затишна проста … 4 — ботанічна оранжерея */
  size?: Size
  /** Куплені прикраси: gh-radio, gh-hammock, gh-birdhouse, gh-stained */
  decor?: readonly string[]
  /** Підлога й колір рам, які вибрав гравець */
  look?: GreenhouseLook
  /** Скільки води в бочці: 1 — повна … 0 — порожня; без цього — повна й без мірної трубки */
  water?: number
}

/** Що стоїть під столом: стоси горщиків, ящики, кошик, лійка, мішечок */
function underBench(c: Ctx, i: number, x: number, base: number) {
  const r = random(i * 7 + 3)
  const first = Math.floor(r() * 5)
  for (let k = 0; k < 4; k++) {
    const px = x + 62 + k * 92 + (k > 1 ? 16 : 0) + r() * 16
    const y = base - 4
    const kind = (first + k * (1 + (i % 2))) % 5
    if (kind === 0) {
      potStack(c, px - 12, y, 19, 2, r() < 0.5 ? PAL.terracotta : '#b9623c')
      potStack(c, px + 11, y, 17, 2, '#d88e6a')
    } else if (kind === 1) {
      crate(c, px - 22, y, 46, 19, { color: '#c9955e', slats: 2 })
      for (const d of [-11, 2, 14]) rosette(c, px + d, y - 20, 7.5, ['#9ac47f', '#c9a2b4', '#9dbcc0'][Math.abs(d) % 3], 0.8)
    } else if (kind === 2) basket(c, px, y, 38, 18)
    else if (kind === 3) at(c, px, y, () => wateringCan(c, 0, 0, 0.62, ['#6d9aa5', '#d9775a', '#e0ab4e'][i % 3]))
    else sack(c, px, y, 32, 21, { fill: '#7a563e', grains: ['#5d4232', '#a08a72', '#e9dcc3'], seed: i + k })
  }
}

function benchProps(i: number, shelf: Shelf, o: Options): Prop[] {
  const { x, base } = benchAt(i)
  const y = base - BENCH.top
  const { w, depth } = BENCH
  const size = o.size ?? 1
  const paint = (c: Ctx) => {
    castShadow(c, x + w / 2 + 8, base - 4, w / 2 + 22, 26, 0.36)
    // Унизу — дрібниці: горщики, ящики, лійка
    fill(c, box(x + 14, y + 8, w - 28, 24), 'rgba(62,36,36,.5)')
    if (shelf.kind === 'hospital') hospitalUnder(c, x, y, w, BENCH.top)
    else underBench(c, i, x, base)
    const iron = size === 4
    for (const px of [x + 6, x + w - 20, x + w / 2 - 7]) {
      solid(c, box(px, y + 4, 14, BENCH.top - 4, 2), iron ? '#4f8272' : PAL.woodDark, [px, y, 14, BENCH.top], { width: 2, depth: 0.5 })
      if (iron) solid(c, box(px - 2, base - 7, 18, 7, 2), '#dcb45c', [px - 2, base - 7, 18, 7], { width: 1.6 })
    }
    // Стільниця: дошки зверху й торець
    const top = box(x, y - depth, w, depth + 2, [7, 7, 0, 0])
    inside(c, top, () => {
      planks(c, x, y - depth, w, depth + 2, { size: 15.4, color: o.night ? '#a47650' : size >= 3 ? '#dcb183' : '#cf9a63', seed: i + 5 })
      fill(c, box(x, y - depth, w, depth), across(c, x, x + w, 'rgba(255,240,200,.28)', 'rgba(255,240,200,0)', 'rgba(80,40,40,.2)'))
    })
    line(c, top, 2.4, shade(PAL.woodDark, 0.45))
    fill(c, box(x, y - depth, w, 9), down(c, y - depth, y - depth + 9, 'rgba(90,50,40,.25)', 'rgba(90,50,40,0)'))
    const edge = ['', '#b27744', '#c08650', '#7fa98f', '#f1e7d0'][size]
    solid(c, box(x - 4, y, w + 8, 13, 3), edge, [x - 4, y, w + 8, 13], {
      width: 2.4,
      detail: () => {
        if (size < 3) planks(c, x - 4, y, w + 8, 13, { size: 13, color: edge, seed: i + 2 })
        else for (let k = 0; k < 22; k++) fill(c, poly([[x + 4 + k * 20, y + 6.5], [x + 10 + k * 20, y + 3], [x + 16 + k * 20, y + 6.5], [x + 10 + k * 20, y + 10]]), size === 3 ? '#f1e7d0' : '#4f8272')
        fill(c, box(x - 2, y + 1.4, w + 4, 1.6), 'rgba(255,246,214,.5)')
      },
    })
    fill(c, box(x + 2, y + 13, w - 4, 7), down(c, y + 13, y + 20, 'rgba(50,25,30,.45)', 'rgba(50,25,30,0)'))
    if (size === 2) stringLights(c, [[x + 4, y + 13], [x + w / 3, y + 12], [x + (w * 2) / 3, y + 12], [x + w - 4, y + 13]], 4, o.night)
    // Вологі кружечки під горщиками
    for (let s = 0; s < 4; s++) {
      const at = slotAt(i, s)
      const e = oval(at.x, at.y + 1, 31, 10)
      fill(c, e, 'rgba(70,38,32,.16)')
      line(c, e, 1.3, 'rgba(70,38,32,.22)')
    }
    const story = random(i * 13 + 5)
    tableStory(c, x + 110 + Math.floor(story() * 3) * BENCH.step, y - 8, (i * 5 + 3) % 6)
    // Табличка: номер або підпис гравця
    c.font = '800 15px "Bricolage Grotesque", sans-serif'
    const text = shelf.label ?? String(i + 1)
    const pw = Math.max(32, c.measureText(text).width + 20)
    solid(c, box(x + 16, y + 3, pw, 22, 4), PAL.cream, [x + 16, y + 3, pw, 22], { width: 1.8 })
    c.fillStyle = PAL.greenDark
    c.textAlign = 'center'
    c.fillText(text, x + 16 + pw / 2, y + 19.5)
  }
  const props: Prop[] = [{ base: base - 30, paint, bounds: [x - 30, y - depth - 6, w + 60, depth + BENCH.top + 36] }]
  if (shelf.kind === 'hospital') {
    // Скляна шафа-ізолятор: задня стінка й дах — за рослинами, легке скло й рамка — перед ними
    props.push({ base: base - 50, bounds: [x - 16, y - 250, w + 32, 260], paint: (c) => hospitalBack(c, x, y, w, depth) })
    props.push({ base: base + 0.6, bounds: [x - 16, y - 250, w + 32, 276], paint: (c) => hospitalFront(c, x, y, w, depth, o.night) })
  }
  if (shelf.lamp) {
    const ly = y - 176
    const strong = shelf.lamp === 2
    // Стійка — за рослинами, сама лампа й світло — перед ними
    props.push({
      base: base - 48,
      bounds: [x - 10, ly - 30, w + 20, 190],
      paint: (c) => {
        for (const px of [x + 4, x + w - 12]) solid(c, box(px, ly, 8, 146, 3), PAL.metal, [px, ly, 8, 146], { width: 2 })
        solid(c, box(x, ly - 8, w, 9, 4), PAL.metal, [x, ly - 8, w, 9], { width: 2 })
      },
    })
    props.push({
      base: base + 0.5,
      bounds: [x - 40, ly - 10, w + 80, 200],
      paint: (c) => {
        const lw = strong ? 330 : 240
        const cx = x + w / 2
        for (const dx of [-lw / 2 + 24, lw / 2 - 24]) line(c, poly([[cx + dx, ly - 2], [cx + dx, ly + 10]], false), 2.4, PAL.metalDark)
        fill(c, poly([[cx - lw / 2, ly + 24], [cx + lw / 2, ly + 24], [cx + lw / 2 + 52, ly + 178], [cx - lw / 2 - 52, ly + 178]]), down(c, ly + 24, ly + 178, `rgba(255,236,170,${strong ? 0.5 : 0.34})`, 'rgba(255,236,170,0)'))
        const tube = box(cx - lw / 2 + 7, ly + 18, lw - 14, strong ? 11 : 7, 4)
        fill(c, tube, '#fff9dc')
        line(c, tube, 1.4, '#d9a94c')
        solid(c, poly([[cx - lw / 2 + 12, ly + 8], [cx + lw / 2 - 12, ly + 8], [cx + lw / 2, ly + 21], [cx - lw / 2, ly + 21]]), strong ? '#3f7a5c' : '#6f8f83', [cx - lw / 2, ly + 8, lw, 13], { width: 2.2 })
      },
    })
  }
  if (o.devices.includes('drip'))
    props.push({
      base: base + 0.2,
      bounds: [x - 8, y - 60, w + 16, 66],
      paint: (c) => {
        line(c, poly([[x + 2, y - 5], [x + w - 6, y - 5]], false), 4, '#3f4b49')
        for (let s = 0; s < 4; s++) {
          const at = slotAt(i, s)
          line(c, poly([[at.x - 40, y - 6], [at.x - 33, y - 30]], false), 2.2, '#3f4b49')
        }
      },
    })
  return props
}

/** Місце для майбутньої полиці: розмітка на підлозі */
function freePlace(i: number): Prop {
  const { x, base } = benchAt(i)
  return {
    base: base - 60,
    bounds: [x - 14, base - 92, BENCH.w + 28, 104],
    paint: (c) => {
      fill(c, box(x, base - 74, BENCH.w, 72, 10), 'rgba(255,250,228,.22)')
      c.setLineDash([12, 10])
      line(c, box(x, base - 74, BENCH.w, 72, 10), 3, 'rgba(120,80,55,.5)')
      c.setLineDash([])
      for (const px of [x + 3, x + BENCH.w - 3]) for (const py of [base - 70, base - 3]) peg(c, px, py)
      c.fillStyle = 'rgba(96,62,44,.85)'
      c.font = '700 17px "DM Sans", sans-serif'
      c.textAlign = 'center'
      c.fillText('Місце для нової полиці', x + BENCH.w / 2, base - 32)
    },
  }
}

/** Робочий стіл: насіння, лотки, пензлик — тут схрещують і сіють */
function workTable(): Prop {
  const x = 44
  const base = 318
  return {
    base,
    bounds: [x - 24, base - 226, 320, 250],
    paint: (c) => {
      castShadow(c, x + 138, base - 2, 158, 22, 0.36)
      const board = box(x + 8, base - 190, 256, 104, 6)
      solid(c, board, '#b98554', [x + 8, base - 190, 256, 104], { detail: () => planks(c, x + 8, base - 190, 256, 104, { size: 21, color: '#c08a58', seed: 9 }) })
      for (const [dx, col] of [[34, '#8fa39a'], [62, '#d9662f'], [90, '#3f7a5c']] as const) {
        fill(c, oval(x + dx, base - 178, 2.5), '#5b3b28')
        solid(c, box(x + dx - 4, base - 176, 8, 26, 4), col, [x + dx - 4, base - 176, 8, 26], { width: 1.8 })
        solid(c, blob([[x + dx - 8, base - 150], [x + dx + 8, base - 150], [x + dx + 6, base - 130], [x + dx, base - 122], [x + dx - 6, base - 130]]), '#bcc8c4', [x + dx - 8, base - 150, 16, 28], { width: 1.8 })
      }
      // Схема «мама × тато → дитина»
      c.save()
      c.translate(x + 186, base - 140)
      c.rotate(0.03)
      solid(c, box(-58, -38, 116, 74, 3), '#fff8e4', [-58, -38, 116, 74], { width: 1.8 })
      rosette(c, -34, -12, 15, '#88a9b5', 0.85)
      rosette(c, 34, -12, 15, '#cf8fa0', 0.85)
      line(c, poly([[-6, -18], [6, -6]], false), 3, PAL.orange)
      line(c, poly([[6, -18], [-6, -6]], false), 3, PAL.orange)
      line(c, poly([[0, 2], [0, 10]], false), 2, '#7a5a44')
      rosette(c, 0, 21, 13, '#a994bd', 0.85)
      fill(c, oval(0, -35, 3.4), '#c4412f')
      c.restore()
      for (const px of [x + 10, x + 248]) solid(c, box(px, base - 62, 16, 62, 2), PAL.woodDark, [px, base - 62, 16, 62])
      fill(c, box(x + 26, base - 50, 222, 34), 'rgba(58,34,34,.45)')
      solid(c, box(x + 22, base - 22, 230, 9, 2), '#a5713f', [x + 22, base - 22, 230, 9], { width: 2 })
      for (const [px, col] of [[62, '#d9c08c'], [122, '#b98b62'], [190, '#c9a0a0']] as const)
        solid(c, blob([[x + px - 22, base - 20], [x + px - 24, base - 38], [x + px - 12, base - 50], [x + px + 14, base - 49], [x + px + 24, base - 36], [x + px + 22, base - 20]]), col, [x + px - 24, base - 50, 48, 30], { width: 2 })
      const top = box(x, base - 94, 274, 33, [6, 6, 0, 0])
      inside(c, top, () => planks(c, x, base - 94, 274, 33, { size: 16.5, color: '#d8a66e', seed: 12 }))
      line(c, top, 2.4, shade(PAL.woodDark, 0.45))
      solid(c, box(x - 4, base - 62, 282, 12, 3), '#b27744', [x - 4, base - 62, 282, 12])
      // На столі: лоток, пакетики насіння, пензлики, горщик
      solid(c, poly([[x + 22, base - 84], [x + 102, base - 84], [x + 108, base - 66], [x + 16, base - 66]]), '#5d7468', [x + 16, base - 84, 92, 18], { width: 2 })
      for (let i = 0; i < 12; i++) rosette(c, x + 30 + (i % 6) * 13, base - 84 + Math.floor(i / 6) * 8, 6, ['#9ac47f', '#c9a2b4', '#9dbcc0'][i % 3], 0.75)
      for (const [dx, col] of [[132, '#f2c25a'], [150, '#d97f93'], [168, '#86b1c0']] as const) {
        c.save()
        c.translate(x + dx, base - 70)
        c.rotate((dx - 150) * 0.011)
        solid(c, box(-11, -31, 22, 31, 2), '#fff3d8', [-11, -31, 22, 31], { width: 1.8 })
        fill(c, box(-11, -31, 22, 8, 2), col)
        rosette(c, 0, -12, 7, col, 0.9)
        c.restore()
      }
      for (const [dx, h] of [[208, 40], [214, 34], [220, 43]]) {
        const tipX = x + dx + (dx - 214) * 0.8
        line(c, poly([[x + dx, base - 74], [tipX, base - 74 - h]], false), 3, '#8a5a33')
        fill(c, oval(tipX, base - 78 - h, 3, 6.5), '#3d2a24')
      }
      solid(c, box(x + 200, base - 90, 28, 24, 4), '#a9cfd3', [x + 200, base - 90, 28, 24], { width: 2 })
      clayPot(c, x + 252, base - 66, 28, 23)
      rosette(c, x + 252, base - 91, 14, '#b7a3cf', 0.75)
    },
  }
}

function barrel(water?: number): Prop {
  const x = 392
  const base = 312
  const level = water === undefined ? 1 : Math.min(1, Math.max(0, water))
  return {
    base,
    bounds: [x - 92, base - 130, 178, 148],
    paint: (c) => {
      castShadow(c, x + 4, base - 4, 58, 17, 0.36)
      const tap = poly([[x + 30, base - 124], [x + 30, base - 100], [x + 12, base - 100], [x + 12, base - 90]], false)
      line(c, tap, 7.5, INK)
      line(c, tap, 4.2, '#c89b52')
      const body = blob([[x - 36, base - 76], [x + 36, base - 76], [x + 43, base - 40], [x + 35, base - 2], [x, base + 3], [x - 35, base - 2], [x - 43, base - 40]])
      solid(c, body, '#a8703f', [x - 43, base - 76, 86, 80], {
        detail: () => {
          for (let i = -3; i < 4; i++) line(c, blob([[x + i * 12, base - 80], [x + i * 14, base - 40], [x + i * 12, base + 4]], false), 1.8, alpha('#5b371f', 0.55))
        },
      })
      for (const [width, col] of [[6.5, INK], [4, '#8c9a98']] as const) for (const y of [base - 60, base - 19]) line(c, blob([[x - 40, y], [x, y + 8], [x + 40, y]], false), width, col)
      solid(c, oval(x, base - 76, 37, 13), '#8a5a33', [x - 37, base - 89, 74, 26])
      if (level >= 1) {
        fill(c, oval(x, base - 74.5, 31, 9.5), down(c, base - 85, base - 64, '#3f86a0', '#7cc3d2'))
        line(c, blob([[x - 20, base - 76], [x - 8, base - 79], [x + 6, base - 77]], false), 2, 'rgba(255,255,255,.75)')
        line(c, oval(x + 12, base - 74, 9, 3), 1.3, 'rgba(255,255,255,.6)')
      } else barrelInside(c, x, base - 74.5, level)
      if (water !== undefined) gauge(c, x + 30, base, level)
      const lx = x - 50
      line(c, blob([[lx - 8, base - 26], [lx + 2, base - 42], [lx + 14, base - 26]], false), 4, '#2c5e6d')
      for (const [w, col] of [[7, INK], [3.5, '#4f93a6']] as const) line(c, poly([[lx - 8, base - 9], [lx - 30, base - 27], [lx - 35, base - 24]], false), w, col)
      solid(c, poly([[lx - 11, base - 28], [lx + 14, base - 28], [lx + 17, base - 2], [lx - 14, base - 2]]), '#4f93a6', [lx - 14, base - 28, 31, 26], { width: 2.2 })
    },
  }
}

/** Бочка зсередини: темні клепки, вода опустилась (порожня — видно мокре дно) */
function barrelInside(c: Ctx, x: number, y: number, level: number) {
  const mouth = oval(x, y, 31, 9.5)
  inside(c, mouth, () => {
    fill(c, mouth, down(c, y - 9.5, y + 9.5, '#3a2418', '#5d3a24'))
    for (let i = -3; i <= 3; i++) line(c, poly([[x + i * 9, y - 10], [x + i * 9.6, y + 10]], false), 1, 'rgba(30,15,10,.45)')
    const d = (1 - level) * 15
    if (level > 0.02) {
      const surf = oval(x, y + d, 31, 9.5)
      fill(c, surf, down(c, y + d - 9.5, y + d + 9.5, '#2f6f86', '#63aabd'))
      line(c, oval(x, y + d, 31, 9.5), 1.2, 'rgba(230,250,255,.55)')
      line(c, blob([[x - 18, y + d - 2], [x - 6, y + d - 4], [x + 6, y + d - 2.5]], false), 1.6, 'rgba(255,255,255,.6)')
    } else {
      // Порожньо: мокре дно й кілька крапель
      fill(c, oval(x + 4, y + 7, 18, 3.4), 'rgba(90,140,160,.45)')
      for (const [dx, dy] of [[-8, 5], [10, 6], [2, 8]]) fill(c, oval(x + dx, y + dy, 1.6, 1), 'rgba(200,240,250,.8)')
    }
    // Тінь від краю на внутрішній стінці
    fill(c, oval(x, y - 5, 31, 6), 'rgba(20,10,5,.35)')
  })
  line(c, mouth, 1.6, '#3b2418')
}
/** Мірна трубка збоку бочки: скільки води лишилось видно здалеку */
function gauge(c: Ctx, x: number, base: number, level: number) {
  const [top, low] = [base - 70, base - 12]
  const tube = box(x - 4, top, 8, low - top, 4)
  fill(c, tube, 'rgba(225,245,248,.85)')
  const y = low - (low - top) * level
  if (level > 0.01) fill(c, box(x - 3, y, 6, low - y, 3), down(c, y, low, '#5fb3cc', '#2f7f99'))
  for (let k = 1; k < 4; k++) line(c, poly([[x - 4, low - ((low - top) * k) / 4], [x - 1, low - ((low - top) * k) / 4]], false), 1, 'rgba(40,60,70,.6)')
  line(c, tube, 1.6, '#3f4b49')
  fill(c, box(x - 2.4, top + 3, 1.6, low - top - 8, 1), 'rgba(255,255,255,.6)')
  for (const yy of [top - 2, low + 2]) solid(c, box(x - 6, yy - 3, 12, 6, 2), '#c89b52', [x - 6, yy - 3, 12, 6], { width: 1.4 })
  if (level < 0.15) {
    // Червона мітка «мало води»
    fill(c, oval(x, low - 4, 6.5), 'rgba(230,80,60,.25)')
    line(c, poly([[x - 7, low - (low - top) * 0.15], [x + 7, low - (low - top) * 0.15]], false), 1.8, '#d9583c')
  }
}

/** Великий кактус, а куплені прилади — вентилятор і обігрівач — уздовж стіни */
function extras(o: Options): Prop[] {
  const bx = 706
  const base = 306
  const list: Prop[] = [
    {
      base,
      bounds: [bx - 60, base - 160, 124, 178],
      paint: (c) => {
        castShadow(c, bx + 4, base - 3, 46, 15, 0.36)
        const arm = (s: 1 | -1, y: number) => blob([[bx + s * 14, y], [bx + s * 36, y - 2], [bx + s * 45, y - 20], [bx + s * 45, y - 40], [bx + s * 37, y - 47], [bx + s * 30, y - 38], [bx + s * 28, y - 21], [bx + s * 14, y - 19]])
        for (const p of [arm(1, base - 62), arm(-1, base - 78)]) solid(c, p, '#5f9c63', [bx - 46, base - 124, 92, 70])
        solid(c, blob([[bx - 19, base - 34], [bx - 22, base - 110], [bx, base - 140], [bx + 22, base - 110], [bx + 19, base - 34]]), '#5f9c63', [bx - 22, base - 140, 44, 106], {
          detail: () => {
            for (let i = -2; i < 3; i++) line(c, blob([[bx + i * 8, base - 30], [bx + i * 9, base - 100], [bx + i * 3, base - 138]], false), 2, alpha('#2f5f41', 0.5))
          },
        })
        const r = random(3)
        for (let i = 0; i < 26; i++) {
          const px = bx + (Math.floor(r() * 5) - 2) * 8.5
          const py = base - 44 - r() * 84
          for (const s of [-1, 1]) line(c, poly([[px - 3, py - 2 * s], [px + 3, py + 2 * s]], false), 1.1, '#fff3d0')
        }
        for (const [px, py] of [[bx, base - 141], [bx + 38, base - 109], [bx - 9, base - 134]]) {
          for (let i = 0; i < 6; i++) fill(c, oval(px + Math.cos(i * 1.05) * 5, py + Math.sin(i * 1.05) * 4, 4.2, 3), '#e8708a')
          fill(c, oval(px, py, 2.8), '#ffe08a')
        }
        solid(c, blob([[bx - 33, base - 42], [bx + 33, base - 42], [bx + 27, base], [bx, base + 4], [bx - 27, base]]), '#d7a868', [bx - 33, base - 42, 66, 46], {
          detail: () => {
            for (let i = 0; i < 6; i++) line(c, blob([[bx - 36, base - 36 + i * 8], [bx, base - 32 + i * 8], [bx + 36, base - 36 + i * 8]], false), 1.6, alpha('#7a4f2c', 0.5))
            for (let i = -5; i < 6; i++) line(c, poly([[bx + i * 7, base - 44], [bx + i * 6, base + 4]], false), 1.4, alpha('#7a4f2c', 0.35))
          },
        })
      },
    },
  ]
  if (o.devices.includes('heater')) {
    const x = 800
    list.push({
      base,
      bounds: [x - 46, base - 80, 94, 96],
      paint: (c) => {
        castShadow(c, x + 2, base - 2, 34, 11, 0.36)
        for (const k of [-24, 24]) solid(c, box(x + k - 5, base - 10, 10, 10, 2), PAL.metalDark, [x + k - 5, base - 10, 10, 10], { width: 1.8 })
        for (let i = 0; i < 5; i++) solid(c, box(x - 30 + i * 12, base - 64, 12, 56, 5), '#f3e8d0', [x - 30 + i * 12, base - 64, 12, 56], { width: 2, depth: 0.5 })
        for (const y of [base - 56, base - 20]) fill(c, box(x - 28, y, 56, 3, 1), 'rgba(120,80,60,.3)')
        solid(c, oval(x + 33, base - 18, 5), '#d9583c', [x + 28, base - 23, 10, 10], { width: 1.6 })
        fill(c, oval(x, base - 30, 44, 36), glow(c, x, base - 30, 44, 'rgba(255,140,70,.45)', 'rgba(255,140,70,0)'))
      },
    })
  }
  if (o.devices.includes('fan')) {
    const x = 494
    const cage = [oval(x, base - 84, 30), oval(x, base - 84, 19)]
    list.push({
      base: base - 4,
      live: true,
      bounds: [x - 40, base - 120, 84, 130],
      paint: (c, t) => {
        const pole = poly([[x, base - 8], [x, base - 64]], false)
        line(c, pole, 8, INK)
        line(c, pole, 4.5, PAL.metal)
        solid(c, oval(x, base - 7, 22, 7), PAL.metalDark, [x - 22, base - 14, 44, 14], { width: 2 })
        fill(c, cage[0], 'rgba(235,245,240,.75)')
        for (let i = 0; i < 3; i++) {
          const a = t * 14 + i * 2.1
          fill(c, oval(x + Math.cos(a) * 12, base - 84 + Math.sin(a) * 12, 13, 7, a), '#5b93ad')
        }
        line(c, cage[0], 3, PAL.metalDark)
        line(c, cage[1], 1.2, PAL.metalDark)
        fill(c, oval(x, base - 84, 5), PAL.metalDark)
      },
    })
  }
  return list
}

/** Порошинки в сонячному світлі, а ввечері — світлячки */
function motes(o: Options, h: number): Prop {
  const r = random(40)
  const list = Array.from({ length: 22 }, () => [r() * W, WALL + r() * (h - WALL - 80), r() * 6, 1.2 + r() * 1.8])
  return {
    base: 1e6,
    live: true,
    bounds: [0, 0, W, h],
    paint: (c, t) => {
      for (const [x, y, p, z] of list) {
        const a = 0.3 + 0.3 * Math.sin(t * 1.1 + p * 3)
        c.fillStyle = o.night ? `rgba(225,255,150,${a + 0.2})` : `rgba(255,250,215,${a})`
        c.beginPath()
        c.arc(x + Math.sin(t * 0.3 + p) * 26, y + Math.cos(t * 0.22 + p) * 20, z, 0, 7)
        c.fill()
      }
    },
  }
}

/** Вечір: теплі кола від гірлянди й ліхтарів, решта — у синіх сутінках */
function evening(h: number, size: Size, rows: readonly number[], shelves: Shelf[]): Prop {
  const lamps = shelves.flatMap((s, i) => (s.lamp ? [{ x: benchAt(i).x + BENCH.w / 2, y: benchAt(i).base - 130, r: s.lamp === 2 ? 270 : 220, flat: 0.6, power: 0.95, color: '#fff0c8' }] : []))
  const mid = rows.flatMap((y) => [{ x: W / 2, y: y - 70, r: size === 1 ? 190 : 260, flat: 0.8, power: size === 1 ? 0.6 : 0.85 }])
  const tables = rows.flatMap((y) => [298, 862].map((x) => ({ x, y: y - 40, r: 320, flat: 0.5, power: 0.85 })))
  return nightfall(W, h, [
    { x: 180, y: 70, r: 330, flat: 0.45, power: 0.7 }, { x: 580, y: 90, r: 330, flat: 0.55, power: 0.8 }, { x: 980, y: 70, r: 330, flat: 0.45, power: 0.7 },
    { x: 180, y: 230, r: 230, flat: 0.7, power: 0.75 }, { x: 975, y: 230, r: 230, flat: 0.7, power: 0.75 },
    ...mid, ...tables, ...lamps, { x: W / 2, y: h - 60, r: 230, flat: 0.6, power: 0.75 },
  ], { dark: '#8a8fca', edge: '#6a70b4' })
}

export function greenhouseScene(o: Options, maxShelves: number): Scene {
  const n = o.shelves.length
  const size = o.size ?? 1
  const places = Math.max(maxShelves, n)
  const rows = Array.from({ length: Math.ceil(places / 2) }, (_, i) => FIRST + i * ROW)
  const last = rows[rows.length - 1]
  const h = last + 188
  const grow = { x: 716, y: h - 60 }
  const has = (id: string) => o.decor?.includes(id) ?? false
  const ham = { x0: 140, x1: 420, y: h - 54 }
  const spots: Spot[] = [
    { id: 'work', label: 'Схрещування й сіянці', area: [44, 124, 274, 196], stand: { x: 176, y: 346, dir: 'up' } },
    { id: 'water', label: 'Полити спраглих', area: [326, 190, 112, 126], stand: { x: 400, y: 342, dir: 'up' } },
    { id: 'exit', label: 'Надвір', area: [W / 2 - 66, h - 76, 132, 76], stand: { x: W / 2, y: h - 30, dir: 'down' } },
    ...(size < 4 ? [{ id: 'grow', label: 'Розширити теплицю', area: [grow.x - 4, grow.y - 106, GROW.w + 8, 110], stand: { x: 688, y: grow.y + 2, dir: 'right' } } satisfies Spot] : []),
    ...Array.from({ length: places - n }, (_, i): Spot => ({ id: `place:${n + i}`, label: 'Поставити полицю', quiet: true, area: [benchAt(n + i).x, benchAt(n + i).base - 58, BENCH.w, 62], stand: { x: W / 2, y: benchAt(n + i).base + 13, dir: (n + i) % 2 ? 'right' : 'left' } })),
    ...o.shelves.map((s, i): Spot => ({ id: `label:${i}`, label: s.label ? 'Змінити підпис' : 'Підписати полицю', quiet: true, area: [benchAt(i).x + 6, benchAt(i).base - BENCH.top - 2, s.label ? 190 : 110, 46], stand: careAt(i, 0) })),
  ]
  const walls: Rect[] = [
    [0, 0, W, WALL + 18],
    [0, 0, 22, h],
    [W - 22, 0, 22, h],
    [0, h - 40, W / 2 - 60, 60],
    [W / 2 + 60, h - 40, W / 2, 60],
    [40, 262, 284, 56],
    [328, 270, 114, 42],
    [672, 272, 70, 34],
    [864, 268, 226, 44],
    ...o.shelves.map((_, i): Rect => [benchAt(i).x, benchAt(i).base - 58, BENCH.w, 58]),
  ]
  // Арки й ліхтарі впритул до столів, фонтан, рослини під стінами
  if (size > 1) for (const y of rows) walls.push([512, y - 30, 14, 22], [W - 526, y - 30, 14, 22])
  if (size === 4) walls.push([522, 268, 116, 38])
  if (size > 1) walls.push([22, last + 86, 70, 24], [W - 92, last + 86, 70, 24])
  if (size < 4) walls.push([grow.x + 4, grow.y - 22, GROW.w - 6, 22])
  if (o.devices.includes('heater')) walls.push([768, 280, 66, 24])
  if (has('gh-hammock')) walls.push([ham.x0 - 8, ham.y - 10, 16, 14], [ham.x1 - 8, ham.y - 10, 16, 14], [ham.x0 + 30, ham.y - 34, ham.x1 - ham.x0 - 60, 22])
  if (o.devices.includes('fan')) walls.push([470, 284, 48, 18])
  return {
    w: W,
    h,
    back: (c) => {
      floor(c, o, h, size, rows, o.look)
      wall(c, o, size, has('gh-stained'), o.look)
    },
    props: [
      workTable(),
      barrel(o.water),
      seedCabinet({ radio: has('gh-radio') }),
      ...(has('gh-radio') ? [radioNotes()] : []),
      ...(has('gh-hammock') ? hammock(ham.x0, ham.x1, ham.y, o.season) : []),
      ...(has('gh-birdhouse') ? [birdhouse(520)] : []),
      ...extras(o),
      ...o.shelves.flatMap((s, i) => benchProps(i, s, o)),
      ...Array.from({ length: places - n }, (_, i) => freePlace(n + i)),
      ...sideGreens(o, size, rows, last),
      ...alongAisle(o, size, rows),
      ...floorStories(o, size, rows, last),
      ...(size < 4 ? [{ base: grow.y, bounds: [grow.x - 14, grow.y - 112, GROW.w + 40, 134], paint: (c) => at(c, grow.x, grow.y, () => growSign(c, size)) } satisfies Prop] : []),
      ...(o.season === 'winter' || o.night ? [] : [butterfly(h)]),
      ...(o.night ? [evening(h, size, rows, o.shelves)] : []),
      motes(o, h),
    ],
    walls,
    spots,
    around: o.night ? '#1f2745' : '#3d5647',
  }
}
