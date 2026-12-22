import { castShadow, clamp, type Ctx, type P2 } from './ink'
import { effect, isWork, job, keys, pouch, tool, type Work } from './heroActs'
import { APRON, SHIRT, arm, bow, glove, hatBack, hatSide, legFront, legSide } from './heroGear'
import { headDown, headSide, headUp, type HeadLook } from './heroHead'
import { blink, dot, edge, glance, joint, once, paint, setLight, shape, stroke, svg, tone } from './rig'
import type { Dir } from './scene'

/**
 * Героїня — молода садівниця. (0,0) — точка на підлозі між ступнями, малюється вгору (≈120 од., з гулькою ≈135).
 * Усе рахується плавними функціями від phase (крок, дія) і time (дихання, кліпання), тож у циклі немає стрибків.
 */
export type Action = 'idle' | 'walk' | Work | 'carry' | 'carryWalk' | 'cheer'
export interface Pose {
  /** up — спиною до нас, down — обличчям, left/right — боком */
  dir: Dir
  action: Action
  /** Секунди від початку гри: кліпання, дихання, волосся */
  time: number
  /** Фаза кроку чи дії 0…1, по колу */
  phase: number
  /** Що несе в обох руках: (0,0) — низ речі посередині, між долонями */
  holding?: (c: Ctx, time?: number) => void
}

/** Скільки одиниць проходить за повний цикл кроків, щоб ступні не ковзали */
export const STRIDE = { side: 70, front: 44 } as const
/** Де низ речі, яку несе (від точки на підлозі між ступнями; left — віддзеркалено) */
export const HOLD: Record<Dir, P2> = { down: [0, -38], up: [0, -50], right: [21, -41], left: [-21, -41] }

const TAU = Math.PI * 2
const APRON_INK = '#16302a'
const [APRON_DARK, APRON_LIGHT] = tone(APRON)
const SHIRT_INK = edge(SHIRT)

const PITCH: readonly P2[] = [[0, -0.32], [0.1, 0], [0.3, 0], [0.5, 0.72], [0.6, 0.8], [0.86, -0.3], [1, -0.32]]
/** Стопа в циклі: along — уперед/назад (−1…1), lift 0…1, pitch — нахил. Пів циклу стоїть на місці, пів — летить уперед. */
function step(phase: number) {
  const p = phase - Math.floor(phase)
  const pitch = keys(p, PITCH)
  if (p < 0.5) return { along: 1 - 4 * p, lift: 0, pitch }
  const u = (p - 0.5) * 2
  const [u2, u3] = [u * u, u * u * u]
  // швидкість на кінцях збігається з рухом підлоги — без ривків
  const along = -(2 * u3 - 3 * u2 + 1) - 2 * (u3 - 2 * u2 + u) + (3 * u2 - 2 * u3) - 2 * (u3 - u2)
  return { along, lift: Math.sin(Math.PI * u) ** 2, pitch }
}

interface Body {
  bob: number
  /** Зсув таза вбік */
  sway: number
  lean: number
  headX: number
  headY: number
  headRot: number
  hop: number
  /** Запізнення подолу й волосся */
  drag: number
  look: HeadLook
}

function body(pose: Pose): Body {
  const { action, time, phase } = pose
  const w = TAU * phase
  const breath = Math.sin(time * 1.9)
  const b: Body = {
    bob: breath * 0.35, sway: 0, lean: 0, headX: 0, headY: breath * 0.3, headRot: Math.sin(time * 0.7) * 0.012, hop: 0, drag: Math.sin(time * 1.3) * 0.25,
    look: { open: blink(time), lookX: 0, lookY: 0, mood: 'calm', sway: Math.sin(time * 1.3) * 0.035, bounce: -breath * 0.15 },
  }
  if (action === 'walk' || action === 'carryWalk') {
    const k = action === 'walk' ? 1 : 0.75
    b.bob = 0.3 + Math.cos(2 * w) * 1.2 * k
    b.sway = Math.sin(w) * 1.1
    b.lean = action === 'walk' ? 0.045 : -0.03
    b.headY = Math.cos(2 * w - 0.7) * 0.5
    b.headRot = Math.sin(w - 0.4) * 0.022
    b.drag = Math.sin(w - 0.9)
    b.look.sway = Math.sin(w - 1.1) * 0.12 * k
    b.look.bounce = Math.cos(2 * w - 1.2) * 1.1
  } else if (action === 'idle') {
    const g = glance(time)
    b.look.lookX = g
    b.sway = Math.sin(time * 0.55) * 0.9
    b.headRot += g * 0.035
    b.headX = g * 0.9
  } else if (action === 'cheer') {
    const p = phase - Math.floor(phase)
    const air = clamp((p - 0.18) / 0.58)
    b.hop = Math.sin(Math.PI * air) * 15
    b.bob = keys(p, [[0, 0.4], [0.13, 4], [0.26, -1], [0.72, -0.6], [0.84, 3.2], [1, 0.4]])
    b.look.mood = 'joy'
    b.headRot = Math.sin(w) * 0.05
    b.drag = Math.sin(w * 2 - 1) * 0.8
    b.look.sway = Math.sin(w * 2) * 0.14
    b.look.bounce = keys(p, [[0, 0], [0.2, 2], [0.45, -3], [0.8, 2.4], [1, 0]])
  } else if (isWork(action)) {
    const j = job(action, phase)
    b.look.mood = action === 'look' ? 'calm' : 'focus'
    b.look.lookY = 1
    b.lean = j.lean
    b.bob += j.dip
    b.headRot += 0.03 + j.lean * 0.5
    b.headY += 0.8
    b.drag += Math.sin(w - 0.8) * 0.6
    b.look.sway = Math.sin(w - 1) * 0.08
    b.look.bounce = Math.cos(w - 1) * 0.6
  }
  return b
}

// ---------- Тулуб ----------

const shirtPaint = once((c: Ctx) => {
  const g = c.createLinearGradient(-12, -74, 12, -46)
  g.addColorStop(0, '#f7cd74')
  g.addColorStop(0.45, SHIRT)
  g.addColorStop(1, '#c07d2e')
  return g
})
const apronPaint = once((c: Ctx) => {
  const g = c.createLinearGradient(-13, -64, 15, -22)
  g.addColorStop(0, '#46805f')
  g.addColorStop(0.45, APRON)
  g.addColorStop(1, '#1f4636')
  return g
})
const button = (c: Ctx, x: number, y: number) => {
  dot(c, x, y, 1.75, 1.75, '#7a4a20')
  dot(c, x - 0.15, y - 0.2, 1.25, 1.25, '#f0c466')
}
/** Секатор і бирка, що стирчать із кишень */
function pocketTools(c: Ctx) {
  stroke(c, svg('M-8.6,-37 C-9.4,-40 -10.4,-41.6 -10,-44 M-6.6,-37 C-6,-40 -4.8,-41.4 -5.4,-43.6'), 3.6, '#5a1f1a')
  stroke(c, svg('M-8.6,-37 C-9.4,-40 -10.4,-41.6 -10,-44 M-6.6,-37 C-6,-40 -4.8,-41.4 -5.4,-43.6'), 2.1, '#dd5a3f')
}
function plantTag(c: Ctx) {
  shape(c, svg('M4.4,-35 L4,-42.6 L6.6,-44.6 L9.2,-42.8 L9.2,-35Z'), '#fff3d6', '#6b4a2f', 1.1)
  paint(c, svg('M6.6,-38 C5,-39.4 5.4,-41.4 6.8,-42.4 C8.2,-41.2 8.2,-39.2 6.6,-38Z'), '#6aa56f')
}

/** Поділ фартуха спереду: хвилястий, з відставанням */
function skirtDown(c: Ctx, drag: number, push: readonly [number, number]) {
  const d = drag * 1.5
  const p = new Path2D()
  const [l, r] = [-23.4 + push[0] * 1.1, -23.4 + push[1] * 1.1]
  p.moveTo(-10.4, -50)
  p.bezierCurveTo(-12.4, -42, -13.4 + d * 0.5, -32, -14.4 + d, l - 1.6)
  p.quadraticCurveTo(-14 + d, l, -12.4 + d, l + 0.4)
  p.bezierCurveTo(-7 + d, l + 2.6, -4 + d, l - 0.4, d, (l + r) / 2 + 1)
  p.bezierCurveTo(4 + d, r + 2.6, 8 + d, r - 0.2, 12.4 + d, r + 0.4)
  p.quadraticCurveTo(14 + d, r, 14.4 + d, r - 1.6)
  p.bezierCurveTo(13.4 + d * 0.5, -32, 12.4, -42, 10.4, -50)
  p.closePath()
  shape(c, p, apronPaint(c), APRON_INK)
  c.save()
  c.transform(1, 0, -d * 0.035, 1, -d * 1.6, 0)
  // складки
  paint(c, svg('M-1.6,-47 C-2.6,-38 -3,-30 -2,-22.4 C-0.4,-22 0.6,-22.4 1.4,-23 C0.2,-30 -0.8,-38 -1.6,-47Z'), APRON_DARK)
  stroke(c, svg('M2.2,-46 C3,-38 3.8,-30 4,-24 M-12.4,-27 C-12.6,-25.6 -12.8,-24.6 -13,-23.6'), 1, APRON_DARK)
  stroke(c, svg('M-11.4,-44 C-12,-38 -12.4,-33 -12.8,-28'), 1.3, APRON_LIGHT)
  pocketTools(c)
  plantTag(c)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    shape(c, svg('M3.6,-39.6 L10.8,-39 C11.4,-35 11.6,-32 11.6,-30 C9,-28.2 5.6,-28.4 3.8,-29.6 C3.4,-33 3.4,-36 3.6,-39.6Z'), '#39705a', APRON_INK, 1.3)
    stroke(c, svg('M3.7,-37.6 L10.9,-37'), 0.8, APRON_LIGHT)
    c.restore()
  }
  c.setLineDash([1.3, 1.3])
  stroke(c, svg('M-10.2,-35.8 C-10.6,-33 -10.6,-31.6 -10.4,-30.4 C-8.4,-29.4 -6.2,-29.6 -4.8,-30.4 M10.2,-35.8 C10.6,-33 10.6,-31.6 10.4,-30.4 C8.4,-29.4 6.2,-29.6 4.8,-30.4'), 0.6, '#a9cfae')
  c.setLineDash([])
  c.restore()
}

function torsoDown(c: Ctx, b: Body, push: readonly [number, number]) {
  shape(c, svg('M-5.6,-74 C-10.6,-73 -13.6,-70 -13.4,-65 C-12.8,-58 -11.4,-52 -11.2,-45 L11.2,-45 C11.4,-52 12.8,-58 13.4,-65 C13.6,-70 10.6,-73 5.6,-74Z'), shirtPaint(c), SHIRT_INK)
  // шия в тіні голови
  paint(c, svg('M-4.6,-80 L4.6,-80 L5,-73 C3,-68.6 1.4,-67 0,-66.4 C-1.4,-67 -3,-68.6 -5,-73Z'), '#d98f69')
  skirtDown(c, b.drag, push)
  // лямки, нагрудник
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    shape(c, svg('M4.8,-62 L5.4,-74.4 C6.6,-74.6 7.6,-74.2 8.6,-73.6 L8.6,-61Z'), '#3a7157', APRON_INK, 1.3)
    c.restore()
  }
  shape(c, svg('M-8,-64.6 C-3,-63.6 3,-63.6 8,-64.6 C9,-64.6 9.4,-64 9.4,-63 C9.4,-58 9.8,-54 10.6,-49 L-10.6,-49 C-9.8,-54 -9.4,-58 -9.4,-63 C-9.4,-64 -9,-64.6 -8,-64.6Z'), apronPaint(c), APRON_INK, 1.6)
  c.setLineDash([1.3, 1.3])
  stroke(c, svg('M-7.6,-62.6 C-3,-61.8 3,-61.8 7.6,-62.6'), 0.65, '#a9cfae')
  c.setLineDash([])
  // вишитий листочок на нагруднику
  rosetteStitch(c)
  stroke(c, svg('M8.4,-60 C8.4,-56 8.8,-53 9.4,-50.6'), 1.4, APRON_DARK)
  button(c, -6.9, -61)
  button(c, 6.9, -61)
  shape(c, svg('M-10.9,-50.6 C-4,-49 4,-49 10.9,-50.6 L11.2,-47.6 C4,-45.8 -4,-45.8 -11.2,-47.6Z'), '#3f7a5e', APRON_INK, 1.2)
  // комір
  shape(c, svg('M-5.4,-75.4 C-8,-74.6 -9.2,-72.6 -9,-70.6 C-6,-69.4 -3.4,-67.8 -0.6,-65.4 C-1.2,-69 -3.4,-73 -5.4,-75.4Z'), '#f8d488', SHIRT_INK, 1.3)
  shape(c, svg('M5.4,-75.4 C8,-74.6 9.2,-72.6 9,-70.6 C6,-69.4 3.4,-67.8 0.6,-65.4 C1.2,-69 3.4,-73 5.4,-75.4Z'), '#f0c26a', SHIRT_INK, 1.3)
}
function rosetteStitch(c: Ctx) {
  paint(c, svg('M0,-54 C-2.4,-54.4 -4.6,-56 -4.8,-58 C-2.6,-58 -0.8,-56.6 0,-54Z M0,-54 C2.4,-54.4 4.6,-56 4.8,-58 C2.6,-58 0.8,-56.6 0,-54Z M0,-54 C-1.8,-56 -1.8,-58.6 0,-60.4 C1.8,-58.6 1.8,-56 0,-54Z'), '#9cc98f')
  stroke(c, svg('M0,-54.4 L0,-58.6 M-0.4,-54.2 L-3.4,-57 M0.4,-54.2 L3.4,-57 M-2.2,-52.6 H2.2'), 0.6, '#e3f1c8')
}

function torsoUp(c: Ctx, b: Body) {
  const d = b.drag * 1.5
  // поділ, розхилений ззаду
  for (const s of [-1, 1]) {
    const p = new Path2D()
    p.moveTo(s * 11, -50)
    p.bezierCurveTo(s * 13, -42, s * 13.6 + d * 0.5, -32, s * 14.2 + d, -24.6)
    p.quadraticCurveTo(s * 9 + d, -22.6, s * 5.4 + d, -23.6)
    p.bezierCurveTo(s * 5.4 + d * 0.6, -32, s * 3.6, -42, s * 1.4, -50)
    p.closePath()
    shape(c, p, apronPaint(c), APRON_INK)
  }
  stroke(c, svg('M-9.6,-45 C-10.4,-38 -10.8,-32 -11,-26 M8.6,-45 C9.6,-38 10,-32 10,-26'), 1.1, APRON_DARK)
  stroke(c, svg('M-11.6,-43 C-12.2,-37 -12.6,-32 -12.8,-27'), 1.2, APRON_LIGHT)
  shape(c, svg('M-5.6,-75 C-10.6,-73.6 -13.6,-70 -13.4,-65 C-12.8,-58 -11.4,-52 -11.2,-46 L11.2,-46 C11.4,-52 12.8,-58 13.4,-65 C13.6,-70 10.6,-73.6 5.6,-75Z'), shirtPaint(c), SHIRT_INK)
  stroke(c, svg('M-8,-52 C-5,-50.6 -3,-50.6 -1,-51.4 M9,-54 C7,-52.6 5,-52 3,-52.2'), 1, '#b97a30')
  stroke(c, svg('M-8.6,-73 L7.6,-49 M8.6,-73 L-7.6,-49'), 5, APRON_INK)
  stroke(c, svg('M-8.6,-73 L7.6,-49 M8.6,-73 L-7.6,-49'), 3, '#3a7157')
  shape(c, svg('M-11.4,-50.4 C-4,-49 4,-49 11.4,-50.4 L11.5,-47 C4,-45.6 -4,-45.6 -11.5,-47Z'), '#3f7a5e', APRON_INK, 1.2)
}
function hatAndBow(c: Ctx, b: Body) {
  c.save()
  c.translate(0, -47.6)
  bow(c, b.drag * 0.18, 0.86)
  c.translate(0, -15.4)
  c.rotate(b.drag * 0.035)
  stroke(c, svg('M-13,-6 C-10,-13 -7,-15 -4,-15.6 M13,-6 C10,-13 7,-15 4,-15.6'), 1.6, '#7d4a2a')
  c.scale(0.95, 0.95)
  hatBack(c)
  c.restore()
}

function torsoSide(c: Ctx, b: Body, frontKnee: number, backKnee: number) {
  const d = b.drag
  shape(c, svg('M-4,-75 C-8.6,-73 -10.6,-67 -10.2,-59 C-9.8,-53 -9.2,-50 -8.8,-45 L9,-45 C9.8,-52 10.4,-58 9.6,-63.6 C8.8,-69.4 6.4,-73.6 3.6,-75Z'), shirtPaint(c), SHIRT_INK)
  paint(c, svg('M-3.6,-80 L5.4,-80 L5.6,-73 C2,-70.6 -1.6,-71.6 -3.8,-74Z'), '#d98f69')
  stroke(c, svg('M-8.6,-58 C-6.6,-56.6 -5,-54 -4.6,-51'), 1, '#b97a30')
  // поділ: коліно штовхає вперед, ззаду тягнеться
  const front = Math.max(13.2, frontKnee + 7.4) - d * 0.4
  const back = Math.min(-5.4, Math.max(-9.6, backKnee - 4)) - d * 1.2
  const p = new Path2D()
  p.moveTo(9.8, -50)
  p.bezierCurveTo(12.4, -44, front + 0.4, -37, front, -26)
  p.quadraticCurveTo(front - 0.6, -24, front - 2.4, -23.6)
  p.bezierCurveTo(front - 7, -21.6, back + 7, -24.6, back + 1, -23.4)
  p.quadraticCurveTo(back - 0.4, -23.6, back, -25)
  p.bezierCurveTo(back + 1.6, -32, -6, -42, -6.6, -50)
  p.closePath()
  shape(c, p, apronPaint(c), APRON_INK)
  c.save()
  c.transform(1, 0, -(front - 12) * 0.022, 1, -(front - 12) * 1.02, 0)
  stroke(c, svg('M8.4,-45 C10,-39 10.6,-32 10.4,-26'), 1.3, APRON_LIGHT)
  stroke(c, svg('M4.6,-46 C6.6,-40 7,-31 6.4,-24 M-4.6,-44 C-4.4,-36 -4.8,-30 -5.4,-25'), 1, APRON_DARK)
  c.translate(8, 0)
  pocketTools(c)
  c.translate(-8, 0)
  shape(c, svg('M-4,-39.4 L4,-39.6 C4.8,-35 4.8,-32 4.4,-29.6 C2,-28 -1.6,-28 -4,-29.2 C-4.6,-32 -4.6,-35 -4,-39.4Z'), '#39705a', APRON_INK, 1.3)
  stroke(c, svg('M-4.2,-37.4 L4.3,-37.6'), 0.8, APRON_LIGHT)
  c.restore()
  // нагрудник і лямка
  shape(c, svg('M3.4,-65 C6,-65.4 8.4,-65 9.8,-64 C10.8,-58 10.4,-53 10,-48.6 L-3.6,-48.6 C0.4,-53 2.6,-58.6 3.4,-65Z'), apronPaint(c), APRON_INK, 1.5)
  shape(c, svg('M3,-63 L6.6,-63.4 C6.4,-69 4.4,-73.4 1.6,-75.4 L-2.2,-74.6 C1.4,-71.6 2.8,-68 3,-63Z'), '#3a7157', APRON_INK, 1.3)
  button(c, 5, -62.2)
  shape(c, svg('M10.2,-50.4 C4,-48.8 -4,-48.8 -9.6,-50.4 L-9.4,-47.4 C-4,-45.8 4,-45.8 10.4,-47.4Z'), '#3f7a5e', APRON_INK, 1.2)
  shape(c, svg('M5.6,-75.6 C8,-74.4 9.4,-72 9.4,-69.6 C6,-69 2.6,-70 -1.6,-71.4 C-3.6,-72.2 -4.6,-73.6 -4.4,-75Z'), '#f8d488', SHIRT_INK, 1.3)
}
function hatSideOn(c: Ctx, b: Body) {
  c.save()
  c.translate(-9.4, -47.6)
  c.scale(0.72, 0.72)
  c.rotate(0.35)
  bow(c, b.drag * 0.25)
  c.restore()
  c.save()
  c.translate(-12, -61.5)
  c.rotate(0.1 + b.drag * 0.05)
  c.scale(0.8, 0.8)
  hatSide(c)
  c.restore()
}

// ---------- Руки ----------

/** Рука тягнеться до точки хвату (центр долоні) */
function reach(c: Ctx, sh: P2, grip: P2, side: number, kind: 'open' | 'grip' | 'up', flip = 1) {
  const e = joint(sh, grip, 12.5, 16.5, side)
  const l = Math.hypot(grip[0] - e[0], grip[1] - e[1]) || 1
  arm(c, sh, e, [grip[0] - ((grip[0] - e[0]) / l) * 5, grip[1] - ((grip[1] - e[1]) / l) * 5], glove(kind, flip))
  shoulder(c, sh)
}
/** Плече без шва: рукав переходить у сорочку */
function shoulder(c: Ctx, sh: P2) {
  const s = Math.abs(sh[0]) < 6 ? 0 : Math.sign(sh[0])
  dot(c, sh[0] - s * 2, sh[1] + (s ? 0.4 : -2.2), 3.1, 3.5, SHIRT)
}
/** Рука вільно гойдається: кут плеча й згин ліктя */
function swing(c: Ctx, sh: P2, a: number, bend: number) {
  const e: P2 = [sh[0] + Math.sin(a) * 12.5, sh[1] + Math.cos(a) * 12.5]
  const w: P2 = [e[0] + Math.sin(a + bend) * 11, e[1] + Math.cos(a + bend) * 11]
  arm(c, sh, e, w, glove('open', 1))
  shoulder(c, sh)
}

/**
 * Робота спереду й ззаду: ті самі рухи, що й боком, але «на нас» (знаряддя в правій від нас руці, вістрям ліворуч униз)
 * або «від нас» (праворуч від голови, вістрям угору).
 */
type Plane = readonly [a: number, b: number, c: number, d: number, e: number, f: number]
const TOWARD: Plane = [-0.82, 0.16, 0, 1, 31, 2]
const AWAY: Plane = [0.62, -0.46, 0, 1, 14.5, -3]
const through = ([a, b, c, d, e, f]: Plane, [x, y]: P2): P2 => [a * x + c * y + e, b * x + d * y + f]
function work(c: Ctx, a: Work, phase: number, view: Plane) {
  c.save()
  c.transform(...view)
  tool(c, a, phase)
  effect(c, a, phase)
  c.restore()
}
function holdPouch(c: Ctx, x: number, y: number) {
  c.save()
  c.translate(x, y)
  pouch(c)
  c.restore()
}

// ---------- Збираємо разом ----------

const ROOT_Y = -44
function enter(c: Ctx, b: Body, lean: number) {
  c.translate(b.sway, b.bob + ROOT_Y)
  c.rotate(lean)
  c.translate(0, -ROOT_Y)
}
function head(c: Ctx, b: Body, x: number, draw: (c: Ctx, h: HeadLook) => void) {
  c.save()
  c.translate(x + b.headX, -76 + b.headY)
  c.rotate(b.headRot)
  c.translate(0, -17)
  draw(c, b.look)
  c.restore()
}

function frontOrBack(c: Ctx, pose: Pose, b: Body) {
  const { action, phase, holding, time } = pose
  const back = pose.dir === 'up'
  const walking = action === 'walk' || action === 'carryWalk'
  const w = TAU * phase
  const carry = action === 'carry' || action === 'carryWalk'
  const busy = isWork(action)
  const SL: P2 = [-11, -67]
  const SR: P2 = [11, -67]
  const A = 9

  const feet = [step(phase), step(phase + 0.5)]
  const push: [number, number] = [0, 0]
  const legs = () => {
    ;[-1, 1].forEach((s, i) => {
      const f = feet[i]
      const x = s * (walking ? 6 : 6.6)
      const y = walking ? f.along * A * (back ? -1 : 1) : 0
      const lift = walking ? f.lift * 6.4 + Math.max(0, f.pitch) * 2 : i ? 0 : b.hop * 0.25
      push[i] = walking ? clamp(f.along + f.lift * 0.6, -0.5, 1) : 0
      legFront(c, [s * 5.2 + b.sway, -40 + b.bob], x + b.sway * 0.3, y, lift, s, back, walking ? clamp(f.pitch * 1.1) : 0)
    })
  }
  // далі від нас — раніше
  const armSwing = (i: number) => {
    const s = i ? 1 : -1
    const f = walking ? Math.cos(w) * (i ? 1 : -1) : 0
    const sh = i ? SR : SL
    const breathe = Math.sin(time * 1.9) * 0.3
    const z = back ? -f : f
    const wrist: P2 = [s * (17 - Math.max(0, f) * 3.4 + breathe), -45 - Math.abs(f) * 2.6 + z * 2.6]
    arm(c, sh, joint(sh, wrist, 12, 11, s), wrist, glove('open', -s), -s * (0.1 + Math.max(0, f) * 0.3))
    shoulder(c, sh)
  }
  const raise = () => {
    for (const s of [-1, 1]) {
      const wave = Math.sin(w * 2 + s) * 2.4
      const sh: P2 = [s * 11.4, -67]
      reach(c, sh, [s * (31 + wave), -90 + Math.cos(w * 2) * 2], -s, 'up', s)
    }
  }

  if (back) {
    c.save()
    enter(c, b, 0)
    if (carry && holding) {
      c.save()
      c.translate(HOLD.up[0], HOLD.up[1])
      holding(c, time)
      c.restore()
    }
    if (isWork(action)) {
      const j = job(action, phase)
      work(c, action, phase, AWAY)
      reach(c, SR, through(AWAY, j.grip), -1, 'grip')
      const lift = (j.other[1] + 46) * 0.8
      reach(c, SL, action === 'look' || action === 'spray' ? [-18, -47] : [-21, -67 + lift], 1, action === 'feed' ? 'grip' : 'up', -1)
      if (action === 'feed') holdPouch(c, -22, -68)
    } else if (carry) {
      reach(c, SR, [12, -51], -1, 'grip')
      reach(c, SL, [-12, -51], 1, 'grip', -1)
    }
    c.restore()
    legs()
    c.save()
    enter(c, b, 0)
    torsoUp(c, b)
    if (action === 'cheer') raise()
    else if (!carry && !busy) {
      armSwing(0)
      armSwing(1)
    }
    hatAndBow(c, b)
    head(c, b, 0, headUp)
    c.restore()
    return
  }

  legs()
  c.save()
  enter(c, b, 0)
  torsoDown(c, b, push)
  if (action === 'cheer') raise()
  else if (!carry && !busy) {
    armSwing(0)
    armSwing(1)
  }
  head(c, b, 0, headDown)
  if (isWork(action)) {
    const j = job(action, phase)
    if (action === 'feed') holdPouch(c, -9, -43)
    reach(c, SL, action === 'look' || action === 'spray' || action === 'water' ? [-15, -48] : [-9 + (j.grip[0] - 22) * 0.2, j.other[1] + 1], 1, 'open', -1)
    work(c, action, phase, TOWARD)
    reach(c, SR, through(TOWARD, j.grip), -1, 'grip')
  } else if (carry) {
    if (holding) {
      c.save()
      c.translate(HOLD.down[0], HOLD.down[1])
      holding(c, time)
      c.restore()
    }
    reach(c, SL, [-11.5, -40.5], 1, 'grip', -1)
    reach(c, SR, [11.5, -40.5], -1, 'grip')
  }
  c.restore()
}

function sideways(c: Ctx, pose: Pose, b: Body) {
  const { action, phase, holding } = pose
  const walking = action === 'walk' || action === 'carryWalk'
  const w = TAU * phase
  const carry = action === 'carry' || action === 'carryWalk'
  const A = STRIDE.side / 4
  b.sway *= 0.3
  const near: P2 = [-1.6, -66]
  const far: P2 = [3, -67]

  const leg = (i: number) => {
    const f = step(phase + (i ? 0.5 : 0))
    const air = b.hop / 15
    const x = walking ? f.along * A : i ? (isWork(action) ? 8 : 4) : (isWork(action) ? -6 : -3) - air * 4
    const pitch = walking ? f.pitch : air * (i ? 0.25 : 0.8)
    const lift = walking ? f.lift * 5.5 : i ? 0 : air * 4
    // стопа котиться через п'ятку чи носок
    const px = x + (pitch < 0 ? -6 : 8)
    const [s, k] = [Math.sin(pitch), Math.cos(pitch)]
    const [rx, ry] = [x - px, -9]
    const ankle: P2 = [px + rx * k - ry * s, rx * s + ry * k - lift]
    const hip: P2 = [(i ? 1.6 : -1.2) + b.sway, -41 + b.bob]
    return { hip, ankle, knee: joint(hip, ankle, 16.6, 16.6, -1), pitch }
  }
  const [n, f] = [leg(0), leg(1)]
  const lean = b.lean
  const swingA = walking ? -Math.cos(w) * 0.62 : Math.sin(pose.time * 1.3) * 0.02

  c.save()
  enter(c, b, lean)
  if (action === 'cheer') reach(c, far, [28 + Math.sin(w * 2) * 2, -88], -1, 'up')
  else if (carry) reach(c, far, [30, -43], -1, 'grip')
  else if (isWork(action)) {
    const { other } = job(action, phase)
    reach(c, far, other, -1, action === 'feed' ? 'grip' : 'open', -1)
  }
  else swing(c, far, -swingA + 0.1, 0.22 + Math.max(0, -swingA) * 0.7)
  c.restore()

  legSide(c, f.hip, f.knee, f.ankle, f.pitch, true)
  legSide(c, n.hip, n.knee, n.ankle, n.pitch, false)
  c.save()
  enter(c, b, lean)
  torsoSide(c, b, Math.max(n.knee[0], f.knee[0]), Math.min(n.knee[0], f.knee[0]))
  hatSideOn(c, b)
  c.save()
  // голова майже не нахиляється разом з тілом
  c.translate(2.4, -76)
  c.rotate(-lean * 0.7)
  c.translate(-2.4, 76)
  head(c, b, 2.4, headSide)
  c.restore()

  if (action === 'cheer') reach(c, near, [-25 + Math.sin(w * 2) * 2, -86], 1, 'up', -1)
  else if (isWork(action)) {
    if (action === 'feed') holdPouch(c, 15, -44)
    tool(c, action, phase)
    effect(c, action, phase)
    reach(c, near, job(action, phase).grip, -1, 'grip')
  } else if (carry) {
    if (holding) {
      c.save()
      c.translate(HOLD.right[0], HOLD.right[1])
      holding(c, pose.time)
      c.restore()
    }
    reach(c, near, [15, -43], -1, 'grip')
  } else swing(c, near, swingA - 0.02, 0.22 + Math.max(0, swingA) * 0.7)
  c.restore()
}

export function paintHero(c: Ctx, pose: Pose): void {
  const b = body(pose)
  const side = pose.dir === 'left' || pose.dir === 'right'
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const s = 1 - b.hop / 40
  castShadow(c, 1.5, 0.5, (side ? 23 : 21) * s, 6.5 * s, 0.34 * s)
  c.translate(0, -b.hop)
  if (pose.dir === 'left') c.scale(-1, 1)
  setLight(pose.dir === 'left' ? -1 : 1)
  if (side) sideways(c, pose, b)
  else frontOrBack(c, pose, b)
  setLight(1)
  c.restore()
}
