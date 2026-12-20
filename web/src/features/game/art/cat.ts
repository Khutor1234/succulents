import { castShadow, type Ctx, type P2 } from './ink'
import { bones, dot, edge, limb, once, paint, setLight, shape, stroke, strip, svg, tone } from './rig'

/** Теплична киця: димчаста, смугаста, з білими грудьми й зеленим нашийником. (0,0) — підлога під лапами, дивиться праворуч. */
const FUR = '#8e979e'
const WHITE = '#fbf3e4'
const STRIPE = '#5d656e'
const INK_FUR = edge('#6a7079')
const [FUR_DARK] = tone(FUR)
const FAR = '#78818a'

const fur = once((c: Ctx) => {
  const g = c.createLinearGradient(-14, -34, 14, 0)
  g.addColorStop(0, '#b4bcc0')
  g.addColorStop(0.5, FUR)
  g.addColorStop(1, '#6c757f')
  return g
})

type Eyes = 'open' | 'shut' | 'half'
/** Голова анфас у три чверті, центр (0,0), ширина ≈ 22 */
function face(c: Ctx, time: number, eyes: Eyes) {
  const twitch = Math.max(0, Math.sin(time * 9)) * (time % 5 > 4.5 ? 0.22 : 0)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(s * 6.6, -6)
    c.scale(s, 1)
    c.rotate(s > 0 ? twitch : 0)
    shape(c, svg('M-4.4,1.6 C-3.6,-3 -1,-8 2.6,-9.6 C4.6,-5.6 5.2,0 4.2,4Z'), FUR, INK_FUR, 1.5)
    paint(c, svg('M-1.8,0.4 C-1,-3 0.6,-5.6 2.2,-6.8 C3.2,-3.6 3.4,-0.4 2.8,2Z'), '#eba99c')
    c.restore()
  }
  const skull = svg('M0,-9.4 C7,-9.6 11.6,-5 11.8,0.4 C12,5.8 7.6,9.4 0,9.4 C-7.6,9.4 -12,5.8 -11.8,0.4 C-11.6,-5 -7,-9.6 0,-9.4Z')
  shape(c, skull, fur(c), INK_FUR, 1.6)
  // біла маска
  paint(c, svg('M0,-5.6 C1.6,-2 2.6,0.6 6,2.4 C8.6,4.2 6.6,8.4 0,8.6 C-6.6,8.4 -8.6,4.2 -6,2.4 C-2.6,0.6 -1.6,-2 0,-5.6Z'), WHITE)
  stroke(c, svg('M0,-8.6 L0,-6.2 M-3,-8.3 C-3,-7 -2.6,-6.4 -2.4,-5.6 M3,-8.3 C3,-7 2.6,-6.4 2.4,-5.6 M-11,0 C-9.6,0 -8.8,0.4 -8.2,0.8 M-10.6,3 C-9.4,2.8 -8.6,2.9 -8,3.2 M11,0 C9.6,0 8.8,0.4 8.2,0.8 M10.6,3 C9.4,2.8 8.6,2.9 8,3.2'), 1.3, STRIPE)
  const close = eyes === 'open' ? Math.max(0, 1 - Math.abs((time % 4.1) - 2) / 0.1) : eyes === 'half' ? 0.45 : 1
  for (const s of [-1, 1]) {
    if (close > 0.75) stroke(c, s > 0 ? svg('M2.8,-0.6 C3.8,1.1 6,1.1 7,-0.6') : svg('M-2.8,-0.6 C-3.8,1.1 -6,1.1 -7,-0.6'), 1.2, '#3a2f35')
    else {
      c.save()
      c.translate(s * 4.9, -0.6)
      c.scale(1, 1 - close)
      dot(c, 0, 0, 2.7, 3, '#33292f')
      dot(c, 0, 0.1, 2.2, 2.5, '#d9c04a')
      dot(c, 0, 0.8, 1.8, 1.5, '#b3cf62')
      dot(c, 0.2, 0, 1, 2.2, '#241a20')
      dot(c, -0.6, -1, 0.75, 0.8, '#fff')
      c.restore()
    }
  }
  paint(c, svg('M-1.5,2 C-0.6,1.6 0.6,1.6 1.5,2 C1.2,3 0.6,3.6 0,3.6 C-0.6,3.6 -1.2,3 -1.5,2Z'), '#e07f7c')
  stroke(c, svg('M0,3.6 C0,5.2 -2,5.8 -2.8,4.8 M0,3.6 C0,5.2 2,5.8 2.8,4.8'), 0.9, '#6b4a48')
  stroke(c, svg('M-6,3.8 L-13,2.8 M-6,5 L-12.6,6 M6,3.8 L13,2.8 M6,5 L12.6,6'), 0.55, 'rgba(255,255,255,.9)')
}
function collar(c: Ctx, d: string, x: number, y: number) {
  stroke(c, svg(d), 3.8, '#1c3a2f')
  stroke(c, svg(d), 2.3, '#4f9a6b')
  dot(c, x, y, 2.2, 2.2, '#6b421f')
  dot(c, x - 0.15, y - 0.15, 1.6, 1.6, '#f0bf4e')
  dot(c, x, y + 0.6, 0.45, 0.6, '#6b421f')
}
function tail(c: Ctx, a: P2, b: P2, d: P2, w = 3) {
  const t = bones(a, b, d)
  limb(c, t, 0, 1, w, w * 0.86, FUR, 1.5)
  for (const k of [0.35, 0.55, 0.74]) paint(c, strip(t, k, k + 0.07, w * 0.95, w * 0.93, -1, 1, false), STRIPE)
  paint(c, strip(t, 0.9, 1, w * 0.84, w * 0.82), WHITE)
}

function sleep(c: Ctx, time: number, flip: number) {
  const breathe = 1 + Math.sin(time * 1.5) * 0.022
  castShadow(c, 1, 0, 27, 7, 0.32)
  c.save()
  c.scale(1, breathe)
  // клубочок
  const p = svg('M-23,-8 C-24,-17 -14,-22.6 -2,-22 C12,-21.6 22.6,-16 23,-8 C23.2,-2 16,0.4 0,0.4 C-16,0.4 -22.6,-1.4 -23,-8Z')
  shape(c, p, fur(c), INK_FUR)
  stroke(c, svg('M-13,-20 C-12,-16.6 -12.6,-14 -14,-12 M-5.6,-21.6 C-4.4,-18 -4.6,-15 -5.6,-12.6 M2.4,-21.6 C3.6,-18.6 3.6,-16 3,-13.6 M-19.6,-15 C-18,-13 -17.8,-11 -18.4,-9'), 2, STRIPE)
  stroke(c, svg('M-19,-15.6 C-16,-18.8 -12,-20.2 -8,-20.6'), 1.4, '#d3dadc')
  // стегно
  stroke(c, svg('M-19,-4 C-19,-11 -11,-13.6 -7,-8.6'), 1.2, FUR_DARK)
  c.restore()
  c.save()
  c.translate(12.4, -9.4 + (breathe - 1) * 14)
  c.rotate(0.16)
  face(c, time, 'shut')
  c.restore()
  // хвіст накриває лапки
  const flick = Math.max(0, Math.sin(time * 0.9) - 0.8) * 12
  tail(c, [-19, -4], [-6, 0.6], [11, -2.6 - flick], 3.3)
  // сон
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.28 + i * 0.5) % 1
    c.save()
    c.translate(22 + t * 7 + Math.sin(t * 6) * 1.5, -20 - t * 17)
    c.scale(flip * (0.6 + t * 0.6), 0.6 + t * 0.6)
    c.globalAlpha = Math.sin(Math.PI * t) * 0.85
    stroke(c, svg('M-2.4,-2.8 H2.4 L-2.4,2.8 H2.4'), 2.8, '#fffaf0')
    stroke(c, svg('M-2.4,-2.8 H2.4 L-2.4,2.8 H2.4'), 1.3, '#5c7a86')
    c.restore()
  }
}

function sit(c: Ctx, time: number) {
  castShadow(c, -1, 0, 19, 5.5, 0.32)
  const wag = Math.sin(time * 1.6)
  tail(c, [-9, -4], [-19, -1.4], [-22 - wag * 1.4, -11 - wag * 2], 2.9)
  const b = 1 + Math.sin(time * 2) * 0.01
  c.save()
  c.scale(1, b)
  shape(c, svg('M2,-27 C-5,-27 -8.6,-21 -10.6,-15 C-13,-9 -14.4,-3 -10.6,-0.4 C-6,0.8 5,0.8 8.6,-0.2 C10.6,-6 11,-13 9.6,-19 C8.6,-24 6,-27 2,-27Z'), fur(c), INK_FUR)
  stroke(c, svg('M-8.2,-18.6 C-6,-18 -4.6,-17 -3.6,-15.4 M-10.4,-13.4 C-8,-13 -6.4,-12 -5.4,-10.4 M-12,-8 C-10,-8 -8.6,-7.2 -7.8,-6'), 1.9, STRIPE)
  // білі груди
  paint(c, svg('M3,-25 C8,-24 9.4,-19 9,-14 C8.6,-9.4 6.6,-8 4.6,-9 C1,-11 -1.4,-20 3,-25Z'), WHITE)
  stroke(c, svg('M4,-12 C4.4,-10.8 5,-10.6 5.4,-11.6 M2.6,-15.4 C3,-14.2 3.6,-14 4,-15'), 0.8, '#d3c3ab')
  // стегно й лапи
  stroke(c, svg('M-10.4,-2.4 C-11.4,-9.4 -3.6,-12 -1.4,-5.4 C-0.8,-3.4 -1.2,-1.6 -2,-0.6'), 1.3, FUR_DARK)
  shape(c, svg('M4.4,-11 C4,-6 3.6,-3.4 3.2,-2 C3,0.6 10.4,0.8 10.2,-1.6 C10,-5 10,-8 9.6,-11.6'), FUR, INK_FUR, 1.4)
  shape(c, svg('M2.8,-2.4 C2.4,0.8 10.8,0.9 10.4,-2.2 C9,-4.2 4.2,-4.4 2.8,-2.4Z'), WHITE, INK_FUR, 1.2)
  shape(c, svg('M-7.6,-2.6 C-8.8,0.8 0.6,0.9 0.4,-1.6 C0,-3.6 -5.6,-4.4 -7.6,-2.6Z'), WHITE, INK_FUR, 1.2)
  stroke(c, svg('M5.4,-0.4 L5.4,-1.6 M7.8,-0.4 L7.8,-1.6 M-3.6,-0.4 L-3.6,-1.6 M-1.4,-0.4 L-1.4,-1.5'), 0.8, INK_FUR)
  c.restore()
  collar(c, 'M-3.4,-25.6 C0,-22.8 6,-22.6 9.2,-24.6', 5, -21.8)
  c.save()
  const g = Math.sin(time * 0.5)
  c.translate(3.6 + g * 0.6, -33)
  c.rotate(0.05 + Math.sin(time * 0.8) * 0.05)
  face(c, time, 'open')
  c.restore()
}

function walk(c: Ctx, time: number, phase: number) {
  castShadow(c, 0, 0, 26, 5.5, 0.3)
  const T = Math.PI * 2
  const bob = Math.sin(phase * T * 2) * 0.7
  // лапа: пів циклу на підлозі, пів — у повітрі; повний цикл ≈ 32 од.
  const leg = (x: number, y: number, p0: number, hind: boolean, far: boolean) => {
    const p = (phase + p0) % 1
    const A = 8
    const u = p < 0.6 ? 0 : (p - 0.6) / 0.4
    const fx = p < 0.6 ? A - (p / 0.6) * 2 * A : -A + 2 * A * (u * u * (3 - 2 * u))
    const lift = p < 0.6 ? 0 : Math.sin(Math.PI * u) * 4
    const foot: P2 = [x + fx, -2.2 - lift]
    const knee: P2 = hind ? [x + fx * 0.35 - 2.4 + lift * 0.4, y * 0.46] : [x + fx * 0.45 + 1 + lift * 0.5, y * 0.48 - lift * 0.2]
    limb(c, bones([x, y + bob], knee, foot), 0, 1, hind ? 4.6 : 3.6, 2.3, far ? FAR : FUR, 1.5)
    c.save()
    c.translate(foot[0] + 0.8, foot[1])
    shape(c, svg('M-2.8,-1.4 C-3.4,2.4 4.4,2.4 4,0 C3.6,-2 -1.6,-3 -2.8,-1.4Z'), far ? '#ddd3c4' : WHITE, INK_FUR, 1.2)
    c.restore()
  }
  const sway = Math.sin(phase * T) * 2
  tail(c, [-17, -18 + bob], [-27, -23], [-25 + sway, -39], 2.8)
  leg(-11, -13, 0.5, true, true)
  leg(11, -13, 0.25, false, true)
  c.save()
  c.translate(0, bob)
  shape(c, svg('M-18,-17 C-18,-23 -11,-25 -4,-23.4 C2,-22.4 6,-23.4 11,-24.6 C16,-25 18.6,-21 17.6,-15.6 C16.8,-11 13,-8.6 8,-8.4 C2,-8 -4,-7.6 -9,-8 C-15,-8.4 -18.2,-11.6 -18,-17Z'), fur(c), INK_FUR)
  paint(c, svg('M16.6,-14 C15,-10.6 12,-9.4 8,-9.2 C2,-8.8 -3,-8.4 -7,-8.8 C0,-11.6 10,-12 16.6,-14Z'), WHITE)
  stroke(c, svg('M-11,-23.6 C-10,-21 -10.4,-18.6 -11.4,-16.6 M-5,-23 C-4,-20.4 -4.4,-18 -5.4,-16 M1.4,-22.4 C2.2,-20 2,-17.8 1.2,-16 M7,-23.2 C7.8,-21 7.6,-19 7,-17.4'), 1.9, STRIPE)
  stroke(c, svg('M-15.4,-20.6 C-13,-23 -9,-23.2 -6,-22.4'), 1.3, '#d3dadc')
  c.restore()
  leg(-12.4, -14, 0, true, false)
  leg(9.6, -13, 0.75, false, false)
  c.save()
  c.translate(0, bob * 0.6)
  collar(c, 'M10,-25.4 C12,-21.6 16,-19.6 20,-20', 17, -18.4)
  c.translate(19, -28.4)
  c.rotate(Math.sin(phase * T * 2 - 0.6) * 0.03)
  face(c, time, 'open')
  c.restore()
}

export interface CatPose { action: 'sleep' | 'sit' | 'walk'; dir: 'left' | 'right'; time: number; phase: number }
export function paintCat(c: Ctx, pose: CatPose): void {
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const flip = pose.dir === 'left' ? -1 : 1
  c.scale(flip, 1)
  setLight(flip)
  if (pose.action === 'sleep') sleep(c, pose.time, flip)
  else if (pose.action === 'sit') sit(c, pose.time)
  else walk(c, pose.time, pose.phase - Math.floor(pose.phase))
  setLight(1)
  c.restore()
}
