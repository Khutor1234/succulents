import { clamp, lerp, mix, oval, type P2 } from './ink'
import { deep } from './plantColor'
import type { Plant } from './plantLeaf'
import { along, curve, dist, GOLDEN, RAD } from './plantShape'

/** Як росте рослина: розетка, кущик, стовпчики, килимок, звисання, гребінь, живці й сіянці */

export const CX = 60
export const SOIL = 96

/** Шлях стебла, що нахиляється до світла (ліворуч) */
const bend = (x: number, y: number, h: number, lean: number) => [0, 0.25, 0.5, 0.75, 1].map((t): P2 => [x - lean * t * t, y - h * t])

export function rosette(p: Plant, k: number, o: { pups?: boolean; n?: number; lift?: number } = {}) {
  const { look, s, r } = p
  const R = 53 * k
  const h = s.stretch * 34 * k + (o.lift ?? 0) + s.rot * 3 + 20 * k
  const path = bend(CX, SOIL, h, s.stretch * 13 + s.rot * 5)
  const top = path[4]
  const pups = o.pups ? [[-36, -2, 0.36], [36, 0, 0.38], [-25, 9, 0.32], [27, 10, 0.3]] : []
  const pup = ([dx, dy, z]: number[]) => p.rosette(CX + dx * k, SOIL + dy * k - 3, R * z * 1.1, { n: 16, tilt: dx * 0.008, old: 0.8 })
  pups.slice(0, 2).forEach(pup)
  p.stem(path, 5.4 * k)
  if (look.monstrose)
    // Кілька точок росту, листя різного розміру
    for (const [dx, dy, z] of [[-17, -1, 0.66], [17, -5, 0.7], [-2, -13, 0.58], [3, 8, 0.6]]) p.rosette(top[0] + dx * k, top[1] + dy * k, R * z * (0.9 + r() * 0.25), { n: 18, wild: 0.5, tilt: dx * 0.018 })
  else p.rosette(top[0], top[1], R * (1 - s.stretch * 0.2), { n: o.n, tilt: -s.stretch * 0.3, path: s.stretch > 0.15 ? path.slice(1) : undefined })
  pups.slice(2).forEach(pup)
}

/**
 * Гребінчаста форма: точка росту розтягнулась у звивисту лінію, і вздовж неї щільно сидять десятки
 * крихітних головок — як «мозок» чи корал на фото кристат
 */
export function crest(p: Plant, k: number) {
  const { look, s, r } = p
  const h = (15 + s.stretch * 22) * k
  const ridge = (t: number): P2 => [CX + 38 * k * t - s.stretch * 8, SOIL - h - 15 * k * (1 - t * t) + Math.sin(t * 6.5 + 0.6) * 4.5 * k]
  const bark = p.tone(mix(p.body, '#8f9a62', 0.4))
  // Сплюснуте стебло — видно лише низ, решту ховають головки
  const foot = (z: number): P2[] => [[CX + 8 * k * z, SOIL + 2], [CX + 15 * k * z, SOIL - h * 0.5]]
  const body = curve([...foot(-1), ...[-0.6, -0.3, 0, 0.3, 0.6].map((t) => { const [x, y] = ridge(t); return [x, y + 12 * k] as P2 }), ...foot(1).reverse()])
  body.closePath()
  p.fill(body, s.rot > 0.05 ? mix(bark, '#1e1512', 0.4 + s.rot * 0.6) : deep(bark, 0.35))
  const size = { round: 0.92, spoon: 1, oval: 1, pointed: 1.05, narrow: 1.15, finger: 1, tube: 1, bead: 0.8, window: 1 }[look.leaf]
  // Ряди головок: скільки, вище чи нижче гребеня, ближче до глядача, розмір
  const rows: [number, number, number][] = [
    [8, -6, 0.9],
    [9, 1, 1],
    [8, 8, 0.96],
    [6, 15, 0.88],
    [4, 21, 0.8],
  ]
  const heads: [number, number, number, number][] = []
  rows.forEach(([n, dy, z], row) => {
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5 + (row % 2) * 0.35) / n) * 2 - 1
      const [x, y] = ridge(t * [0.98, 0.98, 0.9, 0.72, 0.5][row])
      heads.push([x + (r() - 0.5) * 3 * k, y + dy * k * (1 - t * t * 0.4) + (r() - 0.5) * 2.5 * k, z * (0.66 + r() * 0.6) * (1 - t * t * 0.25), t])
    }
  })
  heads.sort((a, b) => a[1] - b[1])
  // Глибока тінь між головками: просвіти темні, а не кольору тла
  const ts = [-0.95, -0.6, -0.3, 0, 0.3, 0.6, 0.95]
  const mass = curve([...ts.map((t): P2 => { const [x, y] = ridge(t); return [x, y - 2 * k] }), ...ts.reverse().map((t): P2 => { const [x, y] = ridge(t * 0.8); return [x, y + 16 * k] })])
  mass.closePath()
  if (!s.dead) p.fill(mass, deep(p.body, 0.72))
  const R = 16 * k * size
  const leaves = [8, 9, 10, 11][look.density]
  // Шарами по кілька головок: задні лягають у тінь передніх
  heads.forEach(([x, y, z, t], i) => {
    if (i && i % 6 === 0) p.flush()
    p.rosette(x, y, R * z, { bare: true, n: leaves, cam: 50 * RAD, tilt: t * 0.45, old: 0.45 + r() * 0.55, low: 22 - s.dry * 10 - (s.dead ? 18 : 0) })
  })
}

/** Кущик: гілочки з розетками на кінцях */
export function bush(p: Plant, k: number) {
  const { look, s } = p
  // Головки: зсув убік, висота, розмір
  const all = [[-4, 62, 0.92], [-27, 48, 0.94], [23, 52, 0.96], [-37, 24, 0.84], [37, 28, 0.86], [0, 37, 1.08], [-18, 16, 0.88], [20, 16, 0.88]]
  // Широке чи хвилясте листя — більше й рідше, щоб не рябіло
  const broad = look.ruffle > 0 || look.leaf === 'round' || look.leaf === 'spoon'
  const heads = all.slice(0, broad ? (look.density > 1 ? 6 : 5) : look.density > 1 || look.clumping ? 8 : 6)
  const at = heads.map(([x, h]): P2 => [CX + x * k - s.stretch * h * 0.22, SOIL - h * k * (1 + s.stretch * 0.4) - s.rot * 2])
  const fork: P2 = [CX - s.stretch * 3, SOIL - 11 * k]
  for (const a of at.slice(0, 5)) p.stem([fork, [lerp(fork[0], a[0], 0.6), lerp(fork[1], a[1], 0.35)], a], 3.2 * k)
  p.stem([[CX + 1, SOIL + 1], [CX + 0.5, SOIL - 6 * k], fork], 7 * k)
  const R = (look.leaf === 'narrow' ? 29 : broad ? 32 : look.leaf === 'finger' || look.leaf === 'tube' ? 27 : 25.5) * k
  const n = [9, 11, 14, 18][look.density] - (broad ? 3 : 0)
  at.forEach((a, i) => p.rosette(a[0], a[1], R * heads[i][2] * (1 - s.stretch * 0.15), { n, cam: 42 * RAD, tilt: (heads[i][0] / 34) * 0.42 - s.stretch * 0.3, old: heads[i][1] < 20 ? 1 : 0.78, low: look.density > 1 ? 4 : 12, wild: look.monstrose ? 0.5 : 0 }))
}

/** Стовпчики: листя ярусами вздовж стебла */
export function column(p: Plant, k: number) {
  const { look, s, r } = p
  const all = [[-17, 56, 0.95], [18, 50, 0.92], [0, 70, 1.08], [-29, 34, 0.82], [30, 30, 0.82]]
  for (const [dx, h0, z] of all.slice(0, look.clumping ? 5 : 3)) {
    const h = h0 * k * (1 + s.stretch * 0.25)
    const path = [0, 0.33, 0.66, 1].map((t): P2 => [CX + dx * k * (0.8 + t * 0.35) - s.stretch * 12 * t * t, SOIL - h * t])
    p.stem(path, 3.8 * k * z)
    const slim = look.leaf === 'narrow'
    const len = (slim ? 17 : 20) * k * z
    const levels = Math.max(3, Math.round((h / ((slim ? 9.4 : 11) - look.density)) * (1 - s.stretch * 0.35)))
    for (let i = 0; i < levels; i++) {
      const t = (i + 0.3) / (levels - 0.4)
      const q = clamp(t, 0, 0.99) * 3
      const [x, y] = along(path[Math.floor(q)], path[Math.min(3, Math.floor(q) + 1)], q % 1)
      const top = i === levels - 1
      const m = (slim ? 7 : 5) + (top ? 1 : 0)
      const ring = Array.from({ length: m }, (_, j) => ((j + (i % 2) / 2) / m) * 360 + 90 + r() * 8 + (look.monstrose ? r() * 50 : 0)).sort((c, d) => Math.sin(c * RAD) - Math.sin(d * RAD))
      for (const th of ring) {
        const e = lerp(16, 44, t) + (slim ? 0 : 16) + (top ? 14 : 0) - s.dry * 10 - (s.dead ? 30 : 0)
        p.leaf({ x, y, th: th * RAD, e0: e * RAD, e1: (e + 30) * RAD, len: len * lerp(1.12, 0.82, t), wide: slim ? 1.5 : 1.15, cam: 34 * RAD, age: 1 - t })
      }
      if (top) p.leaf({ x, y: y - 1, th: 90 * RAD, e0: 70 * RAD, e1: 88 * RAD, len: len * 0.75, wide: 1.3, cam: 34 * RAD, age: 0 })
    }
  }
}

/** Килимок: багато крихітних розеток */
export function mat(p: Plant, k: number) {
  const { look, s, r } = p
  const count = [10, 12, 13, 14][look.density]
  const heads = Array.from({ length: count }, (_, i) => {
    const d = Math.sqrt((i + 0.5) / count)
    const a = i * GOLDEN
    return [CX + Math.cos(a) * d * 39 * k, SOIL - 5 * k + Math.sin(a) * d * 14 * k - (1 - d * d) * 22 * k - s.stretch * 14 * (0.6 + r() * 0.5), 0.88 + r() * 0.3]
  }).sort((a, b) => a[1] - b[1])
  const dome = curve([[CX - 36 * k, SOIL + 2], [CX - 26 * k, SOIL - 16 * k], [CX, SOIL - 26 * k], [CX + 26 * k, SOIL - 16 * k], [CX + 36 * k, SOIL + 2], [CX, SOIL + 7 * k], [CX - 36 * k, SOIL + 2]])
  p.fill(dome, deep(p.body, 0.65))
  for (const [x, y, z] of heads) {
    if (s.stretch > 0.2) p.stem([[x + 2, SOIL], [x + 1, (SOIL + y) / 2], [x, y]], 1.8)
    const old = y > SOIL - 8 ? 1 : 0.6
    if (look.leaf === 'bead') {
      // Головка з кульок: кільце й верхівка
      const R = 1.45 * k * z
      for (let i = 0; i < 7; i++) {
        const a = ((i * 360) / 7 - 90 + x * 9) * RAD
        p.bead(x + Math.cos(a) * 4.9 * R, y + Math.sin(a) * 3.6 * R, 2.9 * R, old)
      }
      for (const [dx, dy, q] of [[-1.9, -1.8, 2.4], [2, -1.6, 2.3], [0, 0.4, 2.3], [0, -3, 1.6]]) p.bead(x + dx * R, y + dy * R, q * R, 0.1)
    } else p.rosette(x, y, 17.5 * k * z, { n: look.density > 1 ? 18 : 14, cam: 46 * RAD, tilt: (x - CX) * 0.013, old, wild: look.monstrose ? 0.4 : 0 })
  }
}

/** Звисає через край горщика */
export function trailing(p: Plant, k: number) {
  const { look, s, r } = p
  const beads = look.leaf === 'bead'
  const size = beads ? 4.1 : look.leaf === 'narrow' ? 16 : 13.5
  const step = (beads ? 5.4 : 8.8) * (1.35 - look.density * 0.15) * (1 + s.stretch * 0.7)
  // Пагони: звідки звисають і як далеко
  const tails = [[-28, 30], [29, 34], [-12, 18], [13, 23], [-38, 22], [39, 18], [1, 12]].slice(0, look.density > 1 ? 7 : 5)
  const vine = mix(p.body, '#8a6a42', 0.5)
  for (const [dx, down] of tails) {
    const d = down * lerp(0.25, 1, k) * (1 + s.stretch * 0.2)
    const x1 = CX + dx * 1.12
    const pts: P2[] = [[CX + dx * 0.5, SOIL - 9], [CX + dx * 0.86, SOIL - 8], [x1, SOIL + 2], [x1 + Math.sign(dx) * 1.5, SOIL + 4 + d * 0.5], [x1 + (r() - 0.5) * 5, Math.min(132, SOIL + 4 + d)]]
    const stem = curve(pts)
    p.under(stem, 2.4)
    p.stroke(stem, beads ? 1.9 : 2.8, p.ink(vine))
    p.stroke(stem, beads ? 0.9 : 1.5, vine)
    const where: [P2, number, number][] = []
    for (let i = 0; i < 4; i++) {
      const m = Math.max(1, Math.round(dist(pts[i], pts[i + 1]) / step))
      for (let j = 0; j < m; j++) where.push([along(pts[i], pts[i + 1], j / m), Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), (i + j / m) / 4])
    }
    if (beads)
      where.forEach(([[x, y], a, t], i) => {
        const side = i % 2 ? 1 : -1
        p.bead(x - Math.sin(a) * side * 2.6, y + Math.cos(a) * side * 2.2, size * (0.82 + r() * 0.36) * (t > 0.85 ? 0.8 : 1), 1 - t, true)
        if (i === where.length - 1) p.bead(pts[4][0], pts[4][1], size * 0.72, 0.2, true)
      })
    // Знизу вгору, як черепиця: верхні листки лягають на нижні
    else
      for (const [[x, y], a, t] of where.reverse()) {
        const z = size * (t > 0.85 ? 0.8 : 1) * (0.92 + r() * 0.16)
        for (const side of look.density > 1 ? [-1, 1, 0] : [-1, 1]) p.leaf({ x, y, th: 0, e0: -a - side * 0.85, e1: -a - side * 0.35, len: z * (side ? 1 : 0.85), wide: 1.1, cam: 0, flat: true, age: 1 - t })
      }
  }
  // Пишна верхівка в горщику
  const kt = Math.max(0.6, k)
  if (beads) {
    for (let i = 0; i < 38; i++) {
      const d = Math.sqrt((38 - i) / 38)
      p.bead(CX + Math.cos(i * GOLDEN) * d * 31 * kt, SOIL - 8 + Math.sin(i * GOLDEN) * d * 8 - (1 - d) * 15 * kt, size * (0.85 + r() * 0.42), d * 0.6, i % 2 === 0)
    }
  } else for (const [dx, dy] of [[-12, -23], [13, -22], [-25, -12], [25, -12], [0, -14], [-11, -3], [12, -3]]) p.rosette(CX + dx * kt, SOIL + dy * kt, size * 1.35, { n: 14, cam: 50 * RAD, tilt: dx * 0.02, old: 0.7 })
}

/** Листок, що вкорінюється: лежить на ґрунті, з рожевими корінцями й маленькою розеткою */
export function leafCutting(p: Plant, size: number) {
  const x = CX - 4
  const y = SOIL - 4
  for (let i = 0; i < 3 + size * 6; i++) {
    const l = 5 + i * 1.4 + size * 4
    const root = curve([[x + 2, y + 1], [x - l * 0.4, y + 2 + (i % 3)], [x - l * 0.75, y + 1.6 + (i % 4) * 1.5], [x - l, y + 3.4 + (i % 3) * 1.8]])
    p.stroke(root, 1.7, '#8c3d4b')
    p.stroke(root, 0.9, '#ffa9a6')
  }
  const { look } = p
  const len = look.leaf === 'bead' ? 24 : look.leaf === 'narrow' ? 50 : 44
  const wide = look.leaf === 'narrow' ? 1.5 : look.leaf === 'round' ? 0.95 : 1.2
  p.leaf({ x, y, th: 0, e0: 4 * RAD, e1: 34 * RAD, len, wide, cam: 0, flat: true, age: 0.5 })
  // Спершу лише рожевий горбочок, далі — крихітна розетка
  if (size < 0.3) {
    const nub = oval(x - 1, y - 1.5, 2.2 + size * 4, 1.8 + size * 3)
    p.fill(nub, '#e7a0a6')
    p.stroke(nub, 0.5, '#8c3d4b')
    p.fill(oval(x - 1.8, y - 2.4, 0.9, 0.6), 'rgba(255,255,255,.8)')
  } else p.rosette(x - 1, y - 2 - size * 3, 5 + size * 15, { n: size < 0.6 ? 5 : 10, old: 0.3 })
}

/** Живець кущика чи звислої рослини: гілочка з голим низом */
export function branch(p: Plant, k: number) {
  const path = bend(CX + 2, SOIL, 42 * k, 3)
  p.stem(path, 5.4 * k)
  const len = 29 * k * (p.look.leaf === 'bead' ? 0.6 : 1)
  for (const [i, th] of [[2, 180], [2, 0], [3, 150], [3, 30]]) p.leaf({ x: path[i][0], y: path[i][1], th: th * RAD, e0: 20 * RAD, e1: 45 * RAD, len, cam: 30 * RAD, age: 0.7 })
  p.rosette(path[4][0], path[4][1], len * 1.25, { n: 13, cam: 38 * RAD, old: 0.6, low: 8 })
}

/** Сіянці: багато крихіток, кожна зі своїм листям; більший size — більше листочків */
export function seedlings(p: Plant, size: number, y0: number, wide: number) {
  const { r, s } = p
  const count = Math.round(7 + size * 4)
  const spots = Array.from({ length: count }, (_, i): P2 => [CX + ((i + 0.5) / count * 2 - 1) * wide + (r() - 0.5) * 2, y0 + (i % 2 ? 3.6 : -3.4) + (r() - 0.5) * 1.4]).sort((a, b) => a[1] - b[1])
  for (const [x, y] of spots) {
    const z = lerp(8, 14, size) * (0.82 + r() * 0.36)
    const h = z * (0.42 + s.stretch * 1.2)
    const stalk = curve([[x, y + 0.5], [x - s.stretch, y - h * 0.5], [x - s.stretch * 2, y - h]])
    p.stroke(stalk, 2.4, p.ink(p.body))
    p.stroke(stalk, 1.4, mix(p.body, '#f7c9b0', 0.5))
    p.rosette(x - s.stretch * 2, y - h, z, { n: s.dead ? 4 : size < 0.35 ? 3 : size < 0.7 ? 6 : 9, cam: 44 * RAD, low: 10, old: 0.2 + r() * 0.8 })
  }
}

/** Опале листя на ґрунті */
export function fallen(p: Plant) {
  p.flush()
  for (const [x, y, e] of [[35, 99, 170], [85, 100, 12], [52, 101, 190]]) p.leaf({ x, y, th: 0, e0: e * RAD, e1: (e + (e > 90 ? -18 : 18)) * RAD, len: p.look.leaf === 'bead' ? 9 : 14, wide: 0.95, cam: 0, flat: true, age: 1 })
}
