import type { Prop, Scene, SceneLook } from './scene'
import type { Ctx } from './ink'
import { alpha, blob, castShadow, fill, line, mix, oval, random, shade } from './ink'
import { at, bush, crate, decorPlant, moving, nightfall, snowCap, sprite, still } from './props'
import type { DecorKind } from './props'
import { birdBath, gardenBench, gardenCorner, doorLight, mailbox, rainBarrel, shopFacade, streetLamp, well, wellRoof, wheelbarrow } from './yardHouses'
import { foreground, paintLight, yardStories } from './yardDecor'
import { greenhouseFacade } from './yardGreenhouse'
import { libraryFacade, noticeBoard, pond, roseArch, swing, swingFrame } from './yardLibrary'
import { gardenParts, paintGardenGround, GARDEN_H, type GardenBed } from './yardGarden'
import type { GreenhouseLook } from './greenhouseLook'
import { EXPO_FACADE, LAB_FACADE, expoFacade, labFacade, rockery, rockeryStones, scaffolding, signpost } from './yardWing'
import { LAND, MOON, YARD_H, YARD_W, agave, bed, groundRosette, lavender, paintYardBack, pumpkin, smallFir, snowman, sunflower, treeCrown, treeTrunk, tulip } from './yardNature'

const HOUSE = { greenhouse: 40, shop: 914, library: 1392, lab: 1840, expo: 2150, base: 440 }
/** Двері лабораторії й виставки */
export const LAB_DOOR = HOUSE.lab + LAB_FACADE.door
export const EXPO_DOOR = HOUSE.expo + EXPO_FACADE.door
const SIGN = { x: 1862, y: 640 }
const ROCKERY = { x: 2150, y: 716 }
/** Дошка оголошень, ставок, гойдалка */
const BOARD = { x: 1430, y: 668 }
const POND = { x: 1640, y: 712 }
const SWING = { x: 1706, y: 600 }
const ARCH = { x: 1577, y: 548 }
const TREE = { x: 590, y: 326 }
const WELL = { x: 800, y: 350 }
const LEFT_BED = { x: 176, y: 708, rx: 138, ry: 40 }
const RIGHT_BED = { x: 1166, y: 700, rx: 152, ry: 42 }

/** Клумба з агавами й розетками: узимку ніжні рослини стоять у теплиці, лишаються ялинки */
function leftBed(c: Ctx, { season }: SceneLook) {
  const { x, y, rx, ry } = LEFT_BED
  bed(c, x, y, rx, ry, season)
  if (season === 'winter') {
    smallFir(c, x - 62, y + 2, 96, true)
    smallFir(c, x + 58, y - 4, 78, true)
    smallFir(c, x, y + 20, 58, true)
    return
  }
  groundRosette(c, x - 12, y - 24, 19, '#8fb7a6', '#e29b8e')
  groundRosette(c, x + 102, y - 8, 20, '#b48aa8', '#eeb0bd')
  decorPlant(c, x - 100, y + 2, 1.15, 'barrel', { bare: true, bloom: '#f2b04a' })
  agave(c, x - 44, y + 12, 1, '#6f9f94')
  decorPlant(c, x + 24, y + 4, 1.3, 'cactus', { bare: true, bloom: '#e8849a' })
  agave(c, x + 66, y + 22, 0.82, '#8fae72', '#d9a05a')
  groundRosette(c, x + 8, y + 22, 18, '#a3c08c', '#e07f72')
  groundRosette(c, x - 90, y + 22, 15, '#c3a0b8', '#f0c0c8')
}
/** Клумба, що найдужче міняється з порою року */
function rightBed(c: Ctx, { season }: SceneLook) {
  const { x, y, rx, ry } = RIGHT_BED
  const r = random(6)
  bed(c, x, y, rx, ry, season)
  if (season === 'spring') {
    const cols = ['#e0604a', '#f2b84a', '#e98aa5', '#fff1dc', '#a778b8']
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12 - (j === 0 || j === 3 ? 3 : 0); i++) {
      const n = j === 0 || j === 3 ? 9 : 12
      tulip(c, x + ((i + 0.5) / n - 0.5) * rx * (n === 9 ? 1.4 : 1.76) + (r() - 0.5) * 8, y - 20 + j * 16, 34 + r() * 12, cols[Math.floor(r() * 5)], (r() - 0.5) * 8)
    }
  } else if (season === 'summer') {
    for (let i = 0; i < 6; i++) sunflower(c, x - 102 + i * 41, y - 10 + (i % 2) * 8, 94 + r() * 28, (r() - 0.5) * 14)
    for (let i = 0; i < 6; i++) lavender(c, x - 106 + i * 42, y + 27 - Math.abs(i - 2.5) * 2, 0.82, i + 3)
  } else if (season === 'autumn') {
    line(c, blob([[x - 118, y + 8], [x - 50, y - 14], [x + 30, y + 10], [x + 116, y - 4]], false), 3.4, '#7d8f4a')
    pumpkin(c, x + 4, y - 4, 1.15, '#d9772e')
    pumpkin(c, x - 78, y + 8, 1.3)
    pumpkin(c, x + 90, y + 6, 1.05, '#e8a04a')
    pumpkin(c, x + 42, y + 26, 0.95, '#cf6a2c')
    pumpkin(c, x - 20, y + 30, 0.72, '#e9d3a0')
    pumpkin(c, x - 118, y + 18, 0.6, '#e8a04a')
  } else {
    snowman(c, x - 8, y + 10)
    smallFir(c, x - 92, y + 6, 84, true)
    smallFir(c, x + 88, y + 8, 104, true)
  }
}
/** Горщики біля вітрини крамниці */
function shopPots(c: Ctx, { season }: SceneLook) {
  const row: [number, number, DecorKind, string, number][] = [[1120, 468, 'snake', '#e9dcc3', 0.9], [1172, 470, 'opuntia', '#5f95a8', 0.95], [1220, 474, 'rosette', '#d88e8a', 0.92], [1268, 468, 'jade', '#e0a94b', 1]]
  if (season === 'winter') {
    for (const [x, h] of [[1120, 70], [1194, 80], [1270, 88]]) {
      castShadow(c, x + 5, 464, 32, 9, 0.4)
      smallFir(c, x, 452, h, true)
      crate(c, x - 22, 466, 44, 24, { color: '#b9824e', slats: 2 })
      snowCap(c, x - 23, 444, 46, 9, x)
    }
    return
  }
  for (const [x, y, kind, color, s] of row) {
    castShadow(c, x + 6, y - 2, 27, 8, 0.4)
    decorPlant(c, x, y, s, kind, { pot: color, style: x === 1120 ? 'zig' : 'stripe', seed: x % 9 })
  }
}

/** Метелики, пелюстки, листя, сніг, світлячки — легкий рух над усім подвір'ям */
function air(c: Ctx, time: number, { season, night }: SceneLook, H = YARD_H) {
  if (season === 'winter') {
    const p = new Path2D()
    for (let i = 0; i < Math.round((90 * H) / YARD_H); i++) {
      const y = (i * 97 + time * (26 + (i % 5) * 7)) % H
      const x = (i * 173 + Math.sin(time * 0.7 + i) * 22 + time * 6) % YARD_W
      const s = 1.5 + (i % 4) * 0.7
      p.moveTo(x + s, y)
      p.arc(x, y, s, 0, 7)
    }
    fill(c, p, 'rgba(255,255,255,.92)')
    return
  }
  if (season !== 'summer') for (let i = 0; i < 12; i++) {
    const k = (time * 0.055 + i * 0.083) % 1
    const x = TREE.x - 110 + ((i * 67) % 220) + k * 90 + Math.sin(time + i * 2) * 14
    at(c, x, 130 + k * 330, () => fill(c, oval(0, 0, season === 'spring' ? 3.8 : 6, 2.5), alpha(LAND[season].accents[i % 3], Math.min(1, (1 - k) * 4))), 1, time * 1.3 + i)
  }
  if (night) {
    if (season === 'summer') for (let i = 0; i < 14; i++) {
      const a = 0.5 + 0.5 * Math.sin(time * 1.8 + i * 1.9)
      const [x, y] = [(i * 211) % YARD_W + Math.sin(time * 0.5 + i) * 26, 470 + ((i * 89) % 310) + Math.cos(time * 0.6 + i * 2) * 16]
      fill(c, oval(x, y, 8), `rgba(240,255,140,${a * 0.28})`)
      fill(c, oval(x, y, 2.4), `rgba(250,255,190,${a})`)
    }
    return
  }
  if (season === 'autumn') return
  const wings = ['#f2a43c', '#fff6e0', '#8fb6dd', '#e88aa6']
  for (let i = 0; i < 4; i++) {
    const t = time * 0.32 + i * 1.7
    const open = 0.3 + 0.7 * Math.abs(Math.sin(time * 9 + i))
    at(c, [230, 1150, 720, 1010][i] + Math.sin(t * 2.1) * 66, [640, 590, 500, 655][i] + Math.sin(t * 3.3) * 30, () => {
      for (const s of [-1, 1]) {
        fill(c, oval(s * 5 * open, -2.4, 5.4 * open, 5.4), wings[i])
        fill(c, oval(s * 4 * open, 3.4, 3.8 * open, 3.6), shade(wings[i], 0.22))
      }
      fill(c, oval(0, 0, 1.3, 5), '#3b2a24')
    }, 1, Math.sin(t * 2) * 0.4)
  }
}

export interface YardOptions extends SceneLook {
  level: number
  size?: 1 | 2 | 3 | 4
  /** Куплені прикраси: yard-arch, yard-pond, yard-swing */
  decor?: readonly string[]
  /** Колір рам теплиці (як і всередині) */
  look?: GreenhouseLook
  /** Скільки грядок у саду (0 — саду немає, подвір'я звичайне); місця bed:0 … bed:(beds-1) */
  beds?: number
  /** Що росте на грядках */
  garden?: readonly GardenBed[]
  /** Будівлі, що ще не відкрились: 'lab', 'expo' — у риштуванні з табличкою «Будується», але їх можна натиснути */
  locked?: readonly string[]
}

/** Подвір'я: теплиця, крамниця, бібліотека, лабораторія й виставка. Двері: теплиця — x 344, крамниця — x 994, бібліотека — x 1577, лабораторія — x 2040, виставка — x 2306; виходять на y 474. Сад — нижче, за кам'яною стінкою (yardGarden.ts). */
export function yardScene(o: YardOptions): Scene {
  const { season, night } = o
  const garden = (o.beds ?? 0) > 0 || (o.garden?.length ?? 0) > 0 ? gardenParts(o, o.beds ?? 0, o.garden) : null
  const H = garden ? YARD_H + GARDEN_H : YARD_H
  const has = (id: string) => o.decor?.includes(id) ?? false
  const snow = season === 'winter'
  const green = LAND[season].bush
  const petals = { spring: ['#fff1f4', '#f0a3b8'], summer: ['#e8849a', '#fff0d6'], autumn: ['#e08a35', '#c2502f'], winter: ['#d9483c'] }[season]
  const bushAt = (x: number, y: number, w: number, h: number, seed: number): Prop =>
    still(y, [x - w * 0.75, y - h * 1.2, w * 1.5, h * 1.5], (c) => bush(c, x, y, w, h, green, seed, { accents: petals, accentEvery: 9, snow }))
  const crown = sprite([-150, -290, 300, 200], (c) => treeCrown(c, season))
  const props: Prop[] = [
    still(HOUSE.base, [0, 10, 490, 486], (c) => {
      if (night) doorLight(c, 344, 438, 100)
      at(c, HOUSE.greenhouse, HOUSE.base, () => greenhouseFacade(c, { ...o, frame: o.look?.frame }))
    }),
    still(HOUSE.base, [860, 30, 500, 490], (c) => {
      if (night) for (const [x, w] of [[994, 90], [1180, 210]]) doorLight(c, x, 438, w)
      at(c, HOUSE.shop, HOUSE.base, () => shopFacade(c, o))
    }),
    still(HOUSE.base, [1340, 60, 440, 440], (c) => {
      if (night) doorLight(c, 1577, 438, 110)
      at(c, HOUSE.library, HOUSE.base, () => libraryFacade(c, o))
    }),
    still(HOUSE.base, [HOUSE.lab - 40, 80, LAB_FACADE.w + 80, 420], (c) => {
      const shut = o.locked?.includes('lab') ?? false
      if (night && !shut) doorLight(c, LAB_DOOR, 438, 90)
      at(c, HOUSE.lab, HOUSE.base, () => {
        labFacade(c, o)
        if (shut) scaffolding(c, LAB_FACADE.w, 300, LAB_FACADE.door, 3)
      })
    }),
    still(HOUSE.base, [HOUSE.expo - 50, 40, EXPO_FACADE.w + 100, 460], (c) => {
      const shut = o.locked?.includes('expo') ?? false
      if (night && !shut) doorLight(c, EXPO_DOOR, 438, 120)
      at(c, HOUSE.expo, HOUSE.base, () => {
        expoFacade(c, o)
        if (shut) scaffolding(c, EXPO_FACADE.w, 330, EXPO_FACADE.door, 5)
      })
    }),
    still(SIGN.y, [SIGN.x - 100, SIGN.y - 140, 200, 150], (c) => at(c, SIGN.x, SIGN.y, () => signpost(c, snow))),
    still(ROCKERY.y + 30, [ROCKERY.x - 200, ROCKERY.y - 170, 400, 240], (c) => { rockery(c, ROCKERY.x, ROCKERY.y, season); rockeryStones(c, ROCKERY.x, ROCKERY.y) }),
    still(658, [2380, 440, 120, 230], (c) => streetLamp(c, 2436, 656, night, snow)),
    still(BOARD.y, [BOARD.x - 70, BOARD.y - 140, 140, 160], (c) => at(c, BOARD.x, BOARD.y, () => noticeBoard(c, season))),
    moving(HOUSE.base + 1, [1180, -40, 160, 100], (c, time) => {
      for (let i = 0; i < 6; i++) {
        const k = (time * 0.11 + i / 6) % 1
        fill(c, oval(1238 + k * 34 + Math.sin(time * 0.8 + i * 2) * 7 * k, 52 - k * 84, 6 + k * 14, 5 + k * 11), alpha(night ? '#c3c8ea' : '#ffffff', 0.62 * (1 - k)))
      }
    }),
    still(TREE.y, [TREE.x - 180, 56, 400, 314], (c) => at(c, TREE.x, TREE.y, () => treeTrunk(c, season))),
    still(WELL.y, [WELL.x - 100, WELL.y - 200, 220, 230], (c) => at(c, WELL.x, WELL.y, () => {
      well(c, season)
      wellRoof(c, season)
    })),
    still(398, [490, 310, 210, 110], (c) => at(c, TREE.x, 396, () => gardenBench(c, season))),
    still(446, [420, 360, 90, 100], (c) => rainBarrel(c, 464, 444, season)),
    still(478, [40, 410, 220, 90], (c) => at(c, 96, 476, () => gardenCorner(c, season))),
    still(490, [866, 370, 100, 130], (c) => mailbox(c, 902, 488, snow)),
    still(476, [1010, 360, 310, 130], (c) => shopPots(c, o)),
    still(588, [220, 410, 130, 200], (c) => streetLamp(c, 280, 586, night, snow)),
    still(588, [1010, 410, 130, 200], (c) => streetLamp(c, 1072, 586, night, snow)),
    still(LEFT_BED.y + 30, [0, 570, 370, 220], (c) => leftBed(c, o)),
    still(RIGHT_BED.y + 32, [970, 530, 390, 250], (c) => rightBed(c, o)),
    still(724, [430, 610, 250, 140], (c) => at(c, 528, 722, () => wheelbarrow(c, season))),
    still(712, [745, 600, 110, 130], (c) => at(c, 800, 710, () => birdBath(c, season))),
    ...yardStories(o),
    foreground(o, H),
    ...(garden?.props ?? []),
    bushAt(22, 470, 76, 62, 4),
    bushAt(1336, 474, 78, 70, 5),
    bushAt(700, 284, 92, 44, 8),
    bushAt(500, 290, 78, 46, 9),
    bushAt(22, 806, 110, 64, 6),
    bushAt(YARD_W - 30, 810, 120, 70, 7),
    bushAt(1802, 474, 56, 58, 11),
    moving(H + 1, [0, 0, YARD_W, H], (c, time) => air(c, time, o, H)),
  ]
  if (has('yard-pond')) props.push(
    still(POND.y - 20, [POND.x - 140, POND.y - 110, 280, 170], (c) => at(c, POND.x, POND.y, () => pond(c, season))),
    moving(POND.y - 19, [POND.x - 120, POND.y - 46, 240, 92], (c, time) => {
      if (season === 'winter') return
      // Кола на воді
      for (let i = 0; i < 3; i++) {
        const k = (time * 0.35 + i / 3) % 1
        line(c, oval(POND.x - 30 + i * 34, POND.y + 4 - i * 6, 4 + k * 22, (4 + k * 22) * 0.3), 1.2, alpha('#ffffff', 0.6 * (1 - k)))
      }
    }),
  )
  if (has('yard-swing')) props.push(
    still(SWING.y, [SWING.x - 80, SWING.y - 210, 160, 226], (c) => at(c, SWING.x, SWING.y, () => swingFrame(c, season))),
    moving(SWING.y - 1, [SWING.x - 50, SWING.y - 190, 100, 180], (c, time) => at(c, SWING.x, SWING.y - 176, () => swing(c, 128, Math.sin(time * 1.3) * 0.08))),
  )
  if (has('yard-arch')) props.push(still(ARCH.y, [ARCH.x - 100, ARCH.y - 220, 200, 236], (c) => at(c, ARCH.x, ARCH.y, () => roseArch(c, season), 0.94)))
  // Крона поволі хитається: одна готова картинка
  if (!snow) props.push(moving(TREE.y + 0.5, [TREE.x - 160, 30, 320, 220], (c, time) => {
    c.translate(TREE.x, TREE.y - 90)
    c.transform(1, 0, Math.sin(time * 0.9) * 0.014 + Math.sin(time * 2.1) * 0.005, 1, 0, 0)
    c.translate(0, 90)
    crown(c)
  }))
  if (night) props.push(nightfall(YARD_W, H, [
    { x: 680, y: 0, r: 900, flat: 0.24, power: 0.85, color: '#c3caf6' },
    { x: MOON[0], y: MOON[1], r: 100, power: 0.9, color: '#ffffff' },
    { x: 230, y: 320, r: 290, flat: 0.85, power: 0.95 }, { x: 344, y: 480, r: 190, flat: 0.6, power: 0.8 },
    { x: 1180, y: 360, r: 200, flat: 0.75, power: 0.95 }, { x: 994, y: 380, r: 160, power: 0.85 }, { x: 1120, y: 190, r: 190, flat: 0.55, power: 0.75 }, { x: 1080, y: 500, r: 260, flat: 0.45, power: 0.65 },
    { x: 680, y: 560, r: 240, flat: 0.55, power: 0.45 }, { x: 280, y: 456, r: 130, power: 0.9 }, { x: 280, y: 600, r: 210, flat: 0.5, power: 0.75 },
    { x: 1072, y: 456, r: 130, power: 0.9 }, { x: 1072, y: 606, r: 210, flat: 0.5, power: 0.7 },
    { x: 1577, y: 380, r: 170, power: 0.9 }, { x: 2040, y: 380, r: 160, power: 0.85 }, { x: 1922, y: 330, r: 130, power: 0.7, color: '#f0c8ff' }, { x: 2306, y: 380, r: 190, power: 0.85 }, { x: 2306, y: 200, r: 140, power: 0.6 }, { x: 2436, y: 520, r: 130, power: 0.9 }, { x: 2300, y: 600, r: 260, flat: 0.5, power: 0.6 }, { x: 1577, y: 500, r: 200, flat: 0.55, power: 0.75 }, { x: 1440, y: 300, r: 80, power: 0.7 }, { x: 1700, y: 300, r: 80, power: 0.7 },
    ...(garden ? [{ x: 826, y: 800, r: 120, power: 0.9 }, { x: 954, y: 800, r: 120, power: 0.9 }, { x: 890, y: 1000, r: 520, flat: 0.32, power: 0.5 }] : []),
  ], { dark: '#747bc0', edge: '#5a61a8' }))
  const land = shade(LAND[season].grass, 0.1)
  return {
    w: YARD_W,
    h: H,
    around: night ? mix(land, '#2b3168', 0.72) : land,
    back: (c) => {
      paintYardBack(c, o)
      if (garden) paintGardenGround(c, o, H)
      paintLight(c, o, H)
    },
    props,
    walls: [
      [0, 0, YARD_W, 258],
      [0, 250, 14, H], [YARD_W - 14, 250, 14, H], [0, H - 12, YARD_W, 12],
      ...(garden?.walls ?? []),
      [HOUSE.greenhouse - 6, 250, 412, 194], [HOUSE.shop - 6, 250, 402, 194],
      [TREE.x - 30, 306, 60, 24], [TREE.x - 76, 372, 152, 26], [WELL.x - 58, 312, 116, 42],
      [434, 420, 60, 28], [56, 450, 162, 28], [890, 474, 26, 16], [268, 574, 24, 14], [1060, 574, 24, 14], [778, 696, 44, 16],
      [1096, 444, 196, 32],
      [LEFT_BED.x - 146, LEFT_BED.y - 40, 292, 86], [RIGHT_BED.x - 160, RIGHT_BED.y - 42, 320, 92],
      [452, 692, 176, 32],
      [0, 440, 60, 32], [1300, 440, 60, 36], [658, 262, 84, 24], [464, 262, 74, 30], [0, 766, 78, 54], [YARD_W - 104, 766, 104, 54], [1770, 440, 64, 36],
      [HOUSE.library - 6, 250, 382, 194], [BOARD.x - 48, BOARD.y - 12, 96, 16],
      [HOUSE.lab - 6, 250, LAB_FACADE.w + 12, 194], [HOUSE.expo - 6, 250, EXPO_FACADE.w + 12, 194],
      [SIGN.x - 10, SIGN.y - 10, 20, 14], [ROCKERY.x - 180, ROCKERY.y - 42, 360, 90], [2424, 642, 24, 14],
      ...(has('yard-pond') ? [[POND.x - 120, POND.y - 40, 240, 78] as const] : []),
      ...(has('yard-swing') ? [[SWING.x - 52, SWING.y - 10, 14, 14] as const, [SWING.x + 38, SWING.y - 10, 14, 14] as const] : []),
      ...(has('yard-arch') ? [[ARCH.x - 62, ARCH.y - 8, 14, 12] as const, [ARCH.x + 48, ARCH.y - 8, 14, 12] as const] : []),
    ],
    spots: [
      { id: 'greenhouse', label: 'До теплиці', area: [270, 180, 148, 262], stand: { x: 344, y: 474, dir: 'up' } },
      { id: 'shop', label: 'До крамниці', area: [920, 236, 150, 206], stand: { x: 994, y: 474, dir: 'up' } },
      { id: 'bench', label: 'Посидіти на лавці', area: [512, 322, 156, 78], stand: { x: 590, y: 406, dir: 'down' } },
      { id: 'well', label: 'Набрати води', area: [728, 166, 144, 190], stand: { x: 800, y: 384, dir: 'up' } },
      { id: 'library', label: 'До бібліотеки', area: [1500, 230, 154, 212], stand: { x: 1577, y: 474, dir: 'up' } },
      { id: 'mailbox', label: 'Поштова скринька', area: [868, 380, 72, 112], stand: { x: 902, y: 512, dir: 'up' } },
      { id: 'lab', label: 'До лабораторії', area: [LAB_DOOR - 56, 236, 112, 206], stand: { x: LAB_DOOR, y: 474, dir: 'up' } },
      { id: 'expo', label: 'До виставки', area: [EXPO_DOOR - 76, 210, 152, 232], stand: { x: EXPO_DOOR, y: 474, dir: 'up' } },
      { id: 'board', label: 'Дошка оголошень', area: [BOARD.x - 58, BOARD.y - 136, 116, 140], stand: { x: BOARD.x, y: BOARD.y + 34, dir: 'up' } },
      ...(garden?.spots ?? []),
    ],
  }
}
