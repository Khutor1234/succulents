import type { PestId } from '../engine/types'
import { across, alpha, blob, box, type Ctx, down, fill, glow, inside, line, oval, type P2, random, shade, tint } from './ink'
import { at, svg } from './itemKit'
import { aphid, body, dropShadow, leg, eggSac, fungusGnat, ghost, gnatLarva, mealybug, scaleInsect, spiderMite, thrips, weevil, weevilGrub, whitefly, whiteflyNymph } from './pestMacro'
import type { PestScene } from './pests'

/** Хто де сидить і які сліди лишає — як на макрофото: фон не в фокусі, листок з восковим нальотом, м'які тіні */

export const ALL = box(-10, -10, 120, 120)

/** Плями світла й листя не в фокусі */
export function bokeh(c: Ctx, list: readonly (readonly [number, number, number, string])[], blur = 6) {
  c.save()
  c.globalAlpha = 0.35
  for (const [x, y, r, col] of list) ghost(c, col, blur, () => fill(c, oval(x, y, r), '#000'))
  c.restore()
}

/** Поверхня м'ясистого листка зблизька: градієнт об'єму, восковий наліт, рожевий край, дрібні клітинки */
export function leafPlane(c: Ctx, path: Path2D, color: string, o: { light?: readonly [number, number]; rim?: string; seed?: number; bloom?: number } = {}) {
  const { light = [30, 20], rim = '#c9707e', seed = 5, bloom = 1 } = o
  dropShadow(c, path, 4, 2.4, 0.45)
  fill(c, path, color)
  inside(c, path, () => {
    fill(c, ALL, glow(c, light[0], light[1], 95, alpha(tint(color, 0.55), 0.85), alpha(color, 0), alpha(shade(color, 0.5), 0.55)))
    const q = random(seed)
    // Восковий наліт і крихітні продихи
    for (let i = 0; i < 420 * bloom; i++) fill(c, oval(q() * 100, q() * 100, 0.25 + q() * 0.45), `rgba(240,248,244,${0.08 + q() * 0.22})`)
    for (let i = 0; i < 26; i++) ghost(c, alpha(q() < 0.5 ? tint(color, 0.4) : shade(color, 0.3), 0.35), 4, () => fill(c, oval(q() * 100, q() * 100, 3 + q() * 7), '#000'))
    // Край листка рожевіє
    ghost(c, alpha(rim, 0.75), 5, () => line(c, path, 3, '#000'))
  })
  line(c, path, 0.6, alpha(shade(color, 0.7), 0.5))
}

/** М'ясистий листок ехеверії (основа в x,y, кінчик — у напрямку rot від «вгору») */
export function fleshLeaf(c: Ctx, x: number, y: number, len: number, w: number, rot: number, color: string, tip = '#c9707e', detail?: (len: number, w: number) => void) {
  at(c, x, y, rot, () => {
    const p = svg(`M0,0 C${w},${-len * 0.12} ${w * 1.05},${-len * 0.62} ${w * 0.34},${-len * 0.92} Q0,${-len * 1.02} ${-w * 0.34},${-len * 0.92} C${-w * 1.05},${-len * 0.62} ${-w},${-len * 0.12} 0,0 Z`)
    dropShadow(c, p, 3.4, 2, 0.5)
    fill(c, p, color)
    inside(c, p, () => {
      fill(c, box(-w * 1.5, -len * 1.1, w * 3, len * 1.2), across(c, -w, w, alpha(tint(color, 0.6), 0.75), alpha(color, 0), alpha(shade(color, 0.55), 0.7)))
      fill(c, box(-w * 1.5, -len * 1.1, w * 3, len * 1.2), down(c, -len, 0, alpha(tip, 0.85), alpha(tip, 0), 'rgba(0,0,0,0)', alpha(shade(color, 0.6), 0.45)))
      const q = random(Math.round(len * 7 + w))
      for (let i = 0; i < len * 2; i++) fill(c, oval((q() - 0.5) * w * 2, -q() * len, 0.2 + q() * 0.3), `rgba(240,248,244,${0.06 + q() * 0.14})`)
      line(c, svg(`M0,-3 Q${w * 0.1},${-len * 0.5} 0,${-len * 0.88}`), w * 0.25, alpha(shade(color, 0.3), 0.25))
      detail?.(len, w)
      fill(c, oval(-w * 0.45, -len * 0.5, w * 0.16, len * 0.3), 'rgba(255,255,255,.22)')
    })
    line(c, p, 0.5, alpha(shade(color, 0.7), 0.5))
  })
}

/** Ґрунт у розрізі від y до низу: торф, пісок, пемза, перліт */
export function soilBed(c: Ctx, y: number, seed: number) {
  const p = blob([[-6, y + 1], [14, y - 1.5], [34, y + 1], [55, y - 1], [78, y + 1.5], [106, y - 1], [106, 106], [-6, 106]])
  fill(c, p, down(c, y, 100, '#5a3a2a', '#3b261d', '#2a1a14'))
  inside(c, p, () => {
    const q = random(seed)
    for (let i = 0; i < 70; i++) {
      const [x, yy] = [q() * 100, y + q() * (102 - y)]
      const pt = new Path2D()
      pt.moveTo(x, yy)
      pt.quadraticCurveTo(x + (q() - 0.5) * 6, yy + (q() - 0.5) * 3, x + (q() - 0.5) * 8, yy + (q() - 0.5) * 4)
      line(c, pt, 0.4 + q() * 0.4, alpha(q() < 0.5 ? '#1a100c' : '#7a5238', 0.7))
    }
    for (let i = 0; i < 90; i++) {
      const [x, yy, s] = [q() * 100, y + q() * (102 - y), 0.6 + q() * 2]
      const kind = q()
      const col = kind < 0.12 ? '#f1efe6' : kind < 0.4 ? '#a58a6c' : kind < 0.6 ? '#6f6a66' : '#4a3024'
      const g = blob(Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * 1.05) * s * (0.7 + q() * 0.4), yy + Math.sin(k * 1.05) * s * 0.75 * (0.7 + q() * 0.4)] as P2))
      ghost(c, 'rgba(10,5,2,.6)', 1, () => fill(c, g, '#000'), 0.3, 0.5)
      fill(c, g, glow(c, x - s * 0.4, yy - s * 0.4, s * 1.4, tint(col, 0.4), col, shade(col, 0.5)))
    }
    fill(c, ALL, down(c, y, y + 6, 'rgba(255,230,200,.12)', 'rgba(0,0,0,0)'))
  })
}

/** Корінець: кремова трубка з тінню, блиском і волосками */
export function rootTube(c: Ctx, pts: readonly P2[], w: number, seed = 1) {
  const p = blob(pts, false)
  ghost(c, 'rgba(10,5,2,.7)', 2, () => line(c, p, w, '#000'), 0.7, 1)
  line(c, p, w, '#c8ad80')
  line(c, p, w * 0.7, '#ddc89e')
  c.save()
  c.translate(-w * 0.18, -w * 0.18)
  line(c, p, w * 0.22, 'rgba(255,248,225,.75)')
  c.restore()
  const q = random(seed)
  for (let i = 1; i < pts.length; i++)
    for (let k = 0; k < 4; k++) {
      const t = q()
      const [x, y] = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]
      const a = q() * 6.28
      line(c, svg(`M${x},${y} q${Math.cos(a) * 2},${Math.sin(a) * 2} ${Math.cos(a + 0.4) * 3.6},${Math.sin(a + 0.4) * 3.6}`), 0.18, 'rgba(240,225,195,.6)')
    }
}

/** Липка падь чи крапля: прозора, з відблиском і темним заломленням знизу */
export function dew(c: Ctx, x: number, y: number, r: number, col = '#f2d27a') {
  ghost(c, 'rgba(20,20,10,.35)', 1.4, () => fill(c, oval(x, y, r, r * 0.85), '#000'), 0.5, 0.9)
  fill(c, oval(x, y, r, r * 0.85), glow(c, x + r * 0.2, y + r * 0.3, r, alpha(tint(col, 0.6), 0.55), alpha(col, 0.35), alpha(shade(col, 0.6), 0.7)))
  fill(c, oval(x - r * 0.35, y - r * 0.32, r * 0.28, r * 0.18, -0.6), 'rgba(255,255,255,.95)')
  fill(c, oval(x + r * 0.3, y + r * 0.45, r * 0.4, r * 0.14, -0.3), alpha(tint(col, 0.8), 0.7))
}

/** Пляма неправильної форми */
export const patch = (x: number, y: number, r: number, seed: number, rough = 0.35, flat = 0.85) => {
  const q = random(seed)
  return blob(Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * 6.283
    const d = r * (1 - rough / 2 + q() * rough)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * flat] as P2
  }))
}

/* ——— Сцени ——— */

function mealy(c: Ctx) {
  bokeh(c, [[18, 20, 16, 'rgba(160,200,150,.6)'], [82, 18, 12, 'rgba(230,240,200,.5)'], [88, 60, 14, 'rgba(60,100,70,.7)']], 8)
  // Пазуха розетки: там червець ховає вату з яйцями
  fleshLeaf(c, 50, 112, 92, 30, -0.62, '#8fb4a0')
  fleshLeaf(c, 54, 112, 90, 28, 0.66, '#86ad98')
  fleshLeaf(c, 52, 118, 84, 30, 0.02, '#9ac0aa')
  eggSac(c, 52, 70, 12, 3)
  eggSac(c, 66, 80, 7, 8)
  // Бродяжки — щойно вилуплені, ще без воску
  for (const [x, y, a] of [[40, 86, 0.5], [72, 66, -0.6], [58, 92, 0.2], [34, 64, -0.3]]) at(c, x, y, a, () => body(c, oval(0, 0, 1.2, 1.9), '#eaa56f', [0, 0, 1.2, 1.9], { gloss: 0.7 }))
  mealybug(c, 38, 46, -0.45, 1.75, { seed: 3 })
  mealybug(c, 70, 44, 0.7, 0.72, { seed: 7 })
  mealybug(c, 54, 18, 0.15, 0.5, { seed: 11 })
  dew(c, 78, 74, 3.2)
}

function rootMealy(c: Ctx) {
  soilBed(c, -8, 4)
  rootTube(c, [[58, -6], [55, 20], [47, 44], [50, 72], [42, 106]], 6, 1)
  rootTube(c, [[54, 22], [72, 36], [84, 58], [98, 70]], 3.8, 2)
  rootTube(c, [[47, 42], [30, 50], [20, 68], [4, 78]], 3.8, 3)
  rootTube(c, [[49, 66], [64, 78], [70, 100]], 3, 4)
  // Білий віск на корінцях і по ґрунту
  for (const [x, y, s, k] of [[57, 12, 5, 2], [68, 33, 4.5, 5], [36, 48, 4, 7], [46, 80, 5, 9], [14, 72, 4.4, 4], [86, 60, 4, 6], [74, 88, 3.6, 12]]) eggSac(c, x, y, s, k)
  mealybug(c, 50, 36, 0.2, 1.1, { root: true, seed: 2 })
  mealybug(c, 78, 47, -0.65, 0.78, { root: true, seed: 5 })
  mealybug(c, 26, 58, 0.95, 0.78, { root: true, seed: 8 })
  mealybug(c, 57, 80, -0.75, 0.6, { root: true, seed: 9 })
}

function aphids(c: Ctx) {
  bokeh(c, [[16, 22, 16, 'rgba(240,200,190,.6)'], [86, 84, 16, 'rgba(120,160,120,.7)']], 9)
  // Квітконіс ехеверії: колонія сидить уздовж стебла
  const stem = svg('M22,108 C36,80 50,48 70,-8')
  ghost(c, 'rgba(20,30,15,.5)', 3, () => line(c, stem, 15, '#000'), 1.4, 2)
  line(c, stem, 15, '#c9917c')
  line(c, stem, 15, across(c, 30, 60, 'rgba(255,225,205,.55)', 'rgba(255,220,200,0)', 'rgba(90,40,30,.5)'))
  line(c, svg('M25,104 C38,78 51,48 67,-6'), 2.4, 'rgba(255,240,225,.55)')
  // Шкурка після линьки
  at(c, 70, 66, 0.4, () => {
    const sk = svg('M0,-5 C3,-4 4,2 2.4,5 Q0,6 -2.4,5 C-4,2 -3,-4 0,-5 Z')
    fill(c, sk, 'rgba(250,248,235,.85)')
    line(c, sk, 0.3, 'rgba(160,150,120,.6)')
    for (const s of [-1, 1]) line(c, svg(`M${s * 2},-2 l${s * 3},-2 M${s * 2.4},1 l${s * 3},1.4`), 0.25, 'rgba(230,225,205,.8)')
  })
  // Доросла безкрила, крилата й личинки різного віку
  aphid(c, 47, 52, 2.75, 1.75, '#8fbc4a', { seed: 3 })
  aphid(c, 74, 22, 2.6, 0.9, '#86b04c', { winged: true, seed: 4 })
  aphid(c, 28, 84, 2.9, 0.7, '#a8cc62', { seed: 5 })
  aphid(c, 38, 74, 2.8, 0.45, '#b9da78', { seed: 7 })
  dew(c, 78, 80, 4)
}

function mites(c: Ctx) {
  const lf = svg('M-10,58 C10,30 44,12 112,-6 V112 H-10 Z')
  bokeh(c, [[16, 20, 14, 'rgba(180,210,170,.6)']], 8)
  leafPlane(c, lf, '#8fb27c', { light: [60, 30], seed: 3 })
  // Світлі цятки — висмоктані клітини
  inside(c, lf, () => {
    const q = random(3)
    for (let i = 0; i < 260; i++) {
      const [x, y] = [q() * 100, q() * 100]
      fill(c, oval(x, y, 0.35 + q() * 0.6), `rgba(250,245,190,${0.35 + q() * 0.5})`)
    }
  })
  // Яйця — прозорі кульки
  for (const [x, y] of [[74, 78], [78, 74], [70, 82], [80, 80], [26, 68]]) {
    ghost(c, 'rgba(20,30,10,.4)', 1, () => fill(c, oval(x, y, 1.5), '#000'), 0.4, 0.6)
    fill(c, oval(x, y, 1.5), glow(c, x - 0.5, y - 0.5, 1.8, 'rgba(255,255,245,.95)', 'rgba(245,240,200,.7)', 'rgba(190,180,120,.7)'))
  }
  // Павутинка: багато тонких ниток, що ловлять світло, з пилом
  const q = random(7)
  const anchors: P2[] = [[2, 50], [8, 40], [18, 30], [30, 20], [44, 12], [60, 4], [4, 70], [12, 82]]
  for (let i = 0; i < 46; i++) {
    const [ax, ay] = anchors[Math.floor(q() * anchors.length)]
    const [bx, by] = [30 + q() * 66, 30 + q() * 66]
    const p = svg(`M${ax},${ay} Q${(ax + bx) / 2 + (q() - 0.5) * 8},${(ay + by) / 2 + (q() - 0.5) * 8} ${bx},${by}`)
    line(c, p, 0.5, 'rgba(60,80,60,.12)')
    line(c, p, 0.18 + q() * 0.15, `rgba(255,255,255,${0.45 + q() * 0.45})`)
  }
  for (let i = 0; i < 30; i++) fill(c, oval(20 + q() * 60, 20 + q() * 60, 0.3 + q() * 0.4), 'rgba(250,250,240,.7)')
  spiderMite(c, 50, 52, -0.45, 2.5)
  spiderMite(c, 80, 32, 0.9, 0.55, true)
  spiderMite(c, 24, 84, 2, 0.5)
  spiderMite(c, 66, 84, -2.6, 0.4)
}

function scales(c: Ctx) {
  bokeh(c, [[86, 80, 16, 'rgba(90,130,100,.7)'], [14, 14, 14, 'rgba(210,230,200,.6)']], 9)
  fleshLeaf(c, 52, 70, 62, 20, 1.2, '#86ad98')
  fleshLeaf(c, 46, 46, 58, 18, -1.1, '#8fb4a0')
  // Здерев'яніле стебло
  const stem = svg('M30,110 C36,70 34,40 41,-10 L64,-10 C59,38 63,72 62,110 Z')
  dropShadow(c, stem, 4, 2.4, 0.5)
  fill(c, stem, '#8e9a68')
  inside(c, stem, () => {
    fill(c, ALL, across(c, 30, 66, 'rgba(255,250,210,.4)', 'rgba(255,250,210,0)', 'rgba(40,50,20,.55)'))
    for (const y of [12, 40, 70, 94]) {
      line(c, svg(`M28,${y} q20,7 40,-1`), 1.6, 'rgba(70,70,40,.4)')
      line(c, svg(`M28,${y + 1.2} q20,7 40,-1`), 0.6, 'rgba(230,225,190,.4)')
    }
    const q = random(4)
    for (let i = 0; i < 200; i++) fill(c, oval(30 + q() * 36, q() * 110, 0.3 + q() * 0.5), `rgba(${q() < 0.5 ? '230,230,200' : '60,60,40'},.25)`)
    // Сажистий гриб на липкій паді
    ghost(c, 'rgba(25,22,20,.65)', 3, () => fill(c, patch(52, 94, 7, 3), '#000'))
  })
  scaleInsect(c, 47, 54, -0.2, 1.6, '#a2703a', false, 2)
  scaleInsect(c, 53, 28, 0.4, 1.1, '#b07e44', false, 3)
  scaleInsect(c, 42, 80, 0.3, 1.2, '#94623a', false, 4)
  scaleInsect(c, 58, 72, -0.5, 0.6, '#b07a42', true, 5)
  scaleInsect(c, 80, 44, 0.5, 0.85, '#94602e', false, 6)
  scaleInsect(c, 18, 26, -0.5, 0.75, '#a06a36', false, 7)
  scaleInsect(c, 49, 8, 0, 0.55, '#b98248', true, 8)
  scaleInsect(c, 36, 64, 0.8, 0.45, '#c49058', true, 9)
  dew(c, 74, 62, 3.6)
  dew(c, 82, 70, 2.2)
}

function thripses(c: Ctx) {
  const lf = svg('M-10,22 C20,0 60,-10 112,8 V112 H-10 Z')
  bokeh(c, [[20, 8, 12, 'rgba(230,240,210,.6)']], 6)
  leafPlane(c, lf, '#86b183', { light: [40, 30], seed: 9 })
  // Сріблясті рубці на місці висмоктаних клітин і чорні цятки посліду
  const q = random(11)
  inside(c, lf, () => {
    for (const [x, y, r, k] of [[22, 44, 11, 1], [80, 30, 10, 2], [78, 74, 12, 3], [24, 78, 11, 4], [52, 92, 9, 5], [44, 16, 7, 6]]) {
      const p = patch(x, y, r, k, 0.6, 0.6)
      ghost(c, 'rgba(215,225,215,.8)', 0.8, () => fill(c, p, '#000'))
      inside(c, p, () => {
        fill(c, ALL, glow(c, x - r * 0.3, y - r * 0.3, r * 1.2, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)', 'rgba(140,150,140,.25)'))
        for (let i = 0; i < 26; i++) fill(c, oval(x + (q() - 0.5) * r * 2, y + (q() - 0.5) * r * 1.2, 0.8 + q() * 2.2, 0.25 + q() * 0.35, -0.2 + (q() - 0.5) * 0.4), `rgba(${q() < 0.5 ? '255,255,255' : '150,165,150'},.55)`)
      })
      for (let i = 0; i < 10; i++) {
        const [dx, dy] = [x + (q() - 0.5) * r * 1.8, y + (q() - 0.5) * r * 1.1]
        fill(c, oval(dx, dy, 0.45 + q() * 0.4), glow(c, dx - 0.2, dy - 0.2, 0.8, '#4a3a30', '#120c0a'))
      }
    }
  })
  thrips(c, 46, 54, 0.45, 1.95)
  thrips(c, 82, 58, -0.4, 0.9, { rest: true })
  thrips(c, 26, 20, -2.4, 0.6, { larva: true })
}

function gnat(c: Ctx) {
  bokeh(c, [[20, 20, 18, 'rgba(200,215,190,.8)'], [76, 14, 14, 'rgba(240,235,215,.8)'], [90, 44, 10, 'rgba(150,170,140,.7)']], 9)
  soilBed(c, 62, 9)
  rootTube(c, [[80, 60], [76, 74], [82, 90], [78, 106]], 3.4, 5)
  rootTube(c, [[77, 72], [88, 82], [98, 84]], 2.2, 6)
  // Блискучий слід слизу на поверхні
  line(c, svg('M10,63.4 Q26,61 40,63.6 T66,62.8'), 1.6, 'rgba(230,240,240,.45)')
  line(c, svg('M10,63.4 Q26,61 40,63.6 T66,62.8'), 0.4, 'rgba(255,255,255,.85)')
  gnatLarva(c, [[18, 82], [24, 78], [31, 79], [37, 83], [44, 81], [50, 77]], 2.6)
  gnatLarva(c, [[62, 92], [56, 95], [49, 94], [43, 96], [37, 95]], 2.3)
  gnatLarva(c, [[66, 76], [62, 72], [58, 73]], 1.6)
  fungusGnat(c, 50, 33.6, 0, 1.45)
}

function slug(c: Ctx) {
  const lf = svg('M-10,52 C20,44 70,42 112,52 V112 H-10 Z')
  bokeh(c, [[20, 20, 18, 'rgba(160,190,170,.7)'], [80, 18, 14, 'rgba(220,230,210,.6)']], 9)
  leafPlane(c, lf, '#82b07e', { light: [50, 60], seed: 4 })
  // Вигризені дірки з рваним краєм
  for (const [x, y, r, k] of [[64, 84, 9, 2], [26, 84, 6.5, 5], [88, 70, 5, 7]]) {
    const p = patch(x, y, r, k, 0.55)
    fill(c, p, 'rgba(30,50,40,.92)')
    line(c, p, 1.6, 'rgba(225,215,170,.9)')
    line(c, p, 0.5, 'rgba(100,90,50,.8)')
  }
  // Слизовий слід: сріблястий, з райдужним полиском
  const trail = svg('M14,62 C4,64 -2,70 -8,74 M14,62 C10,61 4,60 -6,60')
  line(c, trail, 6, 'rgba(225,235,240,.35)')
  line(c, trail, 2.4, 'rgba(240,245,255,.55)')
  line(c, trail, 0.6, 'rgba(255,255,255,.95)')
  c.save()
  c.translate(44, 54)
  c.scale(1.15, 1.15)
  c.translate(-56, -52)
  // Слизень дивиться праворуч — видно правий бік з дихальним отвором на мантії
  const shape = svg('M88,58 C90,52 86,46 78,45 C72,44 68,41 60,40 C50,38 40,40 33,44 C25,48 17,53 9,58.4 C13,61 24,63 36,63 L78,63 C84,63 87,61 88,58 Z')
  dropShadow(c, shape, 3, 2, 0.55)
  const col = '#6e5644'
  // Нижні щупальця й верхні з очима на кінчиках
  for (const [pts, w, eye] of [[[[80, 47], [84, 38], [88, 30], [89.6, 27]], 2.8, true], [[[82, 47], [88, 40], [93, 34], [94.6, 32]], 2.4, true], [[[86, 55], [91, 56], [93.6, 58]], 1.8, false]] as [P2[], number, boolean][]) {
    leg(c, pts, w, shade(col, 0.15), { joints: false, taper: 0.55, tip: shade(col, 0.3) })
    if (eye) {
      const [ex, ey] = pts[pts.length - 1]
      body(c, oval(ex, ey, 1.5), '#6b584a', [ex, ey, 1.5, 1.5], { gloss: 0.9 })
      fill(c, oval(ex + 0.3, ey - 0.4, 0.6), '#0e0a08')
    }
  }
  body(c, shape, col, [50, 52, 40, 12], {
    gloss: 0,
    dark: 0.9,
    rim: 0.6,
    detail: () => {
      const q = random(8)
      // Сітка борозенок і горбики
      for (let i = 0; i < 90; i++) {
        const [x, y] = [12 + q() * 74, 40 + q() * 22]
        line(c, svg(`M${x},${y} q${(q() - 0.5) * 4},${1 + q() * 2} ${(q() - 0.5) * 3},${3 + q() * 2}`), 0.4, 'rgba(50,38,30,.45)')
        fill(c, oval(x + 1.2, y + 1.6, 0.9 + q() * 0.6, 0.6, q()), 'rgba(200,180,160,.25)')
      }
      for (let i = 0; i < 60; i++) fill(c, oval(14 + q() * 70, 41 + q() * 18, 0.6 + q() * 1.8, 0.5 + q() * 1.2, q() * 3), 'rgba(30,20,15,.65)')
      // Кіль на хвості
      line(c, svg('M33,45.4 C25,49 18,53 10,58'), 1.2, 'rgba(200,180,155,.6)')
      // Підошва
      fill(c, svg('M6,60.6 H94 V66 H6 Z'), 'rgba(210,195,170,.85)')
      for (let x = 10; x < 88; x += 2.6) line(c, svg(`M${x},60.6 l-0.6,3`), 0.4, 'rgba(120,100,80,.5)')
    },
  })
  // Мантія з «відбитком пальця» і дихальний отвір
  const mantle = svg('M71,46 C67,39 55,37 45,39 C38,41 35,46 37,51 C41,55 55,56 63,55 C69,54 72,50 71,46 Z')
  ghost(c, 'rgba(30,20,15,.45)', 1.6, () => line(c, mantle, 1, '#000'), 0.4, 0.8)
  fill(c, mantle, alpha(shade(col, 0.1), 0.9))
  inside(c, mantle, () => {
    for (let i = 1; i < 6; i++) line(c, oval(56 - i * 0.6, 46 + i * 0.4, 3 + i * 3.4, 1.6 + i * 1.6, 0.05), 0.35, 'rgba(50,38,30,.2)')
    fill(c, ALL, glow(c, 50, 41, 18, 'rgba(255,240,220,.35)', 'rgba(255,240,220,0)', 'rgba(30,20,15,.35)'))
  })
  // Дихальний отвір — щілинка на нижньому краї мантії
  line(c, svg('M41,52.2 q1.6,1.4 3.4,1'), 1.3, 'rgba(225,205,180,.7)')
  line(c, svg('M41,52 q1.6,1.4 3.4,1'), 0.7, '#2a1c16')
  // Мокрий блиск
  for (const [x, y, rx, ry, a] of [[52, 40.6, 7, 1, -0.1], [77, 46.4, 3.6, 0.8, 0.25], [24, 49.4, 5, 0.7, -0.5], [63, 51, 3, 0.5, 0.1], [36, 45, 2.4, 0.5, -0.35], [44, 41.6, 2, 0.5, -0.2], [68, 43, 2.6, 0.6, 0.3], [30, 47, 1.6, 0.4, -0.5], [57, 58, 4, 0.5, 0], [18, 53, 2, 0.4, -0.6]] as const) {
    fill(c, oval(x, y, rx * 1.7, ry * 3, a), 'rgba(255,255,255,.16)')
    fill(c, oval(x, y, rx, ry, a), 'rgba(255,255,255,.95)')
  }
  c.restore()
}

function whiteflies(c: Ctx) {
  const lf = svg('M-10,30 C20,14 60,2 112,-2 V112 H-10 Z')
  bokeh(c, [[16, 12, 12, 'rgba(230,240,220,.6)']], 6)
  // Зворот листка: світліший, жилки випуклі
  leafPlane(c, lf, '#a2c49a', { light: [40, 40], seed: 12, bloom: 0.6 })
  inside(c, lf, () => {
    for (const d of ['M0,96 Q40,60 104,32', 'M34,68 Q36,44 30,24', 'M58,52 Q72,66 100,70', 'M28,72 Q40,88 62,100']) {
      ghost(c, 'rgba(40,70,40,.4)', 1.4, () => line(c, svg(d), 2.4, '#000'), 0.6, 0.8)
      line(c, svg(d), 2.4, '#b6d3ab')
      line(c, svg(d), 0.7, 'rgba(240,250,230,.7)')
    }
  })
  // Яйця дугою, личинки й «лялечки»
  const q = random(5)
  for (let i = 0; i < 12; i++) {
    const a = -0.4 + i * 0.16
    const [x, y] = [70 + Math.cos(a) * 14, 82 + Math.sin(a) * 9]
    at(c, x, y, a, () => {
      fill(c, oval(0, 0, 0.55, 1.2), i < 5 ? '#6e6a5e' : '#f3eec6')
      fill(c, oval(-0.2, -0.4, 0.2, 0.4), 'rgba(255,255,255,.8)')
    })
  }
  for (const [x, y, a, s, p] of [[22, 72, 0.8, 1, true], [60, 92, 1.2, 0.8, false], [86, 58, -0.3, 0.9, true], [40, 86, 0.2, 0.7, false]] as const) whiteflyNymph(c, x, y, a, s, p)
  for (let i = 0; i < 40; i++) fill(c, oval(10 + q() * 80, 30 + q() * 60, 0.25 + q() * 0.3), 'rgba(255,255,255,.8)')
  whitefly(c, 48, 50, -0.45, 2.8, 1)
  whitefly(c, 80, 32, 0.9, 0.95, 2)
  whitefly(c, 26, 46, -1.3, 0.9, 3)
  // Одна летить — не в фокусі
  ghost(c, 'rgba(255,255,255,.9)', 2.4, () => {
    fill(c, oval(70, 12, 6, 3, -0.3), '#000')
    fill(c, oval(78, 14, 6, 3, 0.4), '#000')
  })
}

function weevils(c: Ctx) {
  bokeh(c, [[16, 18, 14, 'rgba(200,215,190,.7)'], [86, 10, 12, 'rgba(240,235,215,.6)']], 8)
  soilBed(c, 64, 12)
  rootTube(c, [[70, 62], [64, 76], [72, 98]], 3.6, 7)
  rootTube(c, [[66, 74], [84, 84], [100, 82]], 2.4, 8)
  // Обгризений корінь
  line(c, svg('M30,66 Q26,72 20,74'), 2.4, '#c8ad80')
  fill(c, oval(19.6, 74.2, 1.3), '#8a6a44')
  // Листок з півкруглими вигризами по краю — так їсть дорослий довгоносик
  const lf = svg('M-10,0 H112 V40 C96,44 92,40 88,46 A5,5 0 0 1 79,48 C70,50 60,52 52,53 A6,6 0 0 1 41,54 C32,55 26,58 20,60 A5,5 0 0 1 11,62 C4,62 -4,62 -10,62 Z')
  leafPlane(c, lf, '#86ad8a', { light: [40, 10], seed: 2 })
  inside(c, lf, () => {
    for (const [x, y, r] of [[83.5, 47, 5], [46.5, 53.5, 6], [15.5, 61, 5]]) line(c, oval(x, y + 0.5, r + 0.2), 1.2, 'rgba(210,200,150,.75)')
  })
  weevil(c, 50, 34, 0.3, 1.55)
  weevilGrub(c, 36, 82, 0.3, 1.5)
}

/** Борошниста роса: білі пудрові колонії з тонкими нитками по краю, під ними листок буріє */
function mildew(c: Ctx) {
  bokeh(c, [[84, 86, 14, 'rgba(90,120,100,.7)'], [14, 12, 12, 'rgba(220,235,220,.6)']], 8)
  fleshLeaf(c, 26, 112, 104, 34, -0.34, '#8db29c')
  fleshLeaf(c, 76, 116, 100, 32, 0.4, '#86ac98')
  const q = random(14)
  const colony = (x: number, y: number, r: number, seed: number) => {
    ghost(c, 'rgba(150,120,70,.45)', r * 0.35, () => fill(c, patch(x, y, r * 0.9, seed), '#000'))
    ghost(c, 'rgba(250,250,246,.95)', r * 0.18, () => fill(c, patch(x, y, r * 0.8, seed + 1, 0.5), '#000'))
    ghost(c, 'rgba(255,255,255,.8)', r * 0.1, () => fill(c, patch(x - r * 0.1, y - r * 0.1, r * 0.5, seed + 2, 0.6), '#000'))
    // Нитки грибниці розходяться від центру
    for (let i = 0; i < r * 6; i++) {
      const a = q() * 6.283
      const [d0, d1] = [r * (0.55 + q() * 0.25), r * (0.85 + q() * 0.3)]
      const p = new Path2D()
      p.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0 * 0.85)
      p.quadraticCurveTo(x + Math.cos(a + 0.3) * (d0 + d1) / 2, y + Math.sin(a + 0.3) * (d0 + d1) / 2 * 0.85, x + Math.cos(a + (q() - 0.5) * 0.4) * d1, y + Math.sin(a) * d1 * 0.85)
      line(c, p, 0.18, 'rgba(255,255,255,.55)')
    }
    // Пудра спор
    for (let i = 0; i < r * 9; i++) {
      const a = q() * 6.283
      const d = r * 0.8 * Math.sqrt(q())
      fill(c, oval(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, 0.3 + q() * 0.5), `rgba(255,255,255,${0.6 + q() * 0.4})`)
    }
    for (let i = 0; i < r * 2; i++) fill(c, oval(x + (q() - 0.5) * r, y + (q() - 0.5) * r * 0.8, 0.4), 'rgba(150,150,140,.35)')
  }
  // Старі бурі рубці
  for (const [x, y, r, k] of [[60, 80, 5, 4], [22, 56, 4, 9]]) {
    fill(c, patch(x, y, r, k, 0.5), 'rgba(140,95,55,.75)')
    fill(c, patch(x, y, r * 0.55, k + 1, 0.5), 'rgba(90,55,30,.7)')
  }
  for (const [x, y, r, s] of [[34, 48, 12, 1], [62, 58, 9, 2], [30, 80, 9.5, 3], [18, 26, 6.5, 6], [70, 86, 7, 12], [74, 32, 8, 7], [50, 22, 5, 8]]) colony(x, y, r, s)
}

/** Сіра гниль: на відмерлій бурій тканині — сірий пух з ніжок-спороносців і хмарка спор */
function botrytis(c: Ctx) {
  bokeh(c, [[84, 18, 14, 'rgba(170,190,160,.7)'], [14, 84, 12, 'rgba(90,120,90,.7)']], 9)
  fleshLeaf(c, 88, 112, 70, 22, 0.5, '#86ac98')
  fleshLeaf(c, 10, 116, 74, 24, -0.45, '#8db29c')
  // Відмерлий зморщений листок, напівпрозорий від гнилі
  const dead = svg('M2,64 C14,46 40,40 60,46 C80,50 92,60 100,74 C86,88 62,94 42,90 C24,88 10,78 2,64 Z')
  dropShadow(c, dead, 3.4, 2, 0.5)
  fill(c, dead, '#6e4a32')
  inside(c, dead, () => {
    fill(c, ALL, glow(c, 40, 52, 60, 'rgba(210,160,110,.5)', 'rgba(140,90,55,0)', 'rgba(50,28,16,.6)'))
    for (const d of ['M4,64 Q46,60 98,74', 'M20,56 Q44,72 70,88', 'M28,86 Q50,70 82,58', 'M40,48 Q36,66 52,90']) {
      line(c, svg(d), 1.8, 'rgba(60,35,20,.55)')
      line(c, svg(d), 0.5, 'rgba(220,180,140,.35)')
    }
    ghost(c, 'rgba(60,40,28,.6)', 4, () => fill(c, patch(70, 76, 10, 3), '#000'))
  })
  line(c, dead, 0.5, 'rgba(50,30,18,.6)')
  // Сірий пух: густа щітка спороносців, що росте з гнилої тканини
  const q = random(17)
  const top = (x: number) => 66 - Math.sin(((x - 12) / 78) * Math.PI) * 22
  ghost(c, 'rgba(120,116,114,.95)', 3, () => fill(c, svg('M14,70 C18,50 36,42 52,43 C68,44 84,54 88,72 C70,80 34,82 14,70 Z'), '#000'))
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 260; i++) {
      const x = 14 + q() * 74
      const base = top(x) + 6 + q() * 10 + layer * 2
      const h = 5 + q() * 9 - layer * 1.5
      const ang = (q() - 0.5) * 0.6 + (x - 50) * 0.012
      const [tx, ty] = [x + Math.sin(ang) * h, base - Math.cos(ang) * h]
      line(c, svg(`M${x},${base} Q${x + (q() - 0.5) * 2},${base - h * 0.5} ${tx},${ty}`), 0.25, layer === 2 ? 'rgba(70,66,64,.85)' : 'rgba(110,106,104,.75)')
      if (q() < 0.55) {
        const light = layer === 2 ? 0.95 : 0.7
        for (let k = 0; k < 4; k++) fill(c, oval(tx + (q() - 0.5) * 2, ty + (q() - 0.5) * 1.6, 0.4 + q() * 0.35), q() < 0.5 ? `rgba(150,146,143,${light})` : `rgba(222,219,215,${light})`)
      }
    }
  // Кілька спороносців ближче — видно розгалужене «гроно» спор
  for (const [x, y, h] of [[36, 56, 18], [54, 50, 20], [70, 56, 16]]) {
    line(c, svg(`M${x},${y} q1.4,${-h * 0.5} 0,${-h}`), 0.5, 'rgba(60,56,54,.95)')
    for (const [dx, dy] of [[-3, -h + 1], [3, -h + 1.4]]) line(c, svg(`M${x},${y - h + 3} L${x + dx},${y + dy}`), 0.35, 'rgba(60,56,54,.9)')
    for (const [bx, by] of [[0, -h - 1.6], [-1.6, -h - 0.6], [1.8, -h - 0.4], [-3, -h + 0.6], [-3.6, -h + 2.2], [3.2, -h + 1], [3.6, -h + 2.8], [-0.4, -h + 0.8]]) body(c, oval(x + bx, y + by, 1.05), '#bdb8b4', [x + bx, y + by, 1.05, 1.05], { gloss: 0.7, edge: 0.35 })
  }
  // Хмарка спор у повітрі
  for (let i = 0; i < 30; i++) ghost(c, 'rgba(200,196,192,.7)', 1, () => fill(c, oval(16 + q() * 70, 8 + q() * 26, 0.5 + q() * 0.6), '#000'))
}

export const PEST_SCENES: Record<PestId, PestScene> = {
  mealybug: { bg: '#4f7462', draw: mealy },
  rootMealybug: { bg: '#3b261d', draw: rootMealy },
  aphid: { bg: '#a9b8a6', draw: aphids },
  spiderMite: { bg: '#6f8f80', draw: mites },
  scale: { bg: '#7f9e90', draw: scales },
  thrips: { bg: '#6b8c78', draw: thripses },
  fungusGnat: { bg: '#a7b6a0', draw: gnat },
  slug: { bg: '#6d8a86', draw: slug },
  whitefly: { bg: '#6b8c78', draw: whiteflies },
  weevil: { bg: '#a7b6a0', draw: weevils },
  mildew: { bg: '#6f8f84', draw: mildew },
  botrytis: { bg: '#8a9c86', draw: botrytis },
}
