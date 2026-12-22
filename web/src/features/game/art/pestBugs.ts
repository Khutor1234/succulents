import { alpha, blob, type Ctx, fill, glow, inside, line, mix, oval, type P2, random, shade, solid, tint } from './ink'
import { at, inkOf, svg } from './itemKit'

/**
 * Прості мультяшні шкідники для етикеток засобів і приладів (зблизька, «як у лупу» — pestMacro.ts). Кожен — головою вгору, навколо (0,0), завбільшки близько 40.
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
