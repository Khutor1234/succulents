/** Теплиця: краєвид за склом — небо, далекі пагорби в серпанку, крамниця, сад і паркан; на шибках — роса чи мороз. */
import type { Season } from '../engine/types'
import { alpha, blob, box, type Ctx, down, fill, glow, line, mix, oval, poly, random, shade, tint } from './ink'
import { at, foliage, snowCap, TAU } from './props'
import type { SceneLook } from './scene'

type Land = { sky: readonly [string, string, string]; far: string; mid: string; near: string; tree: string; accents: readonly string[] }
const LAND: Record<Season, Land> = {
  spring: { sky: ['#79c4e2', '#b9e2e6', '#f2f3dc'], far: '#b7d6cd', mid: '#a6cf98', near: '#93c472', tree: '#eeb0c3', accents: ['#fff3f5', '#f9d6df', '#dd8ba5'] },
  summer: { sky: ['#57b4e2', '#a5dcec', '#fbf0c6'], far: '#a5cdc2', mid: '#8fc085', near: '#7cb35e', tree: '#62a052', accents: ['#8fc468', '#e2685a'] },
  autumn: { sky: ['#8fbccb', '#d3dccd', '#fbdfae'], far: '#cdc4a6', mid: '#d6b26c', near: '#c79f55', tree: '#dd8136', accents: ['#f4bc4c', '#c94f2e'] },
  winter: { sky: ['#9dbfda', '#cfdfea', '#f6f3ee'], far: '#c6d6e3', mid: '#d9e5ee', near: '#eaf1f6', tree: '#a9bcc6', accents: ['#ffffff', '#e6eef5'] },
}

/** Краєвид на прямокутнику w × h; низ закриє підвіконня */
export function outside(c: Ctx, o: SceneLook, w: number, h: number) {
  const s = LAND[o.season]
  const snow = o.season === 'winter'
  const dim = (x: string, k = 0.62) => (o.night ? mix(shade(x, 0.35), '#27356f', k) : x)
  c.fillStyle = o.night ? down(c, 0, h - 40, '#1f2c62', '#4a5a9c', '#b48fae') : down(c, 0, h - 40, ...s.sky)
  c.fillRect(0, 0, w, h)
  if (o.night) {
    const r = random(5)
    for (let i = 0; i < 90; i++) fill(c, oval(r() * w, r() * 120, 0.7 + r() * 1.3), alpha('#fff6d6', 0.35 + r() * 0.65))
    fill(c, oval(820, 58, 100), glow(c, 820, 58, 100, 'rgba(255,246,214,.6)', 'rgba(255,246,214,.16)', 'rgba(255,246,214,0)'))
    fill(c, oval(820, 58, 23), '#fff6da')
    for (const [x, y, q] of [[813, 52, 4.5], [827, 62, 6], [818, 69, 3]]) fill(c, oval(x, y, q), 'rgba(214,196,160,.5)')
  } else {
    fill(c, oval(820, 56, 190), glow(c, 820, 56, 190, 'rgba(255,246,200,.95)', 'rgba(255,240,180,.35)', 'rgba(255,240,180,0)'))
    fill(c, oval(820, 56, 24), snow ? '#fff8e2' : '#ffeaa6')
  }
  for (const [x, y, k] of [[178, 60, 0.95], [520, 74, 0.8], [690, 38, 0.65], [1010, 74, 0.75], [372, 34, 0.6]])
    at(c, x, y, () => {
      const puffs = [[-44, 8, 17], [-24, -3, 22], [2, -11, 26], [28, -2, 21], [48, 8, 15]]
      c.globalAlpha = o.night ? 0.28 : 0.92
      for (const [a, b, r] of puffs) fill(c, oval(a, b + 4, r, r * 0.8), o.night ? '#8f9bd0' : mix(s.sky[0], '#e3dbe2', 0.66))
      for (const [a, b, r] of puffs) fill(c, oval(a - 2, b - 1, r * 0.94, r * 0.74), o.night ? '#b9c2ea' : '#ffffff')
      c.globalAlpha = 1
    }, k)
  const ridge = (pts: readonly (readonly [number, number])[], col: string, top: number) => fill(c, blob([[-60, h + 40], ...pts, [w + 60, h + 40]]), down(c, top, top + 70, tint(col, 0.35), col))
  ridge([[-30, 128], [150, 102], [340, 130], [540, 98], [770, 126], [980, 100], [1200, 122]], dim(s.far, 0.55), 100)
  // Далекий ліс у серпанку
  const r = random(23)
  for (let i = 0; i < 60; i++) {
    const x = r() * w
    const q = 9 + r() * 12
    fill(c, poly([[x - q * 0.36, 142], [x, 142 - q * 1.5], [x + q * 0.36, 142]]), alpha(dim(mix(s.far, '#6f9a92', snow ? 0.35 : 0.5), 0.5), 0.75))
  }
  ridge([[-30, 148], [210, 134], [430, 150], [660, 130], [900, 148], [1190, 132]], dim(s.mid, 0.5), 132)
  if (!o.night) fill(c, box(0, 96, w, 70), down(c, 96, 166, 'rgba(255,250,232,0)', 'rgba(255,250,232,.42)'))
  // Крамниця здалеку: червоний дах і тепле вікно
  at(c, 628, 168, () => {
    const wallC = dim('#f5e4c2', 0.4)
    fill(c, box(-30, -24, 60, 26), down(c, -24, 2, shade(wallC, 0.12), wallC))
    fill(c, poly([[-38, -22], [-26, -46], [26, -46], [38, -22]]), dim(snow ? '#eef4f9' : '#c8664c', 0.4))
    line(c, poly([[-38, -22], [-26, -46], [26, -46], [38, -22]]), 1.4, alpha('#5a3a34', 0.6))
    fill(c, box(16, -54, 7, 12), dim('#b0604a', 0.4))
    fill(c, box(-22, -18, 12, 20, [6, 6, 0, 0]), dim('#4f8a86', 0.4))
    fill(c, box(-3, -17, 25, 12, 1), o.night ? '#ffdc8a' : '#8fb3b4')
    line(c, box(-30, -24, 60, 26), 1.3, alpha('#5a3a34', 0.5))
    fill(c, poly([[-6, -20], [25, -20], [28, -13], [-9, -13]]), dim('#e58a6c', 0.4))
  }, 0.92)
  ridge([[-30, 170], [260, 160], [520, 172], [800, 160], [1190, 170]], dim(s.near, 0.45), 158)
  // Доріжка до крамниці
  fill(c, blob([[612, 168], [628, 168], [600, 178], [572, 200], [510, 200], [560, 180]]), dim(snow ? '#d3d9e2' : '#dccba8', 0.5))
  // Паркан
  for (let x = 2; x < w; x += 15) {
    const p = poly([[x, 186], [x, 170], [x + 4, 165], [x + 8, 170], [x + 8, 186]])
    fill(c, p, dim('#fbf4e4', 0.45))
    line(c, p, 0.9, alpha('#8f7f72', 0.55))
  }
  fill(c, box(0, 174, w, 3), dim('#efe6d2', 0.45))
  // Сад: дерева й кущі під самим склом
  const trees: readonly (readonly [number, number])[] = [[34, 1], [342, 0.92], [470, 0.7], [738, 0.86], [846, 1], [1120, 0.95]]
  for (const [x, k] of trees) at(c, x, 190, () => {
    line(c, blob([[0, 0], [2, -22], [-2, -44]], false), 7, dim('#8a6a52', 0.45))
    if (snow) {
      for (const [dx, dy] of [[-26, -66], [-12, -80], [8, -84], [24, -70], [32, -56], [-32, -52]]) {
        line(c, blob([[0, -34], [dx * 0.5, dy * 0.75], [dx, dy]], false), 2.6, dim('#8f7565', 0.45))
        fill(c, oval(dx * 0.8, dy * 0.95, 6, 2.6), dim('#ffffff', 0.35))
      }
    } else foliage(c, [{ x: -20, y: -52, r: 18 }, { x: 19, y: -50, r: 18 }, { x: -11, y: -72, r: 18 }, { x: 12, y: -72, r: 19 }, { x: 0, y: -54, r: 20 }], dim(tint(s.tree, 0.12), 0.45), x, { dab: 3.4, width: 1.1, accents: s.accents.map((a) => dim(a, 0.45)), accentEvery: 3 })
  }, k)
  for (let i = 0; i < 15; i++) {
    const x = i * 82 + r() * 40
    const q = 11 + r() * 8
    if (snow) snowCap(c, x - q * 1.6, 188, q * 3.2, q, i + 2)
    else foliage(c, [{ x: x - q * 0.8, y: 188, r: q }, { x: x + q * 0.7, y: 190, r: q * 0.9 }], dim(mix(s.near, '#5f9150', o.season === 'autumn' ? 0.2 : 0.55), 0.45), i + 3, { dab: 3, width: 1, accents: s.accents.map((a) => dim(a, 0.45)), accentEvery: 7 })
  }
}

/** Скло: відтінок, навскісні відблиски, роса внизу, а взимку — морозні візерунки й сніг на рамі */
export function glassSheen(c: Ctx, o: SceneLook, w: number, h: number) {
  fill(c, box(0, 0, w, h), o.night ? 'rgba(120,150,200,.10)' : down(c, 0, h, 'rgba(226,247,244,.10)', 'rgba(226,247,240,.34)'))
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 178
    for (const [a, q, k] of [[46, 40, 0.17], [96, 12, 0.2], [114, 4, 0.16]]) fill(c, poly([[x + a, 0], [x + a + q, 0], [x + a + q - 92, h], [x + a - 92, h]]), `rgba(255,255,255,${o.night ? k * 0.4 : k})`)
  }
  const r = random(61)
  if (o.season === 'winter') {
    // Мороз росте з нижніх кутків шибок
    for (let i = 0; i < 46; i++) {
      const [x, y] = [r() * w, h - 50 - r() * 10]
      const len = 14 + r() * 30
      const a = -Math.PI / 2 + (r() - 0.5) * 1.6
      at(c, x, y, () => {
        line(c, poly([[0, 0], [len, 0]], false), 1.5, 'rgba(255,255,255,.75)')
        for (let k = 0.25; k < 1; k += 0.18) for (const s of [-1, 1]) line(c, poly([[len * k, 0], [len * k + 6 * (1.2 - k), s * 7 * (1.2 - k)]], false), 1, 'rgba(255,255,255,.65)')
      }, 1, a)
    }
    fill(c, box(0, h - 90, w, 50), down(c, h - 90, h - 40, 'rgba(255,255,255,0)', 'rgba(255,255,255,.6)'))
    return
  }
  for (let i = 0; i < 130; i++) {
    const [x, y, q] = [r() * w, 100 + r() * 84, 0.8 + r() * 1.8]
    fill(c, oval(x, y, q, q * 1.3), 'rgba(255,255,255,.34)')
    fill(c, oval(x - q * 0.2, y - q * 0.4, q * 0.35), 'rgba(255,255,255,.8)')
  }
  if (o.season === 'autumn') for (let i = 0; i < 9; i++) at(c, r() * w, 20 + r() * 130, () => {
    fill(c, blob([[-6, 0], [0, -3.4], [7, 0], [0, 3.4]]), alpha(['#d9752f', '#f0b548', '#b9502f'][i % 3], 0.85))
    line(c, poly([[-7, 0], [6, 0]], false), 0.8, 'rgba(90,50,30,.5)')
  }, 1, r() * TAU)
}
