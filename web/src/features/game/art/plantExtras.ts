import { alpha, blob, clamp, type Ctx, mix, oval, type P2 } from './ink'
import { bright, deep, liven } from './plantColor'
import type { Plant } from './plantLeaf'
import { along, curve, RAD } from './plantShape'

/** Цвіт, коробочки з насінням і шкідники */

/** Вигнутий квітконіс із дзвониками; pods — сухі зірочки-коробочки */
export function stalk(p: Plant, x: number, y: number, top: number) {
  const { g, look, s, w } = p
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const green = mix(p.tone('#9fb552'), p.blush, 0.32)
  const h = Math.max(34, y - top)
  const pts: P2[] = [[x, y], [x - 5, y - h * 0.45], [x - 5, y - h * 0.8], [x + 7, y - h * 0.99], [x + 25, y - h * 0.96], [x + 41, y - h * 0.76]]
  const stem = curve(pts)
  p.stroke(stem, 2.7 + w, p.ink(green))
  p.stroke(stem, 2.4, deep(green, 0.15))
  g.save()
  g.translate(-0.4, -0.3)
  p.stroke(stem, 0.9, bright(green, 0.6))
  g.restore()
  // Приквітки — крихітні листочки на стеблі
  for (const t of [0.4, 0.9, 1.35, 1.8]) {
    const a = along(pts[Math.floor(t)], pts[Math.floor(t) + 1], t % 1)
    for (const side of [-1, 1]) {
      const leaf = oval(a[0] + side * 3, a[1] - 1.6, 3.6, 1.7, side * -0.7)
      p.fill(leaf, bright(green, side < 0 ? 0.35 : 0.1))
      p.stroke(leaf, w * 0.9, p.ink(green))
    }
  }
  const flower = p.tone(liven(look.flower))
  const places: [number, number, number][] = [[2, 0.75, 1], [3, 0.2, 1.1], [3, 0.72, 1.1], [4, 0.14, 1.05], [4, 0.6, 0.95], [5, 0, 0.8]]
  places.forEach(([i, t, z], j) => {
    const a = along(pts[i], pts[Math.min(5, i + 1)], t)
    if (s.pods && (!s.bloom || j < 3)) pod(p, a, z)
    else bell(p, a, z, ((j - 2.5) * -8 + p.d() * 10 - 5) * RAD, flower, green, j === 5)
  })
}

function bell(p: Plant, a: P2, z: number, turn: number, color: string, green: string, bud: boolean) {
  const { g, w } = p
  g.save()
  g.translate(a[0], a[1])
  g.rotate(turn)
  g.scale(z, z)
  p.stroke(curve([[0, 0], [0.2, 1.4], [0, 3]]), 1.3, deep(green, 0.35))
  const shape = bud
    ? new Path2D('M0 2.2C-3 3 -2.8 7.4 0 9.4C2.8 7.4 3 3 0 2.2Z')
    : new Path2D('M0 2.2C-5.2 3 -4.8 7.6 -4.2 9.6C-4.6 10.8 -5.4 11.6 -5.2 12C-3.8 12.4 -2.8 11.8 -2.2 11C-1.4 12.6 -.6 13.2 0 13.2C.6 13.2 1.4 12.6 2.2 11C2.8 11.8 3.8 12.4 5.2 12C5.4 11.6 4.6 10.8 4.2 9.6C4.8 7.6 5.2 3 0 2.2Z')
  const f = g.createLinearGradient(-4, 3, 4, 12)
  f.addColorStop(0, bright(color, 0.5))
  f.addColorStop(0.45, color)
  f.addColorStop(1, deep(color, 0.32))
  p.stroke(shape, w * 2.4, p.ink(color))
  p.fill(shape, f)
  if (!bud) {
    g.save()
    g.clip(shape)
    p.fill(new Path2D('M-6 13.5V10.2Q-2.6 10.8 -2.2 9.8Q0 12.4 2.2 9.8Q2.6 10.8 6 10.2V13.5Z'), '#ffdf7e')
    p.stroke(new Path2D('M-1.6 4.4Q-2 8 -1.4 10.4M1.6 4.4Q2 8 1.4 10.4'), 0.5, alpha(deep(color, 0.8), 0.45))
    g.restore()
    p.stroke(new Path2D('M0 12.6v1.6M-.9 12.2l-.5 1.4M.9 12.2l.5 1.4'), 0.5, '#c98a1e')
  }
  p.stroke(new Path2D('M-2.5 5.2Q-2.8 7 -2.5 8.4'), 1, 'rgba(255,255,255,.8)')
  // Чашечка
  const cup = new Path2D('M-3.6 5.4Q-3.4 2 0 1.4Q3.4 2 3.6 5.4Q2 4.6 1.5 3.8Q.8 5.6 0 5.6Q-.8 5.6 -1.5 3.8Q-2 4.6 -3.6 5.4Z')
  p.fill(cup, bright(green, 0.25))
  p.stroke(cup, w * 0.8, p.ink(green))
  g.restore()
}

function pod(p: Plant, a: P2, z: number) {
  const { g, w } = p
  const c: P2 = [a[0], a[1] + 5.5 * z]
  p.stroke(curve([a, c]), 1.2, '#7a4f2c')
  const star = new Path2D()
  for (let i = 0; i < 10; i++) {
    const q = (i * 36 - 90) * RAD
    const r = (i % 2 ? 2.5 : 6) * z
    star[i ? 'lineTo' : 'moveTo'](c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r)
  }
  star.closePath()
  const f = g.createRadialGradient(c[0] - 1, c[1] - 1, 0, c[0], c[1], 6 * z)
  f.addColorStop(0, '#7a4a28')
  f.addColorStop(0.35, '#e0a865')
  f.addColorStop(1, '#a9703c')
  p.fill(star, f)
  p.stroke(star, w, '#5a3520')
  for (let i = 0; i < 5; i++) {
    const q = (i * 72 - 90) * RAD
    p.stroke(curve([[c[0] + Math.cos(q) * 1.6, c[1] + Math.sin(q) * 1.6], [c[0] + Math.cos(q) * 4 * z, c[1] + Math.sin(q) * 4 * z]]), 0.6, '#6b4122')
  }
}

// ---------- Шкідники ----------

const DARK = '#2c1a1c'

/** Намалювати в точці з поворотом і розміром */
function put(g: Ctx, x: number, y: number, size: number, turn: number, draw: () => void) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.scale(size, size)
  draw()
  g.restore()
}
/** Очі з блиском — шкідники трохи милі */
function eyes(p: Plant, x: number, y: number, gap: number, r: number) {
  for (const s of [-1, 1]) {
    p.fill(oval(x + s * gap, y, r), '#ffffff')
    p.stroke(oval(x + s * gap, y, r), r * 0.35, DARK)
    p.fill(oval(x + s * gap + r * 0.1, y + r * 0.15, r * 0.6), DARK)
    p.fill(oval(x + s * gap - r * 0.15, y - r * 0.2, r * 0.22), '#ffffff')
  }
}

/** Надгризене місце */
function bites(p: Plant, at: P2[]) {
  for (const [x, y] of at) {
    const hole = blob([[x - 4, y], [x - 2.6, y - 2.8], [x - 0.4, y - 1.8], [x + 1.6, y - 3.2], [x + 4, y - 0.6], [x + 2.6, y + 1], [x + 3, y + 3], [x, y + 2.4], [x - 2.6, y + 3]])
    p.stroke(hole, 2.2, mix(p.body, '#f7e6ae', 0.6))
    p.fill(hole, deep(p.body, 1))
    p.stroke(hole, 0.6, '#6b4326')
  }
}

export function pests(p: Plant) {
  const { g, r, s } = p
  const { pest } = s
  // Видимі місця: кінці листків, розкидані по всій рослині
  const spots = p.spots.filter((q) => q.p[1] < 106 && q.p[1] > 8 && q.p[0] > 8 && q.p[0] < 112).sort((a, b) => a.p[0] - b.p[0])
  if (!pest || !spots.length) return
  g.lineJoin = 'round'
  g.lineCap = 'round'
  // Останні намальовані листки — найближчі до глядача, вони й видні
  const front = new Set(p.spots.slice(-Math.ceil(p.spots.length * 0.7)))
  const open = spots.filter((q) => front.has(q))
  // Дрібнота в самій бруньці — замала, щоб на ній щось розгледіти
  const top = Math.max(...spots.map((q) => q.r))
  const wide = open.filter((q) => q.r > top * 0.5)
  const pick = wide.length > 4 ? wide : open.length ? open : spots
  const some = (n: number, edge = false): P2[] => Array.from({ length: n }, (_, i) => pick[Math.floor(((i + 0.1 + r() * 0.8) / n) * pick.length)][edge ? 'side' : 'p'])

  if (pest === 'mealybug' || pest === 'rootMealybug') {
    const root = pest === 'rootMealybug'
    const at: P2[] = root ? [[38, 99], [48, 102.5], [59, 104], [71, 103], [82, 99.5]] : some(6)
    for (const [x, y] of at) {
      // Пухнаста вата
      const fluff = new Path2D()
      for (let i = 0; i < 7; i++) fluff.addPath(oval(x + Math.cos(i * 0.9) * 3.9, y + 1.1 + Math.sin(i * 0.9) * 2.5, 2.3 + r() * 0.7, 2 + r() * 0.5))
      p.under(fluff, 2.4)
      p.stroke(fluff, 1.3, root ? '#5d7391' : '#8c7796')
      p.fill(fluff, root ? '#dfeaf8' : '#ffffff')
      for (const [dx, dy] of [[-3, 2], [1.4, -2], [3.6, 0.6]]) p.stroke(curve([[x + dx - 1, y + dy], [x + dx, y + dy + 0.9], [x + dx + 1.1, y + dy]]), 0.5, root ? '#a9bfdc' : '#cfc3da')
      p.fill(oval(x + 1.2, y + 2.6, 3.6, 1.7), root ? '#b9cde6' : '#e5dcec')
      put(g, x - 0.4, y, 1, r() * 0.6 - 0.3, () => {
        const body = oval(0, 0, 3.9, 2.6)
        p.fill(body, root ? '#c7d8ee' : '#fbeef0')
        p.stroke(body, 0.6, root ? '#5d7391' : '#9a8390')
        for (const u of [0.4, 1.6, 2.7]) p.stroke(curve([[u, -2.1 + u * 0.2], [u + 0.4, 0], [u, 2.1 - u * 0.2]]), 0.5, root ? '#86a0c2' : '#d9bfca')
        eyes(p, -2, -0.3, 0.95, 0.8)
      })
    }
  } else if (pest === 'aphid') {
    const light = '#b9e04c'
    for (const [x0, y0] of some(5))
      for (const [dx, dy, a, z] of [[0, 0, 0.4, 1], [5.4, 2.6, -0.5, 0.8], [-4, 3.8, 0.1, 0.72]])
        put(g, x0 + dx, y0 + dy, z, a, () => {
          p.stroke(new Path2D('M-1.6 1.2L-2.8 3.6M0 1.6L0 4M1.6 1.2L3 3.4M-3 -1.2Q-5 -3.6 -5.8 -3.2M-2.6 -1.6Q-3.6 -4.6 -4.6 -4.8'), 0.6, '#2f4a14')
          const body = blob([[-3.6, 0], [-2, -2], [1.4, -2.7], [3.6, -0.4], [2, 2], [-1.8, 1.7]])
          p.stroke(body, 1.4, '#2f4a14')
          const f = g.createRadialGradient(-0.6, -1.2, 0, 0, 0, 4)
          f.addColorStop(0, '#eeffa0')
          f.addColorStop(1, light)
          p.fill(body, f)
          p.stroke(new Path2D('M3 -1.6L4.6 -3M3.6 -.2L5.2 -.8'), 0.7, '#2f4a14')
          eyes(p, -2.2, -0.4, 0.75, 0.66)
        })
  } else if (pest === 'spiderMite') {
    const q = some(7)
    const web = new Path2D()
    q.forEach((a, i) => {
      for (const b of q.slice(i + 1, i + 3))
        for (const [dx, dy] of [[0, 7], [-3, -5]]) {
          const m = along(a, b, 0.5)
          web.addPath(curve([a, [m[0] + dx, m[1] + dy], b]))
        }
    })
    p.stroke(web, 1.5, 'rgba(96,96,120,.35)')
    p.stroke(web, 0.7, 'rgba(255,255,255,.95)')
    for (const [x, y] of q) {
      for (let i = 0; i < 6; i++) p.fill(oval(x + r() * 12 - 6, y + r() * 10 - 5, 0.6), '#fff0a8')
      put(g, x, y, 1, r() * 1.6 - 0.8, () => {
        p.stroke(new Path2D('M-1.5 -1L-3.8 -2.8M-1.7 0L-4.2 0M-1.5 1L-3.8 2.8M1.5 -1L3.8 -2.8M1.7 0L4.2 0M1.5 1L3.8 2.8'), 0.55, '#7d1410')
        p.stroke(oval(0, 0, 2.3, 2.5), 1, '#6d120e')
        p.fill(oval(0, 0, 2.3, 2.5), '#ee4a30')
        p.fill(oval(-0.8, -1.2, 0.8, 0.5, -0.5), '#ffb09a')
        eyes(p, 0, 0.2, 0.85, 0.62)
      })
    }
  } else if (pest === 'scale') {
    for (const q of some(9))
      put(g, q[0] + r() * 4 - 2, q[1] + r() * 3, 0.85 + r() * 0.3, r() * 1.4 - 0.7, () => {
        // Щиток-шапочка з кільцями
        const shell = oval(0, 0, 3.9, 3)
        p.under(shell, 2)
        p.stroke(shell, 1.3, '#46220f')
        const f = g.createRadialGradient(-1, -1.2, 0, 0, 0, 4)
        f.addColorStop(0, '#f0bd78')
        f.addColorStop(0.5, '#b86f36')
        f.addColorStop(1, '#7c4420')
        p.fill(shell, f)
        p.stroke(oval(0.1, 0.1, 2.6, 1.9), 0.45, alpha('#5c2f14', 0.8))
        p.fill(oval(0.2, 0.1, 1.2, 0.9), '#e2a35c')
        p.fill(oval(-1.5, -1.4, 0.9, 0.45, -0.5), 'rgba(255,255,255,.85)')
      })
  } else if (pest === 'thrips') {
    for (const [x, y] of some(7)) {
      const scar = blob([[x - 4, y - 2], [x - 1.6, y - 3.4], [x + 1, y - 2.6], [x + 3.6, y - 3], [x + 3.4, y - 1], [x + 0.6, y - 0.6], [x - 2, y + 0.4]])
      p.stroke(scar, 0.8, '#96805e')
      p.fill(scar, '#e9e4d2')
      for (let i = 0; i < 4; i++) p.fill(oval(x - 3 + i * 2.2, y + r() * 2 - 1.4, 0.4), '#4a372c')
      put(g, x + 1, y + 3, 1.35, -0.5 + r() * 0.5, () => {
        p.stroke(new Path2D('M-1.6 1L-2.6 2.6M.2 1.1L.2 2.8M1.8 1L2.8 2.4M-3.8 -.4L-5.6 -1.6M-3.8 .1L-5.8 .4'), 0.5, DARK)
        p.stroke(oval(0.6, 0, 5, 1.2), 0.9, '#150d0d')
        p.fill(oval(0.6, 0, 5, 1.2), '#6b3d2c')
        for (const u of [0.4, 1.8, 3.2]) p.stroke(curve([[u, -1], [u, 1]]), 0.45, '#d99a52')
        // Вузькі крильця з торочками
        p.stroke(new Path2D('M-.6 -.5L5.6 -1.5M-.6 -.3L5.8 -.4'), 0.6, '#f7e4b4')
        p.stroke(new Path2D('M2.2 -1L2.8 -2.2M3.6 -1.2L4.3 -2.5M5 -1.4L5.8 -2.4'), 0.35, '#f7e4b4')
        eyes(p, -2.8, -0.2, 0.6, 0.52)
      })
    }
  } else if (pest === 'fungusGnat' || pest === 'whitefly') {
    const white = pest === 'whitefly'
    const at: P2[] = white ? [...some(4), [16, 44], [104, 36], [84, 16], [34, 20], [110, 68]] : [[20, 84], [38, 99], [101, 82], [80, 101], [109, 60], [11, 62], [60, 103]]
    for (const [i, [x, y]] of at.entries())
      put(g, x, y, 1.05, (i % 2 ? 0.25 : -0.25) + r() * 0.2, () => {
        if (white) {
          for (const side of [-1, 1]) {
            const wing = blob([[0, -2], [side * 3.4, -1.8], [side * 5, 2.6], [side * 2.6, 4.6], [side * 0.4, 1.6]])
            p.stroke(wing, 1.2, '#6f7f95')
            p.fill(wing, '#ffffff')
            p.stroke(curve([[side * 0.8, -0.6], [side * 2.6, 1], [side * 3.2, 3]]), 0.5, '#c3d0e0')
          }
          p.stroke(oval(0, -0.4, 1.5, 2.7), 0.8, '#8a6a1e')
          p.fill(oval(0, -0.4, 1.5, 2.7), '#f7d75e')
          eyes(p, 0, -2.4, 0.95, 0.75)
        } else {
          p.stroke(new Path2D('M-.6 1.4L-3 4.6M0 2L.2 5.4M.6 1.4L3.2 4.4M-.5 -3.4Q-1.6 -5.6 -3 -5.4M.5 -3.4Q1.6 -5.6 3 -5.4'), 0.55, DARK)
          for (const side of [-1, 1]) {
            const wing = oval(side * 3.2, -1.3, 3.5, 1.6, side * -0.5)
            p.fill(wing, 'rgba(222,236,246,.85)')
            p.stroke(wing, 0.7, '#5d6a78')
          }
          p.fill(oval(0, 1, 1.35, 3), '#4a3a44')
          p.stroke(oval(0, 1, 1.35, 3), 0.6, '#1c1218')
          p.fill(oval(0, -2.2, 1.7, 1.6), '#5d4a56')
          eyes(p, 0, -2.3, 0.95, 0.85)
        }
      })
  } else if (pest === 'slug') {
    bites(p, some(5, true).slice(1))
    const slime = curve([[19, 137], [23, 126], [22, 115], [28, 106]])
    p.stroke(slime, 4.6, 'rgba(190,225,225,.6)')
    p.stroke(slime, 1.2, 'rgba(255,255,255,.9)')
    put(g, 30, 104, 1.15, -0.05, () => {
      for (const [x, y] of [[17, -14], [22, -12.6]]) p.stroke(curve([[x - 1, -6], [x, y]]), 2.6, '#5b3a2a')
      const body = new Path2D('M-9 2.6Q-10.4 .6 -7 -.6Q-2 -6.4 6 -5.6Q10 -5.6 12 -8.4Q15 -12 19.4 -9.6Q22.6 -6.8 20 -2.2Q17 2.8 9 3Z')
      p.stroke(body, 2.2, '#5b3a2a')
      const f = g.createLinearGradient(0, -9, 0, 4)
      f.addColorStop(0, '#f0bb88')
      f.addColorStop(0.6, '#cf8e5e')
      f.addColorStop(1, '#a56544')
      p.fill(body, f)
      p.stroke(new Path2D('M-6.6 1.2Q4 2.4 14 .2'), 1.2, '#f6d8ad')
      for (const [x, y, z] of [[-1, -2.6, 0.9], [3, -3.8, 1.1], [6.6, -2.4, 0.8], [1.6, -0.8, 0.7]]) p.fill(oval(x, y, z, z * 0.7), '#9b5b3c')
      p.stroke(new Path2D('M4 -4.4Q8 -4.4 10.6 -6.4'), 1, 'rgba(255,255,255,.7)')
      for (const [x, y] of [[17, -14], [22, -12.6]]) {
        p.stroke(curve([[x - 1, -6], [x, y]]), 1.3, '#e0a271')
        p.fill(oval(x, y, 1.9), '#ffffff')
        p.stroke(oval(x, y, 1.9), 0.7, '#5b3a2a')
        p.fill(oval(x + 0.3, y + 0.2, 1), DARK)
        p.fill(oval(x - 0.1, y - 0.3, 0.35), '#ffffff')
      }
      p.stroke(new Path2D('M17 -4.6Q18.8 -3.2 20.2 -5.2'), 0.7, '#5b3a2a')
      p.fill(oval(15.6, -5.2, 1.2, 0.8), 'rgba(240,110,100,.5)')
    })
  } else {
    // Довгоносик
    const at = some(6)
    bites(p, some(6, true))
    const [x, y] = at[4]
    put(g, clamp(x, 24, 96), clamp(y, 20, 96), 1.25, -0.2, () => {
      const legs = new Path2D('M-2 2L-4.6 5.4L-6 5.2M2 3L1.6 6.6L.2 7.2M5 2.4L7.4 5.8L9 5.6M-2 -2L-3.6 -4.8M5 -3L7 -5.4')
      p.stroke(legs, 1.3, '#1c1014')
      p.stroke(new Path2D('M-6 -.6Q-9.6 -1 -11 2.4'), 2.4, '#1c1014')
      p.stroke(new Path2D('M-6 -.6Q-9.6 -1 -11 2.4'), 1.2, '#7a4b3c')
      p.stroke(new Path2D('M-8.6 -.6L-10.4 -3.4L-12.2 -3.2'), 0.7, '#1c1014')
      const head = oval(-4.4, -0.2, 2.8, 2.5)
      const shell = oval(2.4, -0.2, 6, 4.2)
      p.stroke(shell, 1.6, '#1c1014')
      p.stroke(head, 1.4, '#1c1014')
      const f = g.createRadialGradient(0.6, -2.4, 0, 2.4, 0, 7)
      f.addColorStop(0, '#b98468')
      f.addColorStop(0.5, '#6f4538')
      f.addColorStop(1, '#3e2523')
      p.fill(shell, f)
      p.fill(head, '#80503f')
      p.stroke(new Path2D('M-2.6 -.2H8.2M-1.6 -2Q3 -3 7 -1.8M-1.6 1.6Q3 2.6 7 1.4'), 0.6, '#2a1618')
      for (const [dx, dy] of [[0, -1.2], [3, -1.1], [5.4, 0.8], [1.6, 1], [4, -2.6]]) p.fill(oval(dx, dy, 0.45), '#f2c38a')
      p.stroke(new Path2D('M-.6 -2.6Q1.4 -3.7 3.6 -3.5'), 0.8, 'rgba(255,255,255,.75)')
      eyes(p, -4.9, -0.8, 1.15, 1.05)
    })
  }
}
