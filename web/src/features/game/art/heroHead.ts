import { glow, type Ctx } from './ink'
import { blush, edge, eye, once, paint, rosette, shape, stroke, svg, tone } from './rig'

/** Голова героїні. Центр — (0,0), підборіддя ≈ (0,19); висота з волоссям ≈ 42, зверху ще гулька */

export const SKIN = '#f7cda8'
export const HAIR = '#a04c2a'
const HAIR_INK = edge(HAIR)
const SKIN_INK = '#8c4a35'
const [HAIR_DARK, HAIR_LIGHT] = tone(HAIR)
const SKIN_SHADE = '#e3a07a'

export interface HeadLook {
  /** Кліпання 0…1 */
  open: number
  lookX: number
  lookY: number
  mood: 'calm' | 'focus' | 'joy'
  /** Хитання волосся (радіани) */
  sway: number
  /** Підскок гульки */
  bounce: number
}

const hairPaint = once((c: Ctx) => {
  const g = c.createLinearGradient(-14, -24, 16, 18)
  g.addColorStop(0, '#c46a3a')
  g.addColorStop(0.4, HAIR)
  g.addColorStop(1, '#74321f')
  return g
})
const skinPaint = once((c: Ctx) => glow(c, -5, -3, 27, '#ffe0c0', SKIN, '#eeb489'))

function bun(c: Ctx, x: number, y: number, sway: number, bounce: number) {
  c.save()
  c.translate(x, y + bounce)
  c.rotate(sway * 0.7)
  const p = svg('M-6.5,4 C-11.5,1 -11.8,-6 -8,-9.5 C-6.5,-13.5 -1,-15.4 3,-13.6 C8,-13.8 11.6,-9 10.6,-4.6 C12,0 8.6,4.6 5,5 C1,6.6 -3,6.4 -6.5,4Z')
  // неслухняні пасма
  const wild = svg('M-9.8,-5 C-12.4,-6.6 -13.4,-9 -13,-12 C-11.6,-9.6 -9.6,-8.6 -6.6,-9Z M5,-13 C8,-14.4 9.4,-16 9.8,-18.4 C11.6,-15.6 11,-12.4 8.6,-9.6Z M-3,-13 C-3.6,-15.4 -5.2,-17 -7.6,-17.4 C-5,-19 -1,-17.6 1,-13.4Z M10,-5 C12.6,-4.6 14,-3 14.4,-0.6 C12.4,-1.6 10.6,-1.4 9.4,0Z')
  shape(c, wild, HAIR, HAIR_INK, 1.4)
  shape(c, p, hairPaint(c), HAIR_INK)
  stroke(c, svg('M-7.6,1 C-9,-5 -4,-10.6 2,-10 C7,-9.4 8,-4 4.4,-1.6 C1,0.6 -3,-1 -2.4,-4 C-2,-6 1,-6.6 2.4,-5 M-4,4.4 C0,4.6 6.6,2.6 8.6,-2 M-6.6,-8 C-4,-11.6 0,-12.6 3,-12'), 1, HAIR_DARK)
  stroke(c, svg('M-6.4,-4.6 C-5.6,-8 -2.6,-10.2 0.4,-10.8 M-1,2.6 C2,2.6 4.6,1.4 6,-0.4'), 1.5, HAIR_LIGHT)
  // резинка
  stroke(c, svg('M-6,4.2 C-2.5,6.6 2.5,6.8 5.6,5'), 3.4, '#2a3f38')
  stroke(c, svg('M-6,4 C-2.5,6.3 2.5,6.5 5.6,4.8'), 1.9, '#5fa07f')
  c.restore()
}

/** Пасмо, що гойдається: pivot угорі */
function lock(c: Ctx, x: number, y: number, rot: number, flip: number, size = 1) {
  c.save()
  c.translate(x, y)
  c.scale(flip * size, size)
  c.rotate(rot * flip)
  shape(c, svg('M-2.4,-5 C-4.6,0 -4.4,7 -1.6,11.4 C-0.8,13.2 0.6,14.4 2.4,15 C1.4,12.8 1.7,11 2.3,8.6 C3.2,5 3.2,0 2.2,-4.6Z'), HAIR, HAIR_INK, 1.4)
  stroke(c, svg('M-1.6,-2 C-2.4,3 -1.6,8 0.6,12 M0.8,-3 C1.2,2 0.4,6 0.6,8.6'), 0.8, HAIR_DARK)
  c.restore()
}

function freckles(c: Ctx, dots: readonly (readonly [number, number])[]) {
  c.fillStyle = 'rgba(176,94,58,.75)'
  c.beginPath()
  for (const [x, y] of dots) {
    c.moveTo(x + 0.62, y)
    c.arc(x, y, 0.62, 0, 7)
  }
  c.fill()
}

function brow(c: Ctx, x: number, y: number, side: number, mood: HeadLook['mood'], w = 1) {
  c.save()
  c.translate(x, y - (mood === 'joy' ? 1.4 : 0))
  c.scale(side * w, 1)
  c.rotate(mood === 'focus' ? -0.02 : 0.2)
  paint(c, svg('M-3.6,0.6 C-1.6,-1.6 1.8,-2 4.4,-0.1 C1.8,-0.6 -1,-0.2 -3.2,1.6 C-3.8,1.7 -4,1.1 -3.6,0.6Z'), '#7a3520')
  c.restore()
}
function mouth(c: Ctx, x: number, y: number, mood: HeadLook['mood'], k = 1) {
  c.save()
  c.translate(x, y)
  c.scale(k, 1)
  if (mood === 'joy') {
    const p = svg('M-4.4,-1.4 C-2,-0.7 2,-0.7 4.4,-1.4 C4.2,2.6 2,4.4 0,4.4 C-2,4.4 -4.2,2.6 -4.4,-1.4Z')
    paint(c, p, '#8e2f33')
    paint(c, svg('M-2.6,2.7 C-1.4,1.4 1.4,1.4 2.6,2.7 C1.7,4 0.9,4.4 0,4.4 C-0.9,4.4 -1.7,4 -2.6,2.7Z'), '#f08a86')
    paint(c, svg('M-3.9,-1.2 C-2,-0.7 2,-0.7 3.9,-1.2 L3.5,0.3 C1.6,0.8 -1.6,0.8 -3.5,0.3Z'), '#fffaf0')
    stroke(c, p, 1.1, '#6b2a28')
  } else if (mood === 'focus') {
    stroke(c, svg('M-2,0.2 C-0.8,1 1,0.9 2.2,-0.2'), 1.3, '#a1463c')
  } else {
    stroke(c, svg('M-3.3,-0.7 C-1.7,1.6 1.7,1.6 3.3,-0.7'), 1.35, '#97403a')
    stroke(c, svg('M-4,-1.1 L-3,-0.5 M4,-1.1 L3,-0.5'), 1, '#97403a')
    stroke(c, svg('M-1.1,2.5 C-0.4,2.9 0.4,2.9 1.1,2.5'), 0.9, 'rgba(200,100,80,.6)')
  }
  c.restore()
}

function ear(c: Ctx, x: number, y: number, flip: number) {
  c.save()
  c.translate(x, y)
  c.scale(flip, 1)
  shape(c, svg('M1.5,-4.4 C-3,-6 -5,-2 -3.6,1.4 C-2.8,4 -0.6,5.4 1.6,4Z'), SKIN, SKIN_INK, 1.4)
  stroke(c, svg('M-0.2,-2.6 C-2.6,-2.6 -2.6,1 -0.6,2.2'), 1, SKIN_SHADE)
  c.restore()
}

export function headDown(c: Ctx, h: HeadLook) {
  bun(c, 4.5, -23, h.sway, h.bounce)
  shape(c, svg('M0,-23.4 C13.5,-23.4 21,-14.6 21,-4 C21,2 18.6,7 15.4,11 C6,17 -6,17 -15.4,11 C-18.6,7 -21,2 -21,-4 C-21,-14.6 -13.5,-23.4 0,-23.4Z'), HAIR_DARK, HAIR_INK)
  ear(c, -17.4, 4.6, 1)
  ear(c, 17.4, 4.6, -1)
  const face = svg('M-16.4,-4 C-17.2,3.6 -16,9.4 -11.4,14 C-7.6,17.6 -3.4,19.4 0,19.4 C3.4,19.4 7.6,17.6 11.4,14 C16,9.4 17.2,3.6 16.4,-4 C16,-14 9,-19 0,-19 C-9,-19 -16,-14 -16.4,-4Z')
  shape(c, face, skinPaint(c), SKIN_INK, 1.6)
  // тінь від волосся на чолі й під вилицею
  paint(c, svg('M-16.6,-3 C-15.4,-1.6 -13.4,0.4 -12,0.8 C-11.2,-2.2 -10,-4 -8.4,-5.6 C-7.4,-3.8 -6.2,-2.8 -4.6,-2.2 C-1,-5.4 3,-11 5.4,-17.6 C8.6,-11 11.6,-5 12.8,0.4 C14.4,-0.2 15.8,-1.4 16.6,-3 L14,-16 L-13,-16Z'), 'rgba(205,120,80,.42)')
  blush(c, -11, 9, 6)
  blush(c, 11, 9, 6)
  freckles(c, [[-12.6, 7.6], [-10.2, 8.8], [-8, 7.4], [-11.4, 10.6], [12.6, 7.6], [10.2, 8.8], [8, 7.4], [11.4, 10.6]])
  for (const s of [-1, 1]) eye(c, s * 7.7, 3, { rx: 4.1, ry: 5, open: h.open, lx: h.lookX, ly: h.lookY, out: s, smile: h.mood === 'joy', iris: '#5d7f3c' })
  stroke(c, svg('M-1.2,9 C-0.4,10 1,9.9 1.6,8.8'), 1.2, '#c8714f')
  mouth(c, 0, 13.6, h.mood)

  lock(c, -17.6, 0, h.sway + 0.02, 1, 1.02)
  lock(c, 17.8, 0, h.sway - 0.02, -1, 0.86)
  shape(c, svg('M4.4,-20.8 C12,-23.4 19.4,-16 20.6,-7 C21.2,-2 20.8,2 19.2,5.6 C17.8,2.6 16.8,-0.8 15.8,-4.4 C15,-3 14,-2.2 12.8,-1.8 C12,-7 9,-13 4.4,-20.8Z'), hairPaint(c), HAIR_INK, 1.5)
  shape(c, svg('M6.6,-20.6 C-2,-26 -14.6,-21.6 -19,-12 C-21.6,-6.4 -21.6,0 -19.4,5.4 C-17.6,2 -16.6,-1 -15.4,-5 C-14.4,-3 -13.4,-1.9 -12,-1.2 C-11.4,-4 -10.2,-6 -8.4,-7.8 C-7.8,-6 -6.6,-4.9 -4.8,-4.2 C-1.4,-8 3.4,-12.4 6.6,-20.6Z'), hairPaint(c), HAIR_INK, 1.5)
  stroke(c, svg('M3.6,-20.4 C-5,-20 -13,-14 -15.4,-5.4 M4.4,-19.4 C-1,-17.6 -6.6,-13 -8.4,-8 M1,-22 C-8,-22.4 -16,-15 -18.4,-5 M7.4,-19.6 C12.6,-16 15.4,-10 15.8,-4.6 M9.4,-20.4 C15,-18 18.6,-11 18.8,-3'), 0.9, HAIR_DARK)
  // блиск
  stroke(c, svg('M-14.6,-12.6 C-12.6,-16 -9.6,-18.4 -6.4,-19.4 M-10.4,-11.4 C-9,-13.6 -7,-15.6 -4.8,-16.8'), 1.8, '#dc8c58')
  stroke(c, svg('M12.6,-16.4 C14.4,-14.8 15.8,-12.6 16.6,-10.2'), 1.4, '#cc7a48')
  brow(c, -7.8, -4.6, -1, h.mood)
  brow(c, 7.8, -4.6, 1, h.mood)
  rosette(c, -15.4, -14.6, 6.4, '#8fc7a8', '#ea8f9c', h.sway * 0.5)
}

/** Три чверті праворуч */
export function headSide(c: Ctx, h: HeadLook) {
  bun(c, -6.5, -23, h.sway - 0.25, h.bounce)
  shape(c, svg('M0,-23.4 C12,-23.6 18.6,-16 18.4,-6 C18.4,0 17,4 14,8 L-2,15 C-5,16.4 -9,16 -11.4,14 C-16.6,10 -21,3.6 -21.6,-3 C-22,-14.6 -12.6,-23.2 0,-23.4Z'), hairPaint(c), HAIR_INK)
  stroke(c, svg('M-20,-2 C-19.6,-10 -14,-17.6 -6,-20 M-19.8,3 C-17.4,-6 -12,-13 -3.6,-17 M-16.4,8.4 C-15,5 -14,2 -13.4,-3 M-11.6,12.6 C-10.8,10.6 -10.6,9 -10.6,7'), 0.9, HAIR_DARK)
  stroke(c, svg('M-18.6,-7 C-17.2,-12.4 -13.6,-16.8 -8.6,-18.8'), 2, '#dc8c58')
  const face = svg('M-7,-8 C-8,0 -7.6,8 -4.6,12.6 C-1.4,17 3,19.4 7.4,19.2 C11.4,18.9 14.4,16 15.8,12.4 C16.6,10.8 18,9.6 18.1,7.6 C18.2,5.4 17.2,3.8 17.4,1.6 C17.7,-1.6 17.2,-5 16,-8.6 C13.4,-15.6 7,-18.6 1,-17.4 C-4,-16.4 -6.4,-13 -7,-8Z')
  shape(c, face, skinPaint(c), SKIN_INK, 1.6)
  paint(c, svg('M-7,-4 C-5.4,-1 -3.6,0.4 -2,0.6 C-1.6,-2.4 -0.4,-4.4 1.4,-5.8 C2.2,-4 3.6,-2.8 5.6,-2.4 C9,-5.4 12.4,-9.4 13.8,-13 L16.4,-6 L14,-17 L-6,-17Z'), 'rgba(205,120,80,.4)')
  blush(c, 2.4, 9.6, 5.8)
  blush(c, 15.2, 9.4, 3.2)
  freckles(c, [[0.4, 8], [2.8, 9.2], [4.8, 7.8], [2, 11], [14.4, 8], [15.4, 9.4]])
  eye(c, 4.6, 3.6, { rx: 3.9, ry: 4.9, open: h.open, lx: 0.5 + h.lookX * 0.8, ly: h.lookY, out: -1, lash: 0.75, smile: h.mood === 'joy', iris: '#5d7f3c' })
  eye(c, 13.7, 3.6, { rx: 2.7, ry: 4.6, open: h.open, lx: 0.4 + h.lookX * 0.8, ly: h.lookY, out: 1, lash: 0.5, smile: h.mood === 'joy', iris: '#5d7f3c' })
  stroke(c, svg('M11,8.6 C11.9,9.8 13.2,9.5 13.4,8.2'), 1.2, '#c8714f')
  mouth(c, 10.4, 13.4, h.mood, 0.86)

  ear(c, -7.6, 4.6, 1)
  lock(c, -8.4, 1, h.sway, 1, 1)
  shape(c, svg('M9.4,-20.4 C4,-25 -8,-23.4 -14,-15 C-14.6,-9 -13,-4 -9.6,0.4 C-8.8,-1.6 -7.8,-3 -6.4,-4.4 C-5.4,-2.4 -4,-1 -2,-0.4 C-1.6,-3.2 -0.4,-5.4 1.4,-7.2 C2.2,-5.4 3.6,-4.4 5.6,-4 C9,-7 11.4,-11 12,-15 C13.6,-12 15,-8.4 16.4,-4.4 C18.2,-8 18.8,-11 17,-15 C15.4,-18.4 12.8,-20.4 9.4,-20.4Z'), hairPaint(c), HAIR_INK, 1.5)
  stroke(c, svg('M9,-19.4 C2,-19.6 -5,-13 -6.4,-5 M10,-18.6 C5.6,-16.6 2,-12 1.4,-7.6 M6,-21.6 C-3,-22 -9.6,-14 -10,-4 M11,-18.8 C14,-16 15.6,-12.4 16,-8'), 0.9, HAIR_DARK)
  stroke(c, svg('M-6.6,-13 C-5,-16 -2.4,-18.2 0.6,-19 M-2,-11.4 C-0.8,-13.6 0.8,-15.2 2.8,-16.2'), 1.7, '#dc8c58')
  stroke(c, svg('M-14,11.6 C-15.6,13 -16,15 -17.6,16 M-11,14 C-11.6,16 -11.4,17.6 -12.8,19'), 1.1, HAIR_INK)
  brow(c, 4.8, -4, -1, h.mood)
  brow(c, 13.8, -4, 1, h.mood, 0.62)
  rosette(c, -11.6, -11.6, 6.4, '#8fc7a8', '#ea8f9c', h.sway * 0.5)
}

/** Спиною до нас */
export function headUp(c: Ctx, h: HeadLook) {
  ear(c, -18.4, 4, 1)
  ear(c, 18.4, 4, -1)
  lock(c, -17.6, 3, h.sway, 1, 0.8)
  lock(c, 17.6, 3, h.sway, -1, 0.8)
  const skull = svg('M0,-23.4 C13.5,-23.4 21,-14.6 21,-4 C21,3 17,9 11.6,12.6 C9.6,14 8,13.4 6,15.2 C4.4,14.4 2.4,16.6 0.4,15.4 C-2,16.8 -4.2,14.4 -6,15.4 C-8,13.6 -9.6,14 -11.6,12.6 C-17,9 -21,3 -21,-4 C-21,-14.6 -13.5,-23.4 0,-23.4Z')
  shape(c, skull, hairPaint(c), HAIR_INK)
  // волосся зібране вгору, до гульки
  stroke(c, svg('M-16.8,5 C-15.4,-4 -10,-12.6 -1.6,-17.4 M-10.4,12 C-10.6,0 -7,-10 0,-16.6 M-4.4,13.6 C-5.4,4 -3.6,-7 1.6,-16 M3,13.8 C5,4 5,-7 3.4,-16 M9,12.6 C11.4,2 10,-9 5,-16.4 M16,6 C16.8,-4 13.4,-12.6 6.6,-17.4 M-20.2,-4 C-17,-12 -11,-17 -3,-19'), 1, HAIR_DARK)
  stroke(c, svg('M-15.8,-1.6 C-13.6,-7.4 -10.2,-12 -5.8,-15.2 M-10.4,4 C-9.4,-2.4 -7.2,-7.6 -4,-12 M9,-2.6 C8.8,-6.6 7.6,-10.4 5.8,-13.4'), 1.9, '#cf7c4a')
  stroke(c, svg('M-3,15 C-3.4,17.6 -5,18 -4.6,20.4 M4.6,14.6 C5.6,16.4 5,18 6.4,19.4'), 1, HAIR_INK)
  bun(c, 1.6, -18.6, h.sway, h.bounce)
  rosette(c, 13.4, -12.8, 6.4, '#8fc7a8', '#ea8f9c', h.sway * 0.5)
}
