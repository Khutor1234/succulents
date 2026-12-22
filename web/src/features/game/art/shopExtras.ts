/** Крамниця: прикраси, які купує гравець — вивіска, гірлянда, килим, тераріум, крісло, люстра. */
import type { Ctx } from './ink'
import { INK, blob, box, castShadow, down, fill, glow, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import { TAU, at, decorPlant, label, leaf, moving, rosette, slab, still, wood } from './props'
import { flower } from './greenhouseBack'
import type { Prop } from './scene'
import { WALL } from './shopRoom'

/** Різьблена вивіска на ланцюжках між лампами */
function sign(c: Ctx) {
  const [x, y, w, h] = [500, 6, 150, 34]
  for (const s of [-1, 1]) line(c, poly([[x + s * 56, -4], [x + s * 56, y + 4]], false), 1.6, '#a88440')
  const p = blob([[x - w / 2, y + 6], [x - w / 2 + 10, y], [x, y - 4], [x + w / 2 - 10, y], [x + w / 2, y + 6], [x + w / 2 - 4, y + h], [x, y + h + 4], [x - w / 2 + 4, y + h]])
  castShadow(c, x + 3, y + h + 10, w / 2, 5, 0.25)
  solid(c, p, '#3f6f5f', [x - w / 2, y - 4, w, h + 8], { width: 2.2, depth: 0.25 })
  line(c, blob([[x - w / 2 + 8, y + 7], [x, y + 1], [x + w / 2 - 8, y + 7], [x + w / 2 - 10, y + h - 3], [x, y + h + 1], [x - w / 2 + 10, y + h - 3]]), 1.4, '#e3bd62')
  label(c, 'Сукуленти', x + 8, y + 22, 15, '#f6e7bf', { italic: true, max: 96 })
  rosette(c, x - 54, y + 17, 9, '#9ac4a8', { rings: 2, flat: 0.9, width: 0.8, tip: '#e8a2a0' })
}

/** Гірлянда з евкаліпта й квіточок попід стелею */
function garland(c: Ctx) {
  const r = random(9)
  const swags = 8
  const step = 972 / swags
  for (let i = 0; i < swags; i++) {
    const [a, b] = [14 + i * step, 14 + (i + 1) * step]
    for (let k = 0; k <= 24; k++) {
      const t = k / 24
      const x = a + (b - a) * t
      const y = 12 + Math.sin(t * Math.PI) * 26
      leaf(c, x + (r() - 0.5) * 6, y + (r() - 0.5) * 6, 9 + r() * 3, 6, r() * TAU, r() < 0.5 ? '#86ad9a' : '#a9c7b0', { width: 0.8 })
      if (k % 6 === 3) flower(c, x, y + 3, 5, ['#f3a7b4', '#fff1ea', '#f2c25a'][(i + k) % 3])
    }
    fill(c, oval(a, 12, 4), '#e3bd62')
    line(c, oval(a, 12, 4), 1.2, INK)
  }
}

/** Великий килим із візерунком на місці круглого */
function rug(c: Ctx) {
  const [x, y, rx, ry] = [500, 556, 176, 70]
  castShadow(c, x + 4, y + 6, rx + 8, ry + 6, 0.3)
  for (let i = 0; i < 100; i++) { const a = (i / 100) * TAU; line(c, poly([[x + Math.cos(a) * (rx - 4), y + Math.sin(a) * (ry - 2)], [x + Math.cos(a) * (rx + 7), y + Math.sin(a) * (ry + 4)]], false), 1.8, '#ecdcb8') }
  for (const [k, col] of [[1, '#a5533f'], [0.94, '#e3c38a'], [0.9, '#3f6f5f'], [0.72, '#a5533f'], [0.68, '#e3c38a'], [0.64, '#8c4b42']] as const) fill(c, oval(x, y, rx * k, ry * k), col)
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU
    at(c, x + Math.cos(a) * rx * 0.81, y + Math.sin(a) * ry * 0.81, () => fill(c, poly([[0, -4], [6, 0], [0, 4], [-6, 0]]), i % 2 ? '#e3c38a' : '#c98a5a'))
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    at(c, x + Math.cos(a) * rx * 0.38, y + Math.sin(a) * ry * 0.38, () => {
      leaf(c, 0, 0, 22, 9, a, '#6f9d86', { width: 0.7 })
    })
  }
  solid(c, oval(x, y, 34, 14), '#e3c38a', [x - 34, y - 14, 68, 28], { width: 1.4 })
  for (let i = 0; i < 6; i++) fill(c, oval(x + Math.cos((i / 6) * TAU) * 14, y + Math.sin((i / 6) * TAU) * 5.6, 8, 3.6, (i / 6) * TAU), '#c9775a')
  inside(c, oval(x, y, rx, ry), () => {
    c.strokeStyle = 'rgba(60,30,30,.07)'
    c.lineWidth = 1
    c.beginPath()
    for (let k = y - ry; k < y + ry; k += 3) { c.moveTo(x - rx, k); c.lineTo(x + rx, k) }
    c.stroke()
  })
  line(c, oval(x, y, rx, ry), 2, '#6e3a2c')
}

/** Тераріум-будиночок на ніжках: низ по центру в (x, base) */
function terrarium(c: Ctx, x: number, base: number) {
  castShadow(c, x + 4, base - 2, 42, 10, 0.4)
  for (const k of [-30, 24]) wood(c, x + k, base - 52, 7, 52, { color: '#6a4630', vertical: true, seed: k + 40 })
  wood(c, x - 38, base - 58, 76, 10, { color: '#8a5a38', r: 3 })
  const top = base - 136
  const glass = poly([[x - 34, base - 58], [x - 34, top + 30], [x, top], [x + 34, top + 30], [x + 34, base - 58]])
  inside(c, glass, () => {
    fill(c, box(x - 34, top, 68, 80), 'rgba(205,235,232,.45)')
    fill(c, box(x - 34, base - 76, 68, 18), down(c, base - 76, base - 58, '#8a6a4a', '#5a4130'))
    fill(c, box(x - 34, base - 82, 68, 7), '#c9b28a')
    decorPlant(c, x - 14, base - 66, 0.5, 'rosette', { bare: true, seed: 3 })
    decorPlant(c, x + 14, base - 66, 0.46, 'cactus', { bare: true, bloom: '#e8849a', seed: 6 })
    for (const [px, col] of [[x - 26, '#b9a28e'], [x + 2, '#d0c2b0'], [x + 26, '#a9b4a8']] as const) fill(c, oval(px, base - 68, 5, 3.4), col)
    fill(c, poly([[x - 26, top + 30], [x - 18, top + 24], [x - 22, base - 62], [x - 30, base - 62]]), 'rgba(255,255,255,.45)')
  })
  line(c, glass, 2.4, '#4b6355')
  for (const p of [[[x, top], [x, base - 58]], [[x - 34, top + 30], [x + 34, top + 30]], [[x - 34, base - 92], [x + 34, base - 92]]] as const) line(c, poly(p as never, false), 1.6, '#4b6355')
  fill(c, oval(x, top - 2, 4), '#e3bd62')
}

/** Глибоке оксамитове крісло з вухами й пуфик */
function wingback(c: Ctx, x: number, base: number) {
  const col = '#3f7a64'
  castShadow(c, x + 8, base - 10, 74, 26, 0.38)
  for (const k of [-44, 36]) slab(c, x + k, base - 10, 8, 10, '#5a3b28', { r: 1 })
  const back = blob([[x - 44, base - 26], [x - 54, base - 80], [x - 50, base - 112], [x - 24, base - 120], [x, base - 116], [x + 24, base - 120], [x + 50, base - 112], [x + 54, base - 80], [x + 44, base - 26]])
  solid(c, back, col, [x - 54, base - 120, 108, 94], { depth: 0.45 })
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) {
    const [px, py] = [x - 24 + i * 16 + (j % 2) * 8, base - 104 + j * 16]
    fill(c, oval(px, py, 2.4), shade(col, 0.6))
    fill(c, oval(px - 0.6, py - 0.8, 1.1), tint(col, 0.5))
  }
  solid(c, blob([[x - 36, base - 42], [x, base - 48], [x + 36, base - 42], [x + 38, base - 22], [x, base - 18], [x - 38, base - 22]]), tint(col, 0.16), [x - 38, base - 48, 76, 30])
  slab(c, x - 42, base - 25, 84, 17, shade(col, 0.12), { r: 4, detail: () => { for (let i = 0; i < 12; i++) fill(c, oval(x - 38 + i * 7, base - 12, 1.3), '#e3bd62') } })
  for (const d of [-1, 1]) slab(c, x + (d < 0 ? -60 : 40), base - 62, 20, 54, shade(col, d > 0 ? 0.14 : 0), { r: [10, 10, 4, 4], depth: 0.45 })
  solid(c, blob([[x - 18, base - 44], [x - 20, base - 64], [x + 4, base - 66], [x + 6, base - 46]]), '#e3c38a', [x - 20, base - 66, 26, 22], { width: 1.6, detail: () => flower(c, x - 7, base - 56, 4.4, '#c9775a') })
}

/** Латунна люстра на п'ять свічок */
function chandelier(c: Ctx, night: boolean, top: number) {
  const [x, y] = [500, 146]
  if (night) fill(c, oval(x, y - 6, 90), glow(c, x, y - 6, 90, 'rgba(255,226,150,.65)', 'rgba(255,210,120,0)'))
  line(c, poly([[x, top], [x, y - 30]], false), 2.2, '#8a6a3a')
  for (let k = top + 6; k < y - 34; k += 9) line(c, oval(x, k, 2, 3.4), 1.2, '#8a6a3a')
  fill(c, oval(x, y - 30, 5, 4), '#d9b25c')
  const arm = blob([[x - 46, y - 14], [x - 24, y + 4], [x, y + 8], [x + 24, y + 4], [x + 46, y - 14]], false)
  line(c, arm, 5.4, INK)
  line(c, arm, 3, '#d9b25c')
  solid(c, oval(x, y, 9, 12), '#d9b25c', [x - 9, y - 12, 18, 24], { width: 1.8 })
  for (const k of [-46, -24, 0, 24, 46]) {
    const cy = y - 14 + (Math.abs(k) < 30 ? (k === 0 ? 0 : 18) : 0) - (k === 0 ? 14 : 0)
    slab(c, x + k - 7, cy - 4, 14, 5, '#d9b25c', { r: 2, width: 1.3 })
    slab(c, x + k - 3, cy - 18, 6, 14, '#fbf3e0', { r: 1, width: 1.2 })
    fill(c, blob([[x + k, cy - 28], [x + k + 3, cy - 21], [x + k, cy - 18], [x + k - 3, cy - 21]]), night ? '#ffd36a' : '#ffe9a8')
  }
  for (let i = 0; i < 5; i++) fill(c, oval(x - 30 + i * 15, y + 18 + (i % 2) * 6, 2.4, 3.6), 'rgba(220,240,255,.85)')
}

export function shopDecor(o: { night: boolean }, decor: readonly string[] = []): { props: Prop[]; walls: [number, number, number, number][]; armchair: boolean } {
  const has = (id: string) => decor.includes(id)
  const props: Prop[] = []
  const walls: [number, number, number, number][] = []
  if (has('shop-rug')) props.push(still(0.5, [310, 470, 380, 170], (c) => rug(c)))
  if (has('shop-garland')) props.push(still(WALL + 2, [0, 0, 1000, 60], (c) => garland(c)))
  if (has('shop-sign')) props.push(still(WALL + 4, [410, -6, 180, 60], (c) => sign(c)))
  if (has('shop-chandelier')) {
    props.push(still(400, [380, -6, 240, 260], (c) => chandelier(c, o.night, has('shop-sign') ? 40 : -4)))
    if (o.night) props.push(moving(1e5 + 1, [280, 40, 440, 320], (c) => {
      c.globalCompositeOperation = 'lighter'
      fill(c, oval(500, 200, 220, 160), glow(c, 500, 200, 220, 'rgba(120,90,40,.35)', 'rgba(120,90,40,0)'))
    }))
  }
  if (has('shop-terrarium')) {
    props.push(still(470, [570, 320, 120, 160], (c) => terrarium(c, 628, 470)))
    walls.push([596, 458, 64, 14])
  }
  if (has('shop-armchair')) props.push(still(720, [30, 580, 260, 160], (c) => wingback(c, 106, 716)))
  return { props, walls, armchair: has('shop-armchair') }
}
