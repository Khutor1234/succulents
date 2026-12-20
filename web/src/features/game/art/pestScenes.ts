import type { PestId } from '../engine/types'
import { alpha, blob, type Ctx, down, fill, glow, inside, line, oval, type P2, poly, random, shade, solid, tint } from './ink'
import { at, drop, inkOf, leaf, svg } from './itemKit'
import { aphid, cotton, limb, mealybug, spiderMite, thrips, whitefly } from './pestBugs'
import type { PestScene } from './pests'

/** Хто де сидить і які сліди лишає */

const LEAF = '#82bb83'

/** Поверхня великого листка зблизька: жилки, м'який блиск, край */
function surface(c: Ctx, edge: string, color = LEAF, rim = '#d9788a') {
  const p = svg(edge)
  fill(c, p, glow(c, 34, 26, 80, tint(color, 0.45), color, shade(color, 0.36)))
  inside(c, p, () => {
    line(c, p, 9, alpha(rim, 0.3))
    line(c, p, 4.5, alpha(rim, 0.75))
    const r = random(5)
    for (let i = 0; i < 60; i++) fill(c, oval(r() * 100, r() * 100, 0.5 + r() * 0.5), alpha(tint(color, 0.9), 0.45))
  })
  line(c, p, 2.2, inkOf(color))
}

/** Ґрунт у розрізі, від y до низу */
function earth(c: Ctx, y: number, seed: number) {
  const p = blob([[-6, y + 1], [14, y - 1.5], [34, y + 1], [55, y - 1], [78, y + 1.5], [106, y - 1], [106, 106], [-6, 106]])
  fill(c, p, down(c, y, 100, '#7a4f38', '#543527', '#3c261f'))
  inside(c, p, () => {
    const r = random(seed)
    for (let i = 0; i < 110; i++) {
      const [x, yy, s] = [r() * 100, y + r() * (100 - y), 0.8 + r() * 2.2]
      fill(c, oval(x, yy, s, s * 0.75, r() * 3), alpha(['#2f1c17', '#9c6f50', '#c9b089', '#6b4532'][Math.floor(r() * 4)], 0.75))
    }
  })
  line(c, p, 2.2, '#36221c')
}
function root(c: Ctx, pts: P2[], w: number) {
  const p = blob(pts, false)
  line(c, p, w + 2.2, '#5b3f2c')
  line(c, p, w, '#ecd9ae')
  c.save()
  c.translate(-w * 0.2, -w * 0.2)
  line(c, p, w * 0.3, '#fff5d8')
  c.restore()
}

function mealy(c: Ctx) {
  // Пазуха між листками: там ховається вата з яйцями
  leaf(c, 50, 92, 84, 21, 0.1, '#639a70', { tip: '#d9788a', width: 2.1 })
  leaf(c, 57, 98, 88, 25, 0.86, '#79b281', { tip: '#d9788a', width: 2.3 })
  leaf(c, 42, 100, 96, 30, -0.6, '#8cc48c', { tip: '#d9788a', width: 2.3 })
  cotton(c, 53, 78, 14, 3)
  cotton(c, 66, 87, 8, 8)
  for (const [x, y] of [[50, 75], [55, 78], [52, 81], [58, 75], [47, 79]]) {
    fill(c, oval(x, y, 1.7, 1.3), '#f2c08a')
    line(c, oval(x, y, 1.7, 1.3), 0.7, '#a8734a')
  }
  mealybug(c, 34, 47, -0.5, 1.2)
  mealybug(c, 72, 60, 0.95, 0.62)
  mealybug(c, 56, 34, 0.2, 0.46)
}

function rootMealy(c: Ctx) {
  earth(c, -8, 4)
  root(c, [[58, -6], [55, 20], [47, 44], [50, 72], [42, 106]], 7)
  root(c, [[54, 22], [72, 36], [84, 58], [98, 70]], 4.6)
  root(c, [[47, 42], [30, 50], [20, 68], [4, 78]], 4.6)
  root(c, [[49, 66], [64, 78], [70, 100]], 3.6)
  for (const d of ['M74,38 q8,-6 18,-5', 'M28,52 q-10,-8 -20,-6', 'M44,86 q-12,-2 -18,8', 'M86,60 q-4,12 2,22']) {
    line(c, svg(d), 2.8, '#5b3f2c')
    line(c, svg(d), 1.4, '#ecd9ae')
  }
  // Білий віск на коренях
  for (const [x, y, s, k] of [[56, 12, 7, 2], [67, 32, 6, 5], [38, 47, 5, 7], [47, 78, 7, 9], [12, 73, 6, 4], [88, 64, 5.5, 6]]) cotton(c, x, y, s, k)
  mealybug(c, 49, 38, 0.2, 1.12, true)
  mealybug(c, 78, 48, -0.65, 0.78, true)
  mealybug(c, 26, 58, 0.95, 0.78, true)
  mealybug(c, 58, 78, -0.75, 0.62, true)
}

function aphids(c: Ctx) {
  // Квітконіс із бутонами
  const stem = svg('M34,106 C44,78 48,52 58,-6')
  line(c, stem, 17, inkOf('#e08f86'))
  line(c, stem, 14.6, '#dd8f85')
  line(c, svg('M30,104 C40,78 44,52 54,-6'), 4, '#f5bfae')
  for (const [x, y, a] of [[66, 22, 0.95], [38, 34, -0.95]]) at(c, x, y, a, () => {
    line(c, poly([[0, 10], [0, -2]], false), 5, inkOf('#e08f86'))
    line(c, poly([[0, 10], [0, -2]], false), 3, '#e59a8d')
    solid(c, svg('M-8,0 C-11,-10 -6,-20 0,-25 C6,-20 11,-10 8,0 Q0,5 -8,0 Z'), '#ef8663', [-10, -25, 20, 28], { width: 2, detail: () => fill(c, svg('M-4,-25 L4,-25 L2,-10 L-2,-10 Z'), '#f9cf63') })
  })
  aphid(c, 46, 59, 2.95, 1.3)
  aphid(c, 72, 60, 2.5, 0.72, '#a3cc55')
  aphid(c, 29, 78, 3.5, 0.6, '#a3cc55')
  aphid(c, 59, 88, 2.8, 0.56, '#b4d66c')
  aphid(c, 53, 26, 3.3, 0.5, '#b4d66c')
  aphid(c, 20, 55, 2.2, 0.42, '#f4efdd')
  // Липка падь
  for (const [x, y, s] of [[80, 80, 4.4], [73, 88, 3], [86, 70, 2.4]]) drop(c, x, y, s, '#f3cf6a')
}

function mites(c: Ctx) {
  surface(c, 'M-10,60 C10,30 40,10 110,-6 V110 H-10 Z', '#8fbb72')
  const r = random(3)
  for (let i = 0; i < 95; i++) {
    const [x, y] = [r() * 100, 22 + r() * 78]
    if (x + y * 1.4 < 78) continue
    fill(c, oval(x, y, 0.7 + r() * 1.2), r() < 0.8 ? '#f4efb0' : '#b9924e')
  }
  // Павутинка від краю листка
  const web = (d: string, w = 0.9) => {
    line(c, svg(d), w + 1.1, 'rgba(70,90,90,.28)')
    line(c, svg(d), w, 'rgba(255,255,255,.95)')
  }
  for (const d of ['M0,52 Q30,34 62,0', 'M-2,30 Q24,26 46,-2', 'M8,64 Q28,28 34,0', 'M2,14 Q22,40 20,52', 'M20,2 Q34,28 42,30', 'M0,40 Q36,16 78,4', 'M42,2 Q54,18 64,14']) web(d)
  for (const [x, y] of [[76, 78], [82, 72], [72, 84]]) {
    fill(c, oval(x, y, 3), glow(c, x - 1, y - 1, 4, '#ffffff', '#f5efcf', '#d9c98a'))
    line(c, oval(x, y, 3), 1, '#8a7a45')
  }
  spiderMite(c, 47, 52, -0.45, 1.18)
  for (const d of ['M6,74 Q44,58 94,60', 'M30,96 Q54,60 96,40']) web(d, 0.7)
  spiderMite(c, 80, 33, 0.9, 0.34)
  spiderMite(c, 23, 84, 2, 0.34)
}

/** Бляшка щитівки: коричневий горбик, що не рухається */
function dome(c: Ctx, x: number, y: number, rx: number, ry: number, rot: number, color: string) {
  at(c, x, y, rot, () => {
    fill(c, oval(1.5, 2.5, rx + 1.6, ry + 1.4), 'rgba(30,40,30,.35)')
    const p = oval(0, 0, rx, ry)
    fill(c, p, glow(c, -rx * 0.3, -ry * 0.35, rx * 1.5, tint(color, 0.55), color, shade(color, 0.5)))
    inside(c, p, () => {
      line(c, p, rx * 0.24, alpha(tint(color, 0.7), 0.65))
      for (const k of [0.72, 0.46]) line(c, oval(-rx * 0.05, -ry * 0.05, rx * k, ry * k), 0.9, alpha(shade(color, 0.8), 0.5))
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283
        line(c, poly([[Math.cos(a) * rx * 0.74, Math.sin(a) * ry * 0.74], [Math.cos(a) * rx, Math.sin(a) * ry]], false), 0.8, alpha(shade(color, 0.8), 0.6))
      }
    })
    line(c, p, 1.9, inkOf(color))
    fill(c, oval(-rx * 0.34, -ry * 0.36, rx * 0.24, ry * 0.16, -0.5), 'rgba(255,255,255,.75)')
  })
}
function scales(c: Ctx) {
  leaf(c, 58, 54, 66, 21, 1.15, LEAF, { tip: '#d9788a', width: 2.1 })
  leaf(c, 40, 34, 60, 19, -1.05, '#79b281', { tip: '#d9788a', width: 2.1 })
  const stem = svg('M30,106 C36,70 34,40 42,-8 L66,-8 C60,38 64,72 62,106 Z')
  solid(c, stem, '#93a866', [30, -8, 36, 114], {
    width: 2.3,
    depth: 0.6,
    detail: () => {
      for (const y of [12, 40, 70, 92]) line(c, svg(`M28,${y} q20,9 40,-1`), 1.3, alpha('#59683a', 0.6))
    },
  })
  dome(c, 47, 54, 15.5, 12.5, -0.25, '#9a5c2e')
  dome(c, 53, 27, 10, 8, 0.4, '#b0703a')
  dome(c, 42, 80, 11, 8.6, 0.3, '#8a4e28')
  dome(c, 57, 74, 6.4, 5.2, -0.5, '#bd8046')
  dome(c, 80, 42, 8.6, 7, 0.5, '#a3642f')
  dome(c, 18, 24, 7.4, 6, -0.5, '#a3642f')
  dome(c, 48, 10, 6, 5, 0, '#bd8046')
  drop(c, 76, 62, 4.4, '#f3cf6a')
  drop(c, 83, 70, 2.8, '#f3cf6a')
}

function thripses(c: Ctx) {
  surface(c, 'M-10,26 C20,2 60,-8 110,10 V110 H-10 Z', '#7fb47c')
  // Сріблясті подряпини й темні цятки посліду
  const r = random(11)
  for (const [x, y, a, l] of [[20, 44, -0.5, 25], [78, 30, 0.5, 24], [79, 72, -0.7, 27], [22, 76, 0.45, 25], [48, 89, 0.1, 22], [40, 14, -0.2, 18]])
    at(c, x, y, a, () => {
      const p = blob([[-l / 2, 0], [-l / 4, -3.4], [l / 5, -2.6], [l / 2, 0.6], [l / 6, 3.4], [-l / 4, 2.6]])
      fill(c, p, '#dfe3da')
      for (let i = 0; i < 4; i++) line(c, svg(`M${-l / 2 + 3 + i * 2},${-1.8 + i * 1.2} h${l * 0.6}`), 0.7, i % 2 ? '#ffffff' : '#a8b3a6')
      line(c, p, 0.8, 'rgba(110,120,100,.7)')
      for (let i = 0; i < 6; i++) fill(c, oval((r() - 0.5) * l, (r() - 0.5) * 9, 0.9 + r() * 0.6), '#2b1f1c')
    })
  thrips(c, 50, 52, 0.5, 1.22)
  at(c, 82, 52, -0.5, () => solid(c, blob([[0, -8], [2.4, -5], [2.6, 3], [0, 9], [-2.6, 3], [-2.4, -5]]), '#f3dc86', [-3, -8, 6, 17], { width: 1.4 }))
}

function gnat(c: Ctx) {
  earth(c, 62, 9)
  root(c, [[78, 60], [74, 74], [80, 90], [76, 104]], 4)
  root(c, [[75, 72], [86, 82], [96, 84]], 2.6)
  // Личинки: прозорі, з чорною голівкою
  for (const [d, hx, hy] of [['M20,86 Q28,76 36,83 T52,79', 20, 86], ['M36,96 Q46,98 50,92 T62,90', 62, 90]] as const) {
    line(c, svg(d), 7, '#6b5a52')
    line(c, svg(d), 4.8, '#f3eee2')
    line(c, svg(d), 1.3, 'rgba(150,120,100,.5)')
    fill(c, oval(hx, hy, 3.1), '#1d1517')
    fill(c, oval(hx - 0.8, hy - 1, 0.8), '#fff')
  }
  const dark = '#4a3f45'
  const far = '#75666b'
  for (const p of [[[40, 36], [34, 46], [38, 54], [33, 63]], [[47, 38], [54, 48], [56, 55], [62, 63]]] as P2[][]) limb(c, p, 1.4, far, 1)
  // Крила з жилкою-виделкою
  const wing = (rot: number, a: number) =>
    at(c, 46, 27, rot, () => {
      const p = svg('M0,0 C10,-11 34,-14 42,-4 C42,5 18,8 0,0 Z')
      fill(c, p, `rgba(226,232,240,${a})`)
      for (const d of ['M1,-1 Q18,-9 40,-5', 'M3,0 Q16,-2 24,-2 M24,-2 Q32,-5 41,-3 M24,-2 Q32,1 38,2']) line(c, svg(d), 0.9, '#6f7686')
      line(c, p, 1.7, '#4d4b58')
    })
  wing(-0.32, 0.75)
  const belly = blob([[45, 30], [56, 31], [70, 40], [79, 50], [75, 52], [62, 46], [50, 41]])
  solid(c, belly, '#5d4d50', [45, 30, 34, 22], {
    width: 1.8,
    detail: () => {
      for (let i = 0; i < 6; i++) line(c, svg(`M${52 + i * 4.6},${27 + i * 3.6} l-4.6,10`), 1.5, '#a08c82')
    },
  })
  wing(0.06, 0.82)
  solid(c, blob([[34, 34], [36, 25], [44, 21], [52, 26], [52, 36], [44, 41], [37, 40]]), dark, [34, 21, 18, 20], { width: 1.9, depth: 0.7 })
  for (const p of [[[39, 38], [27, 42], [26, 53], [18, 63]], [[44, 40], [43, 50], [48, 56], [46, 64]], [[49, 38], [63, 46], [66, 56], [76, 63]]] as P2[][]) limb(c, p, 1.9, dark, 1.2)
  solid(c, oval(31, 38, 5, 5.4), dark, [26, 33, 10, 10], { width: 1.7 })
  fill(c, oval(29.4, 37, 2.6, 3), '#8d2b2f')
  fill(c, oval(28.7, 36, 0.9), '#fff')
  for (const q of [[[29, 33], [22, 24], [12, 22], [5, 26]], [[31, 33], [27, 20], [18, 12], [11, 13]]] as P2[][]) {
    const p = blob(q, false)
    line(c, p, 1.2, '#2c2226')
    c.setLineDash([0.1, 2.6])
    line(c, p, 2.5, '#2c2226')
    c.setLineDash([])
  }
  fill(c, oval(42, 26, 3, 1.6, -0.4), 'rgba(255,255,255,.45)')
}

function slug(c: Ctx) {
  surface(c, 'M-10,60 C20,50 70,48 110,58 V110 H-10 Z', '#7fb87f')
  // Вигризені дірки
  for (const pts of [[[58, 77], [68, 73], [78, 76], [81, 84], [72, 90], [61, 88]], [[26, 80], [35, 77], [41, 83], [34, 89], [26, 87]]] as P2[][]) {
    const p = blob(pts)
    fill(c, p, '#3f6b52')
    line(c, p, 3.6, '#e3dfa0')
    line(c, p, 1.6, '#5d6b3a')
  }
  // Слиз
  const trail = svg('M104,58 C92,60 90,68 78,67 S50,70 34,67')
  line(c, trail, 7, 'rgba(225,245,245,.8)')
  line(c, trail, 1.8, '#ffffff')
  for (const [x, y, s] of [[88, 71, 1.6], [94, 68, 1.2], [80, 73, 1]]) fill(c, oval(x, y, s), '#fff')
  const col = '#b98f66'
  const feel = (pts: P2[], s: number, tip = true) => {
    limb(c, pts, s, col, 1.8)
    const [x, y] = pts[pts.length - 1]
    if (!tip) return
    fill(c, oval(x, y, s * 0.85), '#2a1d1b')
    fill(c, oval(x - 0.6, y - 0.7, 0.7), '#fff')
  }
  feel([[30, 42], [29, 30], [24, 20]], 2.8)
  // М'яке довге тіло: голова піднята, хвіст загострений
  const body = svg('M19,55 C15,47 18,38 26,37 C32,36 35,42 41,42 C50,36 62,38 72,46 C80,53 86,60 92,63 C92,67 84,68 76,68 H34 C25,68 21,62 19,55 Z')
  solid(c, body, col, [16, 36, 76, 32], {
    width: 2.4,
    depth: 0.65,
    detail: () => {
      const r = random(8)
      // Зморшки шкіри
      for (let i = 0; i < 12; i++) line(c, svg(`M${58 + i * 3},${38 + i * 2} q1,10 -6,24`), 1, alpha('#6d4c38', 0.42))
      for (let i = 0; i < 7; i++) line(c, svg(`M${56 + i * 4},${52 + i * 1.4} q7,-3 14,2`), 0.8, alpha('#6d4c38', 0.38))
      for (let i = 0; i < 48; i++) fill(c, oval(18 + r() * 70, 38 + r() * 24, 0.6 + r() * 0.9), alpha('#5d3f30', 0.5))
      fill(c, svg('M14,64 H98 V72 H14 Z'), '#e0c6a2')
      for (let x = 16; x < 92; x += 3) line(c, poly([[x, 64], [x - 1, 69]], false), 0.8, alpha('#8a6a50', 0.6))
    },
  })
  // Мантія — гладка складка шкіри за головою, з дихальним отвором; мушлі немає
  const mantle = svg('M36,44 C42,38 56,37 63,43 C67,48 62,54 52,55 C43,55 36,51 36,44 Z')
  fill(c, mantle, alpha('#8f6a4a', 0.75))
  line(c, svg('M36,44 C36,51 43,55 52,55 C62,54 67,48 63,43'), 1.5, '#6d4c38')
  fill(c, oval(55, 49, 2.6, 1.9), '#4a2f27')
  feel([[24, 41], [18, 31], [12, 25]], 3)
  feel([[20, 53], [15, 57], [13, 60]], 2.2, false)
  line(c, svg('M20,59 q4,2 8,-0.4'), 1.2, '#5d3f30')
  fill(c, oval(46, 41.6, 6.5, 1.6, -0.12), 'rgba(255,255,255,.7)')
  fill(c, oval(25, 41, 2.6, 1.6, -0.5), 'rgba(255,255,255,.7)')
  fill(c, oval(72, 49.5, 5, 1.3, 0.7), 'rgba(255,255,255,.5)')
}

function whiteflies(c: Ctx) {
  surface(c, 'M-10,34 C20,16 60,4 110,0 V110 H-10 Z', '#8cc07e')
  for (const d of ['M0,96 Q40,60 100,34', 'M34,66 Q36,44 30,26', 'M56,52 Q72,66 98,70', 'M30,70 Q40,86 62,98']) {
    line(c, svg(d), 2.6, alpha('#5f9459', 0.5))
    line(c, svg(d), 1, alpha('#d3eab5', 0.8))
  }
  // Нерухомі личинки й яйця
  for (const [x, y, a] of [[74, 80, 0.4], [84, 64, -0.3], [20, 72, 0.8], [60, 90, 1.2]])
    at(c, x, y, a, () => {
      const p = oval(0, 0, 6.2, 4.4)
      for (let i = 0; i < 12; i++) line(c, poly([[Math.cos(i * 0.524) * 5, Math.sin(i * 0.524) * 3.6], [Math.cos(i * 0.524) * 8, Math.sin(i * 0.524) * 6]], false), 0.6, '#fffdf0')
      solid(c, p, '#eee69a', [-6, -4, 12, 9], { width: 1.4, depth: 0.5 })
      for (const s of [-1, 1]) fill(c, oval(3.2, s * 1.5, 0.8), '#c0392b')
      line(c, svg('M-5,0 H1'), 0.7, '#b5a64c')
    })
  whitefly(c, 47, 44, -0.45, 1.4, 0.72)
  whitefly(c, 81, 37, 0.9, 0.6, 0.45)
  whitefly(c, 30, 85, -1.2, 0.54, 0.45)
}

/** Скосар збоку: короткий хоботок, колінчасті вусики; поруч — його личинка на корені */
function weevil(c: Ctx) {
  earth(c, 69, 12)
  root(c, [[66, 66], [60, 78], [68, 98]], 4)
  c.save()
  c.translate(15, 5)
  c.scale(0.83, 0.83)
  // Листок із вигризеними півколами по краю
  const edge = svg('M112,40 L112,74 C70,78 34,76 4,66 C8,62 12,61 15,60 A5.5,5.5 0 0 0 25.5,58.5 L29,58 A6,6 0 0 0 41,57.5 L58,57 L74,56 A5,5 0 0 0 84,54 L112,48 Z')
  solid(c, edge, LEAF, [4, 50, 108, 27], { width: 2.3, depth: 0.5 })
  for (const d of ['M15,60 A5.5,5.5 0 0 0 25.5,58.5', 'M29,58 A6,6 0 0 0 41,57.5', 'M74,56 A5,5 0 0 0 84,54']) {
    line(c, svg(d), 3.4, '#e6dc9c')
    line(c, svg(d), 1.4, '#7a6a3a')
  }
  const col = '#4b3a36'
  // Ніжки: три з цього боку, далекі — темніші
  for (const p of [[[46, 44], [40, 49], [44, 55], [41, 58]], [[70, 44], [79, 46], [82, 52], [88, 53]]] as P2[][]) limb(c, p, 2.4, '#2f2423', 1)
  const shell = svg('M43,40 C43,22 56,12 69,14 C83,16 92,30 91,43 C88,49 78,51 66,51 C54,51 44,48 43,40 Z')
  solid(c, shell, col, [43, 13, 48, 38], {
    width: 2.3,
    depth: 0.75,
    detail: () => {
      // Борозенки й жовтуваті цятки
      for (let i = 0; i < 6; i++) {
        const d = svg(`M${43 + i},${40 + i * 1.8 - 12} C${52 + i * 2},${16 + i * 6.4} ${74 + i},${13 + i * 6.6} ${93},${40 + i * 2 - 4}`)
        line(c, d, 1.5, '#251b1c')
        c.setLineDash([0.1, 3.2])
        line(c, d, 1.2, '#8c7468')
        c.setLineDash([])
      }
      const r = random(6)
      for (let i = 0; i < 20; i++) fill(c, oval(48 + r() * 40, 18 + r() * 28, 0.8 + r() * 0.5), '#d9b467')
    },
  })
  solid(c, blob([[29, 42], [30, 32], [37, 27], [44, 29], [46, 38], [43, 46], [34, 47]]), '#54413c', [29, 27, 17, 20], {
    width: 2.1,
    depth: 0.7,
    detail: () => {
      const r = random(2)
      for (let i = 0; i < 26; i++) line(c, oval(30 + r() * 15, 28 + r() * 18, 1), 0.6, '#2a1f1f')
    },
  })
  solid(c, svg('M33,35 C27,32 22,35 20,39 L12,46 C11,50 14,52 17,51 L24,47 C29,49 33,47 34,43 Z'), '#54413c', [12, 33, 22, 18], { width: 2, depth: 0.6 })
  fill(c, oval(25.5, 39, 2.3), '#150e10')
  fill(c, oval(24.8, 38.2, 0.8), '#fff')
  // Вусики колінцем, на кінці булава
  for (const [pts, x, y, a] of [[[[16, 46], [21, 31], [23, 22]], 13, 13, -0.75], [[[15, 47], [10, 36], [9, 30]], 1.5, 22, -0.8]] as [P2[], number, number, number][]) {
    limb(c, pts, 1.7, '#6b5047', 1)
    const [kx, ky] = pts[2]
    const p = poly([[kx, ky], [x + 1.5, y + 1]], false)
    line(c, p, 2.2, '#2a1f1f')
    c.setLineDash([0.1, 2.2])
    line(c, p, 2, '#8c7468')
    c.setLineDash([])
    at(c, x, y, a, () => solid(c, oval(0, 0, 1.9, 3.2), '#8c6a58', [-2, -3, 4, 6], { width: 1.2 }))
  }
  for (const p of [[[38, 44], [30, 48], [31, 55], [26, 57]], [[56, 48], [52, 54], [56, 57], [52, 60]], [[74, 48], [84, 48], [80, 56], [86, 59]]] as P2[][]) {
    limb(c, p, 2.8, '#54413c', 1.6)
    limb(c, p.slice(0, 2), 4.2, '#54413c', 1.4)
  }
  fill(c, oval(60, 19.5, 6.5, 2.2, -0.35), 'rgba(255,255,255,.5)')
  c.restore()
  // Личинка-підківка
  c.translate(4, -8)
  const larva = svg('M42,81 C33,77 22,82 23,91 C24,99 36,102 43,96')
  line(c, larva, 10.5, '#6b4e3c')
  line(c, larva, 8.2, '#f4e6c6')
  for (const [x1, y1, x2, y2] of [[34, 75.5, 33, 83.5], [25, 79, 29, 86], [19, 87, 27, 89], [20, 96, 27, 93], [28, 102.5, 31, 95.5]]) line(c, poly([[x1, y1], [x2, y2]], false), 1, '#b99b72')
  solid(c, oval(44.5, 83, 4.6, 4.2, 0.4), '#a5602f', [40, 78, 10, 9], { width: 1.6 })
  line(c, svg('M46.5,87 l1.6,1.6 M44,87.6 l0.6,2'), 1.2, '#4a2a18')
}

export const PEST_SCENES: Omit<Record<PestId, PestScene>, 'mildew' | 'botrytis'> = {
  mealybug: { bg: '#4f7d62', draw: mealy },
  rootMealybug: { bg: '#5a3a2c', draw: rootMealy },
  aphid: { bg: '#8fb3a8', draw: aphids },
  spiderMite: { bg: '#6f9c94', draw: mites },
  scale: { bg: '#86b0a4', draw: scales },
  thrips: { bg: '#5f8a72', draw: thripses },
  fungusGnat: { bg: '#bcd0b4', draw: gnat },
  slug: { bg: '#6d93a0', draw: slug },
  whitefly: { bg: '#5f8a72', draw: whiteflies },
  weevil: { bg: '#b9cfae', draw: weevil },
}
