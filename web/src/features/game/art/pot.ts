import type { PotKind } from '../plantArtTypes'
import { across, alpha, blob, box, castShadow, type Ctx, fill, glow, inside, line, mix, oval, type P2, random, shade, tint } from './ink'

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

function soil(c: Ctx, rx: number, ry: number, wet: number, px: number, seed: number) {
  const bed = oval(X, Y, rx, ry)
  const dirt = mix('#6d4a35', '#33211b', wet)
  fill(c, bed, across(c, X - rx, X + rx, shade(dirt, 0.35), dirt, shade(dirt, 0.2)))
  inside(c, bed, () => {
    const r = random(seed)
    // Сипкий шар: пемза, кварцовий пісок, трохи цегляної крихти
    const tones = ['#f1e4cc', '#d9c4a2', '#e9a97c', '#b9a48b', '#fff3df', '#cfc6bb', '#a89a8c']
    const n = px > 2.6 ? 150 : px > 1.6 ? 105 : 60
    for (let i = 0; i < n * 1.4; i++) {
      const a = r() * 6.28
      const q = Math.sqrt(r())
      fill(c, oval(X + Math.cos(a) * q * rx, Y + Math.sin(a) * q * ry, 0.35 + r() * 0.3), alpha(r() < 0.5 ? '#e9dcc4' : '#2a1a14', 0.45))
    }
    const stones = Array.from({ length: n }, (): P2 => {
      const a = r() * 6.28
      const q = Math.sqrt(r())
      return [X + Math.cos(a) * q * rx, Y + Math.sin(a) * q * ry]
    }).sort((a, b) => a[1] - b[1])
    for (const [x, y] of stones) {
      const z = (0.7 + r() * 1.1) * (px > 1.6 ? 1 : 1.25)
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

/** Тонкий м'який край замість темного контуру */
const edge = (c: Ctx, path: Path2D, w: number, color: string) => line(c, path, w * 0.6, alpha(shade(color, 0.55), 0.42))

/** Об'ємний циліндр: світло зліва, глибока тінь справа і відбите світло на самому краю */
const cyl = (c: Ctx, color: string, r: number, gloss = 0) => {
  const g = c.createLinearGradient(X - r, 0, X + r, 0)
  g.addColorStop(0, shade(color, 0.2))
  g.addColorStop(0.1, tint(color, 0.12 + gloss * 0.1))
  g.addColorStop(0.28, tint(color, 0.2 + gloss * 0.12))
  g.addColorStop(0.5, color)
  g.addColorStop(0.74, shade(color, 0.26))
  g.addColorStop(0.92, shade(color, 0.46))
  g.addColorStop(1, shade(color, 0.32))
  return g
}

/** Дрібна пориста фактура: одна плитка шуму на всі горщики */
let tile: HTMLCanvasElement | null = null
function grainTile() {
  if (tile) return tile
  tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const g = tile.getContext('2d')!
  const img = g.createImageData(128, 128)
  const r = random(91)
  for (let i = 0; i < img.data.length; i += 4) {
    const q = r()
    const dark = q < 0.55
    const a = q < 0.08 ? 0.55 : q < 0.14 ? 0.4 : 0.1 * r()
    img.data[i] = dark ? 60 : 255
    img.data[i + 1] = dark ? 28 : 244
    img.data[i + 2] = dark ? 18 : 228
    img.data[i + 3] = a * 255
  }
  g.putImageData(img, 0, 0)
  return tile
}
/** Зерно всередині контуру: strength — видимість, size — розмір зернини в одиницях малюнка */
function grain(c: Ctx, path: Path2D, strength: number, size: number) {
  inside(c, path, () => {
    const p = c.createPattern(grainTile(), 'repeat')
    if (!p) return
    p.setTransform(new DOMMatrix().scale(size))
    c.globalAlpha = strength
    c.fillStyle = p
    c.fillRect(10, 85, 100, 60)
  })
}
/** М'які плями іншого відтінку — глина неоднорідна */
function mottle(c: Ctx, path: Path2D, tones: string[], r: () => number, n: number, y0: number, y1: number) {
  inside(c, path, () => {
    for (let i = 0; i < n; i++) {
      const x = 32 + r() * 56
      const y = y0 + r() * (y1 - y0)
      const s = 5 + r() * 9
      c.fillStyle = glow(c, x, y, s, alpha(tones[i % tones.length], 0.26), alpha(tones[i % tones.length], 0.12), alpha(tones[i % tones.length], 0))
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
  })
}
/** Тінь під обідком і темніший низ */
function depth(c: Ctx, path: Path2D, y0: number, under: number) {
  inside(c, path, () => {
    const g = c.createLinearGradient(0, y0, 0, BOTTOM)
    g.addColorStop(0, `rgba(60,22,16,${under})`)
    g.addColorStop(0.22, 'rgba(60,22,16,0)')
    g.addColorStop(0.8, 'rgba(50,20,20,0)')
    g.addColorStop(1, 'rgba(50,20,20,.22)')
    c.fillStyle = g
    c.fillRect(10, y0, 100, BOTTOM - y0 + 4)
  })
}
/** Відблиск: широкий м'який і вузький яскравий (для поливи) */
function sheen(c: Ctx, path: Path2D, x: number, y0: number, y1: number, soft: number, sharp: number) {
  inside(c, path, () => {
    const g = c.createLinearGradient(x - 7, 0, x + 7, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.5, `rgba(255,255,255,${soft})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(x - 7, y0, 14, y1 - y0)
    if (sharp) {
      const v = c.createLinearGradient(0, y0, 0, y1)
      v.addColorStop(0, 'rgba(255,255,255,0)')
      v.addColorStop(0.3, `rgba(255,255,255,${sharp})`)
      v.addColorStop(0.75, `rgba(255,255,255,${sharp * 0.7})`)
      v.addColorStop(1, 'rgba(255,255,255,0)')
      line(c, blob([[x - 1.2, y0], [x - 2, (y0 + y1) / 2], [x - 0.6, y1]], false), 1.3, v)
    }
  })
}

export function paintPot(c: Ctx, pot: PotKind, wet: number, px: number, seed: number) {
  if (pot === 'none') return
  const r = random(seed * 7 + 3)
  const w = Math.min(1.5, Math.max(0.9, 1.3 / px))
  castShadow(c, X + 2, BOTTOM - 0.4, 32, 3.8, 0.34)
  // Щільна тінь просто під дном
  castShadow(c, X + 1, BOTTOM - 0.2, 22, 1.9, 0.5)

  if (pot === 'terracotta') {
    // Матова пориста глина, трохи різна від горщика до горщика
    const clay = mix('#cf6a3e', ['#d98a5a', '#b85a36', '#d4704a'][Math.floor(r() * 3)], 0.35)
    const tones = [shade(clay, 0.2), tint(clay, 0.2), mix(clay, '#c9a080', 0.4)]
    const body = cone(101, 26.5, 19.5)
    fill(c, body, cyl(c, clay, 27))
    mottle(c, body, tones, r, 9, 104, 136)
    grain(c, body, 0.55, 0.3)
    depth(c, body, 101, 0.5)
    // Білястий сольовий наліт біля дна — ледь-ледь
    inside(c, body, () => {
      for (let i = 0; i < 3; i++) {
        const x = 42 + r() * 34
        const y = 129 + r() * 6
        c.fillStyle = glow(c, x, y, 9, 'rgba(250,236,220,.18)', 'rgba(250,236,220,.07)', 'rgba(250,236,220,0)')
        c.fillRect(x - 9, y - 9, 18, 18)
      }
    })
    sheen(c, body, 41, 104, 136, 0.12, 0)
    edge(c, body, w, clay)
    const rim = band(Y, 104.4, 31, 30, 7.4)
    fill(c, rim, cyl(c, tint(clay, 0.06), 31))
    mottle(c, rim, tones, r, 4, 97, 106)
    grain(c, rim, 0.5, 0.3)
    inside(c, rim, () => line(c, blob([[X - 30, 97.4], [X - 12, 105.6], [X + 12, 105.6], [X + 30, 97.4]], false), 0.9, 'rgba(255,226,196,.35)'))
    sheen(c, rim, 41, 95, 107, 0.14, 0)
    edge(c, rim, w, clay)
    const top = oval(X, Y, 31, 8.4)
    fill(c, top, across(c, 29, 91, tint(clay, 0.32), tint(clay, 0.16), shade(clay, 0.12)))
    grain(c, top, 0.45, 0.3)
    edge(c, top, w, clay)
  } else if (pot === 'ceramic') {
    const kind = Math.floor(r() * 4)
    const [glaze, pale, accent0] = GLAZE[kind]
    const accent = mix(accent0, glaze, 0.15)
    const body = cone(Y, 29.5, 21, 3.4)
    fill(c, body, cyl(c, glaze, 32, 1))
    inside(c, body, () => {
      const wave = (y: number, d: number, n: number) => Array.from({ length: n + 1 }, (_, i): P2 => {
        const t = (i / n) * 2 - 1
        return [X + t * 36, y + (1 - t * t) * 6 + (i % 2 ? d : -d)]
      })
      if (kind === 0) {
        // Патьоки поливи на світлій глині
        const drip = blob([[20, 150], [20, 112], ...wave(113, 2.6, 9), [100, 112], [100, 150]], false)
        fill(c, drip, cyl(c, pale, 32))
        line(c, blob(wave(113, 2.6, 9), false), 1.1, alpha(shade(glaze, 0.5), 0.45))
        for (let i = 0; i < 22; i++) fill(c, oval(36 + r() * 48, 122 + r() * 16, 0.3 + r() * 0.35), alpha('#8a5a3a', 0.4))
      } else if (kind === 1) {
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < 8; i++) {
            const t = ((i + (row % 2) / 2) / 7.5) * 2 - 1
            fill(c, oval(X + Math.sin(t * 1.45) * 30, 109 + row * 8 + Math.cos(t * 1.45) * 5, 2.1 * Math.cos(t * 1.3) + 0.3, 2.1), alpha(pale, 0.85))
          }
      } else if (kind === 2) {
        for (const [y, col, z] of [[110, pale, 3], [117, accent, 1.6], [124, pale, 3]] as const) line(c, new Path2D(`M${wave(y, 2.6, 14).map((p) => p.join(' ')).join('L')}`), z, alpha(col, 0.9))
      } else {
        fill(c, band(107, 122, 36, 36, 7), alpha(pale, 0.92))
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
      // Візерунок під поливою теж круглий: тінь справа
      c.fillStyle = across(c, 27, 93, 'rgba(40,16,50,.16)', 'rgba(255,255,255,.08)', 'rgba(40,16,50,.04)', 'rgba(30,12,40,.36)', 'rgba(30,12,40,.22)')
      c.fillRect(20, 90, 80, 52)
      fill(c, band(Y, 98.5, 34, 34, 8.6), 'rgba(40,14,34,.24)')
    })
    depth(c, body, Y, 0.2)
    // Блиск поливи: вікно відбивається широкою смугою й тонкою яскравою лінією, праворуч — слабкий відсвіт
    sheen(c, body, 39, 99, 135, 0.32, 0.9)
    sheen(c, body, 84, 104, 130, 0.08, 0)
    fill(c, oval(41.5, 130.5, 1.1, 1.5, -0.4), 'rgba(255,255,255,.55)')
    edge(c, body, w, glaze)
    const top = oval(X, Y, 29.8, 8.2)
    fill(c, top, across(c, 30, 90, tint(glaze, 0.6), tint(glaze, 0.22), shade(glaze, 0.22)))
    inside(c, top, () => line(c, blob([[36, 93], [46, 89.4], [60, 88.4]], false), 1.1, 'rgba(255,255,255,.7)'))
    edge(c, top, w, glaze)
  } else {
    // Розсадний горщик: атласний пластик з ребрами
    const color = PLASTIC[Math.floor(r() * PLASTIC.length)]
    const body = cone(100, 27, 20)
    fill(c, body, cyl(c, color, 27.5, 0.4))
    inside(c, body, () => {
      for (const t of [-0.82, -0.5, -0.16, 0.2, 0.54, 0.84]) {
        line(c, blob([[X + t * 27, 100], [X + t * 20, 140]], false), 1, alpha(shade(color, 0.6), 0.28))
        line(c, blob([[X + t * 27 + 1.1, 100], [X + t * 20 + 0.9, 140]], false), 0.7, alpha(tint(color, 0.8), 0.3))
      }
      fill(c, band(100, 107.5, 28, 28, 6.6), alpha(shade(color, 0.85), 0.32))
    })
    depth(c, body, 100, 0.2)
    grain(c, body, 0.12, 0.25)
    sheen(c, body, 40, 103, 134, 0.22, 0.35)
    edge(c, body, w, color)
    const rim = band(Y, 101.8, 30.8, 30.2, 7.4)
    fill(c, rim, cyl(c, tint(color, 0.1), 31, 0.4))
    inside(c, rim, () => line(c, blob([[X - 31, 97.2], [X - 12, 105], [X + 12, 105], [X + 31, 97.2]], false), 1, alpha('#ffffff', 0.35)))
    sheen(c, rim, 40, 95, 104, 0.3, 0)
    edge(c, rim, w, color)
    const top = oval(X, Y, 30.8, 8.3)
    fill(c, top, across(c, 29, 91, tint(color, 0.5), tint(color, 0.25), shade(color, 0.18)))
    edge(c, top, w, color)
  }
  soil(c, 26.8, 6.5, wet, px, seed)
  line(c, oval(X, Y, 26.8, 6.5), w * 0.7, 'rgba(50,28,24,.55)')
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
  edge(c, top, w, color)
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
  edge(c, body, w, color)
  const lip = box(9.5, 109.6, 101, 6.6, 3)
  fill(c, lip, across(c, 10, 110, tint(color, 0.2), tint(color, 0.4), tint(color, 0.05), shade(color, 0.3)))
  line(c, blob([[14, 111.6], [44, 111.6]], false), 1.5, 'rgba(255,255,255,.8)')
  edge(c, lip, w, color)
}
