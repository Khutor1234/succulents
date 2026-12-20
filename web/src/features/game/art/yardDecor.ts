/** Подвір'я: світло й тіні на траві та дрібні «історії» — їжак, рукавички з лопаткою, пташки й троянди на паркані */
import { INK, PAL, alpha, blob, box, castShadow, down, fill, glow, line, mix, oval, poly, random, shade, solid } from './ink'
import type { Ctx } from './ink'
import { TAU, at, dots, foliage, leaf, slab, snowCap, still, wood } from './props'
import type { Prop, SceneLook } from './scene'
import { FENCE, LAND, MOON, YARD_H, YARD_W } from './yardNature'

/** Сонце поверх землі: промені, тепла галявина, плямиста тінь дерева, м'який затінок по краях */
export function paintLight(c: Ctx, o: SceneLook) {
  const r = random(19)
  const snow = o.season === 'winter'
  const [sx, sy] = MOON
  if (!o.night) {
    at(c, 720, 560, () => { c.scale(1, 0.45); fill(c, oval(0, 0, 560), glow(c, 0, 0, 560, `rgba(255,246,190,${snow ? 0.22 : 0.34})`, 'rgba(255,240,180,.1)', 'rgba(255,240,180,0)')) })
    for (const [x0, x1, y, a] of [[300, 440, 620, 0.1], [520, 600, 700, 0.12], [820, 960, 760, 0.12], [1060, 1130, 680, 0.1], [1200, 1340, 560, 0.08]]) {
      const g = down(c, sy, y, `rgba(255,248,206,${a * 1.7})`, `rgba(255,248,206,${a})`, 'rgba(255,248,206,0)')
      fill(c, poly([[sx - 6, sy], [sx + 6, sy], [x1, y], [x0, y]]), g)
    }
    // Тіні листя під деревом і просвіти між ними
    const tone = snow ? '92,112,160' : '44,74,60'
    for (let i = 0; i < 70; i++) { const a = r() * TAU; const d = Math.sqrt(r()); fill(c, oval(560 + Math.cos(a) * d * 190, 352 + Math.sin(a) * d * 62, 9 + r() * 15, 4 + r() * 6, r() - 0.5), `rgba(${tone},.085)`) }
    if (!snow) for (let i = 0; i < 26; i++) { const a = r() * TAU; const d = Math.sqrt(r()); fill(c, oval(560 + Math.cos(a) * d * 170, 354 + Math.sin(a) * d * 54, 4 + r() * 7, 2 + r() * 3), 'rgba(255,250,190,.28)') }
  }
  // Тіні хатинок на траві — довгі, навскіс від сонця
  for (const [x, w] of [[34, 412], [908, 402]]) fill(c, poly([[x, 438], [x + w, 438], [x + w - 34, 492], [x - 44, 492]]), down(c, 438, 492, 'rgba(50,50,80,.26)', 'rgba(50,50,80,0)'))
  fill(c, box(0, YARD_H - 130, YARD_W, 130), down(c, YARD_H - 130, YARD_H, 'rgba(40,60,60,0)', 'rgba(40,60,60,.2)'))
  for (const x of [0, YARD_W]) fill(c, oval(x, 580, 330), glow(c, x, 580, 330, 'rgba(40,60,70,.2)', 'rgba(40,60,70,0)'))
  // Серпанок уздовж паркану
  fill(c, box(0, FENCE - 70, YARD_W, 90), down(c, FENCE - 70, FENCE + 20, 'rgba(255,250,235,0)', `rgba(255,250,235,${o.night ? 0.05 : 0.2})`, 'rgba(255,250,235,0)'))
}

/** Троянди, що перелазять через паркан */
function fenceRoses(c: Ctx, o: SceneLook, x: number, w: number, seed: number) {
  const snow = o.season === 'winter'
  const r = random(seed)
  const n = Math.round(w / 17)
  const balls = Array.from({ length: n }, (_, i) => ({ x: x + i * 17, y: FENCE - 26 - Math.sin((i / (n - 1)) * Math.PI) * 18 + r() * 14, r: 11 + r() * 6 }))
  foliage(c, balls, snow ? '#6d8f82' : LAND[o.season].bush, seed, { dab: 3.4, width: 1.5, accents: snow ? ['#d9483c'] : o.season === 'autumn' ? ['#d9583c', '#f0b548'] : ['#f3a7b4', '#fff1ee', '#e8738c'], accentEvery: snow ? 12 : 5 })
  if (snow) for (const b of balls.filter((_, i) => i % 2)) snowCap(c, b.x - 12, b.y - 6, 24, 8, b.x)
}
function sparrow(c: Ctx, color: string, belly: string) {
  line(c, poly([[8, -7], [19, -10]], false), 4.4, shade(color, 0.3))
  solid(c, oval(0, -8, 9.5, 7.8), color, [-10, -16, 20, 16], { width: 1.6 })
  fill(c, oval(-3, -5, 6, 4.4), belly)
  solid(c, oval(-6, -16, 6, 5.6), shade(color, 0.12), [-12, -22, 12, 12], { width: 1.5 })
  fill(c, poly([[-12, -16], [-16, -14.4], [-12, -13.4]]), '#e0a03c')
  fill(c, oval(-8, -17, 1.1), INK)
  fill(c, blob([[0, -13], [9, -10], [7, -5], [1, -7]]), shade(color, 0.25))
  for (const k of [-2, 2]) line(c, poly([[k, -1], [k, 2]], false), 1.2, '#6a4a38')
}
/** Їжачок несе листок */
function hedgehog(c: Ctx, o: SceneLook) {
  castShadow(c, 2, 0, 28, 7, 0.36)
  const r = random(6)
  solid(c, blob([[-24, -5], [-15, -13], [-4, -12], [0, 0], [-16, 1]]), '#e9cba0', [-24, -14, 26, 16], { width: 1.8 })
  solid(c, blob([[-12, -1], [-13, -15], [0, -25], [15, -20], [22, -6], [18, 0]]), '#8d6446', [-13, -25, 35, 26], { width: 2 })
  for (let i = 0; i < 46; i++) { const [x, y] = [-9 + r() * 28, -20 + r() * 18]; if (((x - 4) / 18) ** 2 + ((y + 8) / 15) ** 2 < 0.95) line(c, poly([[x, y], [x + 5, y - 5]], false), 1.3, i % 2 ? '#d9b68a' : '#5e4030') }
  fill(c, oval(-24.5, -5, 2.4), INK)
  fill(c, oval(-15, -8, 1.5), INK)
  fill(c, oval(-13, -4, 2.6, 1.7), 'rgba(230,130,110,.6)')
  for (const k of [-7, 12]) fill(c, oval(k, 0, 4, 2.2), '#c9a578')
  if (o.season === 'autumn') leaf(c, 2, -23, 17, 11, -0.5, '#d9752f')
  else { fill(c, oval(5, -26, 5.4), '#d9483c'); line(c, oval(5, -26, 5.4), 1.4, INK); leaf(c, 5, -31, 8, 5, -0.6, '#7fae5c', { width: 0.9 }) }
}
/** Рукавички й лопатка, кинуті біля клумби */
function tools(c: Ctx) {
  castShadow(c, 4, 0, 36, 7, 0.3)
  at(c, 10, -4, () => {
    wood(c, -2, -3, 24, 6, { color: PAL.wood, r: 3, width: 1.7 })
    solid(c, blob([[-2, -3.4], [-12, -8], [-28, -5], [-34, 0], [-28, 5], [-12, 8], [-2, 3.4]]), '#b5c4c0', [-34, -8, 32, 16], { width: 1.8 })
  }, 1, -0.22)
  for (const [x, rot] of [[-22, -0.5], [-8, 0.3]] as const) at(c, x, 6, () => {
    solid(c, blob([[-6, 2], [-7, -10], [-6, -17], [-1, -19], [4, -17], [6, -9], [10, -11], [11, -7], [6, 1]]), '#e0a94b', [-7, -19, 18, 21], { width: 1.6 })
    slab(c, -7, 0, 13, 5, '#5f9486', { r: 2, width: 1.4 })
    dots(c, 4, 3, [-4, -14, 7, 8], ['#f6dc9a'], [0.9, 1.3], 1)
  }, 1, rot)
}

export function yardStories(o: SceneLook): Prop[] {
  const snow = o.season === 'winter'
  const list: Prop[] = [
    still(FENCE + 1, [440, 150, 460, 110], (c) => {
      fenceRoses(c, o, 462, 70, 3)
      fenceRoses(c, o, 716, 46, 8)
    }),
    still(708, [318, 670, 110, 50], (c) => at(c, 372, 704, () => (snow ? snowCap(c, -22, 0, 50, 10, 3) : tools(c)))),
  ]
  // Горобці на спинці лавки
  list.push(still(398.5, [606, 290, 60, 40], (c) => {
    at(c, 644, 322, () => sparrow(c, snow ? '#d9614a' : '#b08458', '#f6e6cc'))
    at(c, 624, 322, () => { c.scale(-1, 1); sparrow(c, snow ? '#8c8f9a' : '#9a7a5c', '#f3e2c6') }, 0.9)
  }))
  if (!snow) list.push(still(640, [910, 594, 90, 60], (c) => at(c, 952, 640, () => hedgehog(c, o))))
  return list
}
/** Найближча трава в нижніх кутках: темніша й більша — додає глибини */
export const foreground = (o: SceneLook): Prop => still(YARD_H + 0.5, [0, YARD_H - 70, YARD_W, 70], (c) => {
  if (o.season === 'winter') return
  const r = random(43)
  const col = mix(LAND[o.season].blades[2], '#3f6a4c', 0.35)
  for (let i = 0; i < 150; i++) {
    const side = r()
    const x = side < 0.5 ? side * side * 900 + r() * 60 : YARD_W - (1 - side) ** 2 * 900 - r() * 60
    const h = 18 + r() * 30
    leaf(c, x, YARD_H + 6, h, 5.5, -1.57 + (r() - 0.5) * 0.8, mix(col, '#a9c46a', r() * 0.4), { width: 0.8 })
  }
  for (let i = 0; i < 9; i++) { const x = i < 5 ? 24 + i * 30 : YARD_W - 20 - (i - 5) * 32; const y = YARD_H - 24 - r() * 18; line(c, poly([[x, YARD_H], [x, y]], false), 1.6, alpha(col, 0.9)); for (let k = 0; k < 6; k++) fill(c, oval(x + Math.cos(k * 1.05) * 4, y + Math.sin(k * 1.05) * 3.6, 2.8, 2.4), LAND[o.season].accents[1]); fill(c, oval(x, y, 2), '#ffe08a') }
})
