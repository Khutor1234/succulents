import { alpha, clamp, type Ctx, type P2 } from './ink'
import { ROSE, drop, secateurs, sprayBottle, wateringCan } from './heroGear'
import { dot, paint, rosette, shape, stroke, svg } from './rig'

/**
 * Робочі рухи героїні: що вона тримає, як рухаються руки, що летить навколо.
 * Усе описано «боком праворуч» (рослина попереду, x ≈ 30…45); для вигляду спереду й ззаду hero.ts перекладає ці ж точки.
 * Один повний рух — phase 0…1, без стрибків на стику.
 */
export type Work = 'water' | 'care' | 'cut' | 'feed' | 'spray' | 'repot' | 'look'
export const isWork = (a: string): a is Work => a in JOBS

export interface Job {
  /** Точка хвату робочої руки й нахил знаряддя */
  grip: P2
  rot: number
  /** Друга рука */
  other: P2
  /** Нахил тіла вперед і присідання */
  lean: number
  dip: number
}

const TAU = Math.PI * 2
/** Плавно між ключами [фаза, значення] */
export function keys(p: number, list: readonly P2[]): number {
  for (let i = 1; i < list.length; i++) {
    if (p <= list[i][0]) {
      const [[a, x], [b, y]] = [list[i - 1], list[i]]
      return x + (y - x) * (0.5 - 0.5 * Math.cos((Math.PI * (p - a)) / (b - a)))
    }
  }
  return list[list.length - 1][1]
}
const squeeze = (p: number) => keys(p, [[0, 0], [0.16, 1], [0.34, 1], [0.55, 0], [1, 0]])
/** Леза: широко відкрились → клац посередині */
const blades = (p: number) => keys(p, [[0, 0.7], [0.3, 1.25], [0.46, 0], [0.62, 0], [1, 0.7]])

const JOBS: Record<Work, (p: number) => Job> = {
  water: (p) => {
    const s = keys(p, [[0, 0], [0.3, 1], [0.7, 1], [1, 0]])
    return { grip: [18 + s * 4, -57 - s * 5], rot: 0.02 + s * 0.6, other: [14, -50 - s * 3], lean: 0.02 + s * 0.11, dip: s * 1.6 }
  },
  care: (p) => {
    const s = Math.sin(TAU * p)
    return { grip: [23 + s * 7, -55 - Math.cos(TAU * p) * 3.4], rot: 0.35 - s * 0.6, other: [27, -44 + s * 1.4], lean: 0.08 + s * 0.05, dip: 1 - s }
  },
  cut: (p) => {
    const s = keys(p, [[0, 0], [0.34, 1], [0.48, 0.8], [0.7, 0.1], [1, 0]])
    return { grip: [18 + s * 8, -56 - s * 2], rot: 0.05 + s * 0.2, other: [29, -48 - s * 2], lean: 0.03 + s * 0.11, dip: s * 1.6 }
  },
  feed: (p) => ({
    // зачерпнула з мішечка → піднесла → висипала
    grip: [keys(p, [[0, 14], [0.12, 14], [0.45, 27], [0.75, 28], [1, 14]]), keys(p, [[0, -52], [0.12, -50], [0.42, -65], [0.75, -62], [1, -52]])],
    rot: keys(p, [[0, 0.7], [0.14, 0.5], [0.38, -0.2], [0.56, 0.95], [0.74, 0.8], [1, 0.7]]),
    other: [15, -44],
    lean: keys(p, [[0, 0.02], [0.5, 0.13], [0.75, 0.12], [1, 0.02]]),
    dip: keys(p, [[0, 1.6], [0.45, 0], [1, 1.6]]),
  }),
  spray: (p) => {
    const q = squeeze(p)
    return { grip: [19 + q * 4, -58 - q * 2], rot: 0.08 - q * 0.16, other: [13, -48], lean: 0.02 + q * 0.09, dip: q * 1.2 }
  },
  repot: (p) => ({
    // копнула вперед-униз → підняла й кинула землю
    grip: [keys(p, [[0, 20], [0.3, 28], [0.6, 25], [1, 20]]), keys(p, [[0, -60], [0.32, -48], [0.62, -63], [1, -60]])],
    rot: keys(p, [[0, 0.4], [0.28, 0.82], [0.6, -0.4], [1, 0.4]]),
    other: [28, -48],
    lean: keys(p, [[0, 0.13], [0.32, 0.27], [0.62, 0.1], [1, 0.13]]),
    dip: keys(p, [[0, 3.4], [0.32, 7], [0.62, 3], [1, 3.4]]),
  }),
  look: (p) => {
    const s = Math.sin(TAU * p)
    return { grip: [21 + s * 3.4, -62 - Math.cos(TAU * p) * 2], rot: 0.32 + s * 0.1, other: [9, -45], lean: 0.12 + s * 0.04, dip: 1.4 }
  },
}
export const job = (a: Work, phase: number): Job => JOBS[a](phase - Math.floor(phase))

// ---------- Знаряддя: хват у (0,0), робочий кінець праворуч ----------

const STEEL_INK = '#33443f'
const WOOD_INK = '#5c3520'
function handle(c: Ctx, x0: number, x1: number, color = '#d08a4c') {
  const p = svg(`M${x0},0 L${x1},0`)
  stroke(c, p, 5, WOOD_INK)
  stroke(c, p, 3, color)
  stroke(c, svg(`M${x0},-0.8 L${x1},-0.8`), 0.9, '#f3c48c')
}
function brush(c: Ctx) {
  handle(c, -7, 9)
  shape(c, svg('M8,-3 L13,-4.4 L13,4.4 L8,3Z'), '#c9d2cf', STEEL_INK, 1.3)
  shape(c, svg('M13,-4.6 C18,-6.4 22,-5 25,-1 C22,-0.6 24.4,1.6 22.6,3 C20.4,2.6 20,5.4 13,4.6Z'), '#f2d9a4', '#7a5326', 1.4)
  stroke(c, svg('M14.5,-2.6 L21,-2.8 M14.5,0.2 L21.4,0.2 M14.5,2.6 L19.4,2.8'), 0.8, '#c0935a')
}
function spoon(c: Ctx, full: number) {
  handle(c, -6, 11)
  shape(c, svg('M10,-1.4 C12,-5 19,-5.4 21.6,-1.4 C21,3.6 12.6,4 10,1.4Z'), '#dfe7e4', STEEL_INK, 1.4)
  if (full > 0.05) {
    c.globalAlpha = full
    shape(c, svg('M11.4,-2 C12.6,-7 18.4,-7 20.4,-2Z'), '#e9a53c', '#7a4a1c', 1.1)
    c.globalAlpha = 1
  }
}
/** Мішечок з добривом у другій руці */
export function pouch(c: Ctx) {
  shape(c, svg('M-7,-5 C-9,2 -9.4,8 -7,11 C-3,12.8 3,12.8 7,11 C9.4,8 9,2 7,-5Z'), '#e8d2a2', WOOD_INK, 1.6)
  shape(c, svg('M-7.6,-7 C-4,-5 4,-5 7.6,-7 L7,-3.4 C3,-2 -3,-2 -7,-3.4Z'), '#f6e6c0', WOOD_INK, 1.3)
  paint(c, svg('M-5.6,-5.4 C-2,-8.6 2,-8.6 5.6,-5.4 C2,-4.4 -2,-4.4 -5.6,-5.4Z'), '#e9a53c')
  rosette(c, 0, 4.4, 4.4, '#86b98a', '#d9748a')
}
function trowel(c: Ctx, full: number) {
  handle(c, -8, 6, '#d9663f')
  stroke(c, svg('M6,0 L12,0'), 3.4, STEEL_INK)
  stroke(c, svg('M6,0 L12,0'), 1.7, '#b9c7c3')
  shape(c, svg('M11,-4.6 C17,-6 24,-3.6 28,0 C24,3.6 17,6 11,4.6Z'), '#cfdad6', STEEL_INK, 1.5)
  stroke(c, svg('M13,-1.8 C17,-2.6 21,-1.8 24,-0.4'), 1.3, '#ffffff')
  if (full > 0.05) {
    c.globalAlpha = full
    shape(c, svg('M12,-3 C13,-8.6 18,-9.6 20,-7 C23,-7 25,-4 25,-1.4 C20,1 15,1 12,-3Z'), '#6d4630', '#35201a', 1.3)
    dot(c, 17, -5.4, 1, 0.8, '#a97a54')
    dot(c, 21, -4, 0.9, 0.7, '#a97a54')
    c.globalAlpha = 1
  }
}
/** Лупа; ручка вниз, скельце вгорі */
function loupe(c: Ctx, glint: number) {
  stroke(c, svg('M0,4 L0,-8'), 5, WOOD_INK)
  stroke(c, svg('M0,4 L0,-8'), 3, '#c8643c')
  const ring = svg('M9.4,-18 A9.4,9.4 0 1 1 -9.4,-18 A9.4,9.4 0 1 1 9.4,-18Z')
  paint(c, ring, 'rgba(205,238,242,.5)')
  // відблиск біжить скельцем
  c.save()
  c.clip(ring)
  c.translate(glint * 16, 0)
  paint(c, svg('M-2,-30 L3,-30 L-3,-6 L-8,-6Z M5,-30 L7,-30 L1,-6 L-1,-6Z'), 'rgba(255,255,255,.75)')
  c.restore()
  stroke(c, ring, 4, WOOD_INK)
  stroke(c, ring, 2.2, '#f0bf4e')
  stroke(c, svg('M-6.8,-22 C-5.4,-25 -2.8,-26.8 0,-27'), 1, '#fff3c4')
}

/** Знаряддя в руці (у точці хвату) */
export function tool(c: Ctx, a: Work, phase: number) {
  const { grip, rot } = job(a, phase)
  c.save()
  c.translate(grip[0], grip[1])
  c.rotate(rot)
  if (a === 'water') wateringCan(c)
  else if (a === 'care') brush(c)
  else if (a === 'cut') {
    c.scale(1.15, 1.15)
    secateurs(c, blades(phase))
  } else if (a === 'feed') spoon(c, keys(phase, [[0, 0], [0.1, 0.2], [0.18, 1], [0.5, 1], [0.68, 0], [1, 0]]))
  else if (a === 'spray') sprayBottle(c, squeeze(phase))
  else if (a === 'repot') trowel(c, keys(phase, [[0, 0], [0.26, 0], [0.36, 1], [0.56, 1], [0.68, 0], [1, 0]]))
  else loupe(c, Math.sin(TAU * phase))
  c.restore()
}

// ---------- Що летить ----------

/** Вік частинки, народженої у фазі born, 0…1 (або −1, якщо її немає) */
const age = (phase: number, born: number, life: number) => {
  const a = ((((phase - born) % 1) + 1) % 1) / life
  return a < 1 ? a : -1
}
/** Сталий «випадок» для частинки */
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
  return v - Math.floor(v)
}
/** Точка на знарядді у світі героїні */
function tip(a: Work, phase: number, x: number, y: number): P2 {
  const { grip, rot } = job(a, phase)
  const [s, k] = [Math.sin(rot), Math.cos(rot)]
  return [grip[0] + x * k - y * s, grip[1] + x * s + y * k]
}

function water(c: Ctx, phase: number) {
  for (let i = 0; i < 20; i++) {
    const born = 0.2 + (i / 20) * 0.62
    const t = age(phase, born, 0.5)
    if (t < 0) continue
    const [x, y] = tip('water', born, ROSE[0] + 2, ROSE[1])
    const lane = rnd(i, 0.618) - 0.5
    const [vx, g] = [13 + lane * 12, 25]
    drop(c, x + vx * t, y + lane * 3 + 2 * t + g * t * t, 0.95 + rnd(i, 0.7548) * 0.5, Math.min(1, t * 8) * Math.min(1, (1 - t) * 5), Math.atan2(2 + 2 * g * t, vx) - Math.PI / 2 + Math.PI)
  }
  for (let i = 0; i < 4; i++) {
    const t = age(phase, 0.62 + i * 0.15, 0.4)
    if (t < 0) continue
    c.lineWidth = 1.2
    c.strokeStyle = `rgba(140,210,232,${0.85 * (1 - t)})`
    c.beginPath()
    c.ellipse(55 + ((i * 5) % 7) - 3, -23, 2 + t * 8, 0.8 + t * 2.4, 0, 0, 7)
    c.stroke()
  }
}
function mist(c: Ctx, phase: number) {
  const [x, y] = tip('spray', 0.2, 10, -6.4)
  for (let i = 0; i < 9; i++) {
    const t = age(phase, 0.12 + i * 0.022, 0.78)
    if (t < 0) continue
    const far = 1 - (1 - t) ** 2
    const up = rnd(i, 0.7548) - 0.5
    const r = 2 + far * (6 + rnd(i, 0.618) * 4)
    const fade = Math.min(1, t * 10) * (1 - t)
    dot(c, x + 2 + far * (14 + rnd(i, 0.618) * 15), y + up * 24 * far, r, r, `rgba(214,240,246,${0.5 * fade})`)
  }
  for (let i = 0; i < 24; i++) {
    const t = age(phase, 0.12 + rnd(i, 0.414) * 0.2, 0.7)
    if (t < 0) continue
    const far = 1 - (1 - t) ** 2
    const up = rnd(i, 0.7548) - 0.5
    const r = 0.8 + rnd(i, 0.618) * 0.8
    dot(c, x + 2 + far * (12 + rnd(i, 0.618) * 24), y + up * 30 * far + t * t * 8, r, r * 1.15, alpha(i % 3 ? '#6fb9d4' : '#ffffff', Math.min(1, (1 - t) * 2.4)))
  }
}
function grains(c: Ctx, phase: number) {
  for (let i = 0; i < 18; i++) {
    const born = 0.5 + rnd(i, 0.618) * 0.2
    const t = age(phase, born, 0.42)
    if (t < 0) continue
    const [x, y] = tip('feed', born, 20, 0)
    const r = 1.1 + rnd(i, 0.414) * 0.6
    const [px, py] = [x + (rnd(i, 0.7548) - 0.3) * 12 * t, y + 2 + 34 * t * t]
    c.globalAlpha = Math.min(1, (1 - t) * 4)
    dot(c, px, py, r + 0.5, r + 0.5, '#7a4a1c')
    dot(c, px, py, r, r, i % 3 ? '#f0ab3e' : '#8fc07a')
  }
  c.globalAlpha = 1
}
function crumbs(c: Ctx, phase: number) {
  for (let i = 0; i < 20; i++) {
    const t = age(phase, 0.3 + rnd(i, 0.618) * 0.28, 0.5)
    if (t < 0) continue
    const r = 0.9 + rnd(i, 0.414) * 1.5
    const x = 41 + (rnd(i, 0.7548) - 0.42) * 34 * t
    const y = -47 - (22 + rnd(i, 0.618) * 18) * t + 44 * t * t
    c.globalAlpha = Math.min(1, (1 - t) * 4)
    dot(c, x, y, r + 0.45, r * 0.85 + 0.45, '#35201a', i)
    dot(c, x, y, r, r * 0.85, i % 4 ? '#7a5036' : '#a97a54', i)
  }
  c.globalAlpha = 1
}
function star(c: Ctx, x: number, y: number, r: number, a: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.globalAlpha = a
  const p = svg('M0,-1 C0.14,-0.22 0.22,-0.14 1,0 C0.22,0.14 0.14,0.22 0,1 C-0.14,0.22 -0.22,0.14 -1,0 C-0.22,-0.14 -0.14,-0.22 0,-1Z')
  stroke(c, p, 0.34, 'rgba(120,80,40,.55)')
  paint(c, p, color)
  c.restore()
}
/** Пил з листя й блискітки чистоти */
function dust(c: Ctx, phase: number) {
  for (let i = 0; i < 10; i++) {
    const t = age(phase, 0.02 + i * 0.05, 0.55)
    if (t < 0) continue
    const r = 1 + t * 2.4
    dot(c, 43 + rnd(i, 0.618) * 12 * t + t * 5, -56 + (rnd(i, 0.7548) - 0.7) * 24 * t, r, r, `rgba(190,165,125,${0.6 * (1 - t)})`)
  }
  for (let i = 0; i < 3; i++) {
    const t = age(phase, 0.3 + i * 0.28, 0.5)
    if (t >= 0) star(c, 42 + ((i * 7) % 12), -66 + ((i * 11) % 17), 4.4 * Math.sin(Math.PI * t), 1, '#fff6cf')
  }
}
function snip(c: Ctx, phase: number) {
  const s = age(phase, 0.44, 0.2)
  if (s >= 0) {
    c.save()
    c.translate(46, -56)
    c.globalAlpha = 1 - s
    c.scale(0.7 + s * 0.6, 0.7 + s * 0.6)
    stroke(c, svg('M3,-4 L7,-9 M5,0 L11,0 M3,4 L7,9'), 1.7, '#fff6cf')
    c.restore()
  }
  const t = age(phase, 0.46, 0.5)
  if (t < 0) return
  c.save()
  c.globalAlpha = Math.min(1, (1 - t) * 4)
  c.translate(42 + Math.sin(t * 7) * 5, -57 + t * t * 32 - Math.sin(Math.PI * Math.min(1, t * 2)) * 5)
  c.rotate(t * 5)
  shape(c, svg('M-6,0 C-3,-4.4 3,-4.4 6.4,0 C3,3.6 -3,3.6 -6,0Z'), '#86ba7c', '#2c5540', 1.3)
  stroke(c, svg('M-4.6,0 H4.4'), 0.9, '#c9e6b4')
  c.restore()
}
function glints(c: Ctx, phase: number) {
  for (let i = 0; i < 3; i++) {
    const t = age(phase, i * 0.33, 0.6)
    if (t >= 0) star(c, 43 + ((i * 7) % 11), -74 + ((i * 13) % 22), 4 * Math.sin(Math.PI * t), 1, '#fff2b8')
  }
}
const EFFECTS: Record<Work, (c: Ctx, phase: number) => void> = { water, care: dust, cut: snip, feed: grains, spray: mist, repot: crumbs, look: glints }
export const effect = (c: Ctx, a: Work, phase: number) => EFFECTS[a](c, clamp(phase - Math.floor(phase)))
