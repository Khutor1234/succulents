import type { SupplyId } from '../engine/types'
import { alpha, blob, box, type Ctx, down, fill, inside, line, oval, PAL, poly, random, shade, solid } from './ink'
import { at, drop, gloss, heap, inkOf, label, openBag, peatGrain, perliteGrain, pot, pumiceGrain, succulent, svg, text, tube, turned, zeoliteGrain } from './itemKit'

/** Ґрунт, горщики й добриво */

function peat(c: Ctx) {
  openBag(c, [13, 24, 60, 64], '#3f7a5c', {
    contents: () => heap(c, [43, 33, 54, 22], 7, 3, '#5a3a2a', peatGrain),
    front: () => {
      // Паросток на етикетці
      fill(c, oval(40, 58, 17, 16), '#fff3d6')
      line(c, oval(40, 58, 17, 16), 1.6, inkOf('#3f7a5c'))
      fill(c, blob([[25, 65], [33, 62], [48, 62], [55, 65], [47, 72], [33, 72]]), '#5a3a2a')
      line(c, svg('M40,64 Q41,56 40,50'), 2.2, '#4f8a5f')
      for (const s of [-1, 1]) at(c, 40, 54, s * 0.95, () => solid(c, svg('M0,0 C-5,-4 -4,-10 0,-13 C4,-10 5,-4 0,0 Z'), '#6fb06a', [-5, -13, 10, 13], { width: 1.2 }))
    },
  })
  heap(c, [66, 91, 56, 25], 7.5, 11, '#5a3a2a', peatGrain)
  for (const d of ['M50,78 q6,-5 13,-3', 'M72,74 q6,1 8,7', 'M60,86 q8,-4 16,1', 'M84,88 q5,-3 9,0', 'M34,90 q5,-4 9,-1']) line(c, svg(d), 1.2, '#c99a66')
}

function pumice(c: Ctx) {
  openBag(c, [12, 34, 62, 54], '#d2a56d', {
    cloth: true,
    rim: '#e0ba86',
    contents: () => heap(c, [43, 42, 56, 25], 13, 5, '#d8ccb8', pumiceGrain),
  })
  heap(c, [67, 90, 52, 26], 15, 24, '#d8ccb8', pumiceGrain)
}

function perlite(c: Ctx) {
  openBag(c, [12, 30, 62, 58], '#4f93ad', {
    contents: () => heap(c, [43, 39, 56, 25], 7.2, 8, '#8fa3b5', perliteGrain),
    front: () => {
      fill(c, svg('M10,60 Q43,68 76,60 V72 Q43,80 10,72 Z'), '#fff6e0')
      line(c, svg('M12.5,60 Q43,68 73.5,60'), 1.2, inkOf('#4f93ad'))
      line(c, svg('M12.5,72 Q43,80 74,72'), 1.2, inkOf('#4f93ad'))
      for (const [x, y, s] of [[22, 67, 3], [31, 70, 2.2], [39, 71, 3.4]]) {
        fill(c, oval(x, y, s), '#fff')
        line(c, oval(x, y, s), 1, '#5b7f93')
      }
    },
  })
  heap(c, [68, 91, 54, 25], 7.6, 15, '#8fa3b5', perliteGrain)
}

function zeolite(c: Ctx) {
  openBag(c, [12, 32, 62, 56], '#c98f5a', {
    cloth: true,
    rim: '#8fae9b',
    contents: () => heap(c, [43, 40, 56, 24], 12, 31, '#93a999', zeoliteGrain),
  })
  heap(c, [67, 90, 52, 25], 13.5, 9, '#93a999', zeoliteGrain)
}

/** Вапняний наліт і річні смуги глини */
const clay = (c: Ctx, x: number, y: number, w: number, seed: number) => () => {
  const r = random(seed)
  for (let i = 0; i < 4; i++) line(c, svg(`M${x - w / 2},${y + i * 8} q${w / 2},7 ${w},0`), 0.9, alpha('#8f4226', 0.4))
  for (let i = 0; i < 5; i++) fill(c, oval(x + (r() - 0.5) * w * 0.7, y + 6 + r() * 24, 4 + r() * 6, 1.6 + r() * 2), 'rgba(255,232,208,.28)')
  for (let i = 0; i < 14; i++) fill(c, oval(x + (r() - 0.5) * w * 0.8, y + r() * 34, 0.7), r() < 0.5 ? 'rgba(255,235,210,.7)' : 'rgba(110,45,25,.6)')
}
function potTerracotta(c: Ctx) {
  for (const [top, seed] of [[38, 3], [24, 4], [10, 5]] as const) pot(c, 35, top, 54, 46, PAL.terracotta, { detail: clay(c, 35, top + 12, 50, seed) })
  for (const y of [13, 27, 41]) gloss(c, 14, y, 2.6, 6, 0.45)
  // Один лежить: видно дірку для води
  at(c, 70, 72, -1.95, () => {
    pot(c, 0, -21, 42, 37, '#d27a4e', { detail: clay(c, 0, -12, 40, 8) })
  })
}

function potCeramic(c: Ctx) {
  turned(c, svg('M14,87 Q50,97 86,87 L82,93 Q50,101 18,93 Z'), '#2f7f86', [14, 86, 72, 12])
  const body = svg('M17,24 C8,46 14,72 28,88 Q50,96 72,88 C86,72 92,46 83,24 Z')
  turned(c, body, '#f0dcb8', [11, 22, 78, 72], {
    width: 2.6,
    detail: () => {
      const r = random(5)
      for (let i = 0; i < 40; i++) fill(c, oval(12 + r() * 76, 60 + r() * 32, 0.5 + r() * 0.7), '#a5713f')
      // Полива стікає патьоками
      const glaze = svg('M5,20 H95 V50 C90,66 85,64 82,54 C79,47 75,52 73,62 C71,74 63,74 62,62 C61,52 56,53 54,62 C52,76 43,78 41,64 C40,54 35,54 33,62 C31,70 24,70 22,58 C20,50 14,58 10,50 Z')
      c.save()
      c.translate(0, 2.5)
      fill(c, glaze, 'rgba(20,70,80,.35)')
      c.restore()
      fill(c, glaze, down(c, 22, 76, '#2d8f94', '#3fa9a6', '#1f6f7c'))
      line(c, glaze, 1.2, '#9ee0d2')
      for (let i = 0; i < 26; i++) fill(c, oval(12 + r() * 76, 32 + r() * 22, 0.6 + r()), 'rgba(210,255,240,.45)')
    },
  })
  gloss(c, 20, 36, 5, 26, 0.75)
  gloss(c, 22, 66, 3.6, 7, 0.6)
  line(c, svg('M80,40 q4,18 -3,32'), 2, 'rgba(255,255,255,.35)')
  turned(c, svg('M13,15 Q12,24 16,28 Q50,40 84,28 Q88,24 87,15 Z'), '#37999a', [13, 14, 74, 22], { width: 2.6 })
  gloss(c, 20, 22, 12, 3, 0.75)
  fill(c, oval(50, 15, 37, 9.5), '#54b5b0')
  line(c, oval(50, 15, 37, 9.5), 2.4, inkOf('#2d8f94'))
  fill(c, oval(50, 16.2, 32, 6.8), down(c, 8, 24, '#163f4a', '#2b7078'))
}

function fertilizer(c: Ctx) {
  const b = svg('M34,24 H54 V28 C54,34 72,34 72,46 V86 Q72,93 64,93 H24 Q16,93 16,86 V46 C16,34 34,34 34,28 Z')
  turned(c, b, '#3f8a5c', [16, 24, 56, 69], { width: 2.5 })
  label(c, [18, 49, 52, 37], '#f2b84e', () => {
    succulent(c, 44, 68, 14, '#86b98a', { tip: '#d9657a', width: 0.9 })
  })
  gloss(c, 21, 41, 3.4, 7)
  // Ковпачок із рифленням
  turned(c, box(31, 6, 26, 19, [4, 4, 2, 2]), '#f2c25a', [31, 6, 26, 19], {
    detail: () => {
      for (let x = 33; x < 57; x += 3) line(c, poly([[x, 10], [x, 23]], false), 0.9, alpha(shade('#f2c25a', 0.7), 0.5))
    },
  })
  // Мірна склянка з добривом
  const cup = svg('M60,58 L64,90 Q79,96 93,90 L97,58 Z')
  fill(c, cup, 'rgba(232,247,243,.92)')
  inside(c, cup, () => {
    fill(c, svg('M58,73 Q78,79 99,73 V99 H58 Z'), down(c, 73, 95, '#8fca62', '#4f9a4c'))
    fill(c, oval(78.5, 73, 17.4, 3.6), '#b6df86')
    for (const [y, l] of [[66, 6], [70, 10], [76, 6], [81, 10], [86, 6]]) line(c, poly([[95 - l, y], [96, y]], false), 1.3, '#2e5b45')
  })
  line(c, cup, 2.2, '#3a5a58')
  fill(c, oval(78.5, 58, 18.5, 4.4), 'rgba(215,240,236,.95)')
  line(c, oval(78.5, 58, 18.5, 4.4), 2, '#3a5a58')
  gloss(c, 66, 65, 2.6, 18, 0.8)
}

/** Спирт: аптечна пляшка «70%» і ватні палички */
function alcohol(c: Ctx) {
  for (const [x, a] of [[71, 0.06], [80, 0.23]]) swab(c, x, 88, a, 58)
  const b = svg('M27,20 H47 V26 C47,31 62,32 62,43 V86 Q62,93 55,93 H19 Q12,93 12,86 V43 C12,32 27,31 27,26 Z')
  fill(c, b, '#dff1f4')
  inside(c, b, () => {
    fill(c, box(8, 38, 60, 60), down(c, 38, 94, '#a6dbe8', '#6bb3cf'))
    fill(c, oval(37, 38, 26, 3.4), '#d4f1f6')
    fill(c, svg('M54,30 Q58,60 52,94 H70 V30 Z'), 'rgba(40,90,120,.22)')
  })
  line(c, b, 2.5, '#33566a')
  label(c, [14, 49, 46, 32], '#d1402f', () => text(c, '70%', 37, 66, 19, '#b8321f'))
  gloss(c, 17, 37, 3.6, 10, 0.9)
  turned(c, box(24, 5, 26, 16, [4, 4, 2, 2]), '#fbf7ec', [24, 5, 26, 16], {
    detail: () => {
      for (let x = 26; x < 50; x += 3) line(c, poly([[x, 8], [x, 20]], false), 0.9, 'rgba(90,100,110,.4)')
    },
  })
  // Ватний диск
  solid(c, oval(77, 88, 15, 6.5), '#f3ece0', [62, 82, 30, 13], { width: 2 })
  solid(c, oval(77, 85, 15, 6.5), '#fffdf7', [62, 79, 30, 13], { width: 1.8 })
  for (const s of [0.75, 0.48]) line(c, oval(77, 85, 15 * s, 6.5 * s), 0.8, 'rgba(150,140,130,.55)')
}
export function swab(c: Ctx, x: number, y: number, rot: number, len: number) {
  at(c, x, y, rot, () => {
    tube(c, poly([[0, 0], [0, -len]], false), 2.6, '#8fc4dc', 2)
    const bud = blob([[-3.6, -len + 5], [-4.8, -len - 3], [-2.4, -len - 10], [2.4, -len - 10], [4.8, -len - 3], [3.6, -len + 5]])
    solid(c, bud, '#fffdf7', [-5, -len - 11, 10, 17], { width: 1.9 })
    for (const dx of [-1.5, 1.2]) line(c, svg(`M${dx},${-len - 7} q1.6,4 0,9`), 0.7, 'rgba(150,140,130,.6)')
  })
}

/** Інсектицидне мило: пляшка з курком, піна й бризки */
function soap(c: Ctx) {
  // Бризки
  for (const [x, y, s] of [[10, 18, 2.4], [5, 26, 1.8], [12, 29, 2], [4, 12, 1.7], [15, 23, 1.5]]) drop(c, x, y, s, '#a6dcea', 0.8)
  const b = svg('M44,36 H60 V42 C60,48 78,50 78,62 V87 Q78,94 70,94 H34 Q26,94 26,87 V62 C26,50 44,48 44,42 Z')
  fill(c, b, '#eef6d8')
  inside(c, b, () => {
    fill(c, box(20, 54, 64, 44), down(c, 54, 94, '#d5e07a', '#a9c04e'))
    for (const [x, y, s] of [[31, 55, 4], [38, 53, 5], [47, 54, 4], [55, 53, 5], [64, 54, 4.4], [72, 55, 4]]) {
      fill(c, oval(x, y, s), '#fffef4')
      line(c, oval(x, y, s), 0.7, 'rgba(110,130,70,.6)')
    }
    fill(c, svg('M70,50 Q73,70 68,95 H90 V45 Z'), 'rgba(80,100,30,.24)')
  })
  line(c, b, 2.5, '#59683a')
  label(c, [28, 64, 48, 25], '#4f8a5f', () => {
    at(c, 42, 85, 0.5, () => fill(c, svg('M0,0 C-8,-5 -6,-13 0,-17 C6,-13 8,-5 0,0 Z'), '#6fb06a'))
    for (const [x, y, s] of [[58, 78, 5.4], [66, 72, 3.2], [51, 72, 2.4]]) {
      fill(c, oval(x, y, s), '#d3eef4')
      line(c, oval(x, y, s), 1, '#4f93ad')
      fill(c, oval(x - s * 0.35, y - s * 0.35, s * 0.25), '#fff')
    }
  })
  gloss(c, 31, 59, 3, 5, 0.9)
  // Голівка з курком
  solid(c, svg('M36,24 C33,30 33,35 30,39 L35,41 C39,37 40,31 41,25 Z'), '#f6efe0', [29, 24, 12, 17], { width: 2 })
  turned(c, box(43, 27, 18, 11, 2), '#fff4dc', [43, 27, 18, 11], { width: 2.2 })
  solid(c, svg('M22,13 H58 C68,13 71,20 70,28 H42 V25 H22 Q20,19 22,13 Z'), '#e0703a', [20, 13, 51, 15], { width: 2.4, depth: 0.5 })
  solid(c, box(17, 14, 6, 10, 1.5), '#f6efe0', [17, 14, 6, 10], { width: 1.8 })
  gloss(c, 28, 15.5, 24, 2.4, 0.6)
}

export const SOIL_ITEMS = { peat, pumice, perlite, zeolite, potTerracotta, potCeramic, fertilizer, alcohol, soap } satisfies Partial<Record<SupplyId, (c: Ctx) => void>>
