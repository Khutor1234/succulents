import { across, alpha, blob, box, type Ctx, down, fill, glow, inside, line, oval, PAL, planks, poly, random, shade, solid } from './ink'
import { at, drop, gloss, inkOf, label, leaf, pot, succulent, svg, text, tube, turned } from './itemKit'
import { aphid } from './pestBugs'

/** Прилади, лампи, полиця й коробка-сюрприз */

function loupe(c: Ctx) {
  at(c, 64, 62, Math.PI / 4, () => {
    solid(c, box(6, -6.5, 34, 13, [3, 7, 7, 3]), '#a5633a', [6, -6.5, 34, 13], { width: 2.5, depth: 0.6, detail: () => planks(c, 6, -7, 36, 14, { size: 5, color: '#a5633a', seed: 4, gap: 0.4 }) })
    turned(c, box(-1, -4.5, 9, 9, 1.5), '#e0b657', [-1, -4.5, 9, 9], { width: 2 })
  })
  const glass = oval(41, 40, 31)
  fill(c, glass, glow(c, 34, 30, 44, '#f4fcf8', '#cfe9e0', '#a9d0c8'))
  inside(c, glass, () => {
    leaf(c, 16, 86, 84, 27, 0.5, '#86bd8c', { tip: '#d9788a', width: 2 })
    aphid(c, 41, 41, 0.45, 0.98)
    for (const [x, y] of [[24, 59], [60, 25], [57, 33], [31, 65]]) fill(c, oval(x, y, 1.5), '#f3f2c0')
    fill(c, glass, glow(c, 41, 40, 32, 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(60,110,110,.32)'))
    fill(c, svg('M14,30 Q24,8 50,9 Q30,16 20,40 Z'), 'rgba(255,255,255,.6)')
    line(c, svg('M66,48 Q62,60 52,66'), 2.4, 'rgba(255,255,255,.6)')
  })
  tube(c, glass, 5.4, '#e0b657', 2.8)
}

function brush(c: Ctx) {
  // Квітка ехеверії: п'ять загнутих пелюсток
  line(c, svg('M22,99 Q20,90 28,80'), 5.4, inkOf('#6fa36a'))
  line(c, svg('M22,99 Q20,90 28,80'), 3.2, '#8fbf7c')
  at(c, 30, 69, 0.25, () => {
    for (let i = 0; i < 5; i++) at(c, 0, 0, (i / 5) * 6.283 + 0.63, () => solid(c, svg('M-5,0 C-13,-9 -9,-19 0,-27 C9,-19 13,-9 5,0 Z'), i % 2 ? '#ec7f5f' : '#f08e6a', [-12, -27, 24, 27], { width: 2.1, detail: () => fill(c, svg('M-3,0 C-6,-9 -4,-15 0,-20 C4,-15 6,-9 3,0 Z'), '#f9cf63') }))
    solid(c, oval(0, 0, 6), '#cfe08a', [-6, -6, 12, 12], { width: 1.6 })
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283
      line(c, poly([[Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a) * 10, Math.sin(a) * 10]], false), 1.1, '#fff0b0')
      fill(c, oval(Math.cos(a) * 10.6, Math.sin(a) * 10.6, 1.9), '#f2b429')
      line(c, oval(Math.cos(a) * 10.6, Math.sin(a) * 10.6, 1.9), 0.8, '#8a5a1a')
    }
  }, 0.98)
  at(c, 39, 59, -0.83, () => {
    const handle = svg('M18,-4 C34,-6.5 46,-4 74,-1.6 Q77,0 74,1.6 C46,4 34,6.5 18,4 Z')
    solid(c, handle, '#3f7a5c', [18, -6, 58, 12], { width: 2.4, depth: 0.6, detail: () => fill(c, box(64, -5, 14, 10), '#f2c25a') })
    line(c, svg('M26,-2.6 Q44,-3.4 60,-1.4'), 1.4, 'rgba(255,255,255,.6)')
    turned(c, svg('M3,-6 L20,-4.4 V4.4 L3,6 Z'), '#d6dedd', [3, -6, 17, 12], { width: 2.2 })
    for (const x of [8, 11]) line(c, poly([[x, -5.6], [x, 5.6]], false), 1, '#6d8084')
    const hair = svg('M4,-6 C-4,-10 -12,-10 -22,-1 Q-24,1 -21,2 C-12,10 -4,10 4,6 Z')
    solid(c, hair, '#c98f5a', [-23, -10, 27, 20], {
      width: 2.2,
      detail: () => {
        for (let i = -5; i < 6; i++) line(c, svg(`M4,${i * 1.1} Q-8,${i * 1.8} -22,${i * 0.35}`), 0.8, i % 2 ? '#8a5a33' : '#ecc48c')
        fill(c, box(-26, -12, 24, 24), glow(c, -20, 0, 14, '#ffd84a', 'rgba(255,205,60,.85)', 'rgba(255,205,60,0)'))
      },
    })
  })
  const r = random(8)
  for (let i = 0; i < 13; i++) {
    const p = oval(8 + r() * 46, 34 + r() * 22, 0.9 + r() * 1.1)
    fill(c, p, '#f7c93c')
    line(c, p, 0.7, '#a8741c')
  }
}

/** Підставка зі спиртом: ніж стоїть у склянці */
function stand(c: Ctx) {
  const glass = svg('M28,34 L31,82 Q51,88 71,82 L74,34 Z')
  fill(c, glass, '#e7f5f6')
  inside(c, glass, () => {
    fill(c, svg('M20,50 Q51,56 82,50 V92 H20 Z'), down(c, 50, 88, '#b3e1ec', '#74b9d3'))
    // Лезо у спирті
    solid(c, svg('M44,34 L56,33 L60,66 Q60,76 55,81 Q47,66 44,34 Z'), '#dbe5e6', [44, 33, 17, 48], { width: 1.9, ink: '#4d6064', depth: 0.6, detail: () => line(c, svg('M47,34 Q50,62 56,78'), 1.4, '#ffffff') })
    fill(c, svg('M20,50 Q51,56 82,50 V92 H20 Z'), 'rgba(130,200,220,.28)')
    line(c, svg('M29,50 Q51,56 73,50'), 1.8, '#fff')
    for (const [x, y, s] of [[38, 70, 1.8], [41, 61, 1.3], [65, 66, 1.6], [36, 79, 1.2], [67, 75, 1.1]]) line(c, oval(x, y, s), 0.9, '#fff')
  })
  // Руків'я ножа
  at(c, 49.5, 34, -0.09, () => {
    solid(c, box(-8, -4, 16, 6, 1.5), '#8fa39a', [-8, -4, 16, 6], { width: 2 })
    solid(c, svg('M-6.5,-4 C-8,-14 -6,-22 -7,-28 Q0,-33 7,-28 C6,-22 8,-14 6.5,-4 Z'), '#a5633a', [-8, -32, 16, 28], { width: 2.4, depth: 0.6 })
    for (const y of [-10, -22]) {
      fill(c, oval(0, y, 1.9), '#f2d48a')
      line(c, oval(0, y, 1.9), 0.9, '#5b3620')
    }
    gloss(c, -4.6, -25, 1.8, 17, 0.45)
  })
  line(c, glass, 2.4, '#3f6270')
  line(c, svg('M28,34 Q51,40 74,34'), 2.2, '#3f6270')
  gloss(c, 33, 42, 3, 28, 0.9)
  // Дерев'яна основа
  const wood = box(13, 73, 76, 21, 5)
  solid(c, wood, '#c48a52', [13, 73, 76, 21], { width: 2.5, detail: () => planks(c, 13, 73, 76, 21, { size: 10.5, color: '#c48a52', seed: 6 }) })
  label(c, [33, 75.5, 36, 16], '#fff6e0', () => text(c, '70%', 51, 84.4, 14, '#b8321f'))
}

function fan(c: Ctx) {
  solid(c, svg('M24,90 Q24,82 38,81 H62 Q76,82 76,90 Q76,94 70,94 H30 Q24,94 24,90 Z'), '#3f8087', [24, 81, 52, 13], { width: 2.4, depth: 0.5 })
  for (const x of [40, 50, 60]) {
    fill(c, oval(x, 88, 2.6, 1.9), x === 40 ? '#f2c25a' : '#e8f3ee')
    line(c, oval(x, 88, 2.6, 1.9), 1, '#1f464c')
  }
  turned(c, box(45, 68, 10, 15, 2), '#d9e2dc', [45, 68, 10, 15], { width: 2.2 })
  const cage = oval(50, 39, 34)
  fill(c, cage, 'rgba(236,247,240,.93)')
  for (let i = 0; i < 4; i++)
    at(c, 50, 39, (i / 4) * 6.283 + 0.35, () => solid(c, svg('M-3,-5 C-18,-12 -17,-29 -3,-30 C8,-30 9,-16 5,-4 Z'), '#4fa3a8', [-16, -30, 24, 26], { width: 1.9, depth: 0.6, detail: () => line(c, svg('M-1,-7 C-9,-13 -10,-22 -5,-27'), 1.6, 'rgba(255,255,255,.4)') }))
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283
    line(c, svg(`M${50 + Math.cos(a) * 8},${39 + Math.sin(a) * 8} Q${50 + Math.cos(a + 0.12) * 22},${39 + Math.sin(a + 0.12) * 22} ${50 + Math.cos(a) * 34},${39 + Math.sin(a) * 34}`), 0.9, 'rgba(52,72,74,.75)')
  }
  line(c, oval(50, 39, 22), 1.2, 'rgba(52,72,74,.8)')
  tube(c, cage, 3.6, '#dfe9e2', 2.6)
  turned(c, oval(50, 39, 8.6), '#f2c25a', [41, 30, 18, 18], { width: 2.2 })
  fill(c, oval(47, 36, 2.4, 1.6, -0.6), 'rgba(255,255,255,.85)')
  // Потік повітря
  for (const d of ['M4,22 q4,-4 8,0', 'M1,38 q5,-4 10,0', 'M4,54 q4,-4 8,0', 'M88,22 q4,-4 8,0', 'M89,38 q5,-4 10,0', 'M88,54 q4,-4 8,0']) line(c, svg(d), 2, '#8fc4cc')
}

function heater(c: Ctx) {
  for (const x of [30, 50, 70]) {
    const p = svg(`M${x},20 C${x - 7},14 ${x + 7},10 ${x},3`)
    line(c, p, 4.6, 'rgba(230,110,50,.28)')
    line(c, p, 2.3, '#ef8a4a')
  }
  for (const x of [20, 68]) solid(c, box(x, 85, 13, 8, 2), '#5c4a48', [x, 85, 13, 8], { width: 2.2 })
  solid(c, box(6, 24, 88, 63, 10), '#f3ead6', [6, 24, 88, 63], { width: 2.6, depth: 0.4 })
  gloss(c, 14, 27.5, 50, 2.6, 0.9)
  const win = box(13, 34, 58, 45, 5)
  fill(c, win, '#54302a')
  inside(c, win, () => {
    fill(c, box(13, 34, 58, 45), glow(c, 42, 56, 38, 'rgba(255,140,60,.85)', 'rgba(230,90,40,.35)', 'rgba(60,20,20,0)'))
    for (const y of [43, 56.5, 70]) {
      fill(c, box(10, y - 5.6, 64, 11.2), down(c, y - 6, y + 6, 'rgba(255,170,90,0)', 'rgba(255,170,80,.8)', 'rgba(255,170,90,0)'))
      fill(c, box(15, y - 2.8, 54, 5.6, 2.8), '#f0622a')
      fill(c, box(16, y - 1.5, 52, 2.6, 1.3), '#ffe29a')
    }
    for (let x = 19; x < 71; x += 6.4) line(c, poly([[x, 33], [x, 80]], false), 1.3, '#d9cdb8')
    line(c, poly([[12, 49.7], [72, 49.7]], false), 1.3, '#d9cdb8')
    line(c, poly([[12, 63.4], [72, 63.4]], false), 1.3, '#d9cdb8')
  })
  line(c, win, 2.2, '#4a3330')
  // Ручка й лампочка
  turned(c, oval(82.5, 48, 7), '#e0703a', [75.5, 41, 14, 14], { width: 2.1 })
  line(c, poly([[82.5, 48], [86, 43.6]], false), 2.2, '#fff6e0')
  for (const [x, y] of [[74.5, 57], [82.5, 60], [90.4, 57]]) fill(c, oval(x, y - 1, 0.9), '#6d5a50')
  fill(c, oval(82.5, 71, 2.8), '#ff5b3a')
  line(c, oval(82.5, 71, 2.8), 1.3, '#7a2a1c')
  fill(c, oval(81.8, 70.2, 0.9), '#ffd9c0')
}

/** Сітка від сонця: натягнута на мотузках, під нею — рослина в затінку */
function shadeNet(c: Ctx) {
  for (let i = 0; i < 12; i++) at(c, 25, 22, (i / 12) * 6.283 + 0.1, () => solid(c, poly([[-3, -16], [3, -16], [0, -24]]), '#f5a93a', [-3, -24, 6, 8], { width: 1.5 }))
  fill(c, oval(25, 22, 14), glow(c, 21, 18, 18, '#fff3b0', '#fbcb4c', '#f2a33a'))
  line(c, oval(25, 22, 14), 2.2, '#a5601f')
  for (const x of [13, 87]) {
    solid(c, box(x - 3.4, 30, 6.8, 62, 2), PAL.wood, [x - 3.4, 30, 7, 62], { width: 2.2 })
  }
  succulent(c, 50, 74, 18, '#8cc08c', { flat: 0.76 })
  pot(c, 50, 80, 27, 15, PAL.terracotta)
  succulent(c, 50, 73, 17, '#8cc08c', { flat: 0.6 })
  const net = svg('M11,31 Q50,42 89,31 L95,58 Q88,61 82,57 Q74,64 66,59 Q58,66 50,60 Q42,66 34,59 Q26,64 18,57 Q12,61 5,58 Z')
  fill(c, net, 'rgba(63,122,92,.62)')
  inside(c, net, () => {
    for (let i = -60; i < 130; i += 4.2) {
      line(c, poly([[i, 26], [i + 34, 68]], false), 1.5, '#2e5b45')
      line(c, poly([[i + 34, 26], [i, 68]], false), 1.5, '#2e5b45')
      line(c, poly([[i, 25.5], [i + 34, 67.5]], false), 0.5, '#8fc49a')
    }
    fill(c, box(0, 25, 100, 45), across(c, 8, 92, 'rgba(255,240,160,.35)', 'rgba(255,240,160,0)', 'rgba(20,50,50,.25)'))
  })
  line(c, net, 2.3, '#1f4438')
  tube(c, svg('M11,31 Q50,42 89,31'), 3.6, '#4f8a5f', 2)
  for (const [x, y] of [[13, 32], [32, 35.6], [50, 36.6], [68, 35.6], [87, 32]]) {
    fill(c, oval(x, y, 2.5), '#f2d48a')
    line(c, oval(x, y, 2.5), 1.1, '#6b4a26')
    fill(c, oval(x, y, 1), '#4d3a2c')
  }
}

function moisture(c: Ctx) {
  const probe = svg('M47,50 H53 V84 L50,91 L47,84 Z')
  solid(c, probe, '#cdd8d8', [47, 50, 6, 40], { width: 2 })
  const soil = blob([[6, 92], [16, 80], [32, 73], [50, 71], [68, 73], [84, 80], [94, 92], [50, 97]])
  solid(c, soil, '#6b4532', [6, 71, 88, 25], {
    width: 2.5,
    detail: () => {
      const r = random(14)
      for (let i = 0; i < 60; i++) fill(c, oval(8 + r() * 84, 73 + r() * 24, 1 + r() * 1.8, 0.8 + r() * 1.2), ['#432a20', '#8f6246', '#d9c7a8'][Math.floor(r() * 3)])
      fill(c, oval(50, 73, 9, 3), '#38221a')
    },
  })
  solid(c, svg('M47.2,50 H52.8 V74 H47.2 Z'), '#d9e2e2', [47, 50, 6, 24], { width: 1.9 })
  line(c, poly([[49, 53], [49, 72]], false), 1.2, '#fff')
  solid(c, svg('M42,50 H58 L55,60 H45 Z'), '#2e5b45', [42, 50, 16, 10], { width: 2.2 })
  solid(c, svg('M30,5 H70 Q80,5 80,15 V36 Q80,53 50,54 Q20,53 20,36 V15 Q20,5 30,5 Z'), '#3f7a5c', [20, 5, 60, 49], { width: 2.6, depth: 0.5 })
  // Шкала: червоне — сухо, зелене — волого, синє — мокро
  const dial = svg('M25,39 A25.5,28 0 0 1 75,39 Q50,47 25,39 Z')
  fill(c, dial, '#fffaf0')
  inside(c, dial, () => {
    const seg = (a: number, b: number, col: string) => {
      const p = new Path2D()
      p.arc(50, 39, 20, Math.PI * (1 + a), Math.PI * (1 + b))
      c.lineCap = 'butt'
      c.lineWidth = 8
      c.strokeStyle = col
      c.stroke(p)
    }
    seg(0.02, 0.34, '#dd5440')
    seg(0.34, 0.67, '#6fb35a')
    seg(0.67, 0.98, '#4f9fd0')
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (1 + i / 12)
      line(c, poly([[50 + Math.cos(a) * 15, 39 + Math.sin(a) * 15], [50 + Math.cos(a) * (i % 3 ? 17 : 19), 39 + Math.sin(a) * (i % 3 ? 17 : 19)]], false), 0.9, '#4d3a2c')
    }
  })
  line(c, dial, 2, '#234a38')
  line(c, poly([[50, 39], [38, 23]], false), 2.6, '#3b2a24')
  fill(c, oval(50, 39, 3.6), '#3b2a24')
  fill(c, oval(49, 38, 1.1), '#fff')
  fill(c, svg('M29,32 Q32,17 48,14 Q36,22 33,36 Z'), 'rgba(255,255,255,.55)')
  drop(c, 50, 49, 3, '#8fd3e8', 0.9)
}

function drip(c: Ctx) {
  const black = '#4a5654'
  // Бухта трубки
  for (const [rx, ry, dy] of [[26, 24, 0], [21, 19, 0.6], [16, 14, 1.2]]) tube(c, oval(31, 32 + dy, rx, ry), 4.2, black, 1.8)
  for (const a of [0.5, 2.6, 4.7]) at(c, 31 + Math.cos(a) * 21, 32 + Math.sin(a) * 19, a, () => solid(c, box(-8, -2.2, 16, 4.4, 1.4), '#f2c25a', [-8, -2, 16, 4], { width: 1.5 }))
  // Горщик із рослиною
  pot(c, 68, 70, 46, 26, PAL.terracotta, { inner: '#5a3a2a' })
  const r = random(6)
  for (let i = 0; i < 18; i++) fill(c, oval(49 + r() * 38, 68 + r() * 4.5, 1.2, 0.8), r() < 0.5 ? '#d9c7a8' : '#8f6246')
  succulent(c, 61, 61, 17, '#8cc08c', { flat: 0.72 })
  // Магістраль, трійник, крапельниця на кілочку
  tube(c, svg('M55,38 C62,52 68,14 78,16 C90,18 88,32 86,42'), 4.2, black, 1.8)
  at(c, 76, 16.4, 0.1, () => {
    solid(c, box(-6, -4, 13, 8, 2), '#4f93ad', [-6, -4, 13, 8], { width: 1.9 })
    solid(c, box(-2, -10, 5, 7, 1.5), '#4f93ad', [-2, -10, 5, 7], { width: 1.7 })
  })
  solid(c, poly([[83.6, 52], [88.4, 52], [86, 76]]), '#4f93ad', [83, 52, 6, 24], { width: 1.8 })
  solid(c, svg('M79,40 H93 V48 Q93,53 86,53 Q79,53 79,48 Z'), '#e0703a', [79, 40, 14, 13], { width: 2.1, depth: 0.6 })
  solid(c, svg('M80,47 L72,50 L73,53 L81,52 Z'), '#e0703a', [72, 47, 9, 6], { width: 1.7 })
  gloss(c, 81.5, 42, 2, 7, 0.6)
  drop(c, 72, 60, 4.6, '#6cc3e2', 1.4)
  drop(c, 71, 70, 3, '#6cc3e2', 1.1)
  // Запасні крапельниці
  for (const [x, y, a] of [[17, 80, -0.5], [34, 86, 0.35]])
    at(c, x, y, a, () => {
      solid(c, poly([[-2.4, 2], [2.4, 2], [0, 14]]), '#4f93ad', [-2, 2, 5, 12], { width: 1.6 })
      solid(c, box(-6.5, -7, 13, 11, 3), '#e0703a', [-6, -7, 13, 11], { width: 2, depth: 0.6 })
      solid(c, box(-2.4, -12, 4.8, 6, 1), '#f3ead6', [-2, -12, 5, 6], { width: 1.5 })
    })
}

/** Проста лампа на гнучкій ніжці */
function lamp1(c: Ctx) {
  fill(c, poly([[17, 43], [55, 35], [78, 93], [8, 95]]), down(c, 38, 95, 'rgba(255,226,130,.85)', 'rgba(255,236,170,.12)'))
  pot(c, 40, 78, 28, 16, '#5b93ad', { inner: '#5a3a2a' })
  succulent(c, 40, 70, 17, '#93c98a', { flat: 0.68 })
  solid(c, svg('M62,94 Q62,86 78,86 Q94,86 94,94 Z'), '#5f7f72', [62, 86, 32, 8], { width: 2.4 })
  tube(c, svg('M79,87 C82,60 96,34 80,17 C68,5 54,10 49,18'), 4.6, '#8fa39a', 2.4)
  at(c, 36, 30, -0.2, () => {
    const bulb = svg('M-11,8 C-11,20 11,20 11,8 Z')
    fill(c, bulb, '#fffbe0')
    line(c, bulb, 1.9, '#b98a2e')
    solid(c, svg('M-5,-16 H6 C8,-8 22,-4 24,9 Q0,15 -24,9 C-22,-4 -8,-8 -5,-16 Z'), '#e0703a', [-24, -16, 48, 28], { width: 2.5, depth: 0.5 })
    solid(c, svg('M-4,-22 H6 L7,-15 H-6 Z'), '#8fa39a', [-6, -22, 13, 7], { width: 2.1 })
    for (const x of [-2, 2, 6]) line(c, svg(`M${x - 5},-10 q${(x - 2) * 0.6},3 ${(x - 2) * 1.2},5`), 1.3, '#8a3a1e')
    gloss(c, -15, -1, 9, 2.6, 0.6)
  })
}

/** Потужна лампа: панель зі світлодіодами на підвісах */
function lamp2(c: Ctx) {
  fill(c, poly([[9, 42], [91, 42], [100, 94], [0, 94]]), down(c, 42, 95, 'rgba(255,214,120,.95)', 'rgba(255,190,220,.5)', 'rgba(255,220,180,.08)'))
  for (const [x, col] of [[22, '#b3a3cf'], [50, '#8cc08c'], [78, '#e79a8c']] as const) {
    pot(c, x, 81, 24, 14, PAL.terracotta, { inner: '#5a3a2a' })
    succulent(c, x, 75, 14.5, col, { flat: 0.68 })
  }
  for (const s of [-1, 1]) {
    line(c, poly([[50, 4], [50 + s * 32, 20]], false), 2, '#5c7068')
  }
  tube(c, svg('M50,8 V2'), 2.6, '#8fa39a')
  solid(c, poly([[14, 18], [86, 18], [97, 34], [3, 34]]), '#4b5f66', [3, 18, 94, 16], {
    width: 2.5,
    depth: 0.5,
    detail: () => {
      // Ребра охолодження
      for (let i = 0; i < 17; i++) line(c, poly([[16 + i * 4.3, 19], [6 + i * 5.5, 33]], false), 1.6, i % 2 ? '#33444a' : '#7d949a')
    },
  })
  const face = box(3, 33, 94, 13, 3)
  solid(c, face, '#e9efe9', [3, 33, 94, 13], { width: 2.4 })
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 13; i++) {
      const [x, y] = [9.5 + i * 6.75, 37 + k * 5]
      const col = (i + k) % 4 === 1 ? '#ff5f7a' : (i + k) % 4 === 3 ? '#6f8dff' : '#ffd95c'
      fill(c, oval(x, y, 2.5), alpha(col, 0.45))
      fill(c, oval(x, y, 1.8), col)
      fill(c, oval(x - 0.4, y - 0.5, 0.8), '#fff')
    }
  // Промінчики
  for (const [x, y] of [[14, 56], [36, 54], [64, 54], [86, 56]]) line(c, svg(`M${x},${y - 5} v10 M${x - 5},${y} h10`), 1.5, '#fffbe2')
}

function shelf(c: Ctx) {
  const leg = (x: number, y: number, h: number) => solid(c, box(x, y, 7, h, 1.5), PAL.woodDark, [x, y, 7, h], { width: 2.2 })
  for (const x of [17, 76]) leg(x, 30, 54)
  const board = (y: number, d: number, seed: number) => {
    const top = poly([[13, y - d], [87, y - d], [95, y], [5, y]])
    inside(c, top, () => planks(c, 4, y - d, 92, d + 1, { size: 5.4, color: '#d8a66e', seed, gap: 0.8 }))
    line(c, top, 2.3, shade(PAL.woodDark, 0.45))
    solid(c, box(4, y, 92, 7, 1.6), '#b27744', [4, y, 92, 7], { width: 2.4 })
  }
  fill(c, poly([[12, 46], [88, 46], [88, 72], [12, 72]]), 'rgba(80,44,40,.22)')
  board(77, 12, 5)
  pot(c, 33, 61, 20, 16, '#5b93ad')
  succulent(c, 33, 57, 12, '#b3a3cf', { flat: 0.72 })
  for (let k = 0; k < 2; k++) pot(c, 66, 64 - k * 6, 20, 15, PAL.terracotta)
  for (const x of [6, 87]) leg(x, 43, 51)
  board(43, 15, 9)
  pot(c, 50, 24, 23, 15, PAL.terracotta, { inner: '#5a3a2a' })
  succulent(c, 50, 18, 16, '#8cc08c', { flat: 0.78 })
  for (const x of [9.5, 90.5]) for (const y of [46.5, 80.5]) fill(c, oval(x, y, 1.1), '#5b3620')
}

/** Коробка-сюрприз: дерев'яний ящик зі стрічкою */
function mystery(c: Ctx) {
  for (const [x, a, l] of [[22, -0.7, 24], [30, -0.25, 25], [76, 0.7, 24], [69, 0.3, 24]]) leaf(c, x, 40, l, 7, a, '#8cc08c', { tip: '#d9788a' })
  const b: [number, number, number, number] = [14, 44, 72, 49]
  solid(c, box(...b, 3), '#b9824e', b, { width: 2.6, detail: () => planks(c, ...b, { size: 12.2, color: '#c08a58', seed: 3 }) })
  for (const x of [14, 77]) {
    solid(c, box(x, 44, 9, 49, 1.5), '#8f5f38', [x, 44, 9, 49], { width: 2.1 })
    for (const y of [50, 87]) fill(c, oval(x + 4.5, y, 1.4), '#4a2f20')
  }
  solid(c, box(9, 33, 82, 13, 3), '#cf9a63', [9, 33, 82, 13], { width: 2.6, detail: () => planks(c, 9, 33, 82, 13, { size: 6.5, color: '#cf9a63', seed: 8 }) })
  for (const [x, w] of [[26, 8], [66, 8]]) {
    solid(c, box(x, 46, w, 47), '#d1402f', [x, 46, w, 47], { width: 1.9 })
    solid(c, box(x - 0.5, 33, w + 1, 13), '#df5343', [x, 33, w, 13], { width: 1.9 })
  }
  // Бант
  const red = '#d1402f'
  for (const s of [-1, 1])
    at(c, 50, 25, 0, () => {
      c.scale(s, 1)
      solid(c, svg('M3,2 C8,10 12,14 19,17 L21,10 L27,11 C20,4 12,0 4,-2 Z'), shade(red, 0.18), [3, -2, 24, 20], { width: 2 })
      solid(c, svg('M2,0 C6,-18 26,-24 31,-12 C34,0 16,8 2,3 Z'), red, [2, -22, 30, 28], { width: 2.3, depth: 0.5, detail: () => fill(c, svg('M4,0 C10,-9 20,-13 25,-9 C24,-1 14,3 4,1 Z'), shade(red, 0.5)) })
      line(c, svg('M8,-10 Q15,-18 23,-17'), 1.6, 'rgba(255,220,200,.7)')
    })
  solid(c, oval(50, 26, 6.5, 6), '#df5343', [43, 20, 13, 12], { width: 2.1 })
  solid(c, oval(50, 69, 17), '#fff3d6', [33, 52, 34, 34], { width: 2.4 })
  line(c, oval(50, 69, 14), 1.1, '#e0b657')
  text(c, '?', 50, 70.5, 27, '#c4412f')
}

export const DEVICE_ITEMS = { loupe, brush, stand, fan, heater, shade: shadeNet, moisture, drip, lamp1, lamp2, shelf, box: mystery } satisfies Record<string, (c: Ctx) => void>
