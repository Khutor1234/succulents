/**
 * Спільна «коробка» для кімнат-місць (лабораторія, виставка): задня стіна з вікнами й краєвидом,
 * підлога, передня низька стінка з дверима надвір. Меблі малює кожна кімната сама.
 */
import type { SceneLook } from './scene'
import type { Ctx } from './ink'
import { across, alpha, blob, box, down, fill, glow, inside, line, mix, oval, poly, random, shade, tint } from './ink'
import { dots, foliage, slab, snowCap, wood } from './props'

export interface Room {
  w: number
  h: number
  /** Де закінчується задня стіна */
  wall: number
  /** Отвір дверей у передній стінці */
  door: readonly [number, number]
  plaster: string
  /** Низ стіни: панелі чи плитка */
  dado: string
  dadoKind: 'tiles' | 'panels'
  trim: string
  floor: 'lab' | 'marble'
  windows: readonly { x: number; w: number; arch?: boolean }[]
}

const SKY = {
  spring: ['#9fd6e8', '#eef5e2', '#a6cd8e', '#7fae5e'],
  summer: ['#7fc8e8', '#eaf4dc', '#8fbd75', '#5f9650'],
  autumn: ['#a9cdd8', '#fbe6c4', '#cdb06a', '#c98a3e'],
  winter: ['#aac6dc', '#f2f4f2', '#eaf1f6', '#8fa8a0'],
} as const

/** Вікно з краєвидом: агави й пагорби нагір'я */
function window_(c: Ctx, o: SceneLook, x: number, y: number, w: number, h: number, arch: boolean, trim: string, seed: number) {
  const [s0, s1, hill, bush] = SKY[o.season]
  const dim = (col: string) => (o.night ? mix(shade(col, 0.4), '#2a3870', 0.5) : col)
  const shape = new Path2D()
  if (arch) {
    shape.moveTo(x, y + h)
    shape.lineTo(x, y + w / 2)
    shape.arc(x + w / 2, y + w / 2, w / 2, Math.PI, Math.PI * 2)
    shape.lineTo(x + w, y + h)
    shape.closePath()
  } else shape.rect(x, y, w, h)
  fill(c, box(x - 12, y - 6, w + 24, h + 18, arch ? [w / 2 + 12, w / 2 + 12, 4, 4] : 4), 'rgba(60,40,30,.16)')
  inside(c, shape, () => {
    c.fillStyle = o.night ? down(c, y, y + h, '#1f2c62', '#55639e') : down(c, y, y + h, s0, s1)
    c.fillRect(x, y, w, h)
    if (o.night) dots(c, 16, seed, [x, y, w, h * 0.5], ['#fff6d6'], [0.6, 1.3], 1)
    else for (const [dx, dy, r] of [[0.3, 0.25, 11], [0.7, 0.4, 8]]) fill(c, oval(x + w * dx, y + h * dy, r * 1.6, r * 0.8), 'rgba(255,255,255,.85)')
    fill(c, blob([[x - 10, y + h], [x - 10, y + h * 0.7], [x + w * 0.45, y + h * 0.62], [x + w + 10, y + h * 0.72], [x + w + 10, y + h]]), dim(hill))
    if (o.season !== 'winter') foliage(c, [{ x: x + w * 0.22, y: y + h * 0.7, r: 13 }, { x: x + w * 0.36, y: y + h * 0.66, r: 11 }], dim(bush), seed, { dab: 3, width: 1 })
    else snowCap(c, x + w * 0.1, y + h * 0.72, w * 0.4, 10, seed)
    fill(c, box(x, y + h * 0.86, w, h * 0.14), dim(shade(hill, 0.12)))
    for (const [d, q] of [[20, 24], [56, 8]]) fill(c, poly([[x + d + 30, y], [x + d + 30 + q, y], [x + d + q - 40, y + h], [x + d - 40, y + h]]), 'rgba(255,255,255,.16)')
  })
  for (const [lw, col] of [[10, '#4a3a30'], [6.4, trim]] as const) line(c, shape, lw, col)
  const bar = (a: [number, number], b: [number, number]) => { line(c, poly([a, b], false), 5, '#4a3a30'); line(c, poly([a, b], false), 2.8, trim) }
  bar([x + w / 2, y + (arch ? 0 : 0)], [x + w / 2, y + h])
  for (const k of [0.4, 0.72]) bar([x, y + h * k], [x + w, y + h * k])
  slab(c, x - 14, y + h - 2, w + 28, 10, trim, { r: 2, width: 1.8, depth: 0.15 })
  if (o.season === 'winter') snowCap(c, x + 4, y + h - 4, w - 8, 6, seed)
}

function walls(c: Ctx, o: SceneLook, R: Room) {
  const r = random(9)
  c.fillStyle = down(c, 0, R.wall, shade(R.plaster, 0.16), R.plaster, tint(R.plaster, 0.12))
  c.fillRect(0, 0, R.w, R.wall)
  // Легка фактура штукатурки
  for (let i = 0; i < R.w / 6; i++) fill(c, oval(r() * R.w, r() * R.wall, 6 + r() * 14, 2 + r() * 4), alpha(r() < 0.5 ? '#ffffff' : shade(R.plaster, 0.4), 0.06))
  const top = R.wall - 74
  if (R.dadoKind === 'tiles') {
    // Біла «кабанчик»-плитка
    fill(c, box(0, top, R.w, R.wall - top), shade(R.dado, 0.12))
    for (let j = 0; top + j * 14 < R.wall; j++) for (let i = -1; i * 30 < R.w; i++) {
      const [tx, ty] = [i * 30 + (j % 2) * 15, top + j * 14]
      fill(c, box(tx + 1, ty + 1, 28, 12, 3), down(c, ty, ty + 13, tint(R.dado, 0.3), R.dado))
      fill(c, box(tx + 4, ty + 2.4, 14, 2, 1), 'rgba(255,255,255,.55)')
    }
  } else {
    fill(c, box(0, top, R.w, R.wall - top), down(c, top, R.wall, tint(R.dado, 0.08), R.dado, shade(R.dado, 0.2)))
    for (let x = 12; x < R.w; x += 72) {
      fill(c, box(x, top + 12, 60, 46, 3), shade(R.dado, 0.1))
      line(c, box(x, top + 12, 60, 46, 3), 1.5, shade(R.dado, 0.55))
      line(c, poly([[x + 2, top + 57], [x + 59, top + 57], [x + 59, top + 14]], false), 1.3, tint(R.dado, 0.35))
    }
  }
  slab(c, -6, top - 6, R.w + 12, 10, R.trim, { r: 0, width: 1.8, depth: 0.15 })
  slab(c, -6, R.wall - 12, R.w + 12, 13, R.trim, { r: 0, width: 1.8, depth: 0.15 })
  R.windows.forEach((wd, i) => window_(c, o, wd.x, 30, wd.w, top - 46, wd.arch ?? false, R.trim, i + 3))
  wood(c, -6, -6, R.w + 12, 20, { color: shade(R.trim, 0.45), size: 10, seed: 3 })
  c.fillStyle = down(c, 14, 40, 'rgba(50,30,30,.28)', 'rgba(50,30,30,0)')
  c.fillRect(0, 14, R.w, 26)
}

function floor(c: Ctx, o: SceneLook, R: Room) {
  const r = random(21)
  const dim = (x: string) => (o.night ? mix(x, '#8a8296', 0.32) : x)
  const y0 = R.wall
  if (R.floor === 'lab') {
    // Світла плитка: білі й м'ятні квадрати
    const t = 46
    fill(c, box(0, y0, R.w, R.h - y0), dim('#cfd8cf'))
    for (let j = 0; y0 + j * t * 0.74 < R.h; j++) for (let i = 0; i * t < R.w; i++) {
      const [x, y] = [i * t, y0 + j * t * 0.74]
      const k = (i + j) % 2 ? '#eef2ea' : '#cfe3d6'
      fill(c, box(x + 1, y + 1, t - 2, t * 0.74 - 2, 2), down(c, y, y + t * 0.74, dim(tint(k, 0.2)), dim(k)))
      if (r() < 0.2) fill(c, oval(x + t * r(), y + 10 * r() + 4, 10, 2.4, -0.3), 'rgba(255,255,255,.3)')
    }
  } else {
    // Полірований мармур із темною облямівкою й ромбами
    const t = 64
    fill(c, box(0, y0, R.w, R.h - y0), dim('#d9cfbd'))
    for (let j = 0; y0 + j * t * 0.7 < R.h; j++) for (let i = 0; i * t < R.w; i++) {
      const [x, y] = [i * t, y0 + j * t * 0.7]
      const k = mix((i + j) % 2 ? '#f3ece0' : '#e6dccb', '#ffffff', r() * 0.2)
      fill(c, box(x + 0.8, y + 0.8, t - 1.6, t * 0.7 - 1.6, 1.5), down(c, y, y + t * 0.7, dim(tint(k, 0.15)), dim(k)))
      for (let v = 0; v < 2; v++) line(c, blob([[x + r() * t, y], [x + r() * t, y + t * 0.35], [x + r() * t, y + t * 0.7]], false), 0.8, alpha('#a89a88', 0.22))
    }
    for (let j = 0; y0 + j * t * 0.7 <= R.h; j++) for (let i = 0; i * t <= R.w; i++) {
      const [x, y] = [i * t, y0 + j * t * 0.7]
      fill(c, poly([[x, y - 7], [x + 9, y], [x, y + 7], [x - 9, y]]), dim('#4f7a6a'))
    }
    // Ковзні відблиски вікон на мармурі
    if (!o.night) for (const wd of R.windows) fill(c, poly([[wd.x + 10, y0 + 4], [wd.x + wd.w - 10, y0 + 4], [wd.x + wd.w + 80, y0 + 240], [wd.x + 90, y0 + 240]]), down(c, y0, y0 + 240, 'rgba(255,250,230,.3)', 'rgba(255,250,230,0)'))
  }
  fill(c, box(0, y0, R.w, R.h - y0), glow(c, R.w / 2, (y0 + R.h) / 2, R.w * 0.62, 'rgba(255,240,200,.14)', 'rgba(255,230,180,.03)', 'rgba(60,36,50,.26)'))
  fill(c, box(0, y0, R.w, 50), down(c, y0, y0 + 50, 'rgba(50,28,36,.36)', 'rgba(50,28,36,0)'))
}

function front(c: Ctx, o: SceneLook, R: Room) {
  const [a, b] = R.door
  const F = R.h - 24
  c.fillStyle = o.night ? '#4a5a86' : o.season === 'winter' ? '#eef4f9' : '#a3c974'
  c.fillRect(a, F, b - a, 40)
  wood(c, a, F - 2, b - a, 12, { color: '#a98a68', r: 0 })
  slab(c, (a + b) / 2 - 56, F - 46, 112, 40, '#5f7a5c', { r: 4, width: 2, depth: 0.15, detail: () => dots(c, 200, 3, [(a + b) / 2 - 56, F - 46, 112, 40], ['rgba(255,240,210,.2)', 'rgba(30,40,30,.2)'], [0.8, 1.6]) })
  const ledge = (x: number, w: number) => {
    c.fillStyle = down(c, F - 20, F, 'rgba(60,35,45,0)', 'rgba(60,35,45,.2)')
    c.fillRect(x, F - 20, w, 20)
    c.fillStyle = R.dado
    c.fillRect(x, F + 8, w, 30)
    slab(c, x, F, w, 9, R.trim, { r: 0, width: 2, depth: 0.12 })
  }
  ledge(-4, a + 4)
  ledge(b, R.w - b + 4)
  for (const x of [0, R.w - 12]) slab(c, x - 2, -4, 16, R.h + 8, R.trim, { r: 0, width: 2, depth: 0.1 })
  for (const [x0, x1] of [[14, 90], [R.w - 14, R.w - 90]]) { c.fillStyle = across(c, x0, x1, 'rgba(50,28,36,.24)', 'rgba(50,28,36,0)'); c.fillRect(Math.min(x0, x1), R.wall, 76, R.h) }
}

export function paintRoom(c: Ctx, o: SceneLook, R: Room) {
  floor(c, o, R)
  walls(c, o, R)
  front(c, o, R)
}
/** Стіни й двері кімнати для ходіння */
export function roomWalls(R: Room): [number, number, number, number][] {
  const [a, b] = R.door
  return [[0, 0, R.w, R.wall + 6], [0, 0, 14, R.h], [R.w - 14, 0, 14, R.h], [0, R.h - 30, a, 30], [b, R.h - 30, R.w - b, 30]]
}
/** Світло лампи на стіні */
export function wallLight(c: Ctx, x: number, y: number, lit: boolean) {
  fill(c, oval(x, y + 8, lit ? 70 : 40), glow(c, x, y + 8, lit ? 70 : 40, lit ? 'rgba(255,214,140,.55)' : 'rgba(255,236,190,.26)', 'rgba(255,200,110,0)'))
  slab(c, x - 4, y + 4, 8, 20, '#a88440', { r: 2, width: 1.4 })
  slab(c, x - 11, y - 12, 22, 18, lit ? '#ffe3a6' : '#f4e3bf', { r: [3, 3, 6, 6], width: 1.7 })
}
