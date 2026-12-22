/**
 * Східне крило подвір'я: лабораторія селекціонера й виставкова зала, а ще дороговказ і кам'яна гірка з рослинами нагір'я.
 * Будівлі, що ще не відкрились, стоять у риштуванні з табличкою «Будується» — їх усе одно можна натиснути.
 */
import type { SceneLook } from './scene'
import type { Ctx, P2 } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, glow, inside, line, oval, poly, random, shade, solid } from './ink'
import { TAU, at, floorShadow, inkFor, label, panel, slab, snowCap, wood } from './props'
import { bricks, glassPane, icicles } from './yardHouses'
import { paintGardenPlant } from './garden'
import { bed } from './yardNature'

/** Ширина й двері (від лівого краю) */
export const LAB_FACADE = { w: 290, door: 200 } as const
export const EXPO_FACADE = { w: 312, door: 156 } as const

const BRICK = '#b0644a'
const CREAM = '#f1e6cf'
const SAGE = '#5f8f7a'

/** Вікно-вітрина лабораторії: стелажі з лотками під рожевими фітолампами */
function labWindow(c: Ctx, x: number, y: number, w: number, h: number, night: boolean) {
  const p = box(x, y, w, h, 3)
  fill(c, box(x - 8, y - 8, w + 16, h + 16, 4), shade(BRICK, 0.3))
  fill(c, p, night ? down(c, y, y + h, '#5a3f7a', '#8a5aa8') : down(c, y, y + h, '#d9eef0', '#b4d8d6'))
  inside(c, p, () => {
    const r = random(5)
    for (let s = 0; s < 2; s++) {
      const sy = y + 34 + s * 44
      fill(c, poly([[x + 4, sy - 30], [x + w - 4, sy - 30], [x + w, sy], [x, sy]]), `rgba(236,160,255,${night ? 0.55 : 0.3})`)
      fill(c, box(x + 8, sy - 32, w - 16, 3), '#f6d0ff')
      fill(c, box(x, sy, w, 4), '#8a9694')
      for (let k = 0; k < (w - 12) / 7; k++) {
        const lx = x + 8 + k * 7
        fill(c, oval(lx, sy - 3, 3, 2.6), r() < 0.5 ? '#8fc56f' : '#a9d585')
      }
      fill(c, box(x + 4, sy - 10, w - 8, 8, 2), 'rgba(230,248,250,.45)')
    }
    fill(c, poly([[x + w * 0.2, y], [x + w * 0.38, y], [x + w * 0.1, y + h], [x - w * 0.08, y + h]]), 'rgba(255,255,255,.3)')
  })
  line(c, p, 3.4, '#2f3f3a')
  for (const k of [1, 2]) line(c, poly([[x + (w * k) / 3, y], [x + (w * k) / 3, y + h]], false), 3, '#eef2ea')
  slab(c, x - 10, y + h, w + 20, 9, '#e8e2d2', { r: 2, width: 1.8 })
  if (night) fill(c, oval(x + w / 2, y + h / 2, w), glow(c, x + w / 2, y + h / 2, w, 'rgba(240,170,255,.28)', 'rgba(240,170,255,0)'))
}

/** Лабораторія: цегляний будиночок із пласким дахом, скляним ліхтарем угорі й вітриною з розсадою; низ ліворуч у (0, 0) */
export function labFacade(c: Ctx, o: SceneLook) {
  const { night, season } = o
  const snow = season === 'winter'
  const { w, door } = LAB_FACADE
  const eave = -214
  floorShadow(c, 0, 0, w + 4, 40, 0.42)
  bricks(c, 0, eave, w, -eave, BRICK)
  line(c, box(0, eave, w, -eave), 2.4, inkFor(BRICK))
  fill(c, box(0, eave, w, 36), down(c, eave, eave + 36, 'rgba(60,30,30,.38)', 'rgba(60,30,30,0)'))
  slab(c, -4, -24, w + 8, 24, shade(BRICK, 0.3), { r: 2, width: 2 })
  // Скляний ліхтар на даху: теплиця в мініатюрі
  const lx = 46
  const lantern = poly([[lx, eave - 2], [lx, eave - 50], [lx + 70, eave - 82], [lx + 140, eave - 50], [lx + 140, eave - 2]])
  glassPane(c, lantern, eave - 82, eave, night, () => {
    for (let i = 0; i < 5; i++) fill(c, oval(lx + 18 + i * 26, eave - 10, 10, 8), i % 2 ? '#7fae8c' : '#9dbcb0')
  })
  line(c, lantern, 3.4, '#2f3f3a')
  for (let i = 1; i < 4; i++) line(c, poly([[lx + i * 35, eave - 2], [lx + i * 35, eave - 50 - (i === 2 ? 32 : 16)]], false), 2.4, '#eef2ea')
  line(c, poly([[lx, eave - 50], [lx + 140, eave - 50]], false), 2.4, '#eef2ea')
  line(c, poly([[lx + 70, eave - 82], [lx + 70, eave - 96]], false), 2.6, '#a88440')
  fill(c, oval(lx + 70, eave - 98, 4), '#d9b25c')
  // Карниз-парапет
  slab(c, -10, eave - 14, w + 20, 18, CREAM, { r: 2, width: 2.2, depth: 0.15 })
  if (snow) { snowCap(c, -10, eave - 18, w + 20, 14, 2); snowCap(c, lx, eave - 86, 140, 10, 4); icicles(c, -6, eave + 4, w + 12, 7) }
  // Вітрина ліворуч
  labWindow(c, 22, -170, 116, 112, night)
  // Двері: білі, зі склом, табличка над ними
  const dx = door - 36
  slab(c, dx - 8, -148, 88, 148, shade(BRICK, 0.35), { r: [4, 4, 0, 0], width: 2 })
  slab(c, dx, -140, 72, 140, '#eef2ea', { r: [3, 3, 0, 0], width: 2, detail: () => {
    const g = box(dx + 10, -128, 52, 58, 2)
    glassPane(c, g, -128, -70, night)
    line(c, g, 1.6, '#5a6664')
    panel(c, dx + 10, -60, 52, 46, '#eef2ea')
  } })
  fill(c, oval(dx + 62, -66, 3.2), '#a88440')
  slab(c, door - 60, -186, 120, 28, SAGE, { r: 4, width: 2, depth: 0.2 })
  label(c, 'Лабораторія', door, -171, 13, '#f4f1e6', { max: 108 })
  // Над вітриною — значок «колба з паростком»
  at(c, 80, -192, () => {
    solid(c, blob([[-6, -14], [6, -14], [6, -4], [14, 10], [-14, 10], [-6, -4]]), '#e6f4f2', [-14, -14, 28, 24], { width: 1.6 })
    fill(c, blob([[-10, 4], [10, 4], [14, 10], [-14, 10]]), '#8fc56f')
    line(c, blob([[0, 4], [0, -4], [4, -10]], false), 1.6, '#4f8a5f')
  })
  slab(c, door - 48, -6, 96, 8, '#cfc1a8', { r: 2, width: 1.6 })
  // Ринва й лампа над дверима
  line(c, poly([[w - 10, eave], [w - 10, -6]], false), 5, inkFor('#8a9694'))
  line(c, poly([[w - 10, eave], [w - 10, -6]], false), 3, '#a9b5b3')
  slab(c, door + 44, -134, 10, 16, '#2f3a3c', { r: 2, width: 1.2 })
  fill(c, oval(door + 49, -120, 5), night ? '#ffe39a' : '#f4ead0')
  if (night) fill(c, oval(door + 49, -120, 40), glow(c, door + 49, -120, 40, 'rgba(255,220,140,.6)', 'rgba(255,220,140,0)'))
}

/** Виставкова зала: оранжерея-палац — кремові стіни з арковими вікнами, скляний купол із прапорцями, портик із колонами; низ ліворуч у (0, 0) */
export function expoFacade(c: Ctx, o: SceneLook, time = 0) {
  const { night, season } = o
  const snow = season === 'winter'
  const { w, door: cx } = EXPO_FACADE
  const eave = -224
  floorShadow(c, 0, 0, w + 4, 42, 0.44)
  slab(c, 0, eave, w, -eave, CREAM, { r: 2, width: 2.4, depth: 0.3, detail: () => {
    for (let j = 0; j * 24 < -eave; j++) line(c, poly([[0, eave + j * 24], [w, eave + j * 24]], false), 1, 'rgba(120,96,70,.16)')
  } })
  slab(c, -4, -26, w + 8, 26, '#d9cdb6', { r: 2, width: 2 })
  // Скляний купол
  const [dw, dy] = [180, eave - 6]
  const dome = new Path2D()
  dome.moveTo(cx - dw / 2, dy)
  dome.bezierCurveTo(cx - dw / 2, dy - 96, cx + dw / 2, dy - 96, cx + dw / 2, dy)
  dome.closePath()
  slab(c, cx - dw / 2 - 10, dy - 6, dw + 20, 14, CREAM, { r: 2, width: 2 })
  glassPane(c, dome, dy - 74, dy, night, () => {
    for (let i = 0; i < 4; i++) fill(c, oval(cx - 60 + i * 40, dy - 8, 14, 10), i % 2 ? '#7fae8c' : '#cf8fa0')
  })
  for (let i = 1; i < 6; i++) {
    const t = i / 6
    const rib = new Path2D()
    rib.moveTo(cx - dw / 2 + dw * t, dy)
    rib.quadraticCurveTo(cx - dw / 2 + dw * t + (cx - (cx - dw / 2 + dw * t)) * 0.55, dy - 90, cx, dy - 72)
    line(c, rib, 2, '#eef2ea')
  }
  for (const k of [0.45, 0.78]) { const e = new Path2D(); e.ellipse(cx, dy, (dw / 2) * Math.sqrt(1 - k * k) + 4, 72 * k, 0, Math.PI, TAU); line(c, e, 1.8, '#eef2ea') }
  line(c, dome, 3.4, '#4a3a30')
  if (snow) snowCap(c, cx - 50, dy - 78, 100, 14, 9)
  // Шпиль із прапорцем
  line(c, poly([[cx, dy - 72], [cx, dy - 128]], false), 3, '#a88440')
  fill(c, oval(cx, dy - 74, 6), '#d9b25c')
  const flap = Math.sin(time * 2.2) * 4
  const flag = blob([[cx + 1, dy - 128], [cx + 34, dy - 124 + flap], [cx + 30, dy - 116 + flap * 0.5], [cx + 1, dy - 112]])
  fill(c, flag, '#8c2f3c')
  line(c, flag, 1.6, '#4a1a20')
  // Гірлянда прапорців уздовж карнизу
  slab(c, -12, eave - 10, w + 24, 16, '#e9dcc0', { r: 3, width: 2.2 })
  for (let i = 0; i < 14; i++) {
    const x = 8 + i * 21.5
    const sag = Math.sin((i / 13) * Math.PI) * 10
    fill(c, poly([[x, eave + 8 + sag], [x + 14, eave + 8 + sag], [x + 7, eave + 22 + sag]]), ['#8c2f3c', '#d9b25c', '#4f7a6a'][i % 3])
  }
  line(c, blob([[4, eave + 8], [w / 2, eave + 18], [w - 4, eave + 8]], false), 1, alpha(INK, 0.5))
  if (snow) { snowCap(c, -12, eave - 14, w + 24, 12, 3); icicles(c, -4, eave + 6, w + 8, 11) }
  // Аркові вікна
  for (const x of [22, w - 74]) {
    const [ww, wh, wy] = [52, 120, -44]
    const p = new Path2D()
    p.moveTo(x, wy)
    p.lineTo(x, wy - wh + ww / 2)
    p.arc(x + ww / 2, wy - wh + ww / 2, ww / 2, Math.PI, TAU)
    p.lineTo(x + ww, wy)
    p.closePath()
    fill(c, box(x - 7, wy - wh - 6, ww + 14, wh + 12, [ww / 2 + 7, ww / 2 + 7, 2, 2]), '#d9cdb6')
    glassPane(c, p, wy - wh, wy, night, () => {
      fill(c, box(x, wy - 30, ww, 30), '#f2ebde')
      fill(c, box(x, wy - 34, ww, 6), '#8c2f3c')
      fill(c, oval(x + ww / 2, wy - 46, 12, 9), '#9dbcb0')
    })
    line(c, p, 3, '#4a3a30')
    line(c, poly([[x + ww / 2, wy - wh], [x + ww / 2, wy]], false), 2, '#eef2ea')
    slab(c, x - 8, wy - 2, ww + 16, 8, '#e9dcc0', { r: 2, width: 1.6 })
  }
  // Портик: колони, фронтон, двостулкові двері
  const [pl, pr] = [cx - 70, cx + 70]
  solid(c, poly([[pl - 18, -168], [cx, -206], [pr + 18, -168]]), '#f6efdd', [pl - 18, -206, pr - pl + 36, 38], { width: 2.4 })
  slab(c, pl - 16, -170, pr - pl + 32, 14, '#f6efdd', { r: 2, width: 2 })
  label(c, 'Виставка', cx, -180, 14, '#6a2a32', { max: 100 })
  slab(c, pl + 14, -152, pr - pl - 28, 152, '#5a3a2a', { r: [36, 36, 0, 0], width: 2.4 })
  for (const d of [0, 1]) {
    const x = pl + 18 + d * ((pr - pl - 36) / 2)
    const dw2 = (pr - pl - 36) / 2
    slab(c, x, -144, dw2, 144, '#8c2f3c', { r: d ? [0, 30, 0, 0] : [30, 0, 0, 0], width: 1.8, detail: () => { panel(c, x + 6, -84, dw2 - 12, 30, '#8c2f3c'); panel(c, x + 6, -46, dw2 - 12, 38, '#8c2f3c') } })
    fill(c, oval(d ? x + 6 : x + dw2 - 6, -72, 3), '#e3bd62')
  }
  const fan = new Path2D()
  fan.ellipse(cx, -114, 30, 24, 0, Math.PI, TAU)
  fill(c, fan, night ? '#ffe39a' : '#cfe7e2')
  line(c, fan, 2, '#f6efdd')
  for (const x of [pl - 6, pl + 4, pr - 14, pr - 4]) {
    slab(c, x - 1, -156, 12, 144, '#faf4e6', { r: 1, width: 1.8, depth: 0.4, detail: () => { for (const k of [3, 7]) fill(c, box(x - 1 + k, -156, 1.2, 144), 'rgba(120,100,80,.2)') } })
    slab(c, x - 4, -160, 18, 6, '#e9dcc0', { r: 2, width: 1.4 })
  }
  // Сходи
  slab(c, pl - 26, -12, pr - pl + 52, 12, '#e3d7c0', { r: 2, width: 1.8 })
  slab(c, pl - 16, -4, pr - pl + 32, 8, '#d9cdb6', { r: 2, width: 1.6 })
  // Вазони з агавами обабіч
  for (const x of [pl - 34, pr + 34]) at(c, x, 0, () => {
    castShadow(c, 4, -1, 22, 6, 0.4)
    solid(c, poly([[-16, -30], [16, -30], [11, 0], [-11, 0]]), '#e9dcc0', [-16, -30, 32, 30], { width: 1.8 })
    slab(c, -19, -34, 38, 7, '#f6efdd', { r: 2, width: 1.4 })
    if (!snow) for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.32
      const leaf = blob([[-3, -32], [Math.cos(a) * 30 - 1, -32 + Math.sin(a) * 30], [3, -32]])
      fill(c, leaf, i % 2 ? '#7f9f94' : '#93b3a6')
      line(c, leaf, 1, '#3f5a52')
    }
    else snowCap(c, -18, -38, 36, 10, x)
  })
}

/** Риштування з настилами, сітка й табличка «Будується» поверх будівлі шириною w і висотою h (низ ліворуч у (0, 0)) */
export function scaffolding(c: Ctx, w: number, h: number, door: number, seed: number) {
  // Будівля ще не готова: блідіша
  fill(c, box(-6, -h - 10, w + 12, h + 10), 'rgba(250,244,230,.28)')
  // Сітка на частині фасаду
  const net = box(-8, -h + 10, w * 0.42, h * 0.62, 2)
  fill(c, net, 'rgba(110,160,120,.46)')
  inside(c, net, () => { for (let i = -20; i < 40; i++) { line(c, poly([[-8 + i * 8, -h], [-8 + i * 8 + 80, 0]], false), 0.8, 'rgba(40,80,50,.25)'); line(c, poly([[-8 + i * 8, 0], [-8 + i * 8 + 80, -h]], false), 0.8, 'rgba(40,80,50,.25)') } })
  line(c, net, 1.6, '#3f6a4a')
  // Стійки й настили
  const posts = [-10, w * 0.32, w * 0.68, w + 4]
  for (const x of posts) { line(c, poly([[x, 4], [x, -h - 16]], false), 5.4, INK); line(c, poly([[x, 4], [x, -h - 16]], false), 3.4, '#9aa6a4') }
  for (const y of [-h * 0.36, -h * 0.72]) {
    for (let i = 0; i < 3; i++) wood(c, posts[i] - 4, y, posts[i + 1] - posts[i] + 8, 9, { color: '#c9955e', r: 1, seed: Math.round(y) + i })
    line(c, poly([[-10, y - 30], [w + 4, y - 30]], false), 2.4, '#9aa6a4')
  }
  for (let i = 0; i < 3; i++) line(c, poly([[posts[i], -h * 0.36], [posts[i + 1], -h * 0.72]], false), 2.2, '#8a9694')
  // Відро на мотузці й пензель
  line(c, poly([[w * 0.5, -h * 0.72 - 30], [w * 0.5, -h * 0.5]], false), 1.2, '#6a5a4a')
  solid(c, poly([[w * 0.5 - 8, -h * 0.5], [w * 0.5 + 8, -h * 0.5], [w * 0.5 + 6, -h * 0.5 + 14], [w * 0.5 - 6, -h * 0.5 + 14]]), '#c9a25c', [w * 0.5 - 8, -h * 0.5, 16, 14], { width: 1.3 })
  // Біля дверей: стос дощок, мішки, табличка
  at(c, door - 92, 0, () => {
    castShadow(c, 18, -1, 34, 7, 0.4)
    for (let i = 0; i < 4; i++) wood(c, -12 + (i % 2) * 4, -6 - i * 6, 64, 6, { color: '#d0a06a', r: 1, seed: i + seed })
  })
  at(c, door + 70, 0, () => {
    castShadow(c, 4, -1, 22, 6, 0.4)
    for (const [dx, dy] of [[-10, 0], [10, 0], [0, -14]] as const) solid(c, blob([[dx - 12, dy], [dx - 13, dy - 14], [dx, dy - 17], [dx + 13, dy - 14], [dx + 12, dy]]), '#e9dcc0', [dx - 13, dy - 17, 26, 17], { width: 1.4 })
  })
  // Табличка на двох ніжках
  at(c, door, 22, () => {
    castShadow(c, 4, -1, 44, 7, 0.42)
    for (const k of [-34, 28]) slab(c, k, -44, 6, 44, '#8a5a38', { r: 1, width: 1.4 })
    slab(c, -48, -78, 96, 38, '#f2c24a', { r: 3, width: 2, depth: 0.18 })
    for (let i = 0; i < 7; i++) fill(c, poly([[-46 + i * 14, -42], [-38 + i * 14, -42], [-32 + i * 14, -48], [-40 + i * 14, -48]]), i % 2 ? '#2f2a26' : '#f2c24a')
    label(c, 'Будується', 0, -64, 13, '#2f2a26', { max: 88 })
  })
}

/** Дороговказ на роздоріжжі */
export function signpost(c: Ctx, snow: boolean) {
  castShadow(c, 4, -1, 16, 5, 0.4)
  slab(c, -4, -120, 8, 120, '#8a5a38', { r: 2, width: 1.6 })
  const arrow = (y: number, dir: 1 | -1, text: string, col: string) => {
    const p = dir > 0 ? poly([[-6, y - 11], [68, y - 11], [80, y], [68, y + 11], [-6, y + 11]]) : poly([[6, y - 11], [-68, y - 11], [-80, y], [-68, y + 11], [6, y + 11]])
    solid(c, p, col, [dir > 0 ? -6 : -80, y - 11, 86, 22], { width: 1.8 })
    label(c, text, dir * 37, y + 0.5, 10, '#fff6e0', { max: 70 })
  }
  arrow(-104, 1, 'Виставка', '#8c2f3c')
  arrow(-78, 1, 'Лабораторія', SAGE)
  arrow(-52, -1, 'Бібліотека', '#6e4a32')
  if (snow) snowCap(c, -8, -126, 16, 7, 3)
}

/** Кам'яна гірка з рослинами мексиканського нагір'я; узимку — під укривним полотном */
export function rockery(c: Ctx, x: number, y: number, season: SceneLook['season']) {
  bed(c, x, y, 170, 44, season)
  const frost = season === 'winter'
  const plants: [number, number, string, 'young' | 'adult', number][] = [
    [-110, 6, 'agave', 'adult', 0.62], [-30, -8, 'yucca', 'young', 0.8], [40, 4, 'opuntia', 'adult', 0.55],
    [118, 0, 'echinocactus', 'adult', 0.7], [-66, 24, 'mammillaria', 'adult', 0.9], [86, 26, 'sedum', 'adult', 0.9], [0, 26, 'hechtia', 'young', 0.9],
  ]
  for (const [dx, dy, id, stage, k] of plants.sort((a, b) => a[1] - b[1])) at(c, x + dx, y + dy, () => paintGardenPlant(c, id, stage, 0, { frost }), k)
}

/** Невеликі камені на гірці (передній край) */
export function rockeryStones(c: Ctx, x: number, y: number) {
  const pts: P2[] = [[-150, 18], [-40, 40], [60, 42], [150, 20]]
  for (const [dx, dy] of pts) solid(c, blob([[x + dx - 14, y + dy], [x + dx - 10, y + dy - 10], [x + dx + 8, y + dy - 12], [x + dx + 15, y + dy]]), '#c4b8a4', [x + dx - 14, y + dy - 12, 29, 12], { width: 1.4 })
}
