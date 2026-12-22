/** Крамниця: стелаж, прилавок, аптечна шафа, ґрунти, подарунок — кожне місце, до якого підходять. */
import type { Ctx } from './ink'
import { INK, PAL, across, alpha, blob, box, castShadow, down, fill, glow, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import { TAU, at, basket, boardTop, crate, decorPlant, dots, floorShadow, inkFor, label, leaf, panel, pot, potStack, priceTag, sack, shine, slab, wateringCan, wood, woodSign } from './props'

// ---------- Рослини тижня ----------

/** Продано: порожнє місце з табличкою */
function emptyPlace(c: Ctx, x: number, y: number) {
  line(c, oval(x, y - 1, 19, 6), 1.6, 'rgba(90,60,40,.45)')
  slab(c, x - 2, y - 44, 4, 44, '#8a5a33', { r: 1, width: 1.4 })
  slab(c, x - 25, y - 60, 50, 22, '#fff4d8', { r: 3, width: 1.6, depth: 0.1 })
  label(c, 'продано', x, y - 48.5, 11, '#a5573a', { italic: true })
}
/** Сходинки для рослин: низ ліворуч у (x, base), ширина w. Рослини — по 3 на сходинці. */
export function plantStand(c: Ctx, x: number, base: number, w: number, plants: readonly (((c: Ctx, time?: number) => void) | null)[], time = 0) {
  floorShadow(c, x, base, w, 60)
  const wd = '#b9824e'
  for (const px of [x + 4, x + w - 14]) wood(c, px, base - 128, 10, 128, { color: shade(wd, 0.25), vertical: true, seed: px })
  const tier = (y: number, h: number, first: number, inset: number) => {
    const [tx, tw] = [x + inset, w - inset * 2]
    wood(c, tx, y + 6, tw, h, { color: shade(wd, 0.12), size: h / 2, seed: y })
    c.fillStyle = down(c, y, y + 26, 'rgba(50,25,30,.5)', 'rgba(50,25,30,0)')
    c.fillRect(tx, y + 6, tw, 22)
    boardTop(c, tx - 4, y - 32, tw + 8, 32, { color: wd, seed: y + 2 })
    for (let i = 0; i < 3; i++) {
      const p = plants[first + i]
      const px = tx + (tw * (i + 0.5)) / 3
      castShadow(c, px + 5, y - 13, 34, 9, 0.4)
      if (p) at(c, px, y - 11, () => p(c, time), 0.82)
      else emptyPlace(c, px, y - 11)
    }
  }
  tier(base - 110, 60, 3, 6)
  tier(base - 42, 36, 0, 0)
  for (let i = 0; i < 3; i++) {
    const px = x + (w * (i + 0.5)) / 3
    slab(c, px - 13, base - 33, 26, 14, '#fff4d8', { r: 2, width: 1.4, depth: 0.1 })
    line(c, poly([[px - 8, base - 28], [px + 8, base - 28]], false), 1.3, '#8a6f58')
    line(c, poly([[px - 8, base - 24], [px + 3, base - 24]], false), 1.3, '#c96f45')
  }
  for (const px of [x + 6, x + w - 16]) slab(c, px, base - 6, 10, 7, shade(wd, 0.4), { r: 1, width: 1.8 })
}

// ---------- Прилавок ----------

function register(c: Ctx, x: number, y: number) {
  castShadow(c, x + 4, y, 38, 7, 0.4)
  const m = '#a9563a'
  slab(c, x - 31, y - 17, 62, 17, shade(m, 0.2), { r: 3 })
  line(c, poly([[x - 7, y - 8], [x + 7, y - 8]], false), 3, '#e3bd62')
  solid(c, blob([[x - 28, y - 17], [x - 27, y - 32], [x - 16, y - 50], [x + 16, y - 50], [x + 27, y - 32], [x + 28, y - 17]]), m, [x - 28, y - 52, 56, 36], { depth: 0.5 })
  slab(c, x - 20, y - 68, 40, 20, '#d9b25c', { r: [8, 8, 2, 2], depth: 0.45 })
  fill(c, box(x - 15, y - 63, 30, 11, 2), '#3d3a35')
  label(c, '25 ₴', x, y - 57, 9, '#ffe9a8')
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
    const [kx, ky] = [x - 16 + i * 8, y - 41 + j * 7.4]
    fill(c, oval(kx, ky + 1.4, 3.2, 2.8), shade(m, 0.65))
    fill(c, oval(kx, ky, 3, 2.5), i === 4 ? '#e08a4f' : '#fff2d6')
    line(c, oval(kx, ky, 3, 2.5), 0.8, INK)
  }
  line(c, poly([[x + 27, y - 28], [x + 37, y - 36]], false), 3.4, '#d9b25c')
  line(c, oval(x + 38, y - 38, 3.4), 3, '#6a3d2a')
  shine(c, x - 22, y - 36, 12, 3, 0.4)
}
export function bell(c: Ctx, x: number, y: number) {
  castShadow(c, x + 2, y, 14, 4, 0.4)
  slab(c, x - 11, y - 4, 22, 4, '#5a4436', { r: 2, width: 1.5 })
  solid(c, box(x - 10, y - 15, 20, 11, [10, 10, 0, 0]), '#e8bf58', [x - 10, y - 15, 20, 11], { width: 1.7, depth: 0.5 })
  fill(c, oval(x, y - 16.5, 2.4), '#7a5a30')
  shine(c, x - 6, y - 11, 5, 2, 0.8)
}
/** Фітолампа на підставці з рослинкою під нею */
export function growLamp(c: Ctx, x: number, y: number) {
  castShadow(c, x + 4, y, 34, 7, 0.4)
  slab(c, x - 28, y - 6, 56, 6, '#4b5d58', { r: 2 })
  decorPlant(c, x + 3, y - 5, 0.52, 'rosette', { pot: '#efe4cf', style: 'round', color: '#b48ab4', tip: '#f0a5b8' })
  const arm = blob([[x - 23, y - 6], [x - 24, y - 38], [x - 14, y - 54], [x + 2, y - 54]], false)
  line(c, arm, 4.6, INK)
  line(c, arm, 2.4, '#7d918a')
  fill(c, poly([[x - 20, y - 48], [x + 26, y - 48], [x + 34, y - 6], [x - 26, y - 6]]), down(c, y - 50, y - 4, 'rgba(255,180,235,.5)', 'rgba(255,190,240,.04)'))
  slab(c, x - 23, y - 56, 52, 9, '#5c7068', { r: 4 })
  fill(c, box(x - 19, y - 49, 44, 3, 1.5), '#ffd0f2')
}
/** Вентилятор */
export function fan(c: Ctx, x: number, y: number, s = 1) {
  at(c, x, y, () => {
    slab(c, -12, -4, 24, 5, '#5f8f8a', { r: 2, width: 1.6 })
    slab(c, -2.5, -14, 5, 11, '#5f8f8a', { r: 1, width: 1.4 })
    fill(c, oval(0, -27, 15), '#e7efe6')
    for (let i = 0; i < 4; i++) at(c, 0, -27, () => fill(c, blob([[0, 0], [5, -6], [4, -12.5], [-3, -12], [-2, -4]]), '#7fb0a8'), 1, (i * TAU) / 4)
    for (const q of [15, 10, 5]) line(c, oval(0, -27, q), q > 14 ? 2.4 : 0.9, '#3f5f5a')
    for (let i = 0; i < 8; i++) line(c, poly([[0, -27], [Math.cos(i * 0.785) * 15, -27 + Math.sin(i * 0.785) * 15]], false), 0.8, '#3f5f5a')
    fill(c, oval(0, -27, 3), '#e08a4f')
  }, s)
}
/** Обігрівач */
export function heater(c: Ctx, x: number, y: number, s = 1) {
  at(c, x, y, () => {
    slab(c, -20, -28, 40, 25, '#e9dfcb', { r: 4, width: 1.8 })
    for (let i = 0; i < 6; i++) fill(c, box(-16 + i * 4.6, -24, 2.8, 17, 1.4), across(c, -16, 10, '#f0a24a', '#d9552f'))
    fill(c, oval(15.4, -20, 2.2), '#5c7068')
    fill(c, oval(15.4, -12, 2.2), '#d9552f')
    for (const k of [-15, 11]) slab(c, k, -4, 5, 4, '#5c4a40', { r: 1, width: 1.2 })
  }, s)
}
export function loupe(c: Ctx, x: number, y: number) {
  line(c, poly([[x + 4, y + 4], [x + 13, y + 13]], false), 5, '#6a3f28')
  fill(c, oval(x, y, 7), 'rgba(205,236,236,.9)')
  line(c, oval(x, y, 7), 2.6, '#d1a04a')
  shine(c, x - 4, y - 4, 5, 2, 0.9)
}
function brush(c: Ctx, x: number, y: number) {
  at(c, x, y, () => {
    const hair = blob([[-3, 9], [-3.4, 14], [0, 20], [3.4, 14], [3, 9]])
    fill(c, hair, '#f2d79b')
    line(c, hair, 1.1, '#6a4a2c')
    slab(c, -2, -13, 4, 18, '#c4683f', { r: 2, width: 1.2 })
    slab(c, -2.6, 4, 5.2, 5, '#d9bd6a', { r: 0, width: 1.1 })
  }, 1, 0.5)
}
function meter(c: Ctx, x: number, y: number) {
  line(c, poly([[x, y + 4], [x, y + 20]], false), 2.4, '#8f9a94')
  slab(c, x - 9, y - 12, 18, 17, '#4f8a6f', { r: 4, width: 1.5 })
  fill(c, oval(x, y - 3, 6.4, 5.4), '#fff8e2')
  line(c, poly([[x, y - 1], [x + 3.6, y - 5.5]], false), 1.4, '#c9432f')
}

/** Прилавок зі скляною вітриною: низ ліворуч у (x, base) */
export function counter(c: Ctx, x: number, base: number, w: number) {
  const top = base - 102
  floorShadow(c, x, base, w, 54, 0.36)
  const col = '#a9693c'
  wood(c, x, top + 36, w, 66, { color: col, vertical: true, size: 22, seed: 8 })
  const [vx, vw] = [x + 74, w - 148]
  const glass = box(vx, top + 50, vw, 41, 3)
  fill(c, glass, down(c, top + 50, base - 11, '#6b4a38', '#8d6446'))
  fill(c, box(vx + 2, base - 22, vw - 4, 10), '#e6cfa4')
  inside(c, glass, () => fill(c, oval(vx + vw / 2, top + 54, vw * 0.5), glow(c, vx + vw / 2, top + 54, vw * 0.5, 'rgba(255,226,150,.5)', 'rgba(255,226,150,0)')))
  loupe(c, vx + 20, top + 66)
  brush(c, vx + 48, top + 66)
  meter(c, vx + 74, top + 69)
  slab(c, vx + 96, top + 62, 28, 21, '#d6e6e0', { r: 2, width: 1.4 })
  line(c, blob([[vx + 101, top + 78], [vx + 105, top + 66], [vx + 112, top + 77], [vx + 118, top + 67]], false), 2.2, '#4a6a78')
  fill(c, glass, 'rgba(205,236,232,.14)')
  fill(c, poly([[vx + 10, top + 50], [vx + 30, top + 50], [vx + 8, base - 11], [vx, base - 11], [vx, top + 78]]), 'rgba(255,255,255,.22)')
  fill(c, poly([[vx + 84, top + 50], [vx + 92, top + 50], [vx + 64, base - 11], [vx + 56, base - 11]]), 'rgba(255,255,255,.16)')
  line(c, glass, 4.6, inkFor(col))
  line(c, glass, 2, '#d9b25c')
  for (const px of [x + 8, x + w - 64]) {
    panel(c, px, top + 50, 56, 41, col)
    for (let i = 0; i < 8; i++) leaf(c, px + 28, top + 71, 13, 7, (i / 8) * TAU, '#c98a54', { width: 1, tip: '#e2b27c' })
  }
  wood(c, x - 2, base - 8, w + 4, 8, { color: shade(col, 0.35) })
  boardTop(c, x - 7, top, w + 14, 32, { color: '#d39a5f', lip: 10, seed: 15 })
  // На стільниці
  register(c, x + 44, top + 26)
  bell(c, x + 100, top + 27)
  slab(c, x + 124, top + 18, 40, 9, '#f7ecd0', { r: 1, width: 1.4, depth: 0.1 })
  for (const [k, e] of [[21, 155], [24, 148]]) line(c, poly([[x + 129, top + k], [x + e, top + k]], false), 1, '#8a7a68')
  line(c, poly([[x + 158, top + 24], [x + 170, top + 12]], false), 3, '#c96f45')
  line(c, oval(x + 196, top + 18, 4, 4.5), 2.4, '#4a6674')
  slab(c, x + 178, top + 11, 16, 16, '#7a9fb0', { r: [1, 1, 5, 5], width: 1.6 })
  fill(c, oval(x + 186, top + 12, 6.4, 2), '#7c4a2c')
  growLamp(c, x + w - 42, top + 27)
}

/** Полиці на стіні за прилавком */
export function backShelves(c: Ctx, x: number, w: number) {
  for (const y of [94, 146]) {
    for (const k of [0.1, 0.9]) slab(c, x + w * k - 3, y + 5, 6, 14, '#6a482f', { r: [0, 0, 3, 3], width: 1.5 })
    c.fillStyle = down(c, y + 6, y + 20, 'rgba(70,40,30,.28)', 'rgba(70,40,30,0)')
    c.fillRect(x + 3, y + 6, w, 14)
    wood(c, x, y, w, 8, { color: '#b9824e' })
  }
  const jar = (jx: number, y: number, col: string, h = 26) => {
    slab(c, jx - 9, y - h, 18, h, '#d6e8e2', { r: 4, width: 1.5, detail: () => dots(c, 60, jx, [jx - 9, y - h * 0.68, 18, h * 0.7], [col, tint(col, 0.35), shade(col, 0.2)], [1.4, 2.4]) })
    slab(c, jx - 9.5, y - h - 5, 19, 6, '#b98a52', { r: 2, width: 1.4 })
    shine(c, jx - 6, y - h + 4, h * 0.5, 2.4, 0.7)
  }
  decorPlant(c, x + 24, 94, 0.6, 'trail', { pot: '#e9dcc3', style: 'dots', seed: 5 })
  jar(x + 58, 94, '#c98a5a')
  jar(x + 80, 94, '#ddd2bf', 21)
  // Лампа-розсадник
  slab(c, x + 100, 50, 46, 10, '#5c7068', { r: 3, width: 1.8 })
  fill(c, box(x + 104, 58, 38, 4, 2), '#fff0b8')
  fill(c, poly([[x + 104, 61], [x + 142, 61], [x + 148, 92], [x + 98, 92]]), down(c, 60, 92, 'rgba(255,236,160,.55)', 'rgba(255,236,160,.05)'))
  for (const k of [102, 141]) slab(c, x + k, 58, 3, 35, '#5c7068', { r: 0, width: 1.2 })
  decorPlant(c, x + 114, 94, 0.36, 'cactus', { pot: '#5f95a8' })
  decorPlant(c, x + 132, 94, 0.36, 'barrel', { pot: '#d88e8a', bloom: '#f2b04a' })
  fan(c, x + 172, 93)
  decorPlant(c, x + 206, 94, 0.56, 'aloe')
  jar(x + 236, 94, '#8fa373', 23)
  decorPlant(c, x + w - 20, 94, 0.5, 'jade', { pot: '#8a7aa8', style: 'round' })
  // Нижня
  const books: [string, number][] = [['#c9603f', 30], ['#4f7f8a', 26], ['#e0a94b', 32], ['#6f8f5c', 27], ['#8a5a78', 29]]
  books.forEach(([col, h], i) => {
    slab(c, x + 8 + i * 9.4, 146 - h, 9, h, col, { r: 1, width: 1.4 })
    c.fillStyle = tint(col, 0.6)
    c.fillRect(x + 10 + i * 9.4, 146 - h + 6, 5, 2)
  })
  decorPlant(c, x + 74, 146, 0.46, 'lithops', { pot: '#7d9a6c', style: 'round' })
  heater(c, x + w - 72, 146, 0.95)
  decorPlant(c, x + w - 28, 146, 0.5, 'euphorbia', { pot: '#e0a94b', style: 'zig' })
}

// ---------- Замовлення ----------

/** Коркова дошка з записками; верхній лівий кут (x, y) */
export function ordersBoard(c: Ctx, x: number, y: number, w: number, h: number, orders: number) {
  fill(c, box(x + 4, y + 6, w, h, 4), 'rgba(70,40,30,.25)')
  wood(c, x, y, w, h, { color: '#8a5a33', size: 12, r: 4 })
  const inner = box(x + 7, y + 7, w - 14, h - 14, 2)
  fill(c, inner, '#d3a26a')
  inside(c, inner, () => {
    dots(c, 240, 6, [x, y, w, h], ['#bd8a52', '#e2b883', '#a87743'], [0.7, 1.7])
    c.fillStyle = 'rgba(70,35,20,.25)'
    c.fillRect(x, y + 7, w, 4)
  })
  line(c, inner, 1.4, '#5e3c24')
  woodSign(c, 'Замовлення', x + w / 2, y - 1, w * 0.96, 20, { color: '#4f7f6c', size: 13 })
  const places = [[0.28, 0.34, -0.08, '#fff6d6'], [0.72, 0.38, 0.07, '#ffe3a8'], [0.46, 0.74, 0.03, '#dcecd6']] as const
  places.forEach(([kx, ky, rot, col], i) => {
    const [nx, ny] = [x + w * kx, y + 6 + h * ky]
    if (i >= orders) return line(c, box(nx - 12, ny - 12, 24, 24, 2), 1, 'rgba(120,75,40,.35)')
    at(c, nx, ny, () => {
      fill(c, box(-14, -13, 31, 33, 1), 'rgba(70,40,30,.28)')
      slab(c, -16, -16, 32, 33, col, { r: 1, width: 1.4, depth: 0.1 })
      for (let k = 0; k < 6; k++) leaf(c, 0, -3, 8, 5, (k / 6) * TAU, ['#8db597', '#c98aa0', '#7fa6b5'][i], { width: 0.7 })
      line(c, poly([[-10, 8], [10, 8]], false), 1.4, '#9c8468')
      line(c, poly([[-10, 12], [3, 12]], false), 1.4, '#9c8468')
      fill(c, oval(1, -15, 3.6), '#8a2f20')
      fill(c, oval(0, -16, 3.2), '#dc5b3e')
      fill(c, oval(-1, -17, 1.1), '#ffd9c8')
    }, 1, rot)
  })
}

// ---------- Ліки ----------

const CURES = ['#c96a4c', '#6b9bb0', '#e0b04e', '#7fa46c', '#9a7fae', '#d98f9a', '#4f8f8a'] as const
export function bottle(c: Ctx, x: number, y: number, kind: number, col: string) {
  if (kind === 0) {
    solid(c, poly([[x - 7, y], [x - 7, y - 15], [x - 3, y - 20], [x - 3, y - 25], [x + 3, y - 25], [x + 3, y - 20], [x + 7, y - 15], [x + 7, y]]), col, [x - 7, y - 25, 14, 25], { width: 1.4, depth: 0.5 })
    slab(c, x - 3.6, y - 30, 7.2, 6, '#8a5f3c', { r: 1, width: 1.2 })
  } else if (kind === 1) {
    slab(c, x - 8, y - 18, 16, 18, col, { r: 4, width: 1.4, depth: 0.5 })
    slab(c, x - 6, y - 24, 12, 7, '#f3e6c8', { r: 2, width: 1.2 })
  } else if (kind === 2) {
    solid(c, oval(x, y - 9, 9, 9.4), col, [x - 9, y - 18, 18, 18], { width: 1.4, depth: 0.5 })
    slab(c, x - 2.6, y - 27, 5.2, 10, tint(col, 0.35), { r: 1, width: 1.2 })
    fill(c, oval(x, y - 28, 3.4), '#8a5f3c')
  } else {
    slab(c, x - 7, y - 20, 14, 20, col, { r: 3, width: 1.4, depth: 0.5 })
    slab(c, x - 2, y - 25, 4, 6, '#e9eee8', { r: 0, width: 1.1 })
    solid(c, poly([[x - 9, y - 31], [x + 5, y - 31], [x + 6, y - 25], [x - 4, y - 25]]), '#e9eee8', [x - 9, y - 31, 15, 6], { width: 1.2 })
  }
  if (kind !== 2) {
    fill(c, box(x - 5, y - 13, 10, 8, 1), '#fff6e0')
    fill(c, oval(x, y - 9, 2.2), shade(col, 0.2))
  }
  shine(c, x - 5, y - 15, 9, 1.8, 0.55)
}
/** Аптечна шафа: низ ліворуч у (x, base) */
export function cureCabinet(c: Ctx, x: number, base: number, w: number) {
  const top = base - 206
  const col = '#4d7f86'
  floorShadow(c, x, base, w, 40, 0.36)
  for (const px of [x + 4, x + w - 14]) slab(c, px, base - 8, 10, 8, shade(col, 0.5), { r: 1, width: 1.8 })
  slab(c, x, top + 14, w, 186, col, {
    r: 2, width: 2.6,
    detail: () => {
      const r = random(4)
      c.strokeStyle = alpha(shade(col, 0.5), 0.2)
      c.lineWidth = 1
      c.beginPath()
      for (let i = 0; i < 40; i++) { const px = x + r() * w; const y = top + r() * 180; c.moveTo(px, y); c.lineTo(px, y + 20 + r() * 40) }
      c.stroke()
    },
  })
  slab(c, x - 4, top + 8, w + 8, 9, tint(col, 0.14), { r: 1 })
  slab(c, x - 9, top, w + 18, 10, tint(col, 0.2), { r: 2 })
  fill(c, oval(x + w / 2, top + 5, 15, 12), INK)
  fill(c, oval(x + w / 2, top + 4, 13, 11), '#f6ead0')
  leaf(c, x + w / 2 - 7, top + 8, 17, 12, -0.5, '#5f9a68')
  // Скляні дверцята
  const gw = (w - 26) / 2
  const gh = 112
  const gy = top + 25
  for (let d = 0; d < 2; d++) {
    const gx = x + 9 + d * (gw + 8)
    const glass = box(gx, gy, gw, gh, 2)
    fill(c, glass, down(c, gy, gy + gh, '#2f4f52', '#4a6f6c'))
    inside(c, glass, () => {
      fill(c, oval(gx + gw / 2, gy, gw, 60), glow(c, gx + gw / 2, gy, 70, 'rgba(255,224,150,.35)', 'rgba(255,224,150,0)'))
      for (let s = 0; s < 3; s++) {
        const sy = gy + 35 + s * 37
        for (let i = 0; i < 4; i++) bottle(c, gx + 10 + i * ((gw - 20) / 3), sy, (i * 2 + s + d * 3 + (i >> 1)) % 4, CURES[(i + s * 3 + d * 2) % CURES.length])
        wood(c, gx, sy, gw, 5, { color: '#b98a5c', width: 1.3 })
      }
      fill(c, poly([[gx + gw * 0.5, gy], [gx + gw * 0.78, gy], [gx + gw * 0.2, gy + gh], [gx - gw * 0.08, gy + gh]]), 'rgba(235,255,250,.15)')
      fill(c, poly([[gx + gw * 0.88, gy], [gx + gw * 0.96, gy], [gx + gw * 0.38, gy + gh], [gx + gw * 0.3, gy + gh]]), 'rgba(235,255,250,.13)')
    })
    line(c, glass, 5.4, inkFor(col))
    line(c, glass, 2.6, tint(col, 0.25))
    const knob = oval(d ? gx - 1 : gx + gw + 1, gy + gh * 0.56, 3)
    fill(c, knob, '#e3bd62')
    line(c, knob, 1.1, INK)
  }
  // Шухлядки
  const dw = (w - 16) / 4
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const [dx, dy] = [x + 8 + i * dw, top + 145 + j * 26]
    slab(c, dx + 1.5, dy, dw - 3, 23, tint(col, (i + j) % 2 ? 0.08 : 0.16), { r: 2, width: 1.6 })
    slab(c, dx + 7, dy + 4, dw - 14, 8, '#fff4d8', { r: 1, width: 1, depth: 0.08 })
    line(c, poly([[dx + 11, dy + 8], [dx + dw - 12, dy + 8]], false), 1.6, CURES[(i + j * 3) % 7])
    fill(c, oval(dx + dw / 2, dy + 17, 2.6), '#e3bd62')
    line(c, oval(dx + dw / 2, dy + 17, 2.6), 1, INK)
  }
}
/** Обприскувач: низ по центру */
export function sprayer(c: Ctx, x: number, y: number, col: string, s = 1) {
  at(c, x, y, () => {
    slab(c, -8, -21, 16, 21, col, { r: [5, 5, 3, 3], width: 1.6, depth: 0.5 })
    slab(c, -3, -27, 6, 7, '#eef0e6', { r: 1, width: 1.3 })
    solid(c, poly([[-13, -34], [6, -34], [8, -27], [-5, -27]]), '#e58a4a', [-13, -34, 21, 7], { width: 1.4 })
    line(c, blob([[-5, -27], [-8, -23], [-7, -20]], false), 2, '#b35f2c')
    fill(c, box(-5.5, -14, 11, 8, 1), '#fff6e0')
    shine(c, -6, -17, 11, 2)
  }, s)
}

// ---------- Ґрунт і горщики ----------

function feedBox(c: Ctx, x: number, y: number, col: string) {
  const top = poly([[x, y - 40], [x + 6, y - 46], [x + 33, y - 46], [x + 28, y - 40]])
  const side = poly([[x + 28, y - 40], [x + 33, y - 46], [x + 33, y - 5], [x + 28, y]])
  fill(c, side, shade(col, 0.35))
  line(c, side, 1.5, inkFor(col))
  fill(c, top, tint(col, 0.35))
  line(c, top, 1.5, inkFor(col))
  slab(c, x, y - 40, 28, 40, col, { r: 1, width: 1.8 })
  fill(c, oval(x + 14, y - 24, 10), '#fff6df')
  for (let i = 0; i < 7; i++) leaf(c, x + 14, y - 23, 8, 5, (i / 7) * TAU, '#7fae7c', { width: 0.7 })
  label(c, 'NPK', x + 14, y - 7, 8, '#fff6df')
}
export function potRack(c: Ctx, x: number, base: number, w: number) {
  const wd = '#a87445'
  floorShadow(c, x, base, w, 40)
  for (const px of [x, x + w - 9]) wood(c, px, base - 112, 9, 112, { color: shade(wd, 0.25), vertical: true })
  wood(c, x + 6, base - 104, w - 12, 100, { color: '#6d4830', size: 20, depth: 0.5 })
  boardTop(c, x - 3, base - 66, w + 6, 12, { color: wd, lip: 6, seed: 4 })
  const cer = [['#5f95a8', 'dots'], ['#e9dcc3', 'stripe'], ['#d88e8a', 'round'], ['#7d9a6c', 'zig'], ['#e0a94b', 'round'], ['#8a7aa8', 'stripe']] as const
  cer.forEach(([col, style], i) => pot(c, x + 25 + i * ((w - 50) / 5), base - 58, 34, 28, col, { style, soil: false }))
  boardTop(c, x - 5, base - 122, w + 10, 16, { color: wd, lip: 7, seed: 9 })
  potStack(c, x + 28, base - 112, 40, 4)
  potStack(c, x + 70, base - 111, 34, 5, '#b9623c')
  feedBox(c, x + 97, base - 110, '#5f8f5a')
  feedBox(c, x + 135, base - 110, '#d98a3e')
  wateringCan(c, x + w - 34, base - 110, 0.8, '#c9584a')
}
export function soilSacks(c: Ctx, x: number, base: number, w: number) {
  const list = [
    ['Торф', '#5b4032', ['#3f2b22', '#74543f', '#8a6a4c'], '#cfae7c', [1.2, 2.6]],
    ['Пемза', '#e3d8c4', ['#ffffff', '#c7b79c', '#f4ecdc', '#b3a48c'], '#bfae92', [2.2, 4]],
    ['Перліт', '#fbfaf4', ['#ffffff', '#dfe2e0', '#ffffff', '#cdd5d6'], '#d8bc8c', [1.4, 2.8]],
    ['Цеоліт', '#a9b7a4', ['#8b9d8c', '#c8d3be', '#7a8c80', '#e0e4cf'], '#c99f72', [1.8, 3.4]],
  ] as const
  const step = w / 4
  for (let i = 0; i < 4; i++) castShadow(c, x + step * (i + 0.5) + 7, base - 4, step * 0.62, 14, 0.42)
  list.forEach(([tag, f, grains, cloth, grain], i) => sack(c, x + step * (i + 0.5), base - (i % 2 ? 0 : 5), step * 0.95, 62, { cloth, fill: f, grains, tag, seed: i + 2, grain }))
  // Совок у пемзі
  at(c, x + step * 1.62, base - 64, () => {
    for (const [lw, col] of [[6, INK], [3.6, '#c4683f']] as const) line(c, poly([[4, -6], [17, -22]], false), lw, col)
    solid(c, blob([[-11, 1], [-5, -9], [5, -8], [6, 1], [-3, 8]]), '#a9b8b2', [-11, -9, 17, 17], { width: 1.6 })
  })
  dots(c, 26, 9, [x + step, base - 2, step * 2, 11], ['#efe6d3', '#cfc0a4', '#ffffff'], [1.2, 2.6])
}

// ---------- Коробка-сюрприз ----------

export function giftTable(c: Ctx, x: number, base: number) {
  castShadow(c, x + 8, base - 8, 76, 26, 0.36)
  const cloth = blob([[x - 58, base - 50], [x - 61, base - 22], [x - 54, base - 4], [x - 34, base + 1], [x - 14, base - 4], [x + 8, base + 2], [x + 32, base - 3], [x + 54, base - 2], [x + 61, base - 22], [x + 58, base - 50]])
  solid(c, cloth, '#efe0bf', [x - 60, base - 52, 120, 54], {
    detail: () => {
      for (const k of [-40, -18, 6, 28, 46]) line(c, blob([[x + k, base - 46], [x + k * 1.06, base - 24], [x + k * 1.03, base]], false), 3, 'rgba(150,110,80,.22)')
      c.fillStyle = '#c9705a'
      c.fillRect(x - 62, base - 14, 124, 4)
    },
  })
  solid(c, oval(x, base - 51, 59, 19), '#f7ead0', [x - 59, base - 70, 118, 38], { depth: 0.18 })
  line(c, oval(x, base - 51, 52, 16), 1.6, '#c9705a')
  castShadow(c, x + 6, base - 46, 48, 13, 0.4)
  // Ящик
  const [bx, by, bw, bh] = [x - 37, base - 44, 74, 54]
  crate(c, bx, by, bw, bh, { color: '#c98f56', slats: 3, inside: '#5a3a2a' })
  solid(c, oval(x, by - 25, 17), '#fff3d2', [x - 17, by - 42, 34, 34], { width: 2 })
  label(c, '?', x, by - 23.5, 28, '#c4542f')
  // Листочки, що визирають, кришка, стрічка й бант
  for (let i = 0; i < 7; i++) leaf(c, bx + bw - 12, by - bh - 5, 19, 8, -2.4 + i * 0.3, '#8db597', { tip: '#e49a8e' })
  wood(c, bx - 4, by - bh - 11, bw + 8, 13, { color: '#dcab70', size: 7 })
  const red = '#c9483a'
  for (const k of [11, bw - 19]) slab(c, bx + k, by - bh - 11, 8, bh + 11, red, { r: 0, width: 1.5 })
  const [kx, ky] = [x, by - bh - 13]
  for (const d of [-1, 1]) {
    solid(c, blob([[kx, ky], [kx + d * 12, ky - 17], [kx + d * 29, ky - 16], [kx + d * 27, ky - 2]]), red, [kx - 30, ky - 20, 60, 22], { width: 2, depth: 0.45 })
    fill(c, blob([[kx + d * 5, ky - 3], [kx + d * 13, ky - 11], [kx + d * 23, ky - 11], [kx + d * 20, ky - 4]]), shade(red, 0.5))
    solid(c, poly([[kx + d * 2, ky - 1], [kx + d * 19, ky + 13], [kx + d * 11, ky + 15], [kx + d * 8, ky + 20], [kx, ky + 3]]), tint(red, 0.08), [kx - 20, ky, 40, 20], { width: 1.7 })
  }
  solid(c, oval(kx, ky - 3, 6.4, 6), tint(red, 0.15), [kx - 6, ky - 9, 12, 12], { width: 1.8 })
}

// ---------- Нові полиці ----------

export function benchDisplay(c: Ctx, x: number, base: number, w: number, price: string) {
  floorShadow(c, x, base, w * 0.62, 46)
  const wd = '#c68f58'
  const bw = w * 0.58
  const tx = x + w * 0.66
  // Дошки, притулені позаду
  for (let i = 0; i < 4; i++) at(c, x + w * 0.63 + i * 15, base - 12, () => wood(c, 0, -118 + i * 9, 13, 118 - i * 9, { color: ['#d9ab74', '#b9824e', '#caa06c', '#a87445'][i], vertical: true, seed: i + 30, r: 1, width: 1.9 }), 1, 0.1)
  // Сама лавка для рослин: дві сходинки
  for (const px of [x + 3, x + bw - 13]) wood(c, px, base - 84, 10, 84, { color: shade(wd, 0.2), vertical: true, seed: px })
  boardTop(c, x - 3, base - 98, bw + 6, 26, { color: wd, seed: 40 })
  boardTop(c, x - 5, base - 46, bw + 10, 24, { color: wd, seed: 41 })
  for (const px of [x - 1, x + bw - 9]) wood(c, px, base - 15, 10, 15, { color: shade(wd, 0.12), vertical: true, seed: px + 2 })
  castShadow(c, x + 33, base - 82, 20, 5, 0.35)
  decorPlant(c, x + 30, base - 82, 0.6, 'aloe', { pot: '#5f95a8', style: 'dots' })
  // Рулетка й олівець
  slab(c, x + 64, base - 42, 17, 14, '#e2b33f', { r: 5, width: 1.6 })
  fill(c, oval(x + 72, base - 35, 3.6), '#4a4038')
  slab(c, x + 81, base - 31, 20, 3, '#f7e69a', { r: 0, width: 1 })
  priceTag(c, x + bw - 22, base - 66, price, 1.15)
  // Скринька з інструментами
  castShadow(c, tx + 42, base - 2, 54, 12, 0.4)
  for (const [lw, col] of [[7, INK], [4.4, '#c68f58']] as const) line(c, poly([[tx + 14, base - 24], [tx + 22, base - 56]], false), lw, col)
  solid(c, poly([[tx + 10, base - 56], [tx + 33, base - 51], [tx + 31, base - 43], [tx + 18, base - 46], [tx + 9, base - 49]]), '#8f9d98', [tx + 9, base - 57, 24, 14], { width: 1.8 })
  solid(c, poly([[tx + 44, base - 26], [tx + 66, base - 62], [tx + 76, base - 56], [tx + 62, base - 22]]), '#c3d0ca', [tx + 44, base - 62, 34, 40], { width: 1.7 })
  solid(c, blob([[tx + 64, base - 60], [tx + 71, base - 74], [tx + 84, base - 70], [tx + 82, base - 55], [tx + 74, base - 53]]), '#b5633c', [tx + 64, base - 74, 20, 21], { width: 1.7 })
  fill(c, oval(tx + 75, base - 63, 3.4, 4.6, 0.4), INK)
  slab(c, tx, base - 30, 84, 30, '#5b8784', { r: 3, detail: () => { c.fillStyle = 'rgba(30,40,50,.25)'; c.fillRect(tx, base - 30, 84, 6) } })
  slab(c, tx + 34, base - 21, 16, 9, '#e3bd62', { r: 2, width: 1.4 })
}

// ---------- Затишний куток ----------

export function armchair(c: Ctx, x: number, base: number) {
  const col = '#b5654c'
  castShadow(c, x + 8, base - 10, 72, 26, 0.36)
  for (const k of [-44, 36]) slab(c, x + k, base - 10, 8, 10, '#5a3b28', { r: 1 })
  solid(c, blob([[x - 42, base - 24], [x - 46, base - 72], [x - 30, base - 94], [x, base - 98], [x + 30, base - 94], [x + 46, base - 72], [x + 42, base - 24]]), col, [x - 46, base - 98, 92, 74], { depth: 0.4 })
  for (const [k, j] of [[-18, -74], [0, -76], [18, -74], [-9, -60], [9, -60]]) {
    fill(c, oval(x + k, base + j, 2.6), shade(col, 0.6))
    fill(c, oval(x + k - 0.6, base + j - 0.8, 1.2), tint(col, 0.5))
  }
  solid(c, blob([[x - 34, base - 42], [x, base - 47], [x + 34, base - 42], [x + 36, base - 22], [x, base - 18], [x - 36, base - 22]]), tint(col, 0.14), [x - 36, base - 46, 72, 28])
  slab(c, x - 40, base - 25, 80, 17, shade(col, 0.1), { r: 4 })
  for (const d of [-1, 1]) slab(c, x + (d < 0 ? -56 : 36), base - 56, 20, 48, shade(col, d > 0 ? 0.12 : 0), { r: [10, 10, 4, 4], depth: 0.4 })
}
/** Кіт, що спить клубочком: центр у (x, y); breath — −1…1 */
export function sleepingCat(c: Ctx, x: number, y: number, breath = 0) {
  const f = '#e3a05a'
  solid(c, oval(x, y - 10 - breath * 0.4, 25, 13 + breath * 0.5), f, [x - 25, y - 24, 50, 27], { width: 2, detail: () => { for (const k of [-10, 0, 10]) line(c, blob([[x + k, y - 25], [x + k + 4, y - 17], [x + k + 2, y - 10]], false), 3, '#b96f34') } })
  const tail = blob([[x + 20, y - 4], [x + 6, y + 3], [x - 8, y]], false)
  line(c, tail, 8.4, inkFor(f))
  line(c, tail, 5.2, f)
  fill(c, oval(x - 9, y, 2.8), '#fff0da')
  solid(c, poly([[x - 26, y - 15], [x - 25, y - 25], [x - 18, y - 19], [x - 12, y - 19], [x - 6, y - 24], [x - 6, y - 14]]), f, [x - 26, y - 25, 20, 11], { width: 1.8 })
  solid(c, oval(x - 16, y - 10, 11.5, 9.5), f, [x - 28, y - 20, 23, 19], { width: 1.8 })
  fill(c, oval(x - 18, y - 6.5, 6, 4), '#fff0da')
  for (const k of [-21, -12]) line(c, blob([[x + k - 2.5, y - 11], [x + k, y - 9.6], [x + k + 2.5, y - 11]], false), 1.4, INK)
  fill(c, oval(x - 17, y - 7.6, 1.6, 1.1), '#c9605a')
}
export function floorLamp(c: Ctx, x: number, base: number, lit: boolean) {
  castShadow(c, x + 3, base - 2, 22, 7, 0.4)
  solid(c, oval(x, base - 4, 16, 5), '#5c4a3c', [x - 16, base - 9, 32, 10], { width: 2 })
  line(c, poly([[x, base - 5], [x, base - 120]], false), 5, INK)
  line(c, poly([[x, base - 5], [x, base - 120]], false), 2.6, '#c99b4e')
  if (lit) fill(c, oval(x, base - 128, 62), glow(c, x, base - 128, 62, 'rgba(255,220,130,.6)', 'rgba(255,200,100,0)'))
  solid(c, poly([[x - 15, base - 150], [x + 15, base - 150], [x + 27, base - 114], [x - 27, base - 114]]), lit ? '#ffdf96' : '#f0d9a6', [x - 27, base - 150, 54, 36], { depth: 0.3, detail: () => { for (let i = -3; i < 4; i++) line(c, poly([[x + i * 4.5, base - 150], [x + i * 8, base - 114]], false), 1, 'rgba(160,110,60,.35)') } })
  slab(c, x - 28, base - 117, 56, 5, '#c9705a', { r: 1, width: 1.5 })
}
/** Столик із книжками й чаєм */
export function sideTable(c: Ctx, x: number, base: number) {
  castShadow(c, x + 5, base - 3, 34, 10, 0.4)
  for (const k of [-17, 12]) slab(c, x + k, base - 26, 5, 26, '#7a5234', { r: 1, width: 1.7 })
  solid(c, oval(x, base - 32, 27, 10), '#c68f58', [x - 27, base - 42, 54, 20])
  slab(c, x - 17, base - 41, 26, 6, '#4f7f8a', { r: 1, width: 1.4 })
  slab(c, x - 15, base - 47, 24, 6, '#e0a94b', { r: 1, width: 1.4 })
  slab(c, x + 11, base - 43, 10, 10, '#fff3de', { r: [1, 1, 4, 4], width: 1.5 })
}
/** Кошик із рулонами пакувального паперу */
export function paperBasket(c: Ctx, x: number, base: number) {
  castShadow(c, x + 5, base - 3, 32, 10, 0.4)
  const rolls = [['#e9d4a8', -0.16, 60], ['#9dbb9a', 0.04, 68], ['#e2a79a', 0.2, 56]] as const
  rolls.forEach(([col, rot, h], i) => at(c, x - 9 + i * 9, base - 18, () => {
    slab(c, -6, -h + 10, 12, h, col, { r: 2, width: 1.6 })
    fill(c, oval(0, -h + 10, 6, 2.6), tint(col, 0.4))
    line(c, oval(0, -h + 10, 6, 2.6), 1.3, inkFor(col))
    line(c, oval(0, -h + 10, 2.4, 1), 1, inkFor(col))
  }, 1, rot))
  basket(c, x, base, 48, 32, PAL.woodLight)
}
/** Стосик кошиків для покупок */
export function shoppingBaskets(c: Ctx, x: number, base: number) {
  castShadow(c, x + 5, base - 3, 38, 10, 0.4)
  for (let i = 0; i < 3; i++) basket(c, x + (i % 2) * 2, base - i * 9, 56, 24, i % 2 ? '#b98348' : '#cfa062')
  line(c, blob([[x - 24, base - 44], [x - 10, base - 60], [x + 14, base - 60], [x + 28, base - 44]], false), 6, INK)
  line(c, blob([[x - 24, base - 44], [x - 10, base - 60], [x + 14, base - 60], [x + 28, base - 44]], false), 3.4, '#b98348')
}
/** Крейдяна дошка-розкладачка */
export function chalkStand(c: Ctx, x: number, base: number) {
  castShadow(c, x + 6, base - 2, 42, 11, 0.4)
  for (const d of [-1, 1]) wood(c, x + d * 27 - 4, base - 12, 8, 12, { color: '#9a663c', vertical: true })
  wood(c, x - 33, base - 88, 66, 80, { color: '#b07a48', r: 4 })
  slab(c, x - 26, base - 81, 52, 66, '#33473f', { r: 2, width: 1.6, detail: () => dots(c, 60, 7, [x - 26, base - 81, 52, 66], ['rgba(255,255,255,.05)'], [2, 7]) })
  label(c, 'Полий мене', x, base - 70, 8.6, '#fdf3d8', { italic: true, max: 46 })
  label(c, '…завтра', x, base - 59, 8.6, '#f4c98a', { italic: true })
  for (let i = 0; i < 7; i++) line(c, blob([[x, base - 30], [x + (i - 3) * 4, base - 40], [x + (i - 3) * 5.6, base - 46 + Math.abs(i - 3) * 2.6]], false), 1.7, '#a9d6ae')
  line(c, poly([[x - 9, base - 30], [x + 9, base - 30], [x + 6, base - 20], [x - 6, base - 20]]), 1.7, '#f0a883')
}
