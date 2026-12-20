import { across, type Ctx } from './ink'
import { bone, bones, dot, edge, limb, once, paint, shape, stroke, strip, svg, tone, type Bone } from './rig'
import type { P2 } from './ink'
import { SKIN } from './heroHead'

/** Речі героїні: руки в рукавичках, чобітки, лійка, пульверизатор, секатор, капелюх */

export const SHIRT = '#e9b04a'
export const APRON = '#2e6148'
export const PANTS = '#64849b'
export const BOOT = '#d9683a'
const GLOVE = '#f4e0b4'
const GLOVE_INK = edge('#c99a5e')
const TRIM = '#c8643c'

/** Рука: сорочка із закоченим рукавом, передпліччя, рукавичка */
export function arm(c: Ctx, shoulder: P2, elbow: P2, wrist: P2, hand: (c: Ctx) => void, turn?: number) {
  const b = bones(shoulder, elbow, wrist)
  limb(c, b, 0.4, 1, 3.1, 2.7, SKIN, 1.5)
  limb(c, b, 0, 0.5, 4.4, 4.1, SHIRT, 1.6)
  fold(c, b)
  const w = bone(b, 1)
  c.save()
  c.translate(wrist[0], wrist[1])
  c.rotate(turn ?? Math.atan2(-w.ny, -w.nx))
  c.scale(0.86, 0.86)
  hand(c)
  c.restore()
}
/** Закочений манжет і зморшка на лікті */
function fold(c: Ctx, b: Bone[]) {
  const cuff = strip(b, 0.47, 0.58, 4.7, 4.7, -1, 1, false)
  shape(c, cuff, tone(SHIRT)[1], edge(SHIRT), 1.5)
  const [p, q] = [bone(b, 0.3), bone(b, 0.36)]
  c.strokeStyle = tone(SHIRT)[0]
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(p.x + p.nx * 3.6, p.y + p.ny * 3.6)
  c.lineTo(q.x + q.nx * 0.4, q.y + q.ny * 0.4)
  c.stroke()
}

/** Рукавичка: зап'ястя в (0,0), пальці вниз (+y). flip −1 — великий палець з іншого боку */
export const glove = (kind: 'open' | 'grip' | 'up', flip = 1) => (c: Ctx) => {
  c.scale(flip, 1)
  if (kind === 'grip') {
    shape(c, svg('M-4,0.6 C-5.6,3 -5.6,7.4 -3.2,8.8 C-1,10 2.4,9.8 3.8,8.4 C5.4,6.6 5.2,3 4,0.6Z'), GLOVE, GLOVE_INK, 1.5)
    stroke(c, svg('M-1.8,9 L-1.6,6 M0.8,9.4 L0.8,6.2 M3,8.6 L2.8,6'), 0.9, '#c79a62')
    shape(c, svg('M-4.2,2.6 C-2,2 1.6,3.4 2,5 C1.4,6.4 -2.4,6 -4.6,5Z'), GLOVE, GLOVE_INK, 1.1)
  } else {
    const p = kind === 'up'
      ? 'M-4,0.6 C-5.2,3 -5.6,5.4 -5,7 C-5.6,9 -5.4,11 -4,11.2 C-2.9,11.3 -2.6,10 -2.4,8.8 C-2.2,10.8 -1.8,12.6 -0.4,12.6 C0.9,12.6 1,10.8 1,8.9 C1.4,10.4 2,11.8 3.2,11.4 C4.6,10.9 4.2,8.6 4,7 C5.8,7.4 7.8,6 7.4,4.8 C7,3.6 5.4,4.2 4.4,3.8Z'
      : 'M-4,0.6 C-5.2,3.4 -5,8.4 -3.4,10.4 C-2,11.8 1.4,11.8 2.6,10.4 C3.6,9 3.8,7.6 3.8,6.4 C5.4,7.2 6.6,6.4 6.2,5 C5.6,3 4.8,1.6 4,0.6Z'
    shape(c, svg(p), GLOVE, GLOVE_INK, 1.5)
    stroke(c, svg('M-2.2,10.8 L-2,7.6 M0.6,11.2 L0.6,7.8'), 0.9, '#c79a62')
  }
  paint(c, svg('M-3.6,1.4 C-4.4,3.4 -4.4,5.4 -3.8,7 L-2.6,6.6 C-3,5 -2.8,3 -2.2,1.4Z'), '#fff6dc')
  const cuff = svg('M-4.7,-2 C-2,-1.1 2,-1.1 4.7,-2 L4.5,1.5 C2,2.4 -2,2.4 -4.5,1.5Z')
  shape(c, cuff, TRIM, edge(TRIM), 1.3)
  stroke(c, svg('M-3.4,0.2 C-1.4,0.8 1.4,0.8 3.4,0.2'), 0.8, '#f3b58e')
}

const bootPaint = once((c: Ctx) => across(c, -8, 12, '#ef8c58', BOOT, '#b04a2a'))
const bootFront = once((c: Ctx) => across(c, -7.5, 7.5, '#f09260', BOOT, '#ad4828'))

/** Нога збоку: стегно → коліно → чобіт. foot — точка стопи на підлозі, pitch > 0 — п'ята вгору */
export function legSide(c: Ctx, hip: P2, knee: P2, ankle: P2, pitch: number, far: boolean) {
  const b = bones(hip, knee, ankle)
  const ink = edge(BOOT)
  // халява — вздовж гомілки, стопа повертається окремо; спільний контур
  const shaft = strip(b, 0.7, 1, 5.9, 5.2, -1, 1, false)
  c.save()
  c.translate(ankle[0], ankle[1])
  c.rotate(pitch)
  const foot = svg('M-5.6,-3 C-7,2 -7,5.4 -6.6,7.4 L11.4,7.4 C12.6,3.6 10.4,0.4 6.6,-0.8 C5,-1.4 4.8,-3 4.6,-4.6Z')
  stroke(c, foot, 3.4, ink)
  c.restore()
  stroke(c, shaft, 3.4, ink)
  limb(c, b, 0, 0.74, 6.4, 5.1, PANTS, 1.7)
  paint(c, shaft, BOOT)
  c.save()
  c.translate(ankle[0], ankle[1])
  c.rotate(pitch)
  paint(c, foot, bootPaint(c))
  // підошва з підбором
  const sole = svg('M-7.2,6.2 L12,6.2 C12.6,7.6 12,9 10.8,9 L0.6,9 L-0.2,8 L-2,8 L-2.4,9 L-6.6,9 C-7.6,8.6 -7.8,7.2 -7.2,6.2Z')
  shape(c, sole, '#7c3a2a', '#3f211d', 1.3)
  stroke(c, svg('M5.6,1.4 C7.6,1.6 9.2,2.6 9.8,4'), 1.6, '#ffc49a')
  stroke(c, svg('M-4.6,-1 C-2,0.6 2,0.4 4.4,-1.6 M-5.8,4.6 L10.8,4.6'), 0.9, '#a64729')
  c.restore()
  paint(c, strip(b, 0.7, 1, 5.9, 5.2, 0.35, 0.66, false), '#f2a071')
  paint(c, strip(b, 0.7, 1, 5.9, 5.2, -1, -0.5, false), '#b54d2c')
  shape(c, strip(b, 0.63, 0.71, 6.4, 6.4, -1, 1, false), '#f0955f', ink, 1.2)
  if (far) {
    // дальша нога — у тіні
    c.globalAlpha = 0.22
    paint(c, strip(b, 0.2, 1, 6.4, 5.4), '#3a2440')
    c.globalAlpha = 1
  }
}

/** Нога спереду чи ззаду. y — підлога під стопою, lift — підняття, sole — наскільки видно підошву (спиною до нас) */
export function legFront(c: Ctx, hip: P2, x: number, y: number, lift: number, out: number, back: boolean, sole: number) {
  const fy = y - lift
  const ankle: P2 = [x, fy - 8]
  const knee: P2 = [(hip[0] + x) / 2 + out * (0.8 + lift * 0.14), (hip[1] + ankle[1]) / 2]
  const b = bones(hip, knee, ankle)
  const ink = edge(BOOT)
  limb(c, b, 0, 0.72, 6.6, 5.4, PANTS, 1.7)
  c.save()
  c.translate(x, fy)
  c.scale(out * 0.94 * (1 + y * 0.006), 1 + y * 0.006)
  const top = Math.min(-14, ankle[1] - fy - 7.4 + lift * 0.35)
  const shaft = svg(`M-5.8,${Math.round(top * 2) / 2} L5.8,${Math.round(top * 2) / 2} C5.6,-12 5.4,-9 6.2,-7.4 C8.4,-5 8.6,-2.4 7.8,-0.6 L-6.6,-0.6 C-7.2,-3 -7,-5.6 -5.8,-7.6 C-5.4,-10 -5.8,-12 -5.8,${Math.round(top * 2) / 2}Z`)
  shape(c, shaft, bootFront(c), ink, 1.8)
  if (back) {
    stroke(c, svg('M-5.4,-6.4 C-2,-4.6 3,-4.6 6.4,-6 M0.4,-15 L0.4,-6'), 0.9, '#a64729')
    if (sole > 0.05) {
      c.save()
      c.translate(0.6, -0.6)
      c.scale(1, sole)
      shape(c, svg('M-6.6,0 C-7,-6 -5.4,-8 0.4,-8 C6.4,-8 8,-6 7.6,0 C6,2.4 -5,2.4 -6.6,0Z'), '#8a4331', '#3f211d', 1.2)
      stroke(c, svg('M-4.6,-1.4 H5.4 M-4.8,-3.6 H5.8 M-4,-5.8 H5'), 1, '#5e2b22')
      c.restore()
    } else shape(c, svg('M-7,-1.6 C-2,-0.6 4,-0.6 8.2,-1.6 C8.6,-0.2 8.2,0.6 7.6,0.8 L-6.6,0.8 C-7.4,0.4 -7.4,-0.8 -7,-1.6Z'), '#7c3a2a', '#3f211d', 1.1)
  } else {
    stroke(c, svg('M-5,-8 C-2,-9.6 2.6,-9.4 5.6,-7.6'), 1, '#a64729')
    stroke(c, svg('M-3.4,-5.4 C-1.6,-6.8 0.8,-6.8 2.2,-6'), 1.7, '#ffc49a')
    shape(c, svg('M-7,-2.4 C-2,-0.4 4,-0.4 8.2,-2.4 C8.8,-0.6 8.2,0.7 7.6,0.9 C3,1.9 -3,1.9 -6.6,0.9 C-7.6,0.6 -7.6,-1.2 -7,-2.4Z'), '#7c3a2a', '#3f211d', 1.1)
  }
  stroke(c, svg(`M-3.8,${Math.round(top * 2) / 2 + 4} L-3.6,-9.6`), 1.5, '#ffbd90')
  shape(c, svg(`M-6.4,${Math.round(top * 2) / 2 - 1.6} C-2,${Math.round(top * 2) / 2} 2,${Math.round(top * 2) / 2} 6.4,${Math.round(top * 2) / 2 - 1.6} L6.3,${Math.round(top * 2) / 2 + 1.6} C2,${Math.round(top * 2) / 2 + 3} -2,${Math.round(top * 2) / 2 + 3} -6.3,${Math.round(top * 2) / 2 + 1.6}Z`), '#f0955f', ink, 1.2)
  c.restore()
}

// ---------- Знаряддя ----------

const CAN = '#4c9a6c'
const canPaint = once((c: Ctx) => across(c, -9, 9, '#8ed0a0', '#63b182', CAN, '#2c6a50'))
/** Де в лійці отвір, звідки ллється (відносно ручки) */
export const ROSE: P2 = [23, 2.5]
/** Лійка: (0,0) — ручка згори, носик праворуч */
export function wateringCan(c: Ctx) {
  const ink = '#1f3d35'
  stroke(c, svg('M-7.6,8 C-16,5 -17,17 -7.4,18'), 4.6, ink)
  stroke(c, svg('M-7.6,8 C-16,5 -17,17 -7.4,18'), 2.3, '#3f8a62')
  // носик
  shape(c, svg('M6.6,12.4 C12,11 15,5.6 18.6,1.6 L21.4,4 C18,9.6 14,16.6 6.6,18.6Z'), CAN, ink, 1.6)
  stroke(c, svg('M9,13 C13,11 16,7 18.8,3.8'), 1.1, '#a5dcb2')
  stroke(c, svg('M8,10 L14.2,8.6'), 1.5, ink)
  const body = svg('M-8,6 L8,6 L7.4,19.4 C4,21 -4,21 -7.4,19.4Z')
  shape(c, body, canPaint(c), ink)
  stroke(c, svg('M-7.8,9.6 C-3,11 3,11 7.8,9.6 M-7.5,17 C-3,18.5 3,18.5 7.5,17'), 1.1, 'rgba(25,60,48,.6)')
  stroke(c, svg('M-5.2,11.4 L-4.9,16.4'), 1.7, 'rgba(235,255,235,.75)')
  dot(c, 0, 6, 8, 2.3, '#24483c')
  dot(c, 1, 6.5, 6.4, 1.5, '#7cc4d8')
  stroke(c, svg('M8,6 C8,9.1 -8,9.1 -8,6 C-8,2.9 8,2.9 8,6Z'), 1.3, ink)
  // листочок на боці
  paint(c, svg('M1,16 C-1.6,13.6 0,11.2 4,11 C4.4,14 3.4,16 1,16Z'), '#d9efb8')
  // ручка-дуга
  stroke(c, svg('M-6.6,6 C-6,-1.6 6,-1.6 6.6,6'), 4.2, ink)
  stroke(c, svg('M-6.6,6 C-6,-1.6 6,-1.6 6.6,6'), 2, '#6fbc8b')
  // латунне ситечко
  c.save()
  c.translate(20.4, 2)
  c.rotate(-0.72)
  shape(c, svg('M-1.4,-2 L2,-4 C3.4,-2 3.4,2 2,4 L-1.4,2Z'), '#e6b04c', '#6b421f', 1.3)
  c.restore()
}
export function drop(c: Ctx, x: number, y: number, r: number, a: number, dir: number) {
  c.save()
  c.translate(x, y)
  c.rotate(dir)
  c.globalAlpha = a
  const p = svg('M0,-2.6 C0.9,-1 1.5,-0.1 1.5,0.9 C1.5,2 0.8,2.6 0,2.6 C-0.8,2.6 -1.5,2 -1.5,0.9 C-1.5,-0.1 -0.9,-1 0,-2.6Z')
  c.scale(r, r)
  stroke(c, p, 0.8, '#3f86a6')
  paint(c, p, '#a9e1f2')
  dot(c, -0.5, 0.8, 0.45, 0.7, '#ffffff')
  c.restore()
}
/** Пульверизатор: (0,0) — місце хвату, сопло праворуч угорі (9,−6) */
export function sprayBottle(c: Ctx, squeeze: number) {
  const ink = '#2b4a56'
  shape(c, svg('M-4.6,3.4 C-6.6,5 -7,7 -7,9 L-6.6,17 C-4,18.4 4,18.4 6.6,17 L7,9 C7,7 6.6,5 4.6,3.4Z'), '#bfe6ea', ink, 1.5)
  paint(c, svg('M-6.3,10 C-3,11 3,9 6.3,10 L6,16.6 C3,17.6 -3,17.6 -6,16.6Z'), '#6dbbcf')
  stroke(c, svg('M-4.4,7 L-4.4,14'), 1.5, 'rgba(255,255,255,.85)')
  paint(c, svg('M0,15.4 C-2.4,13.4 -1,11.4 2.8,11.2 C3.2,13.6 2.2,15.4 0,15.4Z'), '#e6f5cf')
  shape(c, svg('M-2.6,-3 H2.6 V4 H-2.6Z'), '#f1e2bd', '#6b4a2f', 1.2)
  c.save()
  c.translate(2.4, -3)
  c.rotate(0.35 * squeeze)
  stroke(c, svg('M1.4,0 C3.6,1.6 3.4,4 4.8,5.4'), 3.6, '#5a2a1c')
  stroke(c, svg('M1.4,0 C3.6,1.6 3.4,4 4.8,5.4'), 2, TRIM)
  c.restore()
  shape(c, svg('M-5,-7.6 C-2,-9.2 3,-9 7.4,-8 L7.4,-4.6 L2.6,-3.4 C-1,-2.6 -4,-3.4 -5,-7.6Z'), TRIM, '#5a2a1c', 1.4)
  shape(c, svg('M7.4,-7.9 H9.4 V-4.8 H7.4Z'), '#f1e2bd', '#6b4a2f', 1)
  stroke(c, svg('M-2.6,-6.8 C0,-7.6 3,-7.4 5.6,-7'), 1, '#f5b48d')
}
/** Секатор: (0,0) — хват, леза праворуч; open 0…1 */
export function secateurs(c: Ctx, open: number) {
  const a = 0.08 + open * 0.34
  for (const s of [1, -1]) {
    c.save()
    c.translate(4, 0)
    c.rotate(a * s)
    shape(c, s > 0 ? svg('M-1,-1.4 C4,-2.4 9,-1.4 12,1 C8,2 3,2 -1,1.4Z') : svg('M-1,-1.4 C3,-1.8 8,-1.6 11,-0.2 C8,1.6 3,2 -1,1.4Z'), s > 0 ? '#dfe7e4' : '#9fb0ad', '#33443f', 1.1)
    stroke(c, svg('M0,0 C-4,1 -8,1 -12,-1.4'), 4.2, '#5a1f1a')
    stroke(c, svg('M0,0 C-4,1 -8,1 -12,-1.4'), 2.4, '#d8503a')
    c.restore()
  }
  dot(c, 4, 0, 1.6, 1.6, '#e6b04c')
}

// ---------- Капелюх ----------

const straw = once((c: Ctx) => {
  const g = c.createRadialGradient(-6, -5, 2, 0, 0, 22)
  g.addColorStop(0, '#fbe3a2')
  g.addColorStop(0.55, '#ecc676')
  g.addColorStop(1, '#cb964a')
  return g
})
const STRAW_INK = edge('#c08a3e')
/** Капелюх на спині: видно тулію й плетіння */
export function hatBack(c: Ctx) {
  shape(c, svg('M0,-14 C11,-14.4 20,-8.6 20,-0.6 C20,7.6 11.6,14 0,14 C-11.6,14 -20,7.6 -20,-0.6 C-20,-8.6 -11,-14.4 0,-14Z'), straw(c), STRAW_INK)
  stroke(c, svg('M-17,-1 C-17,6 -9,11.4 0,11.4 C9,11.4 17,6 17,-1 M-17,-1 C-17,-7 -9.6,-11.6 0,-11.6 C9.6,-11.6 17,-7 17,-1 M-14.2,0.4 C-13,6 -7,9 0,9 C7,9 13,6 14.2,0.4'), 0.8, '#c08b42')
  stroke(c, svg('M-17.6,-5 L-13.8,-3.6 M-18.6,2 L-14,1.4 M-15.6,7.4 L-11.6,5 M-9,11.6 L-7,8 M-1,13.2 L-0.8,9.4 M7.6,12 L5.8,8.6 M14.6,8.4 L11,5.6 M18.4,3 L14,1.6 M17.8,-5 L13.6,-3.4 M11,-11 L8.8,-8 M3,-13 L2.4,-9.8 M-5,-12.8 L-4,-9.6 M-12.4,-10 L-9.8,-7.4'), 0.8, '#b98238')
  // стрічка й тулія
  shape(c, svg('M-11.6,0.6 C-11.8,-6.6 -7,-10.4 0,-10.4 C7,-10.4 11.8,-6.6 11.6,0.6 C11,6.4 6,8.6 0,8.6 C-6,8.6 -11,6.4 -11.6,0.6Z'), '#c5553c', '#5f2a22', 1.3)
  shape(c, svg('M-9.8,-1.4 C-9.8,-7.4 -5.6,-9.6 0,-9.6 C5.6,-9.6 9.8,-7.4 9.8,-1.4 C9.6,3 5,5 0,5 C-5,5 -9.6,3 -9.8,-1.4Z'), straw(c), STRAW_INK, 1.2)
  stroke(c, svg('M-7,-2 C-7,-5.6 -4,-7.2 0,-7.2 C4,-7.2 7,-5.6 7,-2 C7,1 3.6,2.6 0,2.6 C-3.6,2.6 -7,1 -7,-2 M-4,-2.2 C-4,-4.2 -2.4,-5 0,-5 C2.4,-5 4,-4.2 4,-2.2 C4,-0.4 2.2,0.4 0,0.4 C-2.2,0.4 -4,-0.4 -4,-2.2'), 0.8, '#c08b42')
  stroke(c, svg('M-6.4,-5 C-5,-7 -2.6,-8 0,-8'), 1.4, '#fff3cc')
}
/** Капелюх на спині збоку: криси ребром, тулія назад (ліворуч) */
export function hatSide(c: Ctx) {
  shape(c, svg('M-1,-9 C-8,-8.6 -10.4,-4 -10,1 C-9.6,6.4 -6,9 0,8.6Z'), straw(c), STRAW_INK, 1.5)
  stroke(c, svg('M-5.6,-6.6 C-7.6,-3 -7.4,4 -4.6,7.4 M-8.6,-2 C-6,-1.4 -3,-1.6 -1,-2 M-8.4,3 C-6,3 -3,3 0,2.6'), 0.8, '#c08b42')
  stroke(c, svg('M-2.4,-9 C-4.4,-4 -4,4 -1.4,8.8'), 3, '#5f2a22')
  stroke(c, svg('M-2.4,-9 C-4.4,-4 -4,4 -1.4,8.8'), 1.8, '#c5553c')
  shape(c, svg('M0.6,-17.6 C3.6,-12 4,8 1.6,16 C-0.6,18 -3,16.4 -3.2,13 C-1.6,4 -2,-8 -3.4,-14 C-3.6,-17.4 -1.2,-19.4 0.6,-17.6Z'), straw(c), STRAW_INK, 1.6)
  stroke(c, svg('M-1.6,-14.6 C0.6,-8 0.6,6 -1,13.6'), 0.9, '#b98238')
}
/** Вузлик-бант фартуха; tail — хитання стрічок */
export function bow(c: Ctx, tail: number, size = 1) {
  const ink = '#15322a'
  const color = '#3c7558'
  c.save()
  c.scale(size, size)
  for (const s of [-1, 1]) {
    c.save()
    c.rotate(tail * 0.6 + s * -0.1)
    shape(c, s < 0 ? svg('M-1.6,0 C-4.4,4 -5.4,9 -6.8,13 L-4.4,12.4 L-2.6,14 C-1.6,9 0,5 0.6,1Z') : svg('M1.6,0 C3.6,4 4.4,9 5.8,12.4 L3.6,12.2 L2,14 C1,9 -0.4,5 -0.6,1Z'), color, ink, 1.3)
    c.restore()
  }
  shape(c, svg('M0,0 C-3,-5 -9.6,-6 -10.4,-2.4 C-11,2 -4,3.4 0,0.6Z'), color, ink, 1.4)
  shape(c, svg('M0,0 C3,-5 9.6,-6 10.4,-2.4 C11,2 4,3.4 0,0.6Z'), color, ink, 1.4)
  stroke(c, svg('M-2,-0.6 C-4.4,-2 -6.6,-2.6 -8.4,-2 M2,-0.6 C4.4,-2 6.6,-2.6 8.4,-2'), 0.9, '#1f4a38')
  shape(c, svg('M-2.2,-2.2 C-0.8,-3 0.8,-3 2.2,-2.2 C2.8,-0.6 2.8,1 2,2.2 C0.8,3 -0.8,3 -2,2.2 C-2.8,1 -2.8,-0.6 -2.2,-2.2Z'), '#4d8a69', ink, 1.3)
  c.restore()
}
