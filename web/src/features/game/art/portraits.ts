import type { Ctx } from './ink'
import { headDown } from './heroHead'
import { head as keeperHead } from './keeper'
import { blush, dot, edge, eye, once, paint, rosette, shape, stroke, svg, tone } from './rig'

/** Покупці на картках замовлень: шість різних людей. Голова — як у героїні: центр (0,0), підборіддя ≈ 19. */

const FACE = 'M-16.4,-4 C-17.2,3.6 -16,9.4 -11.4,14 C-7.6,17.6 -3.4,19.4 0,19.4 C3.4,19.4 7.6,17.6 11.4,14 C16,9.4 17.2,3.6 16.4,-4 C16,-14 9,-19 0,-19 C-9,-19 -16,-14 -16.4,-4Z'
const WIDE = 'M-17,-4 C-18,4 -17.4,10.6 -13,15 C-9,18.6 -4,19.6 0,19.6 C4,19.6 9,18.6 13,15 C17.4,10.6 18,4 17,-4 C16,-14 9,-19 0,-19 C-9,-19 -16,-14 -17,-4Z'
const BODY = 'M-8,16 C-9,21 -13,23 -20,25 C-29,27.4 -33,33 -34,46 L34,46 C33,33 29,27.4 20,25 C13,23 9,21 8,16Z'

interface Skin { base: string; ink: string; cheek: string }
const FAIR: Skin = { base: '#f8d0ac', ink: '#94503a', cheek: '235,110,95' }
const WARM: Skin = { base: '#eeb48a', ink: '#80432c', cheek: '220,90,70' }
const BROWN: Skin = { base: '#a9683f', ink: '#4b2519', cheek: '205,70,55' }

function skinHead(c: Ctx, s: Skin, path = FACE, ears = true) {
  const [dark, pale] = tone(s.base)
  if (ears) {
    for (const k of [-1, 1]) {
      c.save()
      c.scale(k, 1)
      shape(c, svg('M15,-0.6 C19.4,-3.4 21.6,0.4 20.4,4.4 C19.6,7.6 17,9 15,7.8Z'), s.base, s.ink, 1.4)
      stroke(c, svg('M17,1.2 C19,0.6 19,4 17.4,5.4'), 0.9, dark)
      c.restore()
    }
  }
  const g = c.createLinearGradient(-12, -14, 13, 18)
  g.addColorStop(0, pale)
  g.addColorStop(0.5, s.base)
  g.addColorStop(1, dark)
  shape(c, svg(path), g, s.ink, 1.6)
  blush(c, -10.6, 9, 6, s.cheek)
  blush(c, 10.6, 9, 6, s.cheek)
}
function neck(c: Ctx, s: Skin) {
  paint(c, svg('M-5.4,12 L5.4,12 L6.4,25 C3,29 -3,29 -6.4,25Z'), tone(s.base)[0])
}
function body(c: Ctx, color: string) {
  const [dark, pale] = tone(color)
  const g = c.createLinearGradient(-26, 22, 26, 48)
  g.addColorStop(0, pale)
  g.addColorStop(0.35, color)
  g.addColorStop(1, dark)
  shape(c, svg(BODY), g, edge(color), 1.8)
}
function nose(c: Ctx, s: Skin, big = false) {
  stroke(c, big ? svg('M-2.4,7.4 C-2.6,10.4 2.6,10.4 2.4,7.4') : svg('M-1.3,8.6 C-0.5,9.8 1,9.7 1.6,8.5'), big ? 1.5 : 1.25, tone(s.base)[0])
}
function smile(c: Ctx, kind: 'soft' | 'open' | 'grin', ink: string, y = 13) {
  c.save()
  c.translate(0, y)
  if (kind === 'soft') stroke(c, svg('M-3.8,-0.8 C-1.8,1.8 1.8,1.8 3.8,-0.8 M-4.6,-1.2 L-3.4,-0.6 M4.6,-1.2 L3.4,-0.6'), 1.4, ink)
  else {
    const p = svg('M-5,-1.6 C-2.4,-0.8 2.4,-0.8 5,-1.6 C4.6,2.8 2.4,4.4 0,4.4 C-2.4,4.4 -4.6,2.8 -5,-1.6Z')
    paint(c, p, '#8a2f33')
    paint(c, svg('M-4.4,-1.4 C-2.4,-0.8 2.4,-0.8 4.4,-1.4 L4,0.4 C2,1 -2,1 -4,0.4Z'), '#fffaf0')
    if (kind === 'grin') stroke(c, svg('M0.6,-0.8 L0.6,0.7'), 1.5, '#8a2f33')
    paint(c, svg('M-2.6,2.8 C-1.4,1.6 1.4,1.6 2.6,2.8 C1.6,4 -1.6,4 -2.6,2.8Z'), '#f08a86')
    stroke(c, p, 1.1, ink)
  }
  c.restore()
}
function brows(c: Ctx, color: string, y = -4.8, w = 1.7) {
  for (const k of [-1, 1]) {
    c.save()
    c.translate(0, y)
    c.scale(k, 1)
    stroke(c, svg('M3.8,0.2 C5.8,-1.6 9.4,-1.6 12,0.6'), w, color)
    c.restore()
  }
}
const eyes = (c: Ctx, iris: string, lash: number, rx = 3.6, ry = 4.4, smiling = false) => {
  for (const s of [-1, 1]) eye(c, s * 7.5, 3, { rx, ry, open: 1, out: s, lash, iris, smile: smiling })
}
const ring = (c: Ctx, x: number, y: number, r: number, w: number, color: string) => {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.stroke()
}
const hairGrad = (a: string, b: string, d: string) => once((c: Ctx) => {
  const g = c.createLinearGradient(-16, -24, 18, 20)
  g.addColorStop(0, a)
  g.addColorStop(0.45, b)
  g.addColorStop(1, d)
  return g
})

// ---------- 0: студентка з темним каре й окулярами ----------
const inky = hairGrad('#5a5f8e', '#33355c', '#1f1f3a')
function student(c: Ctx) {
  const ink = '#171428'
  shape(c, svg('M0,-24 C15,-24 23.4,-14 23,0 C22.8,9 23.4,14 25,19 C18,22.6 12,20 9,16 L-9,16 C-12,20 -18,22.6 -25,19 C-23.4,14 -22.8,9 -23,0 C-23.4,-14 -15,-24 0,-24Z'), inky(c), ink, 1.9)
  neck(c, FAIR)
  body(c, '#f0bd4f')
  // капюшон дощовика
  shape(c, svg('M-9,17 C-17,17.6 -20,23 -17,28 C-10,33 -3,34 0,40 C3,34 10,33 17,28 C20,23 17,17.6 9,17 C7,24 3,27 0,30 C-3,27 -7,24 -9,17Z'), '#f8d67e', edge('#c98a2c'), 1.5)
  stroke(c, svg('M0,38 L0,46 M-13,28 C-9,30 -6,31.4 -3.4,34 M13,28 C9,30 6,31.4 3.4,34'), 1, '#b9802c')
  skinHead(c, FAIR, FACE, false)
  eyes(c, '#6b4a34', 0.6)
  nose(c, FAIR)
  smile(c, 'soft', '#96403a')
  shape(c, svg('M0,-24 C15,-24 22.6,-15 22.4,-2 C22,6 21,12 18.6,17 C16,12 16.4,4 15.6,-4 C9,-3 -3,-4.6 -9.6,-11 C-10.6,-7 -13,-4.6 -15.6,-3.4 C-16.4,4 -16,12 -18.6,17 C-21,12 -22,6 -22.4,-2 C-22.6,-15 -15,-24 0,-24Z'), inky(c), ink, 1.7)
  stroke(c, svg('M-8.8,-13 C-2,-7.6 8,-6.6 15,-7.4 M-7,-17 C0,-11.6 9,-10.6 17,-12 M-18.4,-6 C-19.6,2 -19.4,8 -18.6,13 M18.6,-4 C19.6,3 19.4,8 18.6,13'), 1, '#1f1f3a')
  stroke(c, svg('M-15.6,-13.6 C-12.6,-18 -8,-20.4 -3,-20.8 M-17.6,-8 C-17.4,-9.4 -17,-10.4 -16.6,-11.4'), 2, '#8f96c8')
  for (const s of [-1, 1]) {
    dot(c, s * 7.6, 3.2, 6, 6, 'rgba(230,248,250,.18)')
    ring(c, s * 7.6, 3.2, 6, 1.6, '#c4503f')
  }
  stroke(c, svg('M-1.7,2.4 C-0.6,1.4 0.6,1.4 1.7,2.4'), 1.5, '#c4503f')
  stroke(c, svg('M-11.6,1.2 C-11,-0.4 -9.8,-1.2 -8.4,-1.4 M3.6,1.2 C4.2,-0.4 5.4,-1.2 6.8,-1.4'), 1.1, 'rgba(255,255,255,.85)')
}

// ---------- 1: бородань у шапці ----------
const ginger = hairGrad('#dd8b4b', '#b8622f', '#7d3a20')
function beard(c: Ctx) {
  const ink = '#4c2116'
  neck(c, WARM)
  body(c, '#4e7486')
  stroke(c, svg('M-26,30 L-22,46 M-16,26 L-12,46 M16,26 L12,46 M26,30 L22,46 M-32,36 C-12,33 12,33 32,36'), 2.2, 'rgba(230,120,70,.75)')
  stroke(c, svg('M-21,28 L-17,46 M21,28 L17,46 M-33,41 C-12,38 12,38 33,41'), 1, 'rgba(255,240,210,.7)')
  skinHead(c, WARM, WIDE)
  eyes(c, '#4f7f95', 0, 3, 3.6)
  shape(c, svg('M-17.4,-1 C-16,3 -14.6,6.4 -11.6,8.2 C-8,9 -4,8.6 0,10.6 C4,8.6 8,9 11.6,8.2 C14.6,6.4 16,3 17.4,-1 C19.4,8 18.4,17 13,22.6 C10.6,23.6 9,26.4 5.6,26.4 C3.4,28.4 -3.4,28.4 -5.6,26.4 C-9,26.4 -10.6,23.6 -13,22.6 C-18.4,17 -19.4,8 -17.4,-1Z'), ginger(c), ink, 1.7)
  paint(c, svg('M-4.4,14 C-2,15.2 2,15.2 4.4,14 C3.6,18.4 -3.6,18.4 -4.4,14Z'), '#8a2f33')
  paint(c, svg('M-3.6,14.2 C-1.6,15 1.6,15 3.6,14.2 L3.2,15.6 C1.4,16.2 -1.4,16.2 -3.2,15.6Z'), '#fffaf0')
  shape(c, svg('M0,9.8 C-3,8 -7.4,9 -10.4,12.6 C-7.6,13.8 -3,14.4 0,12.6 C3,14.4 7.6,13.8 10.4,12.6 C7.4,9 3,8 0,9.8Z'), '#c8733a', ink, 1.3)
  stroke(c, svg('M-13.6,11 C-13,16 -11,19 -9,21 M-7,17 C-6.4,20 -5,22.4 -3.4,24 M13.6,11 C13,16 11,19 9,21 M7,17 C6.4,20 5,22.4 3.4,24 M0,20 L0,24.6'), 1.1, '#7d3a20')
  stroke(c, svg('M-15.4,8 C-15,12 -13.8,15 -12.4,17'), 1.5, '#eda868')
  nose(c, WARM, true)
  brows(c, '#9a4d26', -3.6, 2.6)
  // плетена шапка
  shape(c, svg('M-18.4,-8 C-21,-22 -12,-30 0,-30 C12,-30 21,-22 18.4,-8Z'), '#c9503d', '#4f1a1c', 1.9)
  stroke(c, svg('M-13,-11 C-14.6,-18 -11,-25 -6,-29 M-6.4,-11 C-7.4,-18 -5.4,-25 -2.6,-29.6 M0,-11 L0,-30 M6.4,-11 C7.4,-18 5.4,-25 2.6,-29.6 M13,-11 C14.6,-18 11,-25 6,-29'), 1.2, '#922f2c')
  stroke(c, svg('M-14.6,-18 C-13,-23 -10,-26 -7,-27.4'), 1.8, '#ee9078')
  shape(c, svg('M-19,-13.6 C-8,-16.6 8,-16.6 19,-13.6 C20.4,-10.6 20,-8.4 19,-6.6 C8,-9.6 -8,-9.6 -19,-6.6 C-20,-8.4 -20.4,-10.6 -19,-13.6Z'), '#e37a5c', '#4f1a1c', 1.6)
  stroke(c, svg('M-15,-14 L-15.4,-8.2 M-11,-14.8 L-11.2,-9 M-7,-15.4 L-7.2,-9.4 M-3,-15.6 L-3,-9.6 M1,-15.6 L1,-9.6 M5,-15.5 L5,-9.5 M9,-15.1 L9.2,-9.2 M13,-14.4 L13.4,-8.6'), 1, '#a8402f')
}

// ---------- 2: бабуся зі срібними кучерями ----------
const silver = hairGrad('#ffffff', '#dcd8dc', '#a9a2b2')
const curls = once(() => {
  const p = new Path2D()
  for (const [x, y, r] of [[-18, -8, 7.4], [-20.4, 2, 6.4], [-19, 10.4, 5.4], [18, -8, 7.4], [20.4, 2, 6.4], [19, 10.4, 5.4], [-12.6, -17, 8], [12.6, -17, 8], [0, -20, 8.6], [4.6, -27, 6.4], [-4.4, -26.6, 6.4]]) {
    p.moveTo(x + r, y)
    p.arc(x, y, r, 0, 7)
  }
  return p
})
function granny(c: Ctx) {
  const ink = '#6a6072'
  stroke(c, curls(), 3.4, ink)
  paint(c, curls(), silver(c))
  neck(c, FAIR)
  body(c, '#9a7bb0')
  // шаль і брошка
  shape(c, svg('M-10,18 C-20,22 -31,27 -35,46 L-16,46 C-10,40 -4,36 0,33 C4,36 10,40 16,46 L35,46 C31,27 20,22 10,18 C7,25 3,28 0,30 C-3,28 -7,25 -10,18Z'), '#c9a8d4', '#54386a', 1.6)
  stroke(c, svg('M-27,32 C-19,29 -10,28 -3,32 M-31,39 C-22,35 -13,34 -6,36.6 M27,32 C19,29 10,28 3,32 M31,39 C22,35 13,34 6,36.6'), 1.1, '#8c68a0')
  rosette(c, 0, 31, 5.4, '#a6cfae', '#ef9aa4')
  skinHead(c, FAIR)
  stroke(c, svg('M-12.6,6 C-13.6,6.6 -14,7.4 -14.2,8.2 M12.6,6 C13.6,6.6 14,7.4 14.2,8.2 M-6.6,10.6 C-7.6,12 -7.6,13.6 -7,15 M6.6,10.6 C7.6,12 7.6,13.6 7,15'), 0.9, '#d09a78')
  eyes(c, '#5f8a9c', 0.6, 3.6, 4, true)
  brows(c, '#b4acb8', -2.6, 1.8)
  nose(c, FAIR)
  smile(c, 'soft', '#b03a48')
  for (const s of [-1, 1]) {
    dot(c, s * 18.4, 9.6, 2.3, 2.3, '#7a6a70')
    dot(c, s * 18.4, 9.4, 1.7, 1.7, '#fff6ea')
  }
  shape(c, svg('M-17.4,-3 C-20,-12 -12,-21 -5,-19 C-1,-23 6,-22 8,-18.6 C15,-19.6 20,-11 17.4,-3 C14.4,-3.4 12.4,-6 12.6,-9 C9.4,-7.4 6,-8.4 4.6,-11.4 C2,-8 -3,-7.8 -5.4,-11 C-7,-8 -10,-7 -12.4,-8.6 C-12.4,-5.6 -14.4,-3.4 -17.4,-3Z'), silver(c), ink, 1.5)
  stroke(c, svg('M-14,-8 C-13.6,-12 -10.6,-14.4 -8,-13 M-4,-13.6 C-2.6,-17 1.4,-17 2.6,-14 M6.4,-12 C7.6,-15.4 11.6,-15 12.4,-12 M-6,-27.6 C-7.4,-25.6 -6,-22.6 -3,-23 M5,-29 C8,-28.4 8.4,-25 5.6,-23.8 M-20.6,-9 C-18.6,-11.6 -15,-10 -15.6,-7 M20.6,-9 C18.6,-11.6 15,-10 15.6,-7 M-22.6,2 C-21,-0.6 -18,0.6 -18.4,3 M22.6,2 C21,-0.6 18,0.6 18.4,3'), 1.1, '#a59cae')
}

// ---------- 3: жінка з пишними кучерями й пов'язкою ----------
const cocoa = hairGrad('#6e4336', '#43261f', '#2a1614')
const puff = once(() => {
  const p = new Path2D()
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (0.83 + (i / 14) * 1.34)
    const [x, y, r] = [Math.cos(a) * 20.6, -5 + Math.sin(a) * 18, 7 + (i % 3) * 0.8]
    p.moveTo(x + r, y)
    p.arc(x, y, r, 0, 7)
  }
  p.moveTo(20, -6)
  p.arc(0, -6, 20, 0, 7)
  return p
})
function curly(c: Ctx) {
  const ink = '#1d0e0e'
  stroke(c, puff(), 3.6, ink)
  paint(c, puff(), cocoa(c))
  stroke(c, svg('M-25,-6 C-23,-9 -20,-7 -21.6,-4.4 M-22,-16 C-19,-19 -16,-16 -18,-13.6 M-13,-25 C-9.4,-26.6 -8,-23 -10.6,-21.4 M12,-25 C15.6,-23.6 14,-20 11.4,-20.8 M21,-16 C23.6,-13 20.6,-10.4 18.6,-12.4 M25,-5 C25.6,-1.6 22,-1 21.4,-3.4 M-24,4 C-21,2.6 -20,5.6 -21.6,7'), 1.5, '#8a5a48')
  neck(c, BROWN)
  body(c, '#d9663f')
  shape(c, svg('M-10,19 C-8,27 -4,31 0,31 C4,31 8,27 10,19 L14,21 C12,31 6,36 0,36 C-6,36 -12,31 -14,21Z'), '#f2c25a', '#7a4a20', 1.4)
  stroke(c, svg('M-25,34 l3,3 l3,-3 l3,3 l3,-3 M25,34 l-3,3 l-3,-3 l-3,3 l-3,-3'), 1.3, '#ffd9a0')
  skinHead(c, BROWN)
  eyes(c, '#8a4f28', 0.9)
  brows(c, '#2a1614', -5, 1.9)
  stroke(c, svg('M-2.2,8 C-2.4,10 2.4,10 2.2,8'), 1.4, '#6e3a26')
  smile(c, 'open', '#5a1f1f', 13.4)
  for (const s of [-1, 1]) {
    ring(c, s * 19.4, 12.6, 4.4, 2.8, '#7a4a20')
    ring(c, s * 19.4, 12.6, 4.4, 1.5, '#f5cb62')
  }
  shape(c, svg('M-17.4,-3.6 C-16,-9.6 -10,-13.6 0,-13.6 C10,-13.6 16,-9.6 17.4,-3.6 L19.4,-9 C17,-18 9,-22.6 0,-22.6 C-9,-22.6 -17,-18 -19.4,-9Z'), '#3f9c8a', '#14403a', 1.6)
  for (const [x, y] of [[-15.6, -10.4], [-10, -15.2], [-3, -17.8], [4.6, -17.6], [11.4, -14.4], [16, -9.4]]) dot(c, x, y, 1.3, 1.3, '#f8df9a')
  shape(c, svg('M6,-20.6 C4,-26.6 9,-30.6 12,-27.2 C12.6,-24.6 10.6,-22 8.6,-20.6 C12,-22 17,-22.6 17.4,-19.2 C17,-15.6 11,-15.6 8,-18.2Z'), '#56b5a1', '#14403a', 1.4)
}

// ---------- 4: хлопчик у кепці ----------
const blond = hairGrad('#ffe49a', '#eebd5c', '#b97e35')
function boy(c: Ctx) {
  const ink = '#6b4220'
  shape(c, svg('M-17,-8 C-24,-4 -22,4 -24,8 C-20,9 -19.6,13 -16,13 L16,13 C19.6,13 20,9 24,8 C22,4 24,-4 17,-8Z'), blond(c), ink, 1.7)
  neck(c, FAIR)
  body(c, '#f5efe0')
  // смугаста футболка й шлейки
  stroke(c, svg('M-30,32 C-12,36 12,36 30,32 M-33,39 C-12,43 12,43 33,39 M-22,26 C-8,31 8,31 22,26'), 2.8, '#4f93b5')
  shape(c, svg('M-19,25 L-13,23.4 L-9,46 L-16,46Z'), '#3f6f58', '#16302a', 1.3)
  shape(c, svg('M19,25 L13,23.4 L9,46 L16,46Z'), '#3f6f58', '#16302a', 1.3)
  skinHead(c, FAIR)
  for (const [x, y] of [[-11, 7.6], [-8.6, 9], [-6.4, 7.8], [-2, 5.6], [2, 5.8], [11, 7.6], [8.6, 9], [6.4, 7.8]]) dot(c, x, y, 0.7, 0.7, 'rgba(190,105,62,.8)')
  eyes(c, '#4d8fb0', 0, 3.7, 4.6)
  nose(c, FAIR)
  smile(c, 'grin', '#8a3a34', 13.2)
  shape(c, svg('M-17.6,-5 C-16,-1.6 -15,-0.4 -13.4,0.8 C-13.4,-3 -12.4,-5 -10.6,-6.6 C-9.6,-4.4 -8.4,-3.4 -6.6,-2.6 C-6,-5.4 -4.4,-7.4 -2,-8.8 C-1,-6.4 1,-5 3,-4.4 C3,-6.8 4,-8.4 6,-9.4 C7.4,-6.4 9.6,-4.6 12,-3.6 C12.4,-5.4 13.4,-6.4 14.6,-7 C15.4,-4 16.4,-2 17.6,-1.4 L18,-12 L-18,-12Z'), blond(c), ink, 1.4)
  brows(c, '#b97e35', -3.8, 1.7)
  // кепка
  shape(c, svg('M-18.6,-9 C-20.6,-21 -11,-28.6 0,-28.6 C11,-28.6 20.6,-21 18.6,-9 C8,-12 -8,-12 -18.6,-9Z'), '#3f8f7a', '#133b34', 1.9)
  shape(c, svg('M-8,-11.4 C-9,-20 -4,-27 0,-28.4 C4,-27 9,-20 8,-11.4 C3,-12.2 -3,-12.2 -8,-11.4Z'), '#f4ead0', '#133b34', 1.3)
  stroke(c, svg('M-15.6,-16 C-14.6,-20.6 -12,-23.6 -9.4,-25.2'), 1.8, '#8fd0b8')
  dot(c, 0, -28.6, 2.2, 1.5, '#133b34')
  rosette(c, 0, -20, 5, '#88bf8d', '#e58b78')
  shape(c, svg('M-19,-10 C-14,-14.4 -2,-15 6,-12.4 C10,-11 10,-8 6,-7.6 C-4,-8.6 -16,-6.6 -22.4,-3.4 C-25.6,-2.4 -25,-6.4 -19,-10Z'), '#e0784a', '#5f2a22', 1.6)
  stroke(c, svg('M-18,-8.4 C-12,-11.6 -4,-12.2 2,-11'), 1.2, '#f6b48c')
}

// ---------- 5: дівчина з косою, віночком і вишиванкою ----------
const wheat = hairGrad('#d9a05e', '#a96c38', '#6f401f')
const FLOWERS = [[-17.4, -11.4, 4.2, '#e6564a', '#fbe08a'], [-9.6, -17.6, 4.8, '#fff6e6', '#f2b93e'], [0, -20.4, 5.4, '#e6564a', '#3a2028'], [9.6, -17.6, 4.8, '#6f9fd6', '#fbe9a8'], [17.4, -11.4, 4.2, '#f6c456', '#a8612a']] as const
function wreath(c: Ctx) {
  const ink = '#4a2816'
  shape(c, svg('M0,-23.4 C13.5,-23.4 21,-14.6 21,-4 C21,3 18.6,9 15.4,13 L-15.4,13 C-18.6,9 -21,3 -21,-4 C-21,-14.6 -13.5,-23.4 0,-23.4Z'), wheat(c), ink, 1.9)
  neck(c, FAIR)
  body(c, '#fbf5e8')
  // вишивка
  shape(c, svg('M-8.4,18 C-7,24 -3.4,27 -2.6,28 L-2.6,46 L2.6,46 L2.6,28 C3.4,27 7,24 8.4,18 L12,20 C10,27 7.4,29.6 6.6,31 L6.6,46 L-6.6,46 L-6.6,31 C-7.4,29.6 -10,27 -12,20Z'), '#c8382f', '#651d1c', 1.1)
  stroke(c, svg('M-4.6,32 l4.6,4 l4.6,-4 M-4.6,38 l4.6,4 l4.6,-4 M-9,22 l2,3 l1,3 M9,22 l-2,3 l-1,3'), 1.2, '#fff3dc')
  stroke(c, svg('M-28,33 l3,3 l3,-3 l3,3 l3,-3 M28,33 l-3,3 l-3,-3 l-3,3 l-3,-3 M-30,40 l3,3 l3,-3 l3,3 l3,-3 M30,40 l-3,3 l-3,-3 l-3,3 l-3,-3'), 1.4, '#c8382f')
  skinHead(c, FAIR)
  eyes(c, '#4d7fa8', 0.9)
  nose(c, FAIR)
  smile(c, 'soft', '#b03c42')
  shape(c, svg('M0,-21 C-9,-22 -18,-15 -19.6,-4 C-20,0 -19.4,4 -18.2,6.6 C-16.4,3 -16,-2 -14,-5.6 C-9,-7 -3,-11 0,-17 C3,-11 9,-7 14,-5.6 C16,-2 16.4,3 18.2,6.6 C19.4,4 20,0 19.6,-4 C18,-15 9,-22 0,-21Z'), wheat(c), ink, 1.5)
  stroke(c, svg('M-2,-18 C-6,-13 -12,-9.6 -16.6,-7.6 M2,-18 C6,-13 12,-9.6 16.6,-7.6'), 1, '#6f401f')
  brows(c, '#7d4a25', -3.8, 1.5)
  // коса через плече
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate(18.6 + Math.sin(i * 0.55) * 2.6, 12 + i * 5)
    c.scale(1.08 - i * 0.05, 1)
    shape(c, svg('M0,-4.4 C5,-5 7,-1 5,2.6 C3,4.4 1,4.4 0,5.4 C-1,4.4 -3,4.4 -5,2.6 C-7,-1 -5,-5 0,-4.4Z'), wheat(c), ink, 1.4)
    stroke(c, svg('M0,-3.6 L0,4.6 M-3.6,-2.6 C-2.4,-1 -1,0.6 -0.4,2.6 M3.6,-2.6 C2.4,-1 1,0.6 0.4,2.6'), 0.9, '#6f401f')
    c.restore()
  }
  // віночок
  stroke(c, svg('M-19.6,-9 C-14,-20 14,-20 19.6,-9'), 4, '#23493a')
  stroke(c, svg('M-19.6,-9 C-14,-20 14,-20 19.6,-9'), 2.2, '#5c9a64')
  for (const [x, y, a] of [[-18, -12, -1.4], [-6, -18.4, -1.2], [5, -18.6, -0.6], [17, -13.6, 0], [-13, -16, 2.6], [12, -16.4, 0.9]]) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    shape(c, svg('M0,0 C2,-4 6,-5 9,-4 C8,-0.6 4,1.6 0,0Z'), '#6bab6d', '#23493a', 1)
    c.restore()
  }
  for (const [x, y, r, col, mid] of FLOWERS) {
    const p = new Path2D()
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047
      const [px, py] = [x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52]
      p.moveTo(px + Math.cos(a) * r * 0.5, py + Math.sin(a) * r * 0.5)
      p.ellipse(px, py, r * 0.5, r * 0.36, a, 0, 7)
    }
    stroke(c, p, 1.8, edge(col))
    paint(c, p, col)
    dot(c, x, y, r * 0.3, r * 0.3, mid)
  }
}

// ---------- 6 і 7: сама героїня й крамар ----------
function hero(c: Ctx) {
  c.translate(0, 6)
  c.scale(0.92, 0.92)
  neck(c, FAIR)
  body(c, '#e9b04a')
  for (const k of [-1, 1]) {
    c.save()
    c.scale(k, 1)
    shape(c, svg('M9,21 L16,23 L14,48 L7,48Z'), '#3a7157', '#16302a', 1.4)
    shape(c, svg('M8,15.6 C14,17 17,20 16.4,24 C11,25 5,28 0.8,33 C1.6,26 4.6,19 8,15.6Z'), '#f8d488', edge('#e9b04a'), 1.4)
    c.restore()
  }
  shape(c, svg('M-13,37 C-5,38.6 5,38.6 13,37 L14,48 L-14,48Z'), '#2e6148', '#16302a', 1.5)
  headDown(c, { open: 1, lookX: 0, lookY: 0, mood: 'calm', sway: 0.03, bounce: 1 })
}
function keeper(c: Ctx) {
  c.translate(0, 2)
  neck(c, WARM)
  body(c, '#8d3f3c')
  shape(c, svg('M-9,17 L0,46 L9,17Z'), '#f4ead4', edge('#b9a57e'), 1.4)
  for (const k of [-1, 1]) {
    c.save()
    c.scale(k, 1)
    shape(c, svg('M1,25 C4,20 11,19 12.6,22 C13.6,26 12.4,30.6 10.4,31.4 C7,31.4 3,29 1,27Z'), '#3f8a74', '#17382f', 1.4)
    dot(c, 5.6, 25, 1, 1, '#f3e2a8')
    dot(c, 9, 27.6, 1, 1, '#f3e2a8')
    c.restore()
  }
  shape(c, svg('M-2.4,22.6 H2.4 V29 H-2.4Z'), '#56a68c', '#17382f', 1.2)
  keeperHead(c, 0.2, 0)
}

const PEOPLE = [student, beard, granny, curly, boy, wreath, hero, keeper]
const BACKS = [['#d5e6da', '#9cc3b0'], ['#f6dfb4', '#dfb277'], ['#dfe9c9', '#a9c58f'], ['#fbe6c0', '#efb98a'], ['#cfe5ea', '#8fbccb'], ['#f7d9cf', '#e0a597'], ['#dcebd0', '#9dc4a0'], ['#f4e2bd', '#d9b27a']]

/** Погруддя в кружечку радіуса r, центр (0,0): покупець 0…5, героїня або крамар */
export function paintPortrait(c: Ctx, who: number | 'hero' | 'keeper', r: number): void {
  const i = who === 'hero' ? 6 : who === 'keeper' ? 7 : ((Math.trunc(who) % 6) + 6) % 6
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.scale(r / 40, r / 40)
  const disc = svg('M38.6,0 A38.6,38.6 0 1 1 -38.6,0 A38.6,38.6 0 1 1 38.6,0Z')
  c.save()
  c.clip(disc)
  const g = c.createRadialGradient(-10, -14, 4, 0, 0, 44)
  g.addColorStop(0, '#fffaf0')
  g.addColorStop(0.4, BACKS[i][0])
  g.addColorStop(1, BACKS[i][1])
  c.fillStyle = g
  c.fillRect(-41, -41, 82, 82)
  c.translate(0, -1)
  PEOPLE[i](c)
  c.restore()
  stroke(c, disc, 2.8, '#6b4330')
  stroke(c, svg('M36.6,0 A36.6,36.6 0 1 1 -36.6,0 A36.6,36.6 0 1 1 36.6,0Z'), 1.2, 'rgba(255,244,220,.8)')
  c.restore()
}
