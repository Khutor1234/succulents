import { alpha, blob, box, type Ctx, down, fill, glow, inside, line, oval, planks, poly, random, shade, solid, tint } from './ink'
import { at, gloss, heap, inkOf, leaf, peatGrain, svg, tube, turned } from './itemKit'

/** Ігрові скарби: монета, живий компост, пилок */

function coin(c: Ctx) {
  const gold = '#f0bf4c'
  const face = (x: number, y: number, r: number) => {
    // Ребро монети з насічками
    const side = oval(x + 3.4, y + 3.4, r)
    solid(c, side, '#b9832a', [x - r, y - r, r * 2 + 7, r * 2 + 7], { width: 2.6 })
    inside(c, side, () => {
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * 6.283
        line(c, poly([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + 5 + Math.cos(a) * (r + 2), y + 5 + Math.sin(a) * (r + 2)]], false), 0.9, '#7d5217')
      }
    })
    const top = oval(x, y, r)
    fill(c, top, glow(c, x - r * 0.35, y - r * 0.4, r * 1.7, '#fff0b8', gold, '#cf922e'))
    line(c, top, 2.6, '#7d5217')
    line(c, oval(x, y, r * 0.8), 2.4, '#c48a2b')
    line(c, oval(x - 0.5, y - 0.6, r * 0.8), 1, '#fff0b8')
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283
      fill(c, oval(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.034), '#b9832a')
    }
  }
  face(48, 47, 41)
  // Карбований листочок
  at(c, 48, 47, 0.32, () => {
    const p = svg('M0,27 C-27,15 -25,-13 0,-29 C25,-13 27,15 0,27 Z')
    solid(c, p, '#fbe08e', [-22, -29, 44, 56], { width: 2.5, ink: '#8d5d1b', depth: 0.6 })
    line(c, svg('M0,31 V-17 M0,12 Q8,8 13,1 M0,12 Q-8,8 -13,1 M0,0 Q7,-3 10,-9 M0,0 Q-7,-3 -10,-9'), 2, '#a9741f')
  })
  line(c, svg('M16,34 Q22,18 37,12.5'), 3.6, 'rgba(255,255,255,.85)')
  fill(c, oval(14, 43, 1.9), 'rgba(255,255,255,.85)')
  const star = svg('M81,6 Q82.5,13.5 90,15 Q82.5,16.5 81,24 Q79.5,16.5 72,15 Q79.5,13.5 81,6 Z')
  line(c, star, 2.4, '#b9832a')
  fill(c, star, '#fffbe6')
}

function compost(c: Ctx) {
  const wood = '#c08a58'
  fill(c, box(14, 46, 72, 10), '#4a2f24')
  heap(c, [50, 55, 80, 38], 8, 12, '#4a3026', peatGrain)
  // Недогнилі листочки й шкаралупка
  leaf(c, 26, 44, 17, 5, 0.9, '#b5803a', { width: 1.5 })
  leaf(c, 62, 30, 16, 4.6, -1.1, '#8aa84f', { width: 1.5 })
  leaf(c, 74, 47, 15, 4.6, 1.3, '#c96f45', { width: 1.5 })
  solid(c, svg('M33,28 L36,31 L39,27 L42,31 L45,28 Q45,37 39,37 Q33,37 33,28 Z'), '#fff4dc', [33, 27, 12, 10], { width: 1.5 })
  // Дощовий черв'як
  const worm = svg('M44,51 C44,39 53,36 56,43 C59,51 67,50 68,39 C69,31 77,29 81,34')
  line(c, worm, 8.4, '#7a3b3c')
  line(c, worm, 6, '#df8f88')
  c.setLineDash([0.8, 2.4])
  line(c, worm, 5.6, 'rgba(160,75,78,.55)')
  c.setLineDash([])
  c.save()
  c.translate(-1, -1.2)
  line(c, worm, 1.3, 'rgba(255,235,225,.75)')
  c.restore()
  line(c, svg('M69,40 Q69.3,36 71,34'), 6, '#eeb0a4')
  fill(c, oval(80.5, 33, 0.9), '#3b2a24')
  // Ящик із дощок
  for (const [y, seed] of [[52, 3], [66, 4], [80, 5]]) solid(c, box(8, y, 84, 13, 2), wood, [8, y, 84, 13], { width: 2.4, detail: () => planks(c, 8, y, 84, 13, { size: 13, color: wood, seed, gap: 0 }) })
  for (const x of [7, 81]) {
    solid(c, box(x, 47, 12, 47, 2), '#a5713f', [x, 47, 12, 47], { width: 2.4 })
    for (const y of [58, 72, 86]) {
      fill(c, oval(x + 6, y, 1.6), '#e3cf9c')
      line(c, oval(x + 6, y, 1.6), 0.9, '#4a2f20')
    }
  }
  // Паросток-клеймо
  line(c, svg('M50,91 Q51,84 50,76'), 2.6, '#f6e6c0')
  for (const s of [-1, 1]) at(c, 50, 79, s * 0.8, () => fill(c, svg('M0,0 C-7,-4 -6,-13 0,-18 C6,-13 7,-4 0,0 Z'), '#f6e6c0'))
  // Крихти, що висипались
  for (const [x, y, s] of [[22, 52, 4], [58, 54, 3.4], [72, 53, 4]]) fill(c, oval(x, y, s, s * 0.6), '#4a3026')
}

function pollen(c: Ctx) {
  // Сяйво пилку
  fill(c, oval(40, 58, 40), glow(c, 40, 58, 40, 'rgba(255,214,90,.6)', 'rgba(255,214,90,.22)', 'rgba(255,214,90,0)'))
  // Пензлик позаду
  at(c, 77, 65, -1.25, () => {
    solid(c, svg('M2,-3.4 C18,-5.4 32,-3.6 62,-1.5 Q65,0 62,1.5 C32,3.6 18,5.4 2,3.4 Z'), '#d9662f', [2, -5, 62, 10], { width: 2.3, depth: 0.6 })
    gloss(c, 10, -2.8, 34, 1.5, 0.5)
    turned(c, svg('M-12,-5 L4,-3.8 V3.8 L-12,5 Z'), '#d6dedd', [-12, -5, 16, 10], { width: 2 })
    const hair = svg('M-11,-5 C-18,-8 -24,-7 -32,0 C-24,7 -18,8 -11,5 Z')
    solid(c, hair, '#a5713f', [-32, -8, 21, 16], { width: 2, detail: () => {
      for (let i = -4; i < 5; i++) line(c, svg(`M-11,${i * 1.1} Q-20,${i * 1.7} -32,0`), 0.7, i % 2 ? '#6b432c' : '#dcae78')
      fill(c, oval(-32, 0, 13, 10), glow(c, -32, 0, 13, '#ffe066', '#fccb3a', 'rgba(252,203,58,0)'))
    } })
  })
  const b = svg('M28,25 H48 V33 C48,38 62,42 62,54 V84 Q62,93 53,93 H23 Q14,93 14,84 V54 C14,42 28,38 28,33 Z')
  fill(c, b, 'rgba(230,245,242,.94)')
  inside(c, b, () => {
    const top = blob([[8, 62], [22, 57], [36, 54], [50, 58], [68, 62], [68, 100], [8, 100]])
    fill(c, top, down(c, 54, 93, '#ffe06a', '#f5b92e', '#d08a1c'))
    line(c, top, 1.2, '#b9781c')
    const r = random(6)
    for (let i = 0; i < 120; i++) {
      const [x, y] = [14 + r() * 48, 59 + r() * 34]
      fill(c, oval(x, y, 0.8 + r() * 0.9), r() < 0.55 ? '#fff2a6' : '#c98a1c')
    }
    fill(c, svg('M52,38 Q58,64 52,95 H70 V36 Z'), 'rgba(120,70,30,.2)')
  })
  line(c, b, 2.5, '#3f5c62')
  gloss(c, 19, 52, 3.8, 28, 0.9)
  gloss(c, 31, 29, 2.6, 6, 0.9)
  turned(c, svg('M28,8 H48 L46.5,28 H29.5 Z'), '#c89560', [28, 8, 20, 20], {
    width: 2.4,
    detail: () => {
      const r = random(9)
      for (let i = 0; i < 22; i++) fill(c, oval(28 + r() * 20, 9 + r() * 18, 0.7 + r() * 0.7), '#7d5433')
    },
  })
  solid(c, box(25.5, 23.5, 25, 6, 3), '#e2f1ee', [25, 23, 25, 6], { width: 2, ink: '#3f5c62' })
  // Мотузочка з квіткою-биркою
  tube(c, svg('M28,36 Q38,40 48,36'), 1.8, '#d9b98a', 1.4)
  at(c, 39, 46, 0, () => {
    for (let i = 0; i < 5; i++) at(c, 0, 0, (i / 5) * 6.283, () => solid(c, oval(0, -5, 3.4, 4.8), '#ef8663', [-3, -10, 7, 10], { width: 1.3 }))
    fill(c, oval(0, 0, 2.7), '#f9cf63')
    line(c, oval(0, 0, 2.7), 1, inkOf('#ef8663'))
  })
  for (const [x, y, s] of [[66, 46, 2], [73, 40, 1.5], [66, 33, 1.7], [10, 40, 1.5], [17, 30, 1.8], [80, 88, 2], [72, 91, 1.5], [88, 91, 1.4], [8, 54, 1.2]]) {
    fill(c, oval(x, y, s), tint('#f9c62f', 0.15))
    line(c, oval(x, y, s), 0.8, alpha(shade('#f2b429', 0.6), 0.9))
  }
}

export const TREASURE_ITEMS = { coin, compost, pollen }
