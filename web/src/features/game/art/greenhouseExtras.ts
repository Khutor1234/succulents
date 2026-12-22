/** Теплиця: шафа з насінням і куплені прикраси — радіо, гамак, шпаківня. */
import type { Ctx } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, line, oval, PAL, poly, random, solid, tint } from './ink'
import { clayPot, rosette } from './greenhouseBack'
import { at, label, leaf, moving, slab, still, TAU, wood } from './props'
import type { Prop } from './scene'

const CAB = { x: 868, base: 312, w: 218 }
const JARS = ['#e9dcc0', '#d9b25c', '#a7546a', '#5b93ad', '#7fb88a', '#c96f45'] as const

/** Скляна банка з насінням: низ по центру в (x, y) */
function jar(c: Ctx, x: number, y: number, w: number, h: number, seed: string) {
  const p = box(x - w / 2, y - h, w, h, [4, 4, 3, 3])
  fill(c, box(x - w / 2 + 2, y - h * 0.55, w - 4, h * 0.55 - 2, 2), seed)
  fill(c, box(x - w / 2 + 2, y - h * 0.55, w - 4, 3), alpha(tint(seed, 0.4), 0.9))
  fill(c, p, 'rgba(220,240,240,.28)')
  line(c, p, 1.5, alpha(INK, 0.8))
  slab(c, x - w / 2 - 1, y - h - 5, w + 2, 6, '#b98554', { r: 1.5, width: 1.3 })
  fill(c, box(x - w / 2 + 3, y - h + 4, 2.4, h - 10), 'rgba(255,255,255,.6)')
  slab(c, x - w / 2 + 3, y - h * 0.5, w - 6, 8, '#fff8e4', { r: 1, width: 0.8, depth: 0.05 })
}
/** Паперовий пакетик насіння з малюнком квітки */
function packet(c: Ctx, x: number, y: number, color: string, rot: number) {
  at(c, x, y, () => {
    slab(c, -8, -24, 16, 24, '#fff4dc', { r: 1, width: 1.2, depth: 0.08 })
    fill(c, box(-6, -20, 12, 10, 1), tint(color, 0.3))
    for (let i = 0; i < 5; i++) fill(c, oval(Math.cos((i / 5) * TAU) * 2.6, -15 + Math.sin((i / 5) * TAU) * 2.6, 2, 1.8), color)
    fill(c, oval(0, -15, 1.3), '#ffe08a')
    for (const k of [-6, -3]) line(c, poly([[-5, k], [5, k]], false), 0.8, alpha(INK, 0.35))
  }, 1, rot)
}

/** Шафа з насінням: банки, пакетики, шухлядки з написами, горщики */
export function seedCabinet(o: { radio: boolean }): Prop {
  const { x, base, w } = CAB
  return still(base, [x - 24, base - 236, w + 50, 258], (c) => {
    castShadow(c, x + w / 2 + 4, base - 2, w / 2 + 20, 19, 0.36)
    solid(c, box(x, base - 168, w, 168, 5), '#9c6a3e', [x, base - 168, w, 168])
    const r = random(22)
    for (let s = 0; s < 2; s++) {
      const y = base - 158 + s * 52
      fill(c, box(x + 10, y, w - 20, 44, 2), down(c, y, y + 44, '#4e3024', '#6d4630'))
      let bx = x + 16
      while (bx < x + w - 30) {
        const k = r()
        if (k < 0.18) {
          clayPot(c, bx + 14, y + 44, 22, 17, r() < 0.5 ? PAL.terracotta : '#7fa9b5')
          rosette(c, bx + 14, y + 26, 12, ['#9ac47f', '#c79bb2', '#93b4bf'][Math.floor(r() * 3)], 0.8)
          bx += 32
        } else if (k < 0.42) {
          for (let i = 0; i < 3; i++) packet(c, bx + 8 + i * 8, y + 44, JARS[Math.floor(r() * JARS.length)], (i - 1) * 0.12)
          bx += 34
        } else {
          const jw = 18 + r() * 6
          jar(c, bx + jw / 2, y + 44, jw, 26 + r() * 8, JARS[Math.floor(r() * JARS.length)])
          bx += jw + 5
        }
      }
      fill(c, box(x + 10, y, w - 20, 8), down(c, y, y + 8, 'rgba(30,15,15,.45)', 'rgba(30,15,15,0)'))
      solid(c, box(x + 4, y + 43, w - 8, 8, 2), '#b98554', [x + 4, y + 43, w - 8, 8], { width: 1.8 })
    }
    // Шухлядки з картками-написами
    const names = ['ехеверії', 'кактуси', 'алое', 'грунт']
    for (let i = 0; i < 4; i++) {
      const dx = x + 10 + i * ((w - 20) / 4)
      const dw = (w - 20) / 4 - 4
      solid(c, box(dx, base - 56, dw, 40, 2), '#b07a48', [dx, base - 56, dw, 40], { width: 1.6, depth: 0.2 })
      slab(c, dx + 6, base - 50, dw - 12, 12, '#fff4dc', { r: 1, width: 0.9, depth: 0.05 })
      label(c, names[i], dx + dw / 2, base - 41.5, 8.5, '#5a4130', { italic: true, max: dw - 14 })
      solid(c, box(dx + dw / 2 - 7, base - 32, 14, 5, 2.5), '#d9b25c', [dx + dw / 2 - 7, base - 32, 14, 5], { width: 1.1 })
    }
    solid(c, box(x - 6, base - 177, w + 12, 13, 4), '#b98554', [x - 6, base - 177, w + 12, 13])
    slab(c, x + w / 2 - 40, base - 174, 80, 9, '#f4e8cf', { r: 2, width: 1, depth: 0.05 })
    label(c, 'Насіння', x + w / 2, base - 168.5, 8, '#5a4130', { italic: true })
    const by = base - 178
    if (o.radio) radio(c, x + 60, by)
    else {
      // Ваги для насіння
      const bx = x + 58
      slab(c, bx - 20, by - 8, 40, 8, '#a88440', { r: 2, width: 1.5 })
      line(c, poly([[bx, by - 8], [bx, by - 30]], false), 2.4, '#a88440')
      line(c, poly([[bx - 24, by - 28], [bx + 24, by - 32]], false), 2, '#a88440')
      for (const [px, py] of [[bx - 24, by - 24], [bx + 24, by - 28]]) solid(c, blob([[px - 11, py], [px + 11, py], [px + 6, py + 6], [px - 6, py + 6]]), '#d9b25c', [px - 11, py, 22, 6], { width: 1.4 })
      fill(c, oval(bx - 24, by - 25, 6, 2), '#7a5236')
    }
    const px = x + 152
    for (let i = -3; i < 4; i++) solid(c, blob([[px + i * 3 - 3, by - 18], [px + i * 12, by - 44 + Math.abs(i) * 4], [px + i * 4 + 4, by - 18]]), '#6da06a', [px - 32, by - 50, 64, 30], { width: 1.5 })
    clayPot(c, px, by + 1, 34, 24, '#6f9fae')
  })
}

/** Старе радіо: низ по центру в (x, y) */
function radio(c: Ctx, x: number, y: number) {
  castShadow(c, x + 3, y - 1, 30, 5, 0.35)
  const body = box(x - 30, y - 38, 60, 38, [16, 16, 4, 4])
  solid(c, body, '#a8643c', [x - 30, y - 38, 60, 38], { width: 2, depth: 0.3 })
  const grill = box(x - 24, y - 32, 30, 24, [10, 4, 2, 2])
  fill(c, grill, '#f0dcb0')
  for (let k = 0; k < 5; k++) line(c, poly([[x - 22, y - 28 + k * 4.6], [x + 4, y - 28 + k * 4.6]], false), 1, alpha('#7a4a2a', 0.6))
  line(c, grill, 1.4, '#5a3a22')
  for (const k of [0, 1]) solid(c, oval(x + 17, y - 26 + k * 13, 4.4), '#e3bd62', [x + 12, y - 31 + k * 13, 9, 9], { width: 1.2 })
  line(c, poly([[x + 14, y - 38], [x + 26, y - 58]], false), 1.6, '#8a8a8a')
  fill(c, oval(x + 26, y - 58, 2), '#d9483c')
}
/** Нотки з радіо пливуть угору */
export function radioNotes(): Prop {
  const [x, y] = [CAB.x + 60, CAB.base - 216]
  return moving(CAB.base + 1, [x - 40, y - 90, 100, 96], (c, time) => {
    for (let i = 0; i < 3; i++) {
      const k = (time * 0.32 + i / 3) % 1
      at(c, x - 6 + Math.sin(time * 1.6 + i * 2) * 10 + k * 22, y - k * 70, () => {
        const a = Math.sin(k * Math.PI)
        fill(c, oval(0, 0, 4, 3), alpha('#4b6355', a))
        line(c, poly([[3.4, 0], [3.4, -12], [8, -9]], false), 1.6, alpha('#4b6355', a))
      }, 1, -0.2)
    }
  })
}

/** Гамак між двома стовпчиками: низ стовпчиків на y, від x0 до x1 */
export function hammock(x0: number, x1: number, y: number, season: string): Prop[] {
  const mid = (x0 + x1) / 2
  const posts = still(y, [x0 - 30, y - 140, x1 - x0 + 60, 154], (c) => {
    castShadow(c, mid + 6, y - 6, (x1 - x0) / 2, 14, 0.32)
    for (const x of [x0, x1]) {
      castShadow(c, x + 3, y, 12, 4, 0.4)
      wood(c, x - 8, y - 128, 16, 128, { color: '#8a5a38', vertical: true, seed: x })
      fill(c, oval(x, y - 128, 8, 3.4), '#b9824e')
      if (season !== 'winter') for (let i = 0; i < 5; i++) leaf(c, x + (i % 2 ? 6 : -6), y - 30 - i * 20, 11, 6, i % 2 ? 0.5 : 2.6, '#6f9d62', { width: 0.8 })
    }
  })
  const cloth = moving(y - 2, [x0, y - 130, x1 - x0, 120], (c, time) => {
    const sw = Math.sin(time * 1.1) * 4
    const top = y - 112
    const sag = y - 60 + sw * 0.4
    for (const [a, b] of [[x0 + 4, x0 + 40], [x1 - 4, x1 - 40]]) line(c, poly([[a, top], [b + sw, top + 26]], false), 1.4, '#8a6a4a')
    const p = new Path2D()
    p.moveTo(x0 + 40 + sw, top + 24)
    p.quadraticCurveTo(mid + sw, sag + 42, x1 - 40 + sw, top + 24)
    p.quadraticCurveTo(mid + sw, sag + 2, x0 + 40 + sw, top + 24)
    fill(c, p, down(c, top, sag + 20, '#f0dcb0', '#e3bd8a'))
    for (let k = 0; k < 4; k++) {
      const q = new Path2D()
      q.moveTo(x0 + 40 + sw, top + 24)
      q.quadraticCurveTo(mid + sw, sag + 9 + k * 8, x1 - 40 + sw, top + 24)
      line(c, q, 3.4, ['#c9775a', '#4f7a6a', '#d9b25c', '#c9775a'][k])
    }
    line(c, p, 2, INK)
    // Подушка й книжка
    solid(c, blob([[x0 + 54 + sw, top + 28], [x0 + 62 + sw, top + 14], [x0 + 92 + sw, top + 18], [x0 + 88 + sw, top + 34]]), '#6f9d86', [x0 + 54, top + 14, 40, 20], { width: 1.6 })
    slab(c, mid + 20 + sw, sag + 6, 26, 7, '#a7546a', { r: 1, width: 1.3 })
    for (let i = 0; i < 6; i++) line(c, poly([[x0 + 60 + i * ((x1 - x0 - 120) / 5) + sw, sag + 18 + Math.sin(i) * 3], [x0 + 60 + i * ((x1 - x0 - 120) / 5) + sw, sag + 32]], false), 1.4, '#e3bd8a')
  })
  return [posts, cloth]
}

/** Шпаківня на мотузці зі стелі й пташка, що визирає */
export function birdhouse(x: number): Prop {
  const y = 112
  return moving(240, [x - 40, 0, 80, 140], (c, time) => {
    const sw = Math.sin(time * 0.9) * 0.03
    at(c, x, 0, () => {
      line(c, poly([[0, 0], [0, y - 52]], false), 1.6, '#7a5a3a')
      at(c, 0, y, () => {
        slab(c, -18, -44, 36, 44, '#b9824e', { r: 2, width: 1.8, depth: 0.3 })
        solid(c, poly([[-26, -40], [0, -62], [26, -40], [22, -36], [0, -54], [-22, -36]]), '#4f7a6a', [-26, -62, 52, 26], { width: 1.8 })
        fill(c, oval(0, -24, 7), '#3a2618')
        line(c, poly([[0, -12], [0, -6]], false), 2.6, '#6a4630')
        const peek = Math.max(0, Math.sin(time * 0.7)) ** 3
        if (peek > 0.05) {
          fill(c, oval(0, -24 - peek * 2, 5.4 * peek, 5 * peek), '#8a6a4a')
          fill(c, oval(-1.6, -26 - peek * 2, 1.1 * peek), INK)
          fill(c, poly([[3 * peek, -24], [8 * peek, -23], [3 * peek, -21]]), '#e0a94b')
        }
        for (let i = 0; i < 3; i++) leaf(c, -16 + i * 14, -2, 9, 5, 1.2 + i * 0.4, '#6f9d62', { width: 0.7 })
      })
    }, 1, sw)
  })
}
