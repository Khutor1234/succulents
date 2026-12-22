/**
 * Сад під подвір'ям: тераса з гравію за низькою сухою кам'яною стінкою, грядки в кам'яних обідках,
 * рослини мексиканського нагір'я (малює garden.ts). З'являється лише тоді, коли є хоч одна грядка:
 * подвір'я стає довшим донизу на GARDEN_H.
 */
import type { Season } from '../engine/types'
import { alpha, blob, box, castShadow, down, fill, glow, line, mix, oval, poly, random, shade, tint } from './ink'
import type { Ctx, P2 } from './ink'
import { at, dots, leaf, moving, slab, snowCap, sprite, still, wood } from './props'
import type { Prop, Rect, SceneLook, Spot } from './scene'
import { gardenBounds, gardenSway, paintGardenStill, GARDEN_SIZE, type GardenStage } from './garden'
import { LAND, STONES, WIDE, YARD_H, YARD_W, stone, tuft } from './yardNature'

export interface GardenBed {
  bed: number
  id: string
  stage: GardenStage
  frost?: boolean
  dead?: boolean
}
/** На скільки подвір'я довшає, коли є сад */
export const GARDEN_H = 330
/** Низ сухої стінки й прохід у ній (сходинки від подвір'я) */
const WALL_Y = 868
const GAP = [830, 950] as const
/** Ряд грядок: центри; заповнюються від проходу назовні — bed:0 і bed:1 поруч зі сходинками */
const BED_Y = 1000
const BED = { rx: 86, ry: 33 }
const SLOTS = [704, 1076, 508, 1272, 312, 1468, 116, 1664] as const
const PATH_Y = 1066

export const bedAt = (n: number) => ({ x: SLOTS[n] ?? SLOTS[SLOTS.length - 1], y: BED_Y })
/** Де стати біля грядки: збоку-спереду, з боку проходу — щоб рослину було видно */
export function bedStand(n: number) {
  const { x } = bedAt(n)
  const left = x < (GAP[0] + GAP[1]) / 2
  return { x: x + (left ? 66 : -66), y: BED_Y + 50, dir: left ? ('left' as const) : ('right' as const) }
}

// ---------- Земля саду ----------

/** Гравій, доріжки з плит і травичка по краях; малюється разом із землею подвір'я */
export function paintGardenGround(c: Ctx, o: SceneLook, h: number) {
  const { season } = o
  const snow = season === 'winter'
  const l = LAND[season]
  const r = random(204)
  // Трава подвір'я до стінки
  fill(c, box(0, YARD_H - 30, YARD_W, WALL_Y - YARD_H + 40), down(c, YARD_H - 30, WALL_Y, alpha(l.grass, 0), shade(l.grass, 0.08)))
  if (!snow) for (let i = 0; i < 260 * WIDE; i++) tuft(c, r() * YARD_W, YARD_H - 10 + r() * (WALL_Y - YARD_H), 5 + r() * 4, l.blades, r)
  // Гравій — світла жорства, як у садах нагір'я
  const gravel = snow ? '#eef3f8' : '#dcc7a0'
  fill(c, box(0, WALL_Y - 6, YARD_W, h - WALL_Y + 6), down(c, WALL_Y, h, tint(gravel, 0.12), gravel, shade(gravel, 0.06)))
  if (!snow) {
    dots(c, 2600 * WIDE, 5, [0, WALL_Y, YARD_W, h - WALL_Y], ['#c4ab82', '#e9dbbd', '#b39a76', '#f3e7cf', '#a58c6c'], [0.9, 2.2], 0.8)
    // Сліди граблів — пологі дуги
    for (let i = 0; i < 30 * WIDE; i++) {
      const [x, y, w] = [r() * YARD_W, WALL_Y + 30 + r() * (h - WALL_Y - 60), 60 + r() * 80]
      for (let k = 0; k < 3; k++) line(c, blob([[x - w, y + k * 5], [x, y - 4 + k * 5], [x + w, y + k * 5]], false), 1, 'rgba(150,120,90,.16)')
    }
  } else {
    dots(c, 500 * WIDE, 5, [0, WALL_Y, YARD_W, h - WALL_Y], ['#c9ced8', '#ffffff', '#b4bcc8'], [0.8, 1.8], 0.8)
  }
  // Тінь від стінки на гравій
  fill(c, box(0, WALL_Y - 2, YARD_W, 26), down(c, WALL_Y - 2, WALL_Y + 24, 'rgba(70,50,40,.3)', 'rgba(70,50,40,0)'))
  // Доріжка з плит: уздовж ряду грядок і від сходинок до неї
  const flag = (x: number, y: number, w: number, d: number, seed: number) => {
    const q = random(seed)
    const col = snow ? mix(STONES[seed % 6], '#e8eef4', 0.5) : mix(STONES[seed % 6], '#b9a68a', q() * 0.3)
    stone(c, x, y, w, d, (q() - 0.5) * 0.2, col, q)
    if (snow) fill(c, oval(x - w * 0.2, y - d * 0.2, w * 0.5, d * 0.4), 'rgba(250,252,255,.85)')
  }
  for (let x = 40, i = 0; x < YARD_W - 30; i++) {
    const w = 24 + (i * 7) % 11
    flag(x + w, PATH_Y + ((i * 5) % 3) * 4 - 4, w, 12, i + 3)
    if (i % 3 === 1) flag(x + w * 0.6, PATH_Y + 26, w * 0.7, 9, i + 40)
    x += w * 2 + 6
  }
  for (let y = WALL_Y + 16, i = 0; y < PATH_Y - 10; y += 30, i++) {
    flag(GAP[0] + 32 + (i % 2) * 8, y, 24, 11, i + 70)
    flag(GAP[1] - 32 - (i % 2) * 8, y + 12, 22, 10, i + 80)
  }
  // Трав'янисті кущики й камінці там, де немає грядок
  for (let i = 0; i < 46 * WIDE; i++) {
    const x = r() * YARD_W
    const y = r() < 0.5 ? WALL_Y + 18 + r() * 30 : h - 40 + r() * 26
    if (x > GAP[0] - 10 && x < GAP[1] + 10 && y < PATH_Y) continue
    if (snow) fill(c, oval(x, y, 10 + r() * 10, 3 + r() * 3), 'rgba(255,255,255,.9)')
    else if (r() < 0.6) tuft(c, x, y, 7 + r() * 6, ['#b5a46a', '#c9b884', '#8f9a5c'], r)
    else stone(c, x, y, 6 + r() * 6, 4 + r() * 3, r(), STONES[Math.floor(r() * 6)], r)
  }
  if (!snow) for (const x of [GAP[0] - 6, GAP[1] + 6]) fill(c, oval(x, WALL_Y + 12, 12, 4), 'rgba(80,60,40,.2)')
}

/** Суха кам'яна стінка між подвір'ям і садом, з проходом і двома ліхтариками */
function stoneWall(o: SceneLook): Prop {
  const snow = o.season === 'winter'
  const parts: [number, number][] = [[10, GAP[0]], [GAP[1], YARD_W - 10]]
  return still(WALL_Y, [0, WALL_Y - 120, YARD_W, 136], (c) => {
    const r = random(91)
    for (const [x0, x1] of parts) {
      fill(c, box(x0, WALL_Y - 30, x1 - x0, 32, 4), '#8d7d6c')
      for (let row = 0; row < 3; row++) {
        const y = WALL_Y - 6 - row * 10
        for (let x = x0 + (row % 2) * 9; x < x1 - 4; ) {
          const w = 13 + r() * 12
          const col = mix(STONES[Math.floor(r() * 6)], r() < 0.25 ? '#a4664c' : '#9c9286', 0.35)
          stone(c, x + w / 2, y, w / 2 + 0.6, 5.6 + r(), (r() - 0.5) * 0.3, snow ? mix(col, '#dfe6ee', 0.3) : col, r)
          x += w + 1.5
        }
      }
      // Плоскі камені зверху
      for (let x = x0 + 4; x < x1 - 6; ) {
        const w = 18 + r() * 10
        stone(c, x + w / 2, WALL_Y - 34, w / 2 + 1, 5, 0, snow ? '#dde3ea' : mix(STONES[Math.floor(r() * 6)], '#c9b89c', 0.3), r)
        x += w + 1
      }
      if (snow) snowCap(c, x0, WALL_Y - 36, x1 - x0, 7, x0)
      else for (let x = x0 + 30; x < x1 - 20; x += 50 + r() * 60) {
        // Очиток, що звисає зі стінки
        for (let k = 0; k < 7; k++) fill(c, oval(x + (r() - 0.5) * 20, WALL_Y - 36 + r() * 14, 2.4, 1.8), mix('#7fae5a', '#c9703f', r() * 0.4))
      }
    }
    // Ліхтарики обабіч проходу
    for (const x of [GAP[0] - 4, GAP[1] + 4]) {
      // Ліхтарик на стовпчику: скляний ковпак під дашком
      slab(c, x - 3, WALL_Y - 66, 6, 32, '#4b524f', { r: 1, width: 1.4 })
      if (o.night) fill(c, oval(x, WALL_Y - 78, 34), glow(c, x, WALL_Y - 78, 34, 'rgba(255,226,140,.85)', 'rgba(255,214,120,0)'))
      slab(c, x - 7, WALL_Y - 88, 14, 20, o.night ? '#ffe9a6' : '#f4f7ee', { r: 2, width: 1.6, detail: () => fill(c, box(x - 4, WALL_Y - 86, 2.4, 15), 'rgba(255,255,255,.7)') })
      line(c, poly([[x, WALL_Y - 88], [x, WALL_Y - 68]], false), 1.2, '#4b524f')
      fill(c, poly([[x - 11, WALL_Y - 87], [x, WALL_Y - 97], [x + 11, WALL_Y - 87]]), '#3f4644')
      line(c, poly([[x - 11, WALL_Y - 87], [x, WALL_Y - 97], [x + 11, WALL_Y - 87]]), 1.4, '#262b2a')
      slab(c, x - 8, WALL_Y - 70, 16, 4, '#4b524f', { r: 1, width: 1.2 })
      if (snow) snowCap(c, x - 12, WALL_Y - 89, 24, 5, x)
    }
    // Табличка «Сад»
    at(c, GAP[1] + 40, WALL_Y - 34, () => {
      wood(c, -3, -40, 6, 40, { color: '#8a5a33', width: 1.6 })
      wood(c, -30, -64, 60, 26, { color: '#c9955e', r: 4, width: 1.8 })
      c.fillStyle = '#4a3226'
      c.font = '800 16px "Bricolage Grotesque", sans-serif'
      c.textAlign = 'center'
      c.fillText('Сад', 0, -45)
      if (snow) snowCap(c, -31, -64, 62, 6, 9)
    })
  })
}

// ---------- Грядки ----------

/** Грядка в кам'яному обідку, засипана мінеральною мульчею */
function bedFrame(c: Ctx, x: number, y: number, season: Season, empty: boolean) {
  const { rx, ry } = BED
  const r = random(Math.round(x))
  const snow = season === 'winter'
  castShadow(c, x + 6, y + 8, rx * 1.12, ry * 1.25, 0.3)
  const shape = blob(Array.from({ length: 10 }, (_, i): P2 => { const a = (i / 10) * Math.PI * 2; const k = 0.94 + r() * 0.08; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k * (Math.abs(Math.cos(a)) > 0.7 ? 0.92 : 1)] }))
  fill(c, shape, snow ? '#e9eff5' : '#9a7a5c')
  c.save()
  c.clip(shape)
  if (snow) fill(c, oval(x - 8, y - 4, rx * 0.95, ry * 0.85), '#fbfdff')
  else {
    // Мульча з дрібного гравію й пемзи на темній землі
    dots(c, Math.round(rx * 5), Math.round(x), [x - rx, y - ry, rx * 2, ry * 2], ['#d9c8a6', '#b9a27f', '#efe3c9', '#8c7258', '#c7b08c'], [1, 2.4], 0.8)
    fill(c, oval(x, y - ry * 0.9, rx, ry * 0.45), 'rgba(50,30,30,.25)')
    if (empty) {
      // Граблі пройшлись — грядка чекає на рослину
      for (let k = -2; k <= 2; k++) line(c, blob([[x - rx * 0.8, y + k * 9], [x, y + k * 9 - 3], [x + rx * 0.8, y + k * 9]], false), 1, 'rgba(110,80,60,.28)')
    }
  }
  c.restore()
  // Каміння обідка: далекі — першими
  const n = 26
  const rim = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2).sort((a, b) => Math.sin(a) - Math.sin(b))
  for (const a of rim) {
    const [sx, sy] = [x + Math.cos(a) * (rx + 2), y + Math.sin(a) * (ry + 2)]
    const col = mix(STONES[Math.floor(r() * 6)], r() < 0.3 ? '#9a5f48' : '#8f8579', 0.3 + r() * 0.2)
    stone(c, sx, sy - 3, 11 + r() * 4, 8 + r() * 2.4, a, col, r)
    if (snow) fill(c, oval(sx - 1, sy - 9, 9, 3.6), '#fafcfe')
  }
}
/** Порожня грядка: викопана ямка з купкою землі, кілочок і совочок — запрошує посадити */
function emptyBed(c: Ctx, x: number, y: number, season: Season) {
  if (season === 'winter') {
    snowCap(c, x - 30, y + 6, 60, 10, x)
    return
  }
  fill(c, oval(x, y + 2, 20, 8), '#5d4232')
  fill(c, oval(x, y + 1, 15, 5.4), '#3f2c22')
  fill(c, blob([[x + 14, y + 2], [x + 22, y - 6], [x + 36, y - 7], [x + 44, y + 1], [x + 30, y + 6]]), '#7a5a42')
  dots(c, 20, Math.round(x), [x + 16, y - 7, 28, 12], ['#5d4232', '#9a7a5c', '#3f2c22'], [0.8, 1.8], 1)
  // Совочок у землі
  at(c, x + 34, y - 4, () => {
    wood(c, -2.4, -26, 4.8, 18, { color: '#b9824e', r: 2, width: 1.3 })
    fill(c, poly([[-5, -9], [5, -9], [3, 2], [0, 5], [-3, 2]]), down(c, -9, 5, '#d7e0de', '#8fa39a'))
    line(c, poly([[-5, -9], [5, -9], [3, 2], [0, 5], [-3, 2]]), 1.2, '#4f5c58')
  }, 1, 0.35)
  // Кілочок-табличка
  at(c, x - 34, y - 2, () => {
    wood(c, -1.6, -24, 3.2, 26, { color: '#c9955e', r: 1, width: 1.2 })
    wood(c, -11, -34, 22, 13, { color: '#f2e2c2', r: 2, width: 1.3 })
    leaf(c, -2, -26, 7, 4, -1.1, '#7fae5c', { width: 0.6 })
    leaf(c, 2, -26, 7, 4, -2.0, '#93bd7c', { width: 0.6 })
  })
}

const cache = new Map<string, (c: Ctx) => void>()
function plantSprite(p: GardenBed) {
  const key = `${p.id}|${p.stage}|${p.frost ? 1 : 0}|${p.dead ? 1 : 0}`
  let s = cache.get(key)
  if (!s) {
    s = sprite(gardenBounds(p.id, p.stage), (c) => paintGardenStill(c, p.id, p.stage, { frost: p.frost, dead: p.dead }))
    cache.set(key, s)
  }
  return s
}

/** Усе для саду: стінка, грядки з рослинами, перешкоди й місця, на які можна натиснути */
export function gardenParts(o: SceneLook, beds: number, plants: readonly GardenBed[] = []) {
  const n = Math.max(0, Math.min(SLOTS.length, Math.max(beds, ...plants.map((p) => p.bed + 1))))
  const props: Prop[] = [stoneWall(o)]
  const walls: Rect[] = [[0, WALL_Y - 22, GAP[0], 26], [GAP[1], WALL_Y - 22, YARD_W - GAP[1], 26]]
  const spots: Spot[] = []
  for (let i = 0; i < n; i++) {
    const { x, y } = bedAt(i)
    const plant = plants.find((p) => p.bed === i)
    props.push(still(y - 30, [x - BED.rx - 20, y - BED.ry - 20, BED.rx * 2 + 46, BED.ry * 2 + 46], (c) => {
      bedFrame(c, x, y, o.season, !plant)
      if (!plant) emptyBed(c, x, y, o.season)
    }))
    if (plant) {
      const draw = plantSprite(plant)
      const [bx, by, bw, bh] = gardenBounds(plant.id, plant.stage)
      props.push(moving(y + 4, [x + bx, y + 4 + by, bw, bh], (c, time) => {
        c.translate(x, y + 4)
        const k = gardenSway(plant.id, time, plant.dead)
        if (k && !plant.frost) c.transform(1, 0, k, 1, 0, 0)
        draw(c)
      }))
    }
    const tall = plant ? GARDEN_SIZE[plant.id as keyof typeof GARDEN_SIZE]?.[plant.stage]?.[1] ?? 60 : 20
    walls.push([x - BED.rx, y - BED.ry + 8, BED.rx * 2, BED.ry * 2 - 8])
    spots.push({ id: `bed:${i}`, label: plant ? 'Грядка' : 'Вільна грядка', area: [x - BED.rx - 4, y - Math.max(44, tall + 10), BED.rx * 2 + 8, Math.max(44, tall + 10) + BED.ry + 8], stand: bedStand(i) })
  }
  return { props, walls, spots }
}
