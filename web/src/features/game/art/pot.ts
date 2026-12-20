import type { PotKind } from '../plantArtTypes'
import { across, alpha, blob, box, castShadow, type Ctx, fill, INK, inside, line, mix, oval, type P2, random, shade, tint } from './ink'

/** Горщики з ґрунтом і пемзою, лоток для сіянців. Середина горщика — x 60, край ґрунту — y 95, низ — 137 */

const X = 60
const Y = 95
const BOTTOM = 137

/** Глянцеві кольори пластикових горщиків */
const PLASTIC = ['#5fb3a3', '#ef8a6b', '#8d8fd0', '#f0b84c', '#6fa8d6', '#e58aa5']
/** Кераміка: полива, нижня частина, візерунок */
const GLAZE = [
  ['#3f9c98', '#f6e6c8', '#e2764a'],
  ['#e8806a', '#fbe9d6', '#3f7f86'],
  ['#5878c0', '#f3ead8', '#f0b84c'],
  ['#f0b650', '#fdf1d8', '#c65b48'],
] as const

/** Зрізаний конус із закругленим дном: rt, rb — півширина вгорі й унизу */
function cone(y0: number, rt: number, rb: number, belly = 0) {
  const p = new Path2D()
  p.moveTo(X - rt, y0)
  p.bezierCurveTo(X - rt - belly, y0 + 16, X - rb - belly, BOTTOM - 12, X - rb, BOTTOM - 3.5)
  p.quadraticCurveTo(X - rb + 0.6, BOTTOM - 0.4, X - rb + 5, BOTTOM)
  p.quadraticCurveTo(X, BOTTOM + 2.4, X + rb - 5, BOTTOM)
  p.quadraticCurveTo(X + rb - 0.6, BOTTOM - 0.4, X + rb, BOTTOM - 3.5)
  p.bezierCurveTo(X + rb + belly, BOTTOM - 12, X + rt + belly, y0 + 16, X + rt, y0)
  p.quadraticCurveTo(X, y0 + 17, X - rt, y0)
  p.closePath()
  return p
}
/** Обідок — смуга, вигнута за еліпсом */
function band(y0: number, y1: number, r0: number, r1: number, ry: number) {
  const p = new Path2D()
  p.moveTo(X - r0, y0)
  p.lineTo(X - r1, y1)
  p.bezierCurveTo(X - r1 + 4, y1 + ry * 1.28, X + r1 - 4, y1 + ry * 1.28, X + r1, y1)
  p.lineTo(X + r0, y0)
  p.closePath()
  return p
}
/** Об'єм круглої речі: світло ліворуч, тінь праворуч, відбите світло на краю */
const round = (c: Ctx, color: string, r: number) => {
  const g = c.createLinearGradient(X - r, 0, X + r, 0)
  g.addColorStop(0, shade(color, 0.16))
  g.addColorStop(0.2, tint(color, 0.3))
  g.addColorStop(0.46, color)
  g.addColorStop(0.82, shade(color, 0.42))
  g.addColorStop(1, shade(color, 0.26))
  return g
}
const inkOf = (color: string) => mix(INK, shade(color, 0.8), 0.4)

function soil(c: Ctx, rx: number, ry: number, wet: number, px: number, seed: number) {
  const bed = oval(X, Y, rx, ry)
  const dirt = mix('#6d4a35', '#33211b', wet)
  fill(c, bed, across(c, X - rx, X + rx, shade(dirt, 0.35), dirt, shade(dirt, 0.2)))
  inside(c, bed, () => {
    const r = random(seed)
    const tones = ['#f1e4cc', '#d9c4a2', '#e9a97c', '#b9a48b', '#fff3df']
    const n = px > 1.6 ? 64 : 40
    const stones = Array.from({ length: n }, (): P2 => {
      const a = r() * 6.28
      const q = Math.sqrt(r())
      return [X + Math.cos(a) * q * rx, Y + Math.sin(a) * q * ry]
    }).sort((a, b) => a[1] - b[1])
    for (const [x, y] of stones) {
      const z = 1.1 + r() * 1.25
      const tone = mix(tones[Math.floor(r() * tones.length)], '#5b4636', wet * 0.55)
      const turn = r() * 3
      const stone = blob([0, 1, 2, 3, 4].map((i): P2 => [x + Math.cos(i * 1.257 + turn) * z * (0.8 + r() * 0.4), y + Math.sin(i * 1.257 + turn) * z * 0.72 * (0.8 + r() * 0.4)]))
      c.save()
      c.translate(0.2, 0.6)
      fill(c, stone, 'rgba(35,18,16,.6)')
      c.restore()
      fill(c, stone, tone)
      fill(c, oval(x - z * 0.25, y - z * 0.25, z * 0.45, z * 0.26, -0.3), tint(tone, 0.6))
    }
    if (wet > 0.3)
      for (const [x, y, w] of [[46, 97.5, 8], [75, 94, 6], [62, 99.6, 5]]) {
        fill(c, oval(x, y, w, w * 0.2), `rgba(170,215,235,${wet * 0.5})`)
        fill(c, oval(x - w * 0.3, y - 0.4, w * 0.35, 0.4), `rgba(255,255,255,${wet * 0.8})`)
      }
    // Тінь від стінки горщика
    line(c, oval(X, Y, rx, ry), 4.5, 'rgba(40,20,30,.3)')
  })
}

export function paintPot(c: Ctx, pot: PotKind, wet: number, px: number, seed: number) {
  if (pot === 'none') return
  const r = random(seed * 7 + 3)
  const w = Math.min(1.5, Math.max(0.9, 1.3 / px))
  castShadow(c, X + 1, BOTTOM - 0.6, 30, 3.4, 0.42)

  if (pot === 'terracotta') {
    const clay = '#d9703f'
    const body = cone(101, 26.5, 19.5)
    fill(c, body, round(c, clay, 27))
    inside(c, body, () => {
      // Крапки глини, білий сольовий наліт, нерівні мазки
      for (let i = 0; i < 34; i++) fill(c, oval(34 + r() * 52, 106 + r() * 32, 0.3 + r() * 0.6, 0.25 + r() * 0.4), r() < 0.5 ? alpha('#7d3420', 0.4) : alpha('#ffd9b4', 0.6))
      for (let i = 0; i < 5; i++) fill(c, oval(40 + r() * 34, 128 + r() * 10, 5 + r() * 7, 1.6 + r() * 2), 'rgba(255,240,222,.16)')
      for (let i = 0; i < 4; i++) {
        const y = 113 + i * 6.5 + r() * 2
        line(c, blob([[X - 26, y], [X - 8, y + 3.2], [X + 10, y + 3.2], [X + 26, y]], false), 0.7, 'rgba(120,48,28,.2)')
      }
      fill(c, band(101, 108.5, 27, 27, 6.6), 'rgba(96,30,30,.36)')
    })
    line(c, blob([[40.6, 115], [41.6, 122], [43, 129]], false), 2.4, 'rgba(255,236,214,.55)')
    line(c, body, w, inkOf(clay))
    const rim = band(Y, 104.4, 31, 30, 7.4)
    fill(c, rim, round(c, '#e27b47', 31))
    inside(c, rim, () => {
      line(c, blob([[X - 30, 97.4], [X - 12, 105.6], [X + 12, 105.6], [X + 30, 97.4]], false), 1.2, 'rgba(255,226,190,.6)')
      for (let i = 0; i < 9; i++) fill(c, oval(32 + r() * 56, 100 + r() * 11, 0.4 + r() * 0.5), alpha('#7d3420', 0.35))
      line(c, blob([[35, 101], [39.5, 104.5], [45, 107]], false), 2.6, 'rgba(255,240,222,.55)')
    })
    line(c, rim, w, inkOf(clay))
    const top = oval(X, Y, 31, 8.4)
    fill(c, top, across(c, 29, 91, '#f7a873', '#ee9059', '#c4603a'))
    line(c, top, w, inkOf(clay))
  } else if (pot === 'ceramic') {
    const kind = Math.floor(r() * 4)
    const [glaze, pale, accent] = GLAZE[kind]
    const body = cone(Y, 29.5, 21, 3.4)
    fill(c, body, round(c, glaze, 32))
    inside(c, body, () => {
      const wave = (y: number, d: number, n: number) => Array.from({ length: n + 1 }, (_, i): P2 => {
        const t = (i / n) * 2 - 1
        return [X + t * 36, y + (1 - t * t) * 6 + (i % 2 ? d : -d)]
      })
      if (kind === 0) {
        // Патьоки поливи на світлій глині
        const drip = blob([[20, 150], [20, 112], ...wave(113, 2.6, 9), [100, 112], [100, 150]], false)
        fill(c, drip, round(c, pale, 32))
        line(c, blob(wave(113, 2.6, 9), false), 1.1, alpha(shade(glaze, 0.7), 0.55))
        for (let i = 0; i < 22; i++) fill(c, oval(36 + r() * 48, 122 + r() * 16, 0.4 + r() * 0.45), alpha('#8a5a3a', 0.55))
      } else if (kind === 1) {
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < 8; i++) {
            const t = ((i + (row % 2) / 2) / 7.5) * 2 - 1
            fill(c, oval(X + Math.sin(t * 1.45) * 30, 109 + row * 8 + Math.cos(t * 1.45) * 5, 2.1 * Math.cos(t * 1.3) + 0.3, 2.1), pale)
          }
      } else if (kind === 2) {
        for (const [y, col, z] of [[110, pale, 3], [117, accent, 1.6], [124, pale, 3]] as const) line(c, new Path2D(`M${wave(y, 2.6, 14).map((p) => p.join(' ')).join('L')}`), z, col)
      } else {
        fill(c, band(107, 122, 36, 36, 7), pale)
        for (let i = 0; i < 9; i++) {
          const t = (i / 8) * 2 - 1
          const x = X + Math.sin(t * 1.4) * 30
          const y = 113.5 + Math.cos(t * 1.4) * 6.4
          const k = Math.cos(t * 1.25)
          fill(c, oval(x - 1.7 * k, y, 1 * k + 0.2, 3, -0.5), accent)
          fill(c, oval(x + 1.7 * k, y, 1 * k + 0.2, 3, 0.5), accent)
          fill(c, oval(x, y - 1, 1 * k + 0.2, 3.6), accent)
        }
      }
      c.fillStyle = across(c, 27, 93, 'rgba(60,20,60,.14)', 'rgba(255,255,255,.1)', 'rgba(60,20,60,.06)', 'rgba(50,16,60,.3)', 'rgba(50,16,60,.2)')
      c.fillRect(20, 90, 80, 52)
      fill(c, band(Y, 98.5, 34, 34, 8.6), 'rgba(50,16,40,.2)')
    })
    line(c, blob([[36.6, 106], [35.4, 114], [37, 123]], false), 3, 'rgba(255,255,255,.75)')
    fill(c, oval(39.2, 129, 1.3, 1.6, -0.4), 'rgba(255,255,255,.7)')
    line(c, body, w, inkOf(glaze))
    const top = oval(X, Y, 29.8, 8.2)
    fill(c, top, across(c, 30, 90, tint(glaze, 0.65), tint(glaze, 0.25), shade(glaze, 0.18)))
    line(c, top, w, inkOf(glaze))
  } else {
    // Розсадний горщик: веселий пластик з ребрами
    const color = PLASTIC[Math.floor(r() * PLASTIC.length)]
    const body = cone(100, 27, 20)
    fill(c, body, round(c, color, 27.5))
    inside(c, body, () => {
      for (const t of [-0.82, -0.5, -0.16, 0.2, 0.54, 0.84]) {
        line(c, blob([[X + t * 27, 100], [X + t * 20, 140]], false), 1.1, alpha(shade(color, 0.7), 0.42))
        line(c, blob([[X + t * 27 + 1.1, 100], [X + t * 20 + 0.9, 140]], false), 0.8, alpha(tint(color, 0.9), 0.5))
      }
      fill(c, band(100, 107.5, 28, 28, 6.6), alpha(shade(color, 0.9), 0.35))
      fill(c, oval(X, BOTTOM + 4, 30, 7), alpha(shade(color, 0.8), 0.3))
    })
    line(c, body, w, inkOf(color))
    const rim = band(Y, 101.8, 30.8, 30.2, 7.4)
    fill(c, rim, round(c, tint(color, 0.12), 31))
    inside(c, rim, () => line(c, blob([[X - 31, 97.2], [X - 12, 105], [X + 12, 105], [X + 31, 97.2]], false), 1.3, alpha('#ffffff', 0.5)))
    line(c, blob([[34.5, 100.4], [38.5, 103.4], [43, 105.2]], false), 1.8, 'rgba(255,255,255,.85)')
    line(c, blob([[39.4, 113], [40.4, 121], [41.8, 128]], false), 2.4, 'rgba(255,255,255,.5)')
    line(c, rim, w, inkOf(color))
    const top = oval(X, Y, 30.8, 8.3)
    fill(c, top, across(c, 29, 91, tint(color, 0.6), tint(color, 0.3), shade(color, 0.16)))
    line(c, top, w, inkOf(color))
  }
  soil(c, 26.8, 6.5, wet, px, seed)
  line(c, oval(X, Y, 26.8, 6.5), w * 0.8, 'rgba(59,32,30,.85)')
}

/** Низький лоток для сіянців */
export const TRAY = { x: 10, y: 104, w: 100, h: 32, soil: 112 }
export function paintTray(c: Ctx, wet: number, px: number, seed: number) {
  const color = PLASTIC[Math.floor(random(seed * 7 + 3)() * PLASTIC.length)]
  const w = Math.min(1.5, Math.max(0.9, 1.3 / px))
  castShadow(c, X + 1, BOTTOM - 0.4, 52, 4, 0.42)
  // Задня стінка й ґрунт
  const top = blob([[12, 111], [17, 101], [60, 99.4], [103, 101], [108, 111], [60, 113.4]])
  fill(c, top, across(c, 10, 110, tint(color, 0.5), tint(color, 0.2), shade(color, 0.2)))
  line(c, top, w, inkOf(color))
  c.save()
  c.translate(X, 107)
  c.scale(1.72, 0.98)
  c.translate(-X, -Y)
  soil(c, 26.4, 5.8, wet, px, seed)
  c.restore()
  const body = new Path2D()
  body.moveTo(13, 113)
  body.lineTo(18.5, 134)
  body.quadraticCurveTo(19, 137, 23, 137)
  body.lineTo(97, 137)
  body.quadraticCurveTo(101, 137, 101.5, 134)
  body.lineTo(107, 113)
  body.closePath()
  fill(c, body, across(c, 12, 108, shade(color, 0.1), tint(color, 0.25), color, shade(color, 0.4), shade(color, 0.26)))
  inside(c, body, () => {
    for (let i = 0; i < 8; i++) {
      const x = 24 + i * 10.3
      line(c, box(x - 3.4, 121, 6.8, 22, 3), 1, alpha(shade(color, 0.75), 0.42))
      line(c, blob([[x - 2, 124], [x - 2, 135]], false), 1.2, alpha(tint(color, 0.9), 0.5))
    }
    c.fillStyle = alpha(shade(color, 0.9), 0.32)
    c.fillRect(8, 112, 104, 7)
  })
  line(c, body, w, inkOf(color))
  const lip = box(9.5, 109.6, 101, 6.6, 3)
  fill(c, lip, across(c, 10, 110, tint(color, 0.2), tint(color, 0.4), tint(color, 0.05), shade(color, 0.3)))
  line(c, blob([[14, 111.6], [44, 111.6]], false), 1.5, 'rgba(255,255,255,.8)')
  line(c, lip, w, inkOf(color))
}
