import { castShadow, type Ctx, type P2 } from './ink'
import { blink, blush, bones, dot, edge, eye, glance, joint, limb, once, paint, rosette, shape, stroke, strip, svg, tone } from './rig'

/** Крамар — дідусь із вусами, в картузі й окулярах. (0,0) — підлога між ступнями, ≈122 од. заввишки; інколи махає рукою. */
const SKIN = '#f2bd93'
const SKIN_INK = '#84452f'
const SHIRT = '#f4ead4'
const VEST = '#8d3f3c'
const APRON = '#d9b77c'
const CAP = '#6f7a4a'
const WHITE = '#f8f3e8'
const WHITE_INK = '#7d726c'

const grad = (x0: number, y0: number, x1: number, y1: number, ...s: string[]) => once((c: Ctx) => {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v))
  return g
})
const skin = grad(-12, -16, 12, 18, '#ffdcb8', SKIN, '#dd9468')
const vest = grad(-16, -72, 16, -34, '#b25a50', VEST, '#652a30')
const apron = grad(-16, -56, 16, -16, '#f0d6a0', APRON, '#b98c50')
const cap = grad(-16, -26, 16, -8, '#97a267', CAP, '#4c5634')

export function head(c: Ctx, time: number, waving: number) {
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    shape(c, svg('M15,-2 C20,-6 23.4,-2 22.4,3 C21.6,7.4 18,9 15,7Z'), SKIN, SKIN_INK, 1.5)
    stroke(c, svg('M17,0 C20,-1.4 20.4,2.6 18,4.6'), 1.1, '#d18a62')
    // сиві кучері над вухами
    shape(c, svg('M14,-12 C19,-13 22,-10 21,-7 C24,-6 23.4,-1.6 20,-1.4 C19,1.4 15.6,1.6 14.6,-1Z'), WHITE, WHITE_INK, 1.4)
    stroke(c, svg('M16,-9 C18,-9.4 19.4,-8.4 19,-6.6 M16.4,-4.4 C18.4,-5 20,-4.4 20.4,-3.4'), 0.9, '#cfc4ba')
    c.restore()
  }
  shape(c, svg('M-16.6,-8 C-18,2 -17.4,10 -12.6,15 C-8.6,18.8 -4,19.8 0,19.8 C4,19.8 8.6,18.8 12.6,15 C17.4,10 18,2 16.6,-8 C14,-18 8,-20 0,-20 C-8,-20 -14,-18 -16.6,-8Z'), skin(c), SKIN_INK, 1.7)
  paint(c, svg('M-16.8,-7 C-10,-4.4 10,-4.4 16.8,-7 L16,-14 L-16,-14Z'), 'rgba(160,80,50,.35)')
  blush(c, -11, 7.4, 6.4, '230,95,80', 0.5)
  blush(c, 11, 7.4, 6.4, '230,95,80', 0.5)
  const open = blink(time, 2.1)
  const look = glance(time + 5) * 0.8
  for (const s of [-1, 1]) {
    eye(c, s * 7.2, 0.8, { rx: 2.7, ry: 3.2, open, lx: look, out: s, lash: 0, smile: waving > 0.5, iris: '#4f7f95' })
    stroke(c, s > 0 ? svg('M12.6,4 C13.6,4.4 14.2,5.2 14.4,6') : svg('M-12.6,4 C-13.6,4.4 -14.2,5.2 -14.4,6'), 0.8, '#c27a55')
  }
  // усмішка під вусами
  paint(c, svg('M-4.6,12.6 C-3,17.4 3,17.4 4.6,12.6Z'), '#8e2f33')
  paint(c, svg('M-2.8,15 C-1.4,13.8 1.4,13.8 2.8,15 C1.6,16.4 -1.6,16.4 -2.8,15Z'), '#f08a86')
  c.save()
  c.translate(0, 8)
  c.scale(1 + Math.sin(time * 1.9) * 0.02, 1)
  shape(c, svg('M0,-0.6 C-3,-2.6 -8,-1.6 -10.6,2 C-12,4 -14.4,4.6 -16,3.6 C-15.4,8 -10.6,9.6 -6.6,8 C-3.8,7 -1.4,5.6 0,4.4 C1.4,5.6 3.8,7 6.6,8 C10.6,9.6 15.4,8 16,3.6 C14.4,4.6 12,4 10.6,2 C8,-1.6 3,-2.6 0,-0.6Z'), WHITE, WHITE_INK, 1.5)
  stroke(c, svg('M-2.4,1.4 C-6,1.6 -8.4,5 -12.4,6 M-2,3.4 C-4.6,4.4 -6,6 -9,6.8 M2.4,1.4 C6,1.6 8.4,5 12.4,6 M2,3.4 C4.6,4.4 6,6 9,6.8'), 0.9, '#cfc4ba')
  c.restore()
  // ніс картоплиною
  shape(c, svg('M-2.4,0 C-5.4,2.6 -5.6,8.4 0,8.8 C5.6,8.4 5.4,2.6 2.4,0'), '#f0a985', '#a85a3e', 1.3)
  blush(c, 0, 6, 4, '225,90,75', 0.5)
  dot(c, -1.6, 4, 1.3, 1, 'rgba(255,245,230,.85)', -0.5)
  // окуляри
  for (const s of [-1, 1]) {
    dot(c, s * 7.2, 0.8, 5.7, 5.7, 'rgba(225,245,250,.2)')
    stroke(c, s > 0 ? svg('M12.9,0.8 A5.7,5.7 0 1 1 1.5,0.8 A5.7,5.7 0 1 1 12.9,0.8 M12.8,0 L16.4,-1.4') : svg('M-1.5,0.8 A5.7,5.7 0 1 1 -12.9,0.8 A5.7,5.7 0 1 1 -1.5,0.8 M-12.8,0 L-16.4,-1.4'), 1.5, '#7a4d22')
    stroke(c, s > 0 ? svg('M3.6,-1.4 C4.2,-2.8 5.2,-3.6 6.6,-3.8') : svg('M-10.8,-1.4 C-10.2,-2.8 -9.2,-3.6 -7.8,-3.8'), 1.1, 'rgba(255,255,255,.9)')
  }
  stroke(c, svg('M-1.6,0.2 C-0.6,-0.8 0.6,-0.8 1.6,0.2'), 1.5, '#7a4d22')
  // кошлаті брови
  for (const s of [-1, 1]) {
    c.save()
    c.translate(0, -waving * 1.4)
    c.scale(s, 1)
    shape(c, svg('M2.6,-5.4 C5,-9 10.6,-9.4 13.6,-6.2 C12.6,-5.6 12.4,-5 12.6,-4.2 C10,-5.8 6,-5.8 3.4,-4Z'), WHITE, WHITE_INK, 1.1)
    c.restore()
  }
  // картуз
  shape(c, svg('M-17.6,-9 C-22,-17 -15,-26.4 -2,-27.4 C11,-28.4 22,-21 18,-9.6 C8,-12.6 -8,-12.6 -17.6,-9Z'), cap(c), edge(CAP), 1.8)
  stroke(c, svg('M-12,-11 C-13,-17 -9,-23 -3,-26.8 M-3,-11.8 C-3.4,-17 -1.6,-23 1.6,-27 M6,-11.6 C7.6,-16 8,-22 5.6,-26.6 M13,-10.6 C15,-14 15,-19.6 11.4,-24.4 M-18,-16 C-8,-20.4 10,-20.6 19,-16'), 0.9, 'rgba(50,56,30,.45)')
  stroke(c, svg('M-14.6,-18.4 C-12,-22.4 -8,-24.6 -4,-25.2'), 1.7, '#b9c388')
  dot(c, 0.4, -27.2, 2, 1.3, '#4c5634')
  shape(c, svg('M-18.4,-9.4 C-12,-14.4 12,-14.8 18.8,-9.8 C19.6,-7.4 17.6,-6.4 15.4,-7 C6,-9.8 -6,-9.6 -15,-6.8 C-17.4,-6.2 -19.4,-7.2 -18.4,-9.4Z'), '#5d683c', edge(CAP), 1.6)
  stroke(c, svg('M-14,-9.8 C-6,-12.4 4,-12.6 10,-11.4'), 1.1, '#8d9a5e')
  rosette(c, 12.6, -15.4, 5, '#9ccba6', '#e6a15c', 0.2)
}

function hand(c: Ctx, at: P2, rot: number, open: boolean, flip: number) {
  c.save()
  c.translate(at[0], at[1])
  c.rotate(rot)
  c.scale(flip, 1)
  shape(c, open
    ? svg('M-3.6,0 C-4.8,3 -5.6,5.4 -5,7 C-5.8,9 -5.4,11.2 -4.2,11.4 C-3,11.4 -2.8,10 -2.4,8.8 C-2.2,10.8 -1.8,12.8 -0.4,12.8 C0.9,12.8 1,10.8 1,8.9 C1.4,10.4 2,12 3.2,11.6 C4.6,11 4.2,8.6 4,7 C5.8,7.4 7.8,6 7.4,4.8 C7,3.6 5.4,4.2 3.8,3.2 L3.4,0Z')
    : svg('M-3.6,0 C-5,3 -5,7.4 -3.4,9.2 C-1.4,10.8 2,10.8 3.4,9 C4.6,7 4.4,3 3.6,0Z'), SKIN, SKIN_INK, 1.5)
  stroke(c, open ? svg('M-2.4,8.6 L-2.2,7.2 M1,8.8 L1,7.2') : svg('M-1.6,9.8 L-1.4,7 M1,9.9 L1,7.2'), 0.9, '#c27a55')
  c.restore()
}
/** Рукав закочений до ліктя */
function arm(c: Ctx, sh: P2, el: P2, wr: P2, open: boolean, flip: number) {
  const b = bones(sh, el, wr)
  const l = b[b.length - 1]
  limb(c, b, 0.45, 1, 4.2, 3.4, SKIN, 1.6)
  hand(c, wr, Math.atan2(-l.ny, -l.nx), open, flip)
  limb(c, b, 0, 0.55, 5.8, 5.6, SHIRT, 1.7)
  shape(c, strip(b, 0.52, 0.64, 6.2, 6, -1, 1, false), '#fffaf0', edge('#b9a57e'), 1.4)
}

export function paintKeeper(c: Ctx, time: number): void {
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  castShadow(c, 1, 0.5, 26, 7, 0.34)
  const breath = Math.sin(time * 1.7)
  // махає рукою близько 3 с кожні 9 с
  const t = time % 9
  const ease = (a: number, b: number) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)))
    return k * k * (3 - 2 * k)
  }
  const wave = ease(1, 1.5) * (1 - ease(3.5, 4.1))
  // ноги й черевики
  for (const s of [-1, 1]) {
    limb(c, bones([s * 7, -34], [s * 7.6, -20], [s * 8, -6]), 0, 1, 7.6, 6.4, '#6b5a4c', 1.8)
    c.save()
    c.translate(s * 8.4, 0)
    c.scale(s, 1)
    shape(c, svg('M-6.6,-7 C-7.6,-3 -7.6,-1 -6.8,0.4 L9,0.4 C10.4,-3 8,-6.4 4.6,-8Z'), '#7b4a30', '#3a211b', 1.7)
    stroke(c, svg('M-2.4,-5.4 C0,-6.4 3,-6 4.6,-4.8'), 1.4, '#c58a5c')
    stroke(c, svg('M-7,-1.2 H9'), 1.1, '#4a2a20')
    c.restore()
  }
  c.save()
  c.translate(Math.sin(time * 0.6) * 0.5, breath * 0.3)
  const b = 1 + breath * 0.006
  c.save()
  c.translate(0, -34)
  c.scale(b, b)
  c.translate(0, 34)
  // жилет на круглому животику
  shape(c, svg('M-7,-76 C-14,-75 -18,-71 -18.4,-65 C-20,-56 -21,-44 -18.4,-34 C-12,-30.6 12,-30.6 18.4,-34 C21,-44 20,-56 18.4,-65 C18,-71 14,-75 7,-76Z'), vest(c), edge(VEST), 1.9)
  stroke(c, svg('M-15.6,-66 C-16.8,-58 -17.4,-50 -17,-44'), 1.5, '#cf7c6c')
  shape(c, svg('M-6.6,-77 L0,-56 L6.6,-77Z'), SHIRT, edge('#b9a57e'), 1.4)
  stroke(c, svg('M-10.4,-68 l2,2 l-2,2 M-9.4,-61 l2,2 l-2,2 M10.4,-68 l-2,2 l2,2 M9.4,-61 l-2,2 l2,2'), 0.9, '#d98a7a')
  // фартух від пояса
  shape(c, svg('M-19.6,-51 C-8,-48 8,-48 19.6,-51 C20.4,-40 19.6,-28 18.4,-15.6 C10,-12.4 -10,-12.4 -18.4,-15.6 C-19.6,-28 -20.4,-40 -19.6,-51Z'), apron(c), edge('#a87b3e'), 1.8)
  stroke(c, svg('M-13,-46 C-14,-36 -14,-26 -13.4,-17 M12,-46 C13.4,-36 13.6,-26 13,-16'), 1.1, tone(APRON)[0])
  stroke(c, svg('M-17.4,-46 C-18,-38 -17.8,-30 -17.2,-22'), 1.5, '#fff0cc')
  shape(c, svg('M-19.8,-53 C-8,-49.8 8,-49.8 19.8,-53 L20.2,-48.8 C8,-45.6 -8,-45.6 -20.2,-48.8Z'), '#c79a57', edge('#a87b3e'), 1.4)
  // олівець у кишені, вишитий листочок
  shape(c, svg('M3.4,-37 L4.6,-44 L6,-46.6 L7.2,-43.8 L6.4,-37Z'), '#e2734a', '#6b2f22', 1.1)
  paint(c, svg('M4.7,-44 L6,-46.6 L7.1,-43.7Z'), '#f7dfb4')
  shape(c, svg('M-9,-40 C-3,-39 3,-39 9,-40 L8.6,-27.6 C4,-25.6 -4,-25.6 -8.6,-27.6Z'), '#e6c88f', edge('#a87b3e'), 1.3)
  stroke(c, svg('M-8.6,-37.4 C-3,-36.4 3,-36.4 8.6,-37.4'), 0.9, '#a87b3e')
  paint(c, svg('M0,-28.6 C-3.4,-29.2 -4.4,-32.6 -2.8,-34 C-1,-33.2 0,-31.4 0,-28.6Z M0,-28.6 C3.4,-29.2 4.4,-32.6 2.8,-34 C1,-33.2 0,-31.4 0,-28.6Z'), '#6f9f66')
  // ґудзик, метелик
  dot(c, 0, -54.4, 1.5, 1.5, '#e9c069')
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    shape(c, svg('M1,-73.6 C4,-77 8.6,-77.6 9.6,-75 C10.4,-72.6 9.6,-69 8,-68.4 C5.4,-68.4 2.8,-70.4 1,-72Z'), '#3f8a74', '#17382f', 1.4)
    dot(c, 4.4, -73, 0.8, 0.8, '#f3e2a8')
    dot(c, 7, -71, 0.8, 0.8, '#f3e2a8')
    c.restore()
  }
  shape(c, svg('M-2,-75 H2 V-70.4 H-2Z'), '#56a68c', '#17382f', 1.2)
  c.restore()

  // одна рука впирається в бік, другою махає
  arm(c, [-16.4, -68], [-29, -56], [-19.4, -47.6], false, 1)
  const sr: P2 = [16.4, -68]
  const swing = Math.sin(time * 9) * wave
  const wr: P2 = [24 + wave * 10 + swing * 3.6, -43 - wave * 44 + Math.abs(swing)]
  const up = joint(sr, wr, 14, 13, 1)
  arm(c, sr, [24.4 + (up[0] - 24.4) * wave, -55 + (up[1] + 55) * wave], wr, wave > 0.3, 1)
  c.save()
  c.translate(0, -78 + breath * 0.3)
  c.rotate(Math.sin(time * 0.8) * 0.02 + wave * 0.06)
  c.translate(0, -15)
  head(c, time, wave)
  c.restore()
  c.restore()
  c.restore()
}
