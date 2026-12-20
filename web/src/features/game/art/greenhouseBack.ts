import type { Season } from '../engine/types'
import {
  across, alpha, blob, box, castShadow, clamp, type Ctx, down, fill, glow, INK, inside, lerp, line, mix, oval, PAL, planks, poly, random, shade, solid, tint,
} from './ink'
import type { SceneLook } from './scene'

/** Теплиця: скляна стіна з краєвидом, підлога й дрібний декор (меблі — у greenhouse.ts) */

export const W = 1160
export const WALL = 236
const FRAME = '#e9efe2'

const OUT: Record<Season, { sky: [string, string]; hill: string; far: string; tree: string }> = {
  spring: { sky: ['#8fd0e6', '#e6f4dc'], hill: '#9ccb7c', far: '#b9d9b4', tree: '#f3b6c6' },
  summer: { sky: ['#62bfe8', '#fdeeb8'], hill: '#7fb862', far: '#a6cfa0', tree: '#5d9c54' },
  autumn: { sky: ['#a9c4cf', '#fbd9a0'], hill: '#c9a256', far: '#d8bd8c', tree: '#d9752f' },
  winter: { sky: ['#a9c6dd', '#f3f6f8'], hill: '#eef3f6', far: '#d2dfe8', tree: '#b4c3c9' },
}

function outside(c: Ctx, o: SceneLook) {
  const s = OUT[o.season]
  const dim = (x: string) => (o.night ? mix(x, '#1b2347', 0.72) : x)
  fill(c, box(0, 0, W, WALL), down(c, 0, WALL - 50, dim(s.sky[0]), dim(s.sky[1])))
  if (o.night) {
    const r = random(5)
    for (let i = 0; i < 60; i++) fill(c, oval(r() * W, r() * 130, 0.8 + r() * 1.3), alpha('#fff6d6', 0.4 + r() * 0.6))
    fill(c, oval(890, 60, 60), glow(c, 890, 60, 60, 'rgba(255,246,214,.5)', 'rgba(255,246,214,0)'))
    fill(c, oval(890, 60, 23), '#fff1c9')
    fill(c, oval(899, 55, 20), dim(s.sky[0]))
  } else {
    fill(c, oval(890, 58, 110), glow(c, 890, 58, 110, 'rgba(255,240,180,.9)', 'rgba(255,240,180,0)'))
    fill(c, oval(890, 58, 26), o.season === 'winter' ? '#fff3cf' : '#ffe08a')
    for (const [x, y, k] of [[160, 62, 1], [520, 44, 1.25], [1050, 84, 0.8]]) {
      c.fillStyle = 'rgba(255,255,255,.85)'
      for (const [dx, dy, r] of [[0, 0, 17], [20, -8, 21], [44, -2, 17], [60, 5, 11], [-16, 5, 11]]) c.fill(oval(x + dx * k, y + dy * k, r * k, r * k * 0.8))
    }
  }
  fill(c, blob([[-20, WALL], [-20, 140], [140, 112], [330, 138], [520, 104], [760, 136], [960, 108], [W + 20, 132], [W + 20, WALL]]), dim(s.far))
  fill(c, blob([[-20, WALL], [-20, 176], [200, 150], [430, 172], [700, 146], [930, 170], [W + 20, 150], [W + 20, WALL]]), dim(s.hill))
  const r = random(11)
  for (let i = 0; i < 15; i++) {
    const x = 20 + i * 80 + r() * 40
    const y = 162 + r() * 14
    const k = 0.7 + r() * 0.6
    fill(c, box(x - 2.5 * k, y - 10, 5 * k, 26), dim('#7c5a40'))
    const t = dim(mix(s.tree, s.hill, r() * 0.5))
    fill(c, oval(x, y - 24 * k, 17 * k, 21 * k), t)
    fill(c, oval(x - 5 * k, y - 31 * k, 8 * k, 9 * k), alpha(tint(t, 0.5), 0.6))
  }
}

/** Розетка для декору (справжні рослини гравця малює plant.ts) */
export function rosette(c: Ctx, x: number, y: number, r: number, color: string, flat = 0.62) {
  for (let ring = 3; ring > 0; ring--) {
    const n = 4 + ring * 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.5
      const d = (r * ring) / 3.6
      const leaf = oval(x + Math.cos(a) * d, y + Math.sin(a) * d * flat, r * 0.3, r * 0.19, Math.atan2(Math.sin(a) * flat, Math.cos(a)))
      fill(c, leaf, mix(shade(color, 0.22), tint(color, 0.4), (3 - ring) / 2.4))
      line(c, leaf, 1, alpha(shade(color, 0.75), 0.65))
    }
  }
  fill(c, oval(x, y, r * 0.14, r * 0.1), tint(color, 0.55))
}

export function clayPot(c: Ctx, x: number, y: number, w: number, h: number, color: string = PAL.terracotta) {
  solid(c, poly([[x - w * 0.42, y - h * 0.8], [x + w * 0.42, y - h * 0.8], [x + w * 0.32, y], [x - w * 0.32, y]]), color, [x - w / 2, y - h, w, h], { width: 2 })
  solid(c, box(x - w / 2, y - h, w, h * 0.28, 3), color, [x - w / 2, y - h, w, h * 0.28], { width: 2 })
}

/** Кашпо, що звисає зі стелі, з довгими пагонами */
function hanging(c: Ctx, x: number, y: number, color: string, kind: 'pearls' | 'fern' | 'trail', seed: number) {
  const r = random(seed)
  line(c, poly([[x - 20, y], [x, 4], [x + 20, y]], false), 1.6, alpha('#6b5140', 0.9))
  const strands = kind === 'fern' ? 15 : 11
  for (let i = 0; i < strands; i++) {
    const t = i / (strands - 1) - 0.5
    const len = 42 + r() * 48
    const x0 = x + t * 34
    const x1 = x0 + t * (kind === 'fern' ? 78 : 26)
    const y1 = y + (kind === 'fern' ? len * 0.55 - 22 * (1 - Math.abs(t) * 2) : len)
    const bend = (x0 + x1) / 2 + t * 22
    const at = (k: number) => [lerp(lerp(x0, bend, k), lerp(bend, x1, k), k), lerp(lerp(y - 4, y - 12, k), lerp(y - 12, y1, k), k)] as const
    line(c, blob([at(0), at(0.35), at(0.7), at(1)], false), 1.4, shade(color, 0.45))
    for (let k = 0.12; k <= 1; k += 0.1) {
      const [px, py] = at(k)
      if (kind === 'pearls') {
        fill(c, oval(px, py, 3.5), mix(color, shade(color, 0.6), r() * 0.5))
        fill(c, oval(px - 1.1, py - 1.2, 1.1), alpha('#ffffff', 0.65))
      } else for (const side of [-1, 1]) fill(c, oval(px + side * 4, py + 1, 5.2, 2.5, side * 0.6), mix(tint(color, 0.2), shade(color, 0.4), r()))
    }
  }
  solid(c, blob([[x - 23, y - 6], [x + 23, y - 6], [x + 17, y + 16], [x, y + 22], [x - 17, y + 16]]), '#d7a06a', [x - 23, y - 6, 46, 28], {
    width: 2,
    detail: () => {
      for (let i = 0; i < 5; i++) line(c, poly([[x - 26, y - 2 + i * 5], [x + 26, y - 2 + i * 5]], false), 1.2, alpha('#7a4f2c', 0.4))
      for (let i = -5; i < 6; i++) line(c, poly([[x + i * 6 - 4, y - 8], [x + i * 6 + 4, y + 24]], false), 1, alpha('#7a4f2c', 0.28))
    },
  })
}

function bricks(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = random(seed)
  const bh = h / Math.max(1, Math.round(h / 15))
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  fill(c, box(x, y, w, h), '#d9b795')
  for (let row = 0; row * bh < h - 1; row++)
    for (let bx = x - (row % 2) * 19; bx < x + w; bx += 38) {
      fill(c, box(bx + 1, y + row * bh + 1, 36, bh - 2, 2.5), mix(mix('#c4714c', '#a9573a', r()), '#dc9a6f', r() * 0.45))
      c.fillStyle = alpha('#fff0d0', 0.22)
      c.fillRect(bx + 3, y + row * bh + 2, 30, 1.6)
    }
  c.restore()
}

function ivy(c: Ctx, x: number, y: number, side: 1 | -1, seed: number) {
  const r = random(seed)
  for (let s = 0; s < 6; s++) {
    const len = 90 + r() * 110
    const spread = s * 19 + 6
    const pts = Array.from({ length: 6 }, (_, i) => [x + side * (spread + Math.sin(i * 1.3 + s) * 7), y + (len * i) / 5] as const)
    line(c, blob(pts, false), 1.8, '#5d6b3c')
    for (let i = 0; i < len / 8; i++) {
      const k = (i / (len / 8)) * 5
      const j = Math.min(4, Math.floor(k))
      const px = lerp(pts[j][0], pts[j + 1][0], k - j) + (r() - 0.5) * 15
      const py = lerp(pts[j][1], pts[j + 1][1], k - j)
      const z = 4.5 + r() * 4
      const col = mix('#4f8a4c', '#a9c867', r() * 0.7)
      const leaf = blob([[px, py - z], [px + z, py - z * 0.2], [px + z * 0.5, py + z * 0.5], [px, py + z * 1.2], [px - z * 0.5, py + z * 0.5], [px - z, py - z * 0.2]])
      fill(c, leaf, col)
      line(c, leaf, 0.9, alpha(shade(col, 0.8), 0.6))
    }
  }
}

/** Гірлянда лампочок під стелею */
function lights(c: Ctx, night: boolean) {
  const span = W / 5
  c.beginPath()
  for (let i = 0; i < 5; i++) {
    c.moveTo(i * span, 14)
    c.quadraticCurveTo(i * span + span / 2, 58, (i + 1) * span, 14)
  }
  c.strokeStyle = '#4b3a32'
  c.lineWidth = 1.5
  c.stroke()
  for (let i = 0; i < 40; i++) {
    const t = (i % 8) / 8 + 0.06
    const x = (Math.floor(i / 8) + t) * span
    const y = 19 + 88 * t * (1 - t)
    const r = night ? 22 : 11
    fill(c, oval(x, y, r), glow(c, x, y, r, alpha('#ffdc8a', night ? 0.75 : 0.5), alpha('#ffdc8a', 0)))
    fill(c, oval(x, y, 3.4, 4.3), ['#ffd978', '#ffb38a', '#ffe9ac'][i % 3])
    fill(c, oval(x - 1, y - 1.4, 1.1), '#ffffff')
  }
}

export function wall(c: Ctx, o: SceneLook) {
  inside(c, box(0, 0, W, WALL), () => outside(c, o))
  // Скло: легкий відтінок і навскісні відблиски
  fill(c, box(0, 0, W, WALL), o.night ? 'rgba(120,150,190,.10)' : 'rgba(225,246,240,.24)')
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 197
    for (const [a, w] of [[46, 36], [92, 10]]) fill(c, poly([[x + a, 0], [x + a + w, 0], [x + a + w - 78, WALL], [x + a - 78, WALL]]), 'rgba(255,255,255,.17)')
  }
  const beam = (x: number, y: number, w: number, h: number) => solid(c, box(x, y, w, h, 2), FRAME, [x, y, w, h], { width: 1.8, depth: 0.2 })
  for (let x = 0; x < W; x += 116) {
    for (const [w, col] of [[6, alpha(INK, 0.55)], [3.6, FRAME]] as const) {
      c.beginPath()
      c.ellipse(x + 58, 46, 53, 35, 0, Math.PI, 0)
      c.strokeStyle = col
      c.lineWidth = w
      c.stroke()
    }
  }
  for (let x = 0; x <= W; x += 116) beam(clamp(x - 5, 0, W - 10), 0, 10, WALL - 44)
  beam(0, 92, W, 8)
  beam(0, 0, W, 12)
  bricks(c, 0, WALL - 44, W, 44, 3)
  solid(c, box(-4, WALL - 54, W + 8, 13, 3), '#efe3c8', [0, WALL - 54, W, 13], { width: 2 })
  fill(c, box(0, WALL - 41, W, 9), down(c, WALL - 41, WALL - 32, 'rgba(60,30,30,.35)', 'rgba(60,30,30,0)'))
  ivy(c, 0, 8, 1, 21)
  ivy(c, W, 8, -1, 34)
  hanging(c, 402, 74, '#7fae5c', 'pearls', 7)
  hanging(c, 580, 60, '#5f9c63', 'fern', 8)
  hanging(c, 758, 74, '#8bb39a', 'trail', 9)
  lights(c, o.night)
}

export function floor(c: Ctx, o: SceneLook, h: number) {
  const base = o.night ? '#b59d8a' : '#ead2ab'
  const r = random(17)
  const tw = 58
  const th = 36
  fill(c, box(0, WALL, W, h - WALL), base)
  for (let row = 0; WALL + row * th < h; row++)
    for (let x = -(row % 2) * (tw / 2); x < W; x += tw) {
      const y = WALL + row * th
      fill(c, box(x + 1.3, y + 1.3, tw - 2.6, th - 2.6, 5), mix(mix(base, '#d9ab80', r() * 0.42), o.night ? '#c9b29c' : '#f7e7c6', r() * 0.42))
      c.fillStyle = alpha('#fff8e0', 0.28)
      c.fillRect(x + 6, y + 3, tw - 16, 1.6)
      c.fillStyle = alpha('#8a5f48', 0.14)
      c.fillRect(x + 4, y + th - 4.5, tw - 8, 2.4)
      if (r() < 0.12) {
        const cx = x + 12 + r() * 28
        line(c, poly([[cx, y + 2], [cx + 5, y + 15], [cx + 1, y + 25]], false), 1, alpha('#8a5f48', 0.3))
      }
    }
  // Мох між плитками, більше — попід стінами
  for (let i = 0; i < 120; i++) {
    const row = Math.floor(r() * ((h - WALL) / th))
    const x = r() < 0.5 ? r() * 70 : r() < 0.5 ? W - r() * 70 : r() * W
    fill(c, oval(x, WALL + row * th + (r() - 0.5) * 4, 4 + r() * 9, 1.7 + r() * 2), alpha(mix('#7d9a52', '#a8b865', r()), 0.5))
  }
  // Дощата доріжка від дверей
  castShadow(c, W / 2, (WALL + h) / 2 + 30, 74, (h - WALL) / 2, 0.13)
  planks(c, W / 2 - 48, WALL + 74, 96, h - WALL - 74, { size: 22, color: o.night ? '#94765a' : '#c8955f', seed: 4 })
  for (const x of [W / 2 - 48, W / 2 + 44]) fill(c, box(x, WALL + 74, 4, h - WALL - 74), alpha(shade(PAL.wood, 0.8), 0.45))
  // Сонце крізь рами лягає на підлогу
  if (!o.night)
    for (let i = 0; i < 9; i++) {
      const x = i * 138 - 40
      fill(c, poly([[x, WALL + 12], [x + 92, WALL + 12], [x - 30, WALL + 250], [x - 122, WALL + 250]]), down(c, WALL, WALL + 250, 'rgba(255,246,196,.42)', 'rgba(255,246,196,0)'))
    }
  fill(c, box(0, WALL, W, 26), down(c, WALL, WALL + 26, 'rgba(70,35,40,.34)', 'rgba(70,35,40,0)'))
  fill(c, box(0, WALL, 60, h), across(c, 0, 60, 'rgba(70,40,50,.25)', 'rgba(70,40,50,0)'))
  fill(c, box(W - 60, WALL, 60, h), across(c, W - 60, W, 'rgba(70,40,50,0)', 'rgba(70,40,50,.25)'))
  for (const x of [0, W - 16]) solid(c, box(x, WALL - 54, 16, h - WALL + 54), FRAME, [x, WALL, 16, h], { width: 2 })
  // Передня стінка — низька цегла з отвором дверей
  for (const [x, w] of [[0, W / 2 - 66], [W / 2 + 66, W / 2 - 66]]) {
    bricks(c, x, h - 26, w, 26, 6)
    solid(c, box(x, h - 36, w, 12, 3), '#efe3c8', [x, h - 36, w, 12], { width: 2 })
  }
  const mat = box(W / 2 - 46, h - 66, 92, 42, 6)
  solid(c, mat, '#b8764a', [W / 2 - 46, h - 66, 92, 42], {
    width: 2,
    detail: () => {
      line(c, box(W / 2 - 39, h - 59, 78, 28, 4), 2, alpha('#f3dcae', 0.8))
      inside(c, mat, () => rosette(c, W / 2, h - 45, 14, '#8fb878', 0.7))
    },
  })
}
