/**
 * Виставкова зала (відкривається на 9 рівні): шість постаментів для рослин гравця,
 * стіл журі з кубком і стрічками, дошка результатів, стіна нагород із розетками.
 */
import type { Ctx, P2 } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, glow, line, oval, poly, shade, solid, tint } from './ink'
import { TAU, at, boardTop, decorPlant, floorShadow, label, leaf, moving, nightfall, shine, slab, still, wood } from './props'
import type { Prop, Scene, SceneLook } from './scene'
import { paintRoom, roomWalls, type Room } from './roomShell'

export const EXPO_W = 1200
export const EXPO_H = 860
/** Де стати, увійшовши з подвір'я */
export const EXPO_ENTRY = { x: 600, y: 772 } as const

const ROOM: Room = {
  w: EXPO_W, h: EXPO_H, wall: 230, door: [536, 664],
  plaster: '#f3e7d2', dado: '#7a3f46', dadoKind: 'panels', trim: '#f4e8cf', floor: 'marble',
  windows: [{ x: 300, w: 150, arch: true }, { x: 750, w: 150, arch: true }],
}
const VELVET = '#8c2f3c'
const GOLD = '#d9b25c'

/** Постаменти: верхні три — вищі, ступінчасті (на тлі), нижні три — низькі тумби */
const STANDS: readonly { x: number; base: number; h: number; tier: boolean }[] = [
  { x: 250, base: 400, h: 92, tier: true },
  { x: 600, base: 380, h: 108, tier: true },
  { x: 950, base: 400, h: 92, tier: true },
  { x: 250, base: 600, h: 62, tier: false },
  { x: 600, base: 590, h: 62, tier: false },
  { x: 950, base: 600, h: 62, tier: false },
]
const PLINTH_W = 120

/**
 * Де стоїть рослина на кожному постаменті (середина верху, у координатах сцени).
 * `base` — глибина для сортування (низ постаменту): рослину малювати як річ з цим base + 1.
 */
export function expoSpots(): readonly { id: string; x: number; y: number; base: number }[] {
  return STANDS.map((s, i) => ({ id: `stand:${i}`, x: s.x, y: s.base - s.h - 6, base: s.base }))
}

/** Постамент: мармурова тумба з оксамитовою накидкою й латунною табличкою */
function plinth(c: Ctx, i: number) {
  const s = STANDS[i]
  const w = PLINTH_W
  const x = s.x - w / 2
  floorShadow(c, x, s.base, w, 30, 0.42)
  if (s.tier) {
    // Ступінь унизу
    slab(c, x - 14, s.base - 22, w + 28, 22, '#ece3d3', { r: 2, width: 2, depth: 0.3 })
  }
  const top = s.base - s.h
  const body = s.tier ? [x + 6, top + 10, w - 12, s.h - (s.tier ? 30 : 10)] : [x + 6, top + 10, w - 12, s.h - 10]
  slab(c, body[0], body[1], body[2], body[3], '#f2ebde', { r: 2, width: 2, depth: 0.35, detail: () => {
    for (let k = 0; k < 3; k++) line(c, blob([[body[0] + 10 + k * 30, body[1]], [body[0] + 22 + k * 28, body[1] + body[3] * 0.5], [body[0] + 14 + k * 30, body[1] + body[3]]], false), 0.9, alpha('#a89a88', 0.3))
  } })
  // Оксамитова накидка з китицями
  const cloth = blob([[x - 4, top + 2], [x + w + 4, top + 2], [x + w + 6, top + 18], [x + w * 0.75, top + 26], [x + w / 2, top + 20], [x + w * 0.25, top + 26], [x - 6, top + 18]])
  fill(c, cloth, down(c, top, top + 26, tint(VELVET, 0.15), VELVET))
  line(c, cloth, 1.8, shade(VELVET, 0.5))
  for (const tx of [x + w * 0.25, x + w * 0.75]) { line(c, poly([[tx, top + 25], [tx, top + 34]], false), 2, GOLD); fill(c, oval(tx, top + 36, 3, 4), GOLD) }
  boardTop(c, x - 2, top - 8, w + 4, 16, { color: '#efe6d6', lip: 5, seed: i })
  // Латунна табличка з номером
  const py = s.base - (s.tier ? 46 : 30)
  slab(c, s.x - 20, py - 9, 40, 16, GOLD, { r: 2, width: 1.4, depth: 0.2 })
  label(c, `№ ${i + 1}`, s.x, py - 1, 9, '#5a3a20')
}

/** Латунні стовпчики з оксамитовою мотузкою між ними */
function ropes(c: Ctx, posts: readonly P2[]) {
  for (let i = 0; i + 1 < posts.length; i++) {
    const [a, b] = [posts[i], posts[i + 1]]
    const rope = blob([[a[0], a[1] - 50], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 30], [b[0], b[1] - 50]], false)
    line(c, rope, 6, shade(VELVET, 0.5))
    line(c, rope, 4, VELVET)
  }
  for (const [px, py] of posts) {
    castShadow(c, px + 2, py - 1, 14, 4, 0.36)
    fill(c, oval(px, py - 2, 11, 4), '#a88440')
    slab(c, px - 3, py - 54, 6, 52, GOLD, { r: 2, width: 1.3 })
    solid(c, oval(px, py - 58, 6), GOLD, [px - 6, py - 64, 12, 12], { width: 1.3 })
    shine(c, px - 1.5, py - 50, 1.6, 40, 0.5)
  }
}

/** Розетка-нагорода зі стрічками */
function rosetteAward(c: Ctx, x: number, y: number, r: number, col: string, text: string) {
  for (const s of [-1, 1]) {
    const tail = poly([[x + s * r * 0.2, y], [x + s * r * 0.75, y + r * 2.2], [x + s * r * 0.45, y + r * 1.9], [x + s * r * 0.15, y + r * 2.3], [x - s * r * 0.1, y]])
    fill(c, tail, shade(col, 0.1))
    line(c, tail, 1.2, shade(col, 0.55))
  }
  const n = 18
  const pts: P2[] = []
  for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU; const rr = k % 2 ? r : r * 0.86; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]) }
  fill(c, poly(pts), tint(col, 0.15))
  line(c, poly(pts), 1.2, shade(col, 0.5))
  fill(c, oval(x, y, r * 0.62), '#fff6e0')
  line(c, oval(x, y, r * 0.62), 1.2, shade(col, 0.4))
  label(c, text, x, y + 0.5, r * 0.5, shade(col, 0.55))
}

/** Кубок */
function cup(c: Ctx, x: number, base: number, k = 1) {
  at(c, x, base, () => {
    castShadow(c, 2, 0, 22, 5, 0.34)
    slab(c, -16, -12, 32, 12, '#3f2c24', { r: 2, width: 1.4 })
    slab(c, -10, -20, 20, 9, GOLD, { r: 2, width: 1.2 })
    line(c, poly([[0, -20], [0, -32]], false), 5, shade(GOLD, 0.3))
    line(c, poly([[0, -20], [0, -32]], false), 3, GOLD)
    for (const s of [-1, 1]) line(c, blob([[s * 16, -66], [s * 28, -62], [s * 24, -46], [s * 12, -42]], false), 3.6, shade(GOLD, 0.35))
    const bowl = blob([[-20, -72], [20, -72], [16, -48], [0, -34], [-16, -48]])
    fill(c, bowl, down(c, -72, -34, '#f6dc8c', GOLD, '#a8803a'))
    line(c, bowl, 1.8, '#6a4a20')
    fill(c, oval(0, -72, 20, 4), '#b8913f')
    shine(c, -12, -68, 4, 22, 0.7)
    rosetteSmall(c, 0, -54)
  }, k)
}
function rosetteSmall(c: Ctx, x: number, y: number) {
  for (let i = 0; i < 8; i++) leaf(c, x, y, 7, 3.4, (i / 8) * TAU, '#7fae8c', { width: 0.4 })
}

/** Стіл журі: скатертина, табличка, кубок, стрічки, оцінні аркуші, дзвіночок */
function judgeTable(c: Ctx, x: number, base: number) {
  const w = 300
  floorShadow(c, x, base, w, 44, 0.42)
  boardTop(c, x - 6, base - 112, w + 12, 40, { color: '#9a6a40', lip: 8, seed: 71 })
  // Скатертина донизу
  const cloth = poly([[x - 8, base - 80], [x + w + 8, base - 80], [x + w + 12, base - 4], [x - 12, base - 4]])
  fill(c, cloth, down(c, base - 80, base, '#2f5a4c', '#264a3f'))
  for (let k = 1; k < 7; k++) line(c, poly([[x + (w * k) / 7, base - 78], [x + (w * k) / 7 + (k - 3.5) * 1.6, base - 6]], false), 1.4, 'rgba(10,30,25,.3)')
  line(c, cloth, 2, '#163029')
  line(c, poly([[x - 8, base - 70], [x + w + 8, base - 70]], false), 2.4, GOLD)
  slab(c, x + w / 2 - 50, base - 64, 100, 24, '#fbf4e2', { r: 3, width: 1.6, depth: 0.12 })
  label(c, 'ЖУРІ', x + w / 2, base - 52, 13, '#2f5a4c')
  const top = base - 92
  cup(c, x + w / 2, top + 6, 1)
  // Аркуші з оцінками й ручка
  for (const [dx, a] of [[50, -0.1], [92, 0.08], [208, -0.06], [250, 0.1]] as const) at(c, x + dx, top + 2, () => {
    slab(c, -18, -10, 36, 16, '#fffaf0', { r: 1, width: 1, depth: 0.05 })
    for (let k = 0; k < 3; k++) line(c, poly([[-12, -5 + k * 4], [12, -5 + k * 4]], false), 0.7, alpha(INK, 0.35))
    label(c, '★', 12, -6, 6, GOLD)
  }, 1, a)
  // Стрічки, розкладені віялом
  for (const [dx, col] of [[20, '#3f6fb3'], [30, '#c4412f'], [40, '#e9e3d2']] as const) {
    line(c, blob([[x + dx, top - 2], [x + dx + 8, top - 14], [x + dx + 22, top - 10]], false), 5, col)
  }
  // Дзвіночок
  at(c, x + w - 24, top, () => {
    fill(c, blob([[-10, 0], [-8, -10], [0, -14], [8, -10], [10, 0]]), GOLD)
    line(c, blob([[-10, 0], [-8, -10], [0, -14], [8, -10], [10, 0]]), 1.3, '#6a4a20')
    fill(c, oval(0, -16, 2.4), '#6a4a20')
    slab(c, -12, -1, 24, 4, '#3f2c24', { r: 1, width: 1 })
  })
}

/** Три стільці журі спинками до стіни (обличчям до нас), за столом */
function judgeChairs(c: Ctx, x: number, base: number) {
  for (const dx of [60, 150, 240]) {
    slab(c, x + dx - 20, base - 120, 40, 50, VELVET, { r: [10, 10, 2, 2], width: 1.8 })
    for (const k of [-20, 16]) slab(c, x + dx + k, base - 120, 4, 50, '#5a3b28', { r: 1, width: 1.2 })
    fill(c, box(x + dx - 12, base - 112, 24, 30, 6), alpha('#ffffff', 0.08))
  }
}

/** Дошка результатів: зелене сукно в рамі, місця й зірки */
function resultsBoard(c: Ctx, x: number, base: number) {
  const [w, h] = [210, 170]
  floorShadow(c, x + 20, base, w - 40, 22, 0.36)
  for (const [lx, a] of [[x + 40, 0.12], [x + w - 40, -0.12]] as const) at(c, lx, base, () => {
    line(c, poly([[0, 0], [0, -h - 40]], false), 7, INK)
    line(c, poly([[0, 0], [0, -h - 40]], false), 4.6, '#8a5a38')
  }, 1, a)
  const [bx, by] = [x, base - h - 46]
  slab(c, bx, by, w, h, '#8a5a38', { r: 4, width: 2.2, depth: 0.3 })
  fill(c, box(bx + 10, by + 10, w - 20, h - 20, 2), down(c, by, by + h, '#2f5a4c', '#244a3f'))
  label(c, 'Результати', bx + w / 2, by + 26, 15, '#f4e8cf', { italic: true })
  line(c, poly([[bx + 30, by + 40], [bx + w - 30, by + 40]], false), 1.2, alpha('#f4e8cf', 0.5))
  const cols = ['#e3c35a', '#d0d4d6', '#c98a5a']
  for (let i = 0; i < 3; i++) {
    const y = by + 62 + i * 30
    fill(c, oval(bx + 32, y, 10), cols[i])
    label(c, String(i + 1), bx + 32, y + 0.5, 11, '#3f2c24')
    // Записи крейдою: рядок і зірки
    line(c, blob([[bx + 52, y + 2], [bx + 82, y - 1], [bx + 118, y + 2]], false), 2, alpha('#f4e8cf', 0.8))
    for (let k = 0; k < 3 - i; k++) label(c, '★', bx + 136 + k * 14, y, 12, '#f2d27a')
  }
  // Крейда й ганчірка на поличці
  wood(c, bx + 12, by + h - 4, w - 24, 8, { color: '#a87348', r: 2 })
  slab(c, bx + 30, by + h - 10, 16, 5, '#fffaf0', { r: 2, width: 0.8 })
  slab(c, bx + w - 60, by + h - 12, 26, 8, '#c9c3b4', { r: 3, width: 1 })
}

/** Стіна нагород: дерев'яна панель із розетками, двома грамотами й полицею з кубками */
function ribbonWall(c: Ctx, x: number, top: number) {
  const [w, h] = [236, 186]
  castShadow(c, x + w / 2 + 6, top + h + 4, w * 0.5, 8, 0.25)
  slab(c, x, top, w, h, '#6e4a32', { r: 4, width: 2, depth: 0.25 })
  fill(c, box(x + 8, top + 8, w - 16, h - 16, 3), down(c, top, top + h, '#83573b', '#6a4630'))
  label(c, 'Нагороди', x + w / 2, top + 20, 13, '#f4e8cf', { italic: true })
  const awards = [['#3f6fb3', '1'], ['#c4412f', '2'], ['#e9d9a6', '3'], ['#7a5aa8', '★'], ['#4f8a5f', '★']] as const
  awards.forEach(([col, t], i) => rosetteAward(c, x + 30 + i * 44, top + 50, 14, col, t))
  for (const dx of [22, 128]) {
    slab(c, x + dx, top + 90, 86, 40, GOLD, { r: 2, width: 1.4 })
    fill(c, box(x + dx + 5, top + 95, 76, 30, 1), '#fbf4e2')
    for (let k = 0; k < 3; k++) line(c, poly([[x + dx + 14, top + 104 + k * 6], [x + dx + 64, top + 104 + k * 6]], false), 0.8, alpha(INK, 0.35))
    rosetteSmall(c, x + dx + 70, top + 118)
  }
  // Полиця з кубками
  wood(c, x + 4, top + h - 22, w - 8, 10, { color: '#a87348', r: 2 })
  cup(c, x + 60, top + h - 20, 0.5)
  cup(c, x + w / 2, top + h - 20, 0.62)
  cup(c, x + w - 60, top + h - 20, 0.46)
}

/** Лавка для відвідувачів */
function bench(c: Ctx, x: number, base: number) {
  castShadow(c, x + 4, base - 2, 70, 10, 0.38)
  for (const k of [-60, 50]) slab(c, x + k, base - 34, 10, 34, '#5a3b28', { r: 2, width: 1.5 })
  wood(c, x - 70, base - 44, 140, 12, { color: '#9a6a40', r: 3 })
  wood(c, x - 70, base - 78, 140, 12, { color: '#9a6a40', r: 3 })
  for (const k of [-58, 52]) slab(c, x + k, base - 80, 6, 38, '#5a3b28', { r: 2, width: 1.3 })
}

/** Тканинний банер «Виставка сукулентів» під стелею */
function banner(c: Ctx, time: number) {
  const [x, y, w] = [460, 40, 280]
  line(c, poly([[x - 10, y], [x + w + 10, y]], false), 4, '#8a5a38')
  const sway = Math.sin(time * 0.8) * 2
  const flag = blob([[x, y], [x + w, y], [x + w + sway, y + 50], [x + w / 2, y + 66], [x + sway, y + 50]])
  fill(c, flag, down(c, y, y + 66, tint(VELVET, 0.1), VELVET))
  line(c, flag, 2, shade(VELVET, 0.55))
  line(c, poly([[x + 6, y + 6], [x + w - 6, y + 6]], false), 1.6, GOLD)
  label(c, 'Виставка сукулентів', x + w / 2, y + 30, 18, '#f9e8c0', { italic: true })
  for (let i = 0; i < 3; i++) leaf(c, x + w / 2 - 10 + i * 10, y + 50, 7, 3, -1.57 + (i - 1) * 0.6, GOLD, { width: 0.4 })
}

export function expoScene(o: SceneLook & { decor?: readonly string[] }): Scene {
  const W = ROOM.wall
  const props: Prop[] = [
    ...STANDS.map((s, i) => still(s.base, [s.x - PLINTH_W / 2 - 24, s.base - s.h - 14, PLINTH_W + 48, s.h + 46], (c) => plinth(c, i))),
    // Мотузки між верхніми постаментами (позаду них)
    still(330, [140, 260, 920, 80], (c) => ropes(c, [[160, 330], [425, 318], [775, 318], [1040, 330]])),
    moving(1, [440, 30, 320, 90], (c, t) => banner(c, t)),
    still(1, [30, 20, 270, 220], (c) => ribbonWall(c, 44, 28)),
    still(W + 40, [880, 40, 280, 240], (c) => resultsBoard(c, 930, W + 40)),
    still(730, [50, 600, 320, 140], (c) => judgeChairs(c, 60, 730)),
    still(780, [40, 640, 340, 150], (c) => judgeTable(c, 60, 780)),
    // Пальми й великі горщики по кутах і біля дверей
    still(800, [1040, 640, 140, 180], (c) => { castShadow(c, 1120, 796, 40, 10, 0.4); decorPlant(c, 1118, 800, 1.6, 'snake', { pot: '#e9dcc3', style: 'stripe', seed: 5 }) }),
    still(790, [860, 660, 160, 140], (c) => bench(c, 940, 790)),
    still(812, [420, 700, 100, 120], (c) => { castShadow(c, 470, 808, 30, 8, 0.38); decorPlant(c, 468, 812, 1, 'barrel', { pot: GOLD, bloom: '#e8849a', seed: 7 }) }),
    still(812, [680, 700, 100, 120], (c) => { castShadow(c, 730, 808, 30, 8, 0.38); decorPlant(c, 728, 812, 1, 'rosette', { pot: GOLD, seed: 8 }) }),
    // Софіти: м'які промені світла на постаменти
    still(99990, [0, 0, EXPO_W, EXPO_H], (c) => {
      for (const s of STANDS) {
        const top = s.base - s.h
        fill(c, poly([[s.x - 26, 0], [s.x + 26, 0], [s.x + 90, top + 10], [s.x - 90, top + 10]]), down(c, 0, top + 10, 'rgba(255,248,220,0)', `rgba(255,248,220,${o.night ? 0.16 : 0.1})`))
        fill(c, oval(s.x, top - 4, 70, 18), glow(c, s.x, top - 4, 70, `rgba(255,246,210,${o.night ? 0.3 : 0.18})`, 'rgba(255,246,210,0)'))
      }
    }),
  ]
  if (o.night) props.push(nightfall(EXPO_W, EXPO_H, [
    ...STANDS.map((s) => ({ x: s.x, y: s.base - s.h, r: 150, flat: 0.75, power: 0.85 })),
    { x: 600, y: 80, r: 200, flat: 0.6, power: 0.6 },
    { x: 600, y: 640, r: 220, flat: 0.6, power: 0.7 }, { x: 600, y: 760, r: 200, flat: 0.6, power: 0.4 },
  ], { dark: '#7d82c0', edge: '#555ca6' }))
  return {
    w: EXPO_W,
    h: EXPO_H,
    around: o.night ? '#1d2038' : '#3f3438',
    back: (c) => paintRoom(c, o, ROOM),
    props,
    walls: [
      ...roomWalls(ROOM),
      ...STANDS.map((s): [number, number, number, number] => [s.x - PLINTH_W / 2 - (s.tier ? 14 : 0), s.base - 34, PLINTH_W + (s.tier ? 28 : 0), 34]),
      [936, W + 6, 200, 36],
      [48, 690, 324, 90],
      [1098, 768, 44, 32], [870, 766, 140, 24], [452, 790, 34, 22], [712, 790, 34, 22],
    ],
    spots: [
      ...STANDS.map((s, i) => ({ id: `stand:${i}`, label: `Постамент ${i + 1}`, area: [s.x - PLINTH_W / 2, s.base - s.h - 70, PLINTH_W, s.h + 70] as [number, number, number, number], stand: { x: s.x, y: s.base + 22, dir: 'up' as const }, quiet: true })),
      { id: 'judge', label: 'Журі', area: [54, 600, 312, 182], stand: { x: 300, y: 806, dir: 'up' } },
      { id: 'board', label: 'Результати', area: [930, 40, 210, 230], stand: { x: 1036, y: 290, dir: 'up' } },
      { id: 'ribbons', label: 'Нагороди', area: [44, 28, 236, 200], stand: { x: 162, y: 262, dir: 'up' } },
      { id: 'exit', label: 'До подвір’я', area: [530, 784, 140, 76], stand: { x: 600, y: 822, dir: 'down' } },
    ],
  }
}
