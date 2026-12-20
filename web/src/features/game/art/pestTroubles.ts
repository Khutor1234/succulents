import { across, alpha, blob, box, type Ctx, down, fill, glow, line, mix, oval, type P2, PAL, poly, random, shade, solid } from './ink'
import { at, drop, inkOf, leaf, pot, succulent, svg } from './itemKit'
import type { PestScene } from './pests'

/** Хвороби й негаразди без шкідників: росу, гниль, опік, спрагу й мороз видно на самій рослині */

const GREEN = '#82bb83'

/** Нерівна пляма навколо (x, y) */
const patch = (x: number, y: number, r: number, seed: number, rough = 0.3) => {
  const q = random(seed)
  return blob(Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * 6.283
    const d = r * (1 - rough / 2 + q() * rough)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85] as P2
  }))
}

/** Борошниста роса: білі борошнисті кола, де-не-де бурі рубці */
function mildew(c: Ctx) {
  leaf(c, 30, 60, 78, 25, -0.95, '#74ab7c', { tip: '#d9788a', width: 2.1 })
  leaf(c, 66, 58, 78, 25, 1, '#74ab7c', { tip: '#d9788a', width: 2.1 })
  leaf(c, 50, 112, 108, 36, 0.04, GREEN, { tip: '#d9788a', width: 2.4 })
  const spot = (x: number, y: number, r: number, seed: number) => {
    const q = random(seed)
    fill(c, patch(x + 0.8, y + 1.2, r * 1.06, seed), 'rgba(40,70,60,.3)')
    fill(c, patch(x, y, r, seed), glow(c, x - r * 0.2, y - r * 0.25, r * 1.15, '#ffffff', '#fbfaf4', 'rgba(240,242,234,.82)'))
    // Пухнастий край і борошно
    for (let i = 0; i < r * 5; i++) {
      const a = q() * 6.283
      const d = r * (0.82 + q() * 0.42)
      fill(c, oval(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, 0.5 + q() * 1.1), 'rgba(255,255,252,.92)')
    }
    for (let i = 0; i < r * 2.4; i++) fill(c, oval(x + (q() - 0.5) * r * 1.4, y + (q() - 0.5) * r * 1.2, 0.5 + q() * 0.5), 'rgba(165,172,165,.55)')
  }
  // Рубці під нальотом
  for (const [x, y, r, s] of [[63, 78, 8, 4], [35, 60, 6, 9], [20, 36, 5, 5]]) {
    fill(c, patch(x, y, r, s, 0.5), '#a8753f')
    fill(c, patch(x, y, r * 0.6, s + 1, 0.5), '#7d4f2c')
    line(c, patch(x, y, r, s, 0.5), 1, '#6b4427')
  }
  for (const [x, y, r, s] of [[44, 45, 12.5, 1], [60, 62, 9.5, 2], [38, 76, 11, 3], [53, 24, 6.5, 6], [56, 88, 7, 12], [80, 33, 9, 7], [15, 25, 7.5, 8], [70, 47, 5, 10], [28, 46, 5, 11]]) spot(x, y, r, s)
}

/** Сіра гниль: пухнастий сірий «ліс» спор на зів'ялому листі й квітці */
function botrytis(c: Ctx) {
  leaf(c, 78, 108, 88, 25, 0.35, GREEN, { tip: '#d9788a', width: 2.1 })
  leaf(c, 18, 108, 84, 25, -0.3, '#74ab7c', { tip: '#d9788a', width: 2.1 })
  // Мертвий зморщений листок
  const dead = svg('M4,66 C16,50 40,44 60,50 C78,53 90,62 98,74 C84,86 62,92 44,88 C26,86 12,78 4,66 Z')
  solid(c, dead, '#9a6a45', [4, 46, 94, 44], {
    width: 2.3,
    depth: 0.6,
    detail: () => {
      for (const d of ['M6,66 Q46,62 96,74', 'M22,58 Q44,74 70,86', 'M30,86 Q52,72 80,60', 'M40,50 Q36,66 52,88']) {
        line(c, svg(d), 2, '#6b432c')
        line(c, svg(d), 0.7, '#c99a6c')
      }
    },
  })
  const q = random(17)
  const puffs = Array.from({ length: 34 }, () => {
    const x = 24 + q() * 54
    return [x, 70 - Math.sin(((x - 20) / 62) * Math.PI) * 14 + q() * 13, 5 + q() * 4.4] as const
  })
  // Спороносці: тонка ніжка й гроно кульок
  const trees = Array.from({ length: 21 }, (_, i) => [25 + i * 2.6, 60 - Math.sin((i / 20) * Math.PI) * 8, (q() - 0.5) * 0.5 + (i - 10) * 0.045, 15 + q() * 15] as const)
  const tree = ([x, y, a, h]: readonly [number, number, number, number]) =>
    at(c, x, y, a, () => {
      line(c, poly([[0, 4], [0, -h]], false), 1.5, '#5f5a5c')
      const balls: P2[] = [[0, -h - 3], [-3, -h - 0.5], [3, -h - 0.5], [-1.8, -h + 3], [2, -h + 3.4], [-4.6, -h + 5], [4.8, -h + 5.4]]
      for (const [bx, by] of balls) line(c, oval(bx, by, 2), 1.8, '#5a5559')
      for (const [bx, by] of balls) {
        fill(c, oval(bx, by, 2), '#b1aeb0')
        fill(c, oval(bx - 0.6, by - 0.7, 0.8), '#eeecea')
      }
    })
  trees.forEach(tree)
  for (const [x, y, r] of puffs) line(c, oval(x, y, r, r * 0.8), 1.7, '#7d787e')
  for (const [x, y, r] of puffs) fill(c, oval(x, y, r, r * 0.8), glow(c, x - 1.5, y - 2, r * 1.2, '#d9d7d5', '#aeabad', '#8b878c'))
  for (let i = 0; i < 260; i++) {
    const [x, y] = [22 + q() * 58, 52 + q() * 29]
    line(c, svg(`M${x},${y} q${(q() - 0.5) * 4},-3 ${(q() - 0.5) * 5},-5.5`), 0.7, q() < 0.5 ? 'rgba(255,255,255,.8)' : 'rgba(80,76,82,.6)')
  }
  for (let i = 0; i < 12; i++) fill(c, oval(16 + q() * 68, 8 + q() * 24, 0.8 + q() * 0.7), 'rgba(95,90,98,.75)')
}

const soil = (c: Ctx, cx: number, y: number, rx: number, wet: boolean) => {
  const r = random(8)
  fill(c, oval(cx, y, rx, rx * 0.19), wet ? '#2f1d18' : '#6b4532')
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28
    const d = Math.sqrt(r()) * 0.92
    fill(c, oval(cx + Math.cos(a) * rx * d, y + Math.sin(a) * rx * 0.18 * d, 1.3, 0.8), wet ? '#5a3c2e' : ['#a98262', '#4a2f24', '#d9c7a8'][i % 3])
  }
}

/** Гниль: мокрий ґрунт, чорне м'яке стебло, нижнє листя жовте й прозоре */
function rot(c: Ctx) {
  pot(c, 50, 80, 82, 44, PAL.terracotta, { inner: '#2f1d18' })
  soil(c, 50, 80, 37, true)
  for (const [x, y, w] of [[24, 81, 8], [73, 82, 9]]) {
    fill(c, oval(x, y, w, 2.2), '#8fb9c4')
    fill(c, oval(x - 2, y - 0.5, w * 0.5, 0.7), '#fff')
  }
  const mush = '#e0c65a'
  const glassy = (len: number, w: number) => () => {
    fill(c, oval(0, -len * 0.55, w * 0.7, len * 0.32), 'rgba(255,246,190,.55)')
    fill(c, svg(`M${-w},0 H${w} V${-len * 0.34} Q0,${-len * 0.5} ${-w},${-len * 0.3} Z`), 'rgba(58,30,22,.8)')
  }
  leaf(c, 19, 79, 25, 9, -1.35, '#b99a45', { width: 1.9, detail: glassy(25, 9) })
  // Стебло чорніє й осідає
  const stem = svg('M41,84 C36,74 44,66 42,50 L59,50 C59,62 66,74 60,84 Q50,89 41,84 Z')
  solid(c, stem, '#33201f', [38, 50, 26, 36], {
    width: 2.3,
    detail: () => {
      fill(c, box(36, 46, 30, 12), down(c, 46, 58, '#86a860', 'rgba(110,90,50,0)'))
      for (const d of ['M45,60 q3,10 -1,22', 'M52,58 q4,12 1,26', 'M57,64 q1,8 1,18']) line(c, svg(d), 1.5, '#120b0c')
      fill(c, oval(46, 70, 1.6, 4, 0.2), 'rgba(255,255,255,.4)')
      fill(c, oval(56, 76, 1.2, 2.6), 'rgba(255,255,255,.35)')
    },
  })
  for (const [a, l, w] of [[-1.95, 37, 12], [1.95, 37, 12], [-2.5, 27, 10], [2.45, 28, 10]]) leaf(c, 50, 48, l, w, a, mush, { width: 2, detail: glassy(l, w) })
  succulent(c, 50, 38, 32, '#9dbb6c', { flat: 0.82, tip: '#c98a5a', width: 1.5 })
  drop(c, 22, 66, 3.2, '#c9a94a')
  drop(c, 79, 68, 3.6, '#c9a94a')
  for (const [x, y, s] of [[40, 85, 3], [61, 86, 2.6], [50, 87, 3.4]]) fill(c, oval(x, y, s, s * 0.6), '#1d1213')
}

/** Витягнулась: довге голе стебло, рідке бліде листя, хилиться до вікна */
function stretch(c: Ctx) {
  // Вікно, до якого тягнеться рослина
  const win = box(-4, 4, 33, 52, 2)
  solid(c, win, '#f7efd9', [-4, 4, 33, 52], { width: 2.2 })
  fill(c, box(0, 8, 25, 44), down(c, 8, 52, '#fffbe0', '#fbe7a0'))
  line(c, svg('M13,8 V52 M0,29 H25'), 2.6, '#f7efd9')
  line(c, box(0, 8, 25, 44), 1.4, '#a88a62')
  fill(c, poly([[26, 8], [100, 44], [100, 100], [60, 100], [26, 52]]), across(c, 26, 92, 'rgba(255,244,180,.42)', 'rgba(255,244,180,0)'))
  pot(c, 68, 82, 32, 24, PAL.terracotta, { inner: '#5a3a2a' })
  soil(c, 68, 82, 13, false)
  // Рослина
  c.save()
  c.translate(11, 13)
  c.scale(0.86, 0.86)
  const at3 = (t: number): P2 => {
    const u = 1 - t
    return [u * u * 66 + 2 * u * t * 72 + t * t * 43, u * u * 81 + 2 * u * t * 42 + t * t * 24]
  }
  const pale = '#c3dc9a'
  const stem = svg('M66,81 Q72,42 43,24')
  const side = (t: number, s: number, l: number) => {
    const [x, y] = at3(t)
    leaf(c, x, y, l, l * 0.25, s * 1.75 - t * 0.75, mix(pale, '#e8e6a8', t * 0.3), { width: 1.7, tip: '#e8d9a0' })
  }
  side(0.16, 1, 20)
  side(0.36, 1, 22)
  side(0.58, 1, 22)
  side(0.79, 1, 20)
  line(c, stem, 7.4, inkOf('#b5cf8c'))
  line(c, stem, 5, '#b9d28e')
  line(c, svg('M65,80 Q70.4,42 42,25'), 1.3, '#eef5cf')
  // Сліди опалого листя — видно, як рідко воно росте
  for (const t of [0.1, 0.26, 0.46, 0.68]) line(c, svg(`M${at3(t)[0] - 2.5},${at3(t)[1]} q2.5,2 5,0`), 1.1, '#7d9657')
  side(0.24, -1, 20)
  side(0.48, -1, 22)
  side(0.72, -1, 20)
  at(c, 43, 24, -0.75, () => {
    for (const [a, l] of [[-1.5, 20], [1.5, 20], [-0.85, 21], [0.85, 21], [-0.3, 19], [0.35, 19], [0, 13]]) leaf(c, 0, 0, l, 5.4, a, pale, { width: 1.6, tip: '#e8d9a0' })
  })
  c.restore()
}

/** Опік: сухі світло-коричневі плями на повернутому до сонця листі */
function burn(c: Ctx) {
  for (let i = 0; i < 10; i++) at(c, 73, 21, (i / 10) * 6.283, () => solid(c, poly([[-3, -15], [3, -15], [0, -24]]), '#f5a93a', [-3, -24, 6, 9], { width: 1.5 }))
  fill(c, oval(73, 21, 13), glow(c, 69, 17, 17, '#fff6b8', '#fccd4e', '#f19a34'))
  line(c, oval(73, 21, 13), 2, '#a5601f')
  const scorch = (len: number, w: number, seed: number, big: boolean) => () => {
    const r = big ? w * 0.82 : w * 0.5
    const [x, y] = big ? [w * 0.1, -len * 0.64] : [-w * 0.2, -len * 0.56]
    fill(c, patch(x, y, r * 1.3, seed, 0.45), 'rgba(240,225,160,.85)')
    fill(c, patch(x, y, r, seed, 0.45), '#c79a62')
    line(c, patch(x, y, r, seed, 0.45), 1.4, '#7a4a2a')
    fill(c, patch(x + r * 0.1, y, r * 0.55, seed + 2, 0.5), '#e6cb98')
    for (const k of [-0.35, 0.1, 0.5]) line(c, svg(`M${x - r * 0.5},${y + r * k} q${r * 0.4},${-r * 0.2} ${r * 0.9},${r * 0.1}`), 0.8, '#8d5a34')
  }
  const hot = new Set([1, 2, 8, 0])
  c.save()
  c.translate(44, 62)
  c.scale(0.9, 0.79)
  const rings = [[8, 47, 15], [7, 35, 12.5], [5, 23, 9.5], [4, 13, 5.5]]
  rings.forEach(([n, l, w], k) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + (k % 2) * 0.5) / n) * 6.283 + k * 0.12
      const burnt = k < 3 && (hot.has(i) || (k === 0 && i === 7))
      leaf(c, 0, 0, l, w, a, mix('#6fae7d', '#b6d69a', k / 3), { tip: '#d9788a', width: 1.9, detail: burnt ? scorch(l, w, i * 7 + k + 1, i === 1 || i === 2 || k === 1) : undefined })
    }
  })
  c.restore()
}

/** Спрага: листя зморщене, тонке, загнуте донизу, ґрунт у тріщинах */
function dry(c: Ctx) {
  pot(c, 50, 78, 70, 42, PAL.terracotta, { inner: '#b08a64' })
  fill(c, oval(50, 78.5, 31, 6), '#c29c74')
  for (const d of ['M22,79 L34,77 L40,81 L52,79 L60,82 L78,79', 'M34,77 L38,74', 'M52,79 L50,84', 'M60,82 L66,76 L72,75']) line(c, svg(d), 1.3, '#5f4030')
  const tan = '#b3ac72'
  const wrinkled = (l: number, w: number) => () => {
    for (const k of [-0.62, -0.3, 0.02, 0.34, 0.66]) line(c, svg(`M${w * k * 0.5},${-l * 0.08} C${w * k * 1.6},${-l * 0.35} ${w * k * 0.7},${-l * 0.6} ${w * k * 0.5},${-l * 0.9}`), 1.1, alpha(shade(tan, 0.75), 0.7))
    for (const k of [-0.46, 0.18]) line(c, svg(`M${w * k * 0.5},${-l * 0.1} C${w * k * 1.6},${-l * 0.35} ${w * k * 0.7},${-l * 0.6} ${w * k * 0.5},${-l * 0.86}`), 0.8, 'rgba(255,250,210,.6)')
    fill(c, box(-w * 1.5, -l - 1, w * 3, l * 0.36), down(c, -l, -l * 0.64, '#8a5a35', 'rgba(138,90,53,0)'))
  }
  solid(c, svg('M45,80 C47,70 45,58 47,42 H54 C54,58 56,70 56,80 Z'), '#a08458', [45, 42, 12, 38], { width: 2 })
  const set: [number, number, number, number][] = [[-2.72, 33, 7, 0], [2.72, 33, 7, 0], [-2.35, 38, 7, 0], [2.35, 38, 7, 0], [-1.95, 40, 7, 0], [1.95, 40, 7, 0], [-1.5, 34, 6.4, 1], [1.5, 34, 6.4, 1], [-0.95, 25, 5.6, 1], [0.95, 25, 5.6, 1], [-0.4, 22, 5.4, 2], [0.45, 21, 5.4, 2], [0, 14, 4.6, 2]]
  for (const [a, l, w, k] of set) leaf(c, 50, 41, l, w, a, k ? mix(tan, '#a3bd86', k * 0.5) : '#b98650', { width: 1.9, detail: wrinkled(l, w) })
  // Сухий листок, що відпав
  leaf(c, 28, 79, 17, 5, -1.25, '#a5713f', { width: 1.6, detail: wrinkled(17, 5) })
  // Порожня крапля: води немає
  c.setLineDash([3.2, 2.8])
  line(c, svg('M77,14 C81,20 83.5,23.5 83.5,27.5 A6.5,6.5 0 1 1 70.5,27.5 C70.5,23.5 73,20 77,14 Z'), 2.2, '#4f93ad')
  c.setLineDash([])
}

/** Мороз: листя стало склисте й темне, зверху іній і бурулька */
function cold(c: Ctx) {
  const flake = (x: number, y: number, s: number) => {
    for (const [w, col] of [[3, '#5f8ba8'], [1.4, '#ffffff']] as const)
      for (let i = 0; i < 6; i++) at(c, x, y, (i / 6) * 6.283 + 0.2, () => line(c, svg(`M0,0 V${-s} M0,${-s * 0.55} l${s * 0.3},${-s * 0.28} M0,${-s * 0.55} l${-s * 0.3},${-s * 0.28}`), w, col))
  }
  pot(c, 50, 82, 64, 40, '#6f8fa8', { inner: '#4a3a38' })
  // Нижнє листя розмерзлось: темне, водянисте, обвисло
  const mushy = (l: number, w: number, seed: number) => () => {
    fill(c, box(-w * 1.5, -l - 1, w * 3, l * 0.8), down(c, -l, -l * 0.25, '#4b3a3c', 'rgba(82,70,66,.75)', 'rgba(96,110,90,0)'))
    fill(c, patch(0, -l * 0.5, w * 0.5, seed, 0.5), 'rgba(50,38,42,.55)')
    line(c, svg(`M${-w * 0.5},${-l * 0.35} Q${-w * 0.7},${-l * 0.65} ${-w * 0.2},${-l * 0.85}`), 1.8, 'rgba(214,236,244,.7)')
  }
  for (const [a, l, w] of [[-2.35, 38, 10], [2.35, 38, 10], [-1.9, 43, 11], [1.9, 43, 11], [-2.85, 30, 9], [2.85, 30, 9]]) leaf(c, 50, 54, l, w, a, '#8a9c7c', { width: 2, detail: mushy(l, w, 5) })
  // Верхнє ще зелене, але кінчики склисті й темні, а край — в інеї
  succulent(c, 50, 49, 34, '#8cc9a4', {
    flat: 0.84,
    tip: '#5d4a52',
    width: 1.7,
    leafDetail: (k, i, l, w) => {
      const r = random(k * 9 + i + 3)
      line(c, svg(`M${-w * 0.95},${-l * 0.6} Q${-w * 0.8},${-l * 0.9} 0,${-l} Q${w * 0.8},${-l * 0.9} ${w * 0.95},${-l * 0.6}`), k ? 2.6 : 3.4, 'rgba(246,253,255,.92)')
      for (let j = 0; j < 9; j++) fill(c, oval((r() - 0.5) * w * 1.6, -l * (0.4 + r() * 0.5), 0.5 + r() * 0.6), '#ffffff')
    },
  })
  // Сніг на обідку горщика й бурульки під ним
  const snow = blob([[17, 83], [22, 78], [31, 81], [40, 78.5], [50, 81], [61, 78.5], [70, 81], [78, 78], [83, 83], [75, 87], [63, 86], [50, 88], [37, 86], [25, 87]])
  solid(c, snow, '#f7fcff', [17, 78, 66, 10], { width: 2, ink: '#5f8ba8', depth: 0.2 })
  for (const [x, h] of [[33, 9], [40, 6], [61, 10], [67, 6]]) solid(c, svg(`M${x - 2.4},85 H${x + 2.4} L${x + 0.2},${85 + h} Z`), '#cdeaf5', [x - 3, 85, 6, h], { width: 1.4, ink: '#5f8ba8' })
  flake(21, 25, 8.5)
  flake(78, 21, 7)
  flake(88, 43, 4.6)
  flake(12, 48, 4.4)
}

export const TROUBLE_SCENES = {
  mildew: { bg: '#86aeb0', draw: mildew },
  botrytis: { bg: '#a9bda8', draw: botrytis },
  rot: { bg: '#a3b7a0', draw: rot },
  stretch: { bg: '#b7a7a6', draw: stretch },
  burn: { bg: '#e9cf95', draw: burn },
  dry: { bg: '#e6c99a', draw: dry },
  cold: { bg: '#8fb8d0', draw: cold },
} satisfies Record<string, PestScene>
