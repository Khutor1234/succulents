import { alpha, blob, type Ctx, down, fill, glow, inside, line, mix, oval, type P2, random, shade, solid, tint } from './ink'
import { at, inkOf, svg } from './itemKit'

/**
 * Самі шкідники, без листя. Кожен — головою вгору, навколо (0,0), завбільшки близько 40.
 * Будова — як у житті: комахи мають 6 ніжок, кліщ — 8.
 */

/** Ніжка чи вусик: суглоби через точки */
export function limb(c: Ctx, pts: P2[], w: number, color: string, edge = 1.3) {
  const p = blob(pts, false)
  if (edge) line(c, p, w + edge, inkOf(color))
  line(c, p, w, color)
}
const both = (draw: (s: 1 | -1) => void) => {
  draw(-1)
  draw(1)
}

/** Вата червеця: грудка воску з ниточками */
export function cotton(c: Ctx, x: number, y: number, r: number, seed: number, flat = 0.75) {
  const q = random(seed)
  const puffs = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2
    const d = i === 10 ? 0 : r * (0.5 + q() * 0.25)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * flat, r * (0.34 + q() * 0.18)] as const
  })
  for (const [px, py, s] of puffs) line(c, oval(px, py, s), 2.4, '#77707a')
  for (const [px, py, s] of puffs) fill(c, oval(px, py, s), glow(c, px - s * 0.3, py - s * 0.4, s * 1.5, '#ffffff', '#fbf9f6', '#d9d5dc'))
  for (let i = 0; i < 12; i++) {
    const a = q() * 6.28
    const d = r * q() * 0.75
    const [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d * flat]
    line(c, svg(`M${px},${py} q${(q() - 0.5) * r},${-r * 0.4} ${(q() - 0.5) * r * 0.9},${(q() - 0.5) * r * 0.5}`), 0.6, 'rgba(140,130,150,.55)')
  }
  for (let i = 0; i < 9; i++) {
    const a = q() * 6.28
    const [px, py] = [x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85 * flat]
    line(c, svg(`M${px},${py} q${Math.cos(a) * r * 0.25},${Math.sin(a) * r * 0.2 - 1} ${Math.cos(a + 0.6) * r * 0.45},${Math.sin(a + 0.6) * r * 0.4}`), 0.8, '#fffdf8')
  }
}

/** Борошнистий червець: овальний, у білій пудрі, воскові нитки по краю, два довші «хвостики». root — кореневий: видовжений, без ниток */
export function mealybug(c: Ctx, x: number, y: number, rot: number, scale = 1, root = false) {
  at(c, x, y, rot, () => {
    const skin = '#eab7ab'
    const [rx, ry] = root ? [8.5, 17] : [12.5, 18]
    both((s) => {
      for (const [a, len] of [[-9, root ? 2.4 : 6], [-2, root ? 2.8 : 7], [6, root ? 2.4 : 6]]) limb(c, [[s * rx * 0.7, a], [s * (rx + len * 0.6), a - 1], [s * (rx + len), a + 2.5]], 1.4, '#c98572', 1)
      limb(c, [[s * 3, -ry + 1], [s * 5, -ry - 4], [s * 8.5, -ry - 7]], 1.5, '#c98572', 1)
    })
    if (!root) {
      const spikes: Path2D[] = []
      for (let i = 0; i < 17; i++)
        both((s) => {
          const a = -1.25 + (i / 16) * 2.62
          const tail = i > 14
          const len = tail ? 11 + (i - 15) * 4 : 4.6
          const [ex, ey] = [Math.cos(a) * rx * s, Math.sin(a) * ry]
          const dx = tail ? s * 0.16 : Math.cos(a) * s
          const dy = tail ? 1 : Math.sin(a)
          spikes.push(svg(`M${ex - dx * 2},${ey - dy * 2} q${dx * len * 0.5 + 0.5},${dy * len * 0.6} ${dx * (len + 2)},${dy * (len + 2)}`))
        })
      for (const p of spikes) line(c, p, 3, '#6f6570')
      for (const p of spikes) line(c, p, 1.6, '#fffefa')
    }
    const body = oval(0, 0, rx, ry)
    solid(c, body, skin, [-rx, -ry, rx * 2, ry * 2], {
      width: 1.9,
      ink: '#5d4a50',
      detail: () => {
        // Біла пудра смугами на кожному членику, між ними — рожеве тіло
        const n = 9
        for (let i = 0; i < n; i++) {
          const yy = -ry + ((i + 0.5) / n) * ry * 2
          const half = rx * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2))
          both((s) => fill(c, blob([[s * 1, yy - 1.6], [s * half, yy - 2.1], [s * (half + 1), yy + 1.2], [s * 1, yy + 1.5]]), '#fffaf4'))
        }
        fill(c, oval(-rx * 0.35, -ry * 0.35, rx * 0.5, ry * 0.45, 0.2), 'rgba(255,255,255,.5)')
      },
    })
    const q = random(9)
    for (let i = 0; i < 16; i++) fill(c, oval((q() - 0.5) * rx * 1.5, (q() - 0.5) * ry * 1.5, 0.5 + q() * 0.5), 'rgba(255,255,255,.9)')
    both((s) => fill(c, oval(s * 4.6, -ry + 4.4, 1), '#3b2a24'))
  }, scale)
}

/** Попелиця: грушоподібна, дві трубочки ззаду, довгі вусики */
export function aphid(c: Ctx, x: number, y: number, rot: number, scale = 1, color = '#8fc04a') {
  at(c, x, y, rot, () => {
    const leg = mix(color, '#d8c47a', 0.4)
    both((s) => {
      limb(c, [[s * 4, -8], [s * 12, -15], [s * 15, -22]], 1.5, leg)
      limb(c, [[s * 6, -5], [s * 16, -6], [s * 21, -1]], 1.5, leg)
      limb(c, [[s * 6, 0], [s * 18, 4], [s * 21, 17]], 1.5, leg)
      limb(c, [[s * 2, -16], [s * 6, -22], [s * 13, -19], [s * 21, -11]], 1.1, leg, 1.1)
      limb(c, [[s * 7, 10], [s * 10.5, 17.5]], 2.2, shade(color, 0.6), 1.4)
    })
    solid(c, svg('M-2,17 Q0,25 2,17 Z'), tint(color, 0.3), [-2, 17, 4, 6], { width: 1.4 })
    const body = blob([[0, -18.5], [4.4, -16.5], [5.4, -11], [8.5, -4], [12.5, 6], [9.5, 15], [0, 19], [-9.5, 15], [-12.5, 6], [-8.5, -4], [-5.4, -11], [-4.4, -16.5]])
    fill(c, body, glow(c, -4, 2, 22, tint(color, 0.55), color, shade(color, 0.36)))
    inside(c, body, () => {
      for (const [yy, w] of [[-11.5, 6], [-6, 8], [-1, 11], [4, 13], [9, 12], [13.5, 10]]) line(c, svg(`M${-w},${yy} Q0,${yy + 3} ${w},${yy}`), 0.9, alpha(shade(color, 0.7), 0.5))
      line(c, svg('M0,-8 V15'), 1.6, alpha(shade(color, 0.6), 0.32))
    })
    line(c, body, 1.9, inkOf(color))
    both((s) => {
      fill(c, oval(s * 4.3, -14.6, 1.7), '#7d1f22')
      fill(c, oval(s * 4.3 - 0.5, -15.1, 0.5), '#fff')
    })
    fill(c, oval(-5, 3.5, 2.2, 4.4, 0.35), 'rgba(255,255,255,.72)')
  }, scale)
}

/** Павутинний кліщ: 8 ніжок, прозоре тіло, дві темні плями, щетинки */
export function spiderMite(c: Ctx, x: number, y: number, rot: number, scale = 1) {
  at(c, x, y, rot, () => {
    const col = '#dcc766'
    both((s) => {
      for (const p of [
        [[6, -10], [13, -20], [14, -28], [18, -34]],
        [[9, -7], [20, -13], [26, -20], [32, -21]],
        [[9, 2], [21, 4], [28, 10], [34, 10]],
        [[7, 8], [15, 17], [18, 25], [23, 30]],
      ] as P2[][]) {
        limb(c, p.map(([a, b]) => [a * s, b] as P2), 2.1, '#f0e2a0', 1.5)
        const [jx, jy] = p[1]
        for (const [k, j] of [[0, 1], [1, 2]]) {
          const [hx, hy] = [(p[k][0] + p[j][0]) / 2, (p[k][1] + p[j][1]) / 2]
          line(c, svg(`M${hx * s},${hy} l${s * 2.4},${jy < 0 ? -3.4 : 3.4}`), 0.6, '#6b5a3a')
        }
        fill(c, oval(jx * s, jy, 0.9), '#a78f45')
      }
      limb(c, [[s * 2, -15], [s * 3, -20.5]], 2.4, '#e2a65a', 1.4)
    })
    const body = blob([[0, -17], [7.5, -14], [12, -5], [13, 5], [9, 15], [0, 19], [-9, 15], [-13, 5], [-12, -5], [-7.5, -14]])
    fill(c, body, glow(c, -4, -6, 26, '#f8eeb4', col, '#b59a3c'))
    inside(c, body, () => {
      both((s) => fill(c, blob([[s * 5, -6], [s * 12, -5], [s * 12.5, 5], [s * 7, 9], [s * 4.5, 3]]), '#3d3326'))
      both((s) => fill(c, oval(s * 4.6, 13, 2, 1.6), 'rgba(61,51,38,.6)'))
      line(c, svg('M-12,-8 Q0,-4 12,-8'), 0.8, 'rgba(110,85,30,.5)')
    })
    line(c, body, 1.9, inkOf(col))
    both((s) => {
      for (const [hx, hy] of [[4, -8], [3, 0], [3.4, 8], [9, 12], [10, -10]]) line(c, svg(`M${s * hx},${hy} q${s * 2.5},-1 ${s * 4.5},3.4`), 0.7, '#fff9dd')
      fill(c, oval(s * 5.6, -10.8, 1.7), '#c22d26')
      fill(c, oval(s * 5.6 - 0.5, -11.3, 0.55), '#fff')
    })
    fill(c, oval(-3.4, -3, 1.6, 3.6, 0.2), 'rgba(255,255,255,.65)')
  }, scale)
}

/** Трипс: вузький, крила-стрічки з торочкою */
export function thrips(c: Ctx, x: number, y: number, rot: number, scale = 1) {
  at(c, x, y, rot, () => {
    const col = '#c98a35'
    // Крила: вузька стрічка й довгі війки
    both((s) => {
      for (const [a, len] of [[0.62, 33], [1.0, 26]]) {
        at(c, s * 3.6, a < 0.8 ? -8 : -3, s * -a, () => {
          for (let i = 2; i < 17; i++) {
            const yy = (i / 16) * len
            for (const k of [-1, 1]) line(c, svg(`M0,${yy} q${k * 3},${1.5} ${k * (k * s > 0 ? 7.5 : 5)},${7}`), 0.75, 'rgba(84,66,58,.85)')
          }
          const strip = svg(`M-1.4,0 Q-2,${len * 0.6} 0,${len} Q2,${len * 0.6} 1.4,0 Z`)
          fill(c, strip, '#f3e6c8')
          line(c, strip, 1.2, '#5b453a')
        })
      }
      limb(c, [[s * 3, -16], [s * 9, -21], [s * 10, -27]], 1.8, col)
      limb(c, [[s * 4, -9], [s * 12, -11], [s * 16, -6]], 1.8, col)
      limb(c, [[s * 4, -4], [s * 11, 2], [s * 13, 10]], 1.8, col)
      // Вусики з намистинок
      for (let i = 0; i < 6; i++) {
        const o = oval(s * (1.6 + i * 1.15), -25 - i * 2.2, 1.25, 1.55, s * 0.5)
        fill(c, o, i % 2 ? '#e9c27c' : '#8d5a26')
        line(c, o, 0.6, '#4a3020')
      }
    })
    const body = blob([[0, -26], [3, -25], [3.6, -20], [5.4, -15], [5.2, -6], [5.8, 2], [5, 13], [2.4, 23], [0, 29], [-2.4, 23], [-5, 13], [-5.8, 2], [-5.2, -6], [-5.4, -15], [-3.6, -20], [-3, -25]])
    solid(c, body, col, [-6, -26, 12, 55], {
      width: 1.8,
      depth: 0.6,
      detail: () => {
        for (let i = 0; i < 9; i++) fill(c, svg(`M-8,${-4 + i * 3.6} q8,2.4 16,0 v1.5 q-8,2.4 -16,0 Z`), alpha('#6f431c', 0.75))
        line(c, svg('M-5,-19.5 Q0,-18 5,-19.5 M-6,-10 Q0,-8.5 6,-10'), 0.9, '#6f431c')
      },
    })
    both((s) => fill(c, oval(s * 2.5, -23.4, 1.2, 1.5), '#5d1a1c'))
    fill(c, oval(-2.2, -4, 0.8, 8), 'rgba(255,245,210,.6)')
  }, scale)
}

/** Білокрилка: жовте тільце, чотири білі пудрові крила */
export function whitefly(c: Ctx, x: number, y: number, rot: number, scale = 1, open = 1) {
  at(c, x, y, rot, () => {
    const yellow = '#f3dc82'
    both((s) => {
      limb(c, [[s * 3, -9], [s * 10, -15], [s * 11, -21]], 1.3, yellow)
      limb(c, [[s * 4, -5], [s * 14, -8], [s * 19, -4]], 1.3, yellow)
      limb(c, [[s * 1.6, -17], [s * 5, -23], [s * 9, -25]], 1.1, yellow, 1)
    })
    const wing = (s: number, a: number, len: number, w: number) =>
      at(c, s * 2.6, -7, s * -a, () => {
        const p = svg(`M0,0 C${s * w * 0.9},${len * 0.1} ${s * w * 1.15},${len * 0.75} ${s * w * 0.4},${len} C${s * -w * 0.1},${len * 1.05} ${s * -w * 0.45},${len * 0.75} 0,0 Z`)
        fill(c, p, down(c, 0, len, '#e6e6ec', '#ffffff', '#f2f3f8'))
        line(c, svg(`M0,2 Q${s * w * 0.35},${len * 0.5} ${s * w * 0.25},${len * 0.86}`), 1, '#b9bccb')
        line(c, svg(`M${s * w * 0.18},${len * 0.4} q${s * w * 0.3},${len * 0.1} ${s * w * 0.42},${len * 0.3}`), 0.6, '#cfd2dd')
        line(c, p, 1.8, '#5f5d70')
      })
    solid(c, blob([[0, -8], [4.6, -4], [4.2, 8], [0, 15], [-4.2, 8], [-4.6, -4]]), yellow, [-5, -8, 10, 23], {
      width: 1.6,
      detail: () => {
        for (let i = 0; i < 5; i++) line(c, svg(`M-5,${i * 3} q5,2 10,0`), 0.7, '#cfae4c')
      },
    })
    both((s) => wing(s, 0.5 * open + 0.02, 27, 9))
    both((s) => wing(s, 0.95 * open + 0.1, 30, 13))
    solid(c, blob([[0, -13], [4.4, -11], [4.6, -5], [0, -2], [-4.6, -5], [-4.4, -11]]), yellow, [-5, -13, 10, 11], { width: 1.5 })
    solid(c, oval(0, -14.6, 4.4, 3.6), tint(yellow, 0.2), [-4, -18, 8, 7], { width: 1.5 })
    both((s) => fill(c, oval(s * 3, -15.2, 1.5, 1.8), '#a8232b'))
    const q = random(4)
    for (let i = 0; i < 14; i++) fill(c, oval((q() - 0.5) * 9, -10 + q() * 8, 0.5), 'rgba(255,255,255,.8)')
  }, scale)
}

/** Криптолемус: чорно-коричневий жук, руда голова й кінчик черевця */
export function ladybird(c: Ctx, x: number, y: number, rot: number, scale = 1) {
  at(c, x, y, rot, () => {
    const rust = '#dd7b3a'
    both((s) => {
      for (const p of [[[5, -9], [12, -14], [14, -18]], [[10, -1], [17, -2], [20, 2]], [[8, 8], [15, 11], [17, 16]]] as P2[][]) limb(c, p.map(([a, b]) => [a * s, b] as P2), 1.8, '#a3552a')
      limb(c, [[s * 2, -16], [s * 5, -20], [s * 7, -20]], 1.2, rust, 1)
    })
    solid(c, oval(0, 13.5, 6, 4), rust, [-6, 9, 12, 8], { width: 1.5 })
    solid(c, oval(0, -14, 5, 4), rust, [-5, -18, 10, 8], { width: 1.5 })
    solid(c, blob([[-9, -7], [-7, -13], [0, -14], [7, -13], [9, -7], [0, -5]]), rust, [-9, -14, 18, 9], { width: 1.6 })
    const shell = blob([[0, -9], [9, -7], [12.5, 1], [10, 11], [0, 16], [-10, 11], [-12.5, 1], [-9, -7]])
    fill(c, shell, glow(c, -4, -3, 20, '#7a5549', '#3f2b2a', '#241a1e'))
    inside(c, shell, () => {
      const q = random(12)
      for (let i = 0; i < 46; i++) {
        const [hx, hy] = [(q() - 0.5) * 24, -8 + q() * 24]
        line(c, svg(`M${hx},${hy} l${hx * 0.05},1.6`), 0.5, 'rgba(230,200,170,.55)')
      }
      fill(c, blob([[-6, 17], [0, 12], [6, 17]]), rust)
    })
    line(c, shell, 1.9, '#1f1518')
    line(c, svg('M0,-8 V15'), 1.1, '#120c10')
    fill(c, oval(-5, -3, 2, 3.6, 0.6), 'rgba(255,255,255,.55)')
    both((s) => {
      fill(c, oval(s * 2.8, -15, 1.2), '#22161a')
    })
  }, scale)
}
