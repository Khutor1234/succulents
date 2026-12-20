import type { SupplyId } from '../engine/types'
import { across, alpha, blob, box, type Ctx, down, fill, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import { at, banned, drop, gloss, heap, inkOf, label, leaf, pellet, sign, succulent, svg, tube, turned } from './itemKit'
import { aphid, ladybird, mealybug } from './pestBugs'

/** Засоби від шкідників і дві дії без засобів: змити водою, зняти пінцетом */

/** Пакетик із рифленими швами й відірваним ріжком */
function sachet(c: Ctx, color: string, foil: string, draw: () => void) {
  const p = poly([[20, 12], [58, 12], [62, 16], [66, 23], [71, 24], [72, 88], [20, 88]])
  solid(c, p, foil, [20, 12, 52, 76], {
    width: 2.5,
    depth: 0.5,
    detail: () => {
      for (let x = 21; x < 72; x += 2.6) {
        line(c, poly([[x, 10], [x, 19]], false), 0.8, alpha(shade(foil, 0.7), 0.45))
        line(c, poly([[x, 81], [x, 90]], false), 0.8, alpha(shade(foil, 0.7), 0.45))
      }
      fill(c, svg('M18,21 H56 L66,30 H74 V80 H18 Z'), color)
      fill(c, svg('M18,21 H27 Q24,50 30,80 H18 Z'), 'rgba(255,255,255,.22)')
      draw()
      line(c, svg('M69,32 q-5,20 1,46'), 1.6, alpha(shade(color, 0.8), 0.45))
    },
  })
}

/** Системний: сік із засобом іде від коренів у листя */
function systemic(c: Ctx) {
  at(c, 0, 0, -0.06, () =>
    sachet(c, '#e0703a', '#d5dcdc', () => {
      fill(c, oval(46, 51, 19, 21), '#fff6e0')
      line(c, oval(46, 51, 19, 21), 1.4, inkOf('#e0703a'))
      inside(c, oval(46, 51, 19, 21), () => {
        fill(c, box(20, 62, 60, 20), '#7a4f35')
        for (const d of ['M46,60 Q40,66 36,70', 'M46,60 Q47,66 46,72', 'M46,60 Q52,66 56,69']) line(c, svg(d), 1.7, '#f0d9a8')
        succulent(c, 46, 47, 14, '#7fb585', { flat: 0.9, width: 0.9 })
      })
      // Стрілка догори: засіб піднімається рослиною
      const arrow = svg('M44.2,66 V48 H40.4 L46,39 L51.6,48 H47.8 V66 Z')
      fill(c, arrow, '#d1402f')
      line(c, arrow, 1, '#fff6e0')
      banned(c, 60, 67, 9, () => sign(c, 'bug'))
    }),
  )
  heap(c, [77, 92, 38, 14], 5, 6, '#7fb0c9', pellet('#a9d2e4'))
  for (const [x, y] of [[73, 35], [78, 46], [76, 57], [81, 66]]) {
    fill(c, oval(x, y, 2), '#a9d2e4')
    line(c, oval(x, y, 2), 1, inkOf('#7fb0c9'))
  }
}

/** Акарицид: темна пляшечка й ампула, на етикетці — кліщ з вісьмома ніжками */
function acaricide(c: Ctx) {
  const b = svg('M28,26 H50 V31 C50,36 64,37 64,48 V86 Q64,93 57,93 H21 Q14,93 14,86 V48 C14,37 28,36 28,31 Z')
  turned(c, b, '#9c4f1f', [14, 26, 50, 67], {
    width: 2.5,
    detail: () => {
      fill(c, box(10, 44, 60, 54), '#7c3714')
      fill(c, oval(39, 44, 25, 3), '#c97a3a')
    },
  })
  label(c, [16, 50, 46, 35], '#7a6a9c', () => banned(c, 39, 67.5, 12.4, () => sign(c, 'mite', '#8d2f22')))
  gloss(c, 18, 42, 3.4, 6)
  turned(c, box(24, 6, 30, 21, [5, 5, 2, 2]), '#7a6a9c', [24, 6, 30, 21], {
    detail: () => {
      for (let x = 26; x < 54; x += 3) line(c, poly([[x, 11], [x, 25]], false), 0.9, alpha('#3a3058', 0.5))
    },
  })
  // Скляна ампула
  at(c, 80, 92, 0.16, () => {
    const a = svg('M-9,-4 V-34 C-9,-40 -3.5,-41 -3.5,-46 L-3,-60 Q0,-64 3,-60 L3.5,-46 C3.5,-41 9,-40 9,-34 V-4 Q9,0 5,0 H-5 Q-9,0 -9,-4 Z')
    fill(c, a, 'rgba(228,243,243,.95)')
    inside(c, a, () => {
      fill(c, box(-10, -29, 20, 32), down(c, -29, 0, '#f3d277', '#dba53c'))
      fill(c, oval(0, -29, 9, 2), '#fbe9ae')
      fill(c, box(3.5, -60, 8, 62), 'rgba(60,90,100,.18)')
    })
    line(c, a, 2.2, '#3f5c62')
    line(c, poly([[-4, -46], [4, -46]], false), 2, '#4f93ad')
    gloss(c, -6.4, -35, 2.4, 25, 0.9)
  })
}

/** Bti: банка гранул і таблетка-кільце, яку кладуть у воду для поливу */
function bti(c: Ctx) {
  const jar = box(14, 22, 54, 70, 9)
  fill(c, jar, '#e7f3f2')
  inside(c, jar, () => {
    const r = random(7)
    fill(c, box(10, 33, 62, 62), '#b98d4d')
    for (let i = 0; i < 190; i++) {
      const [x, y, s] = [14 + r() * 54, 34 + r() * 58, 1.8 + r() * 1.2]
      fill(c, oval(x, y, s, s * 0.8), shade('#e2bd78', 0.1 + r() * 0.35))
      fill(c, oval(x - 0.4, y - 0.5, s * 0.75, s * 0.55), tint('#dfb873', r() * 0.5))
    }
    fill(c, box(10, 18, 62, 80), across(c, 14, 68, 'rgba(60,70,60,.2)', 'rgba(255,255,255,.2)', 'rgba(60,50,40,0)', 'rgba(50,40,40,.32)'))
  })
  line(c, jar, 2.5, '#47595a')
  label(c, [14, 45, 54, 34], '#4f93ad', () => banned(c, 41, 62, 12, () => sign(c, 'gnat', '#3b3138')))
  gloss(c, 18, 30, 3.4, 11, 0.9)
  turned(c, box(11, 10, 60, 15, 5), '#4f93ad', [11, 10, 60, 15], {
    width: 2.5,
    detail: () => {
      for (let x = 14; x < 70; x += 3.4) line(c, poly([[x, 13], [x, 24]], false), 1, alpha('#1f4658', 0.45))
    },
  })
  // Таблетка-бублик
  for (const [x, y, s] of [[77, 84, 1], [80, 65, 0.72]] as const)
    at(c, x, y, s < 1 ? -0.5 : 0, () => {
      const side = svg('M-19,-4 V3 C-19,14 19,14 19,3 V-4 Z')
      solid(c, side, '#b98d4d', [-19, -4, 38, 16], { width: 2.4 })
      const top = oval(0, -4, 19, 9.5)
      solid(c, top, '#e2c084', [-19, -14, 38, 19], { width: 2.2 })
      const r = random(3)
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.28
        const d = 0.5 + r() * 0.42
        fill(c, oval(Math.cos(a) * 19 * d, -4 + Math.sin(a) * 9.5 * d, 0.8), r() < 0.5 ? '#a87b3c' : '#f5deae')
      }
      fill(c, oval(0, -4, 6.4, 3.2), '#6b4a26')
      line(c, oval(0, -4, 6.4, 3.2), 1.6, inkOf('#b98d4d'))
    }, s)
}

/** Гранули від слимаків: картонна туба-сільничка, з якої сиплються гранули */
function slugBait(c: Ctx) {
  heap(c, [67, 92, 60, 19], 7.4, 17, '#3f9aa6', pellet('#58b7bd', 1.15))
  at(c, 42, 44, 0.34, () => {
    const b = svg('M-25,-30 V30 Q0,39 25,30 V-30 Z')
    turned(c, b, '#6a9a4c', [-25, -30, 50, 66], {
      width: 2.5,
      detail: () => {
        fill(c, svg('M-26,20 Q0,29 26,20 V40 H-26 Z'), '#f2c25a')
        fill(c, svg('M-26,-30 V-20 Q0,-11 26,-20 V-30 Z'), '#f2c25a')
      },
    })
    banned(c, 0, 6, 16, () => sign(c, 'slug', '#8a5a33'))
    fill(c, oval(0, -30, 25, 8), '#fff2d2')
    line(c, oval(0, -30, 25, 8), 2.4, inkOf('#6a9a4c'))
    for (const [x, y] of [[-12, -31], [-3, -33], [7, -33], [15, -30], [-5, -28], [5, -27.5]]) fill(c, oval(x, y, 2.2, 1.3), '#4d3a2c')
  })
  const r = random(21)
  for (const [x, y] of [[66, 26], [75, 22], [80, 34], [71, 39], [85, 47], [77, 54], [87, 63]]) {
    const g = pellet('#58b7bd', 1.2)(x, y, 7, r)
    line(c, g.path, 2.4, inkOf('#3f9aa6'))
    g.paint(c)
  }
}

/** Фунгіцид: жовта сірка, пакетик і мірна ложка */
function fungicide(c: Ctx) {
  at(c, 0, 0, 0.04, () =>
    sachet(c, '#3f7a5c', '#f4e7c6', () => {
      fill(c, box(20, 34, 60, 36), '#fff6e0')
      at(c, 36, 68, 0.28, () => {
        leaf(c, 0, 0, 32, 11, 0, '#78b26c', { width: 1.4 })
        for (const [x, y, s] of [[-4, -11, 3.4], [4, -18, 3.8], [-3, -23, 2.8], [3, -8, 2]]) {
          fill(c, oval(x, y, s), '#fffdf4')
          line(c, oval(x, y, s), 0.7, 'rgba(90,100,90,.55)')
        }
      })
      // Щит — захист
      const s = svg('M62,42 Q57,45 52.6,45 V54 Q53,62 62,66 Q71,62 71.4,54 V45 Q67,45 62,42 Z')
      solid(c, s, '#f2c25a', [52, 42, 20, 24], { width: 1.5 })
      line(c, svg('M57.5,54 L61,58 L67,49.5'), 2.2, '#2e5b45')
    }),
  )
  const powder = blob([[38, 93], [48, 84], [60, 76], [68, 73], [78, 78], [90, 88], [97, 93], [68, 96]])
  solid(c, powder, '#f3d640', [38, 73, 60, 22], {
    width: 2.3,
    detail: () => {
      const r = random(4)
      for (let i = 0; i < 90; i++) fill(c, oval(40 + r() * 56, 74 + r() * 22, 0.5 + r() * 0.8), r() < 0.55 ? '#fff3a0' : '#c9a21f')
    },
  })
  for (const [x, y] of [[33, 94], [98, 85], [41, 82], [88, 80]]) fill(c, oval(x, y, 1), '#d8b52a')
  // Ложка
  at(c, 74, 78, -0.62, () => {
    tube(c, poly([[8, 0], [27, 0]], false), 3.6, '#e9eef0', 2.2)
    solid(c, oval(0, 0, 11, 7), '#dfe7ea', [-11, -7, 22, 14], { width: 2.1 })
    solid(c, blob([[-8.5, 0.5], [-5, -5.5], [1, -8], [6.5, -4], [8.5, 0.5], [0, 4.5]]), '#f8e05a', [-9, -8, 18, 13], { width: 1.2 })
  })
}

/** Корисні хижаки: банка з жуками-криптолемусами й пакетик із хижими кліщами */
function predators(c: Ctx) {
  const jar = svg('M18,24 H68 C76,30 78,36 78,44 V84 Q78,93 69,93 H17 Q8,93 8,84 V44 C8,36 10,30 18,24 Z')
  fill(c, jar, '#e2f1ec')
  inside(c, jar, () => {
    // Тирса на дні
    const r = random(6)
    fill(c, box(0, 74, 90, 24), '#c99a5e')
    for (let i = 0; i < 80; i++) line(c, svg(`M${8 + r() * 70},${73 + r() * 20} l${(r() - 0.5) * 8},${(r() - 0.5) * 5}`), 1.5, r() < 0.5 ? '#eccb92' : '#a5713f')
    fill(c, box(0, 20, 90, 80), across(c, 8, 78, 'rgba(60,100,90,.2)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,0)', 'rgba(50,80,80,.26)'))
    ladybird(c, 62, 43, 0.8, 0.62)
    ladybird(c, 24, 78, -0.9, 0.66)
  })
  line(c, jar, 2.5, '#3f5c58')
  gloss(c, 13, 40, 3.6, 26, 0.9)
  // Кришка із сіточкою для повітря
  turned(c, box(13, 11, 60, 14, 4), '#4f8a5f', [13, 11, 60, 14], { width: 2.4 })
  fill(c, oval(43, 11, 27, 6), '#e9e0c8')
  inside(c, oval(43, 11, 27, 6), () => {
    for (let x = 10; x < 80; x += 3) line(c, poly([[x, 4], [x + 5, 18]], false), 0.8, 'rgba(90,80,70,.6)')
    for (let y = 5; y < 18; y += 2.2) line(c, poly([[14, y], [72, y]], false), 0.7, 'rgba(90,80,70,.5)')
  })
  line(c, oval(43, 11, 27, 6), 2.2, inkOf('#4f8a5f'))
  ladybird(c, 41, 59, 0.35, 1.06)
  // Пакетик на гачку
  tube(c, svg('M80,44 V36 C80,28 90,28 89,36'), 2, '#8fa39a', 1.8)
  at(c, 80, 43, 0.08, () => {
    solid(c, box(-14, 0, 29, 40, 2.5), '#fff6e0', [-14, 0, 29, 40], {
      width: 2.3,
      detail: () => {
        fill(c, box(-14, 0, 29, 7), '#e0703a')
        fill(c, oval(0.5, 35, 1.8), '#4d3a2c')
      },
    })
    at(c, 0.5, 20, 0, () => sign(c, 'mite', '#d9562f'), 1.25)
  })
}

/** Змити водою: душ над розеткою, попелиця летить геть */
function rinse(c: Ctx) {
  succulent(c, 56, 72, 33, '#86bd8c', { flat: 0.66 })
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const [x0, y0] = [26 + t * 24, 39 - t * 17]
    const p = svg(`M${x0},${y0} Q${x0 + 10 + t * 8},${y0 + 14} ${x0 + 12 + t * 17},${y0 + 34 + (i % 2) * 5}`)
    line(c, p, 3.2, '#3f8fb3')
    line(c, p, 1.7, '#c9eef8')
  }
  // Бризки від листя
  for (const [x, y, w, h] of [[40, 73, 8, 3], [56, 70, 9, 3.4], [68, 60, 7, 2.6]]) {
    fill(c, oval(x, y, w, h), 'rgba(214,243,250,.8)')
    line(c, oval(x, y, w, h), 1, '#4f9dbd')
  }
  for (const [x, y, s] of [[27, 62, 3], [21, 73, 3.6], [80, 46, 3], [88, 54, 3.4], [47, 60, 2.4], [74, 51, 2.2], [33, 93, 2.6]]) drop(c, x, y, s, '#8fd3e8', 1.1)
  aphid(c, 89, 73, 1.9, 0.42)
  aphid(c, 15, 88, -2.2, 0.42)
  aphid(c, 76, 93, 2.6, 0.36)
  // Лійка душу
  tube(c, svg('M2,2 Q14,6 26,18'), 9, '#c3d0d0', 2.6)
  at(c, 33, 25, 0.95 - Math.PI / 2, () => {
    solid(c, svg('M-7,-12 H7 L20,2 Q0,9 -20,2 Z'), '#e0703a', [-20, -12, 40, 18], { width: 2.4, depth: 0.5 })
    solid(c, oval(0, 3, 20, 5), '#dfe9ea', [-20, -2, 40, 10], { width: 2.2 })
    for (const x of [-14, -8, -2, 4, 10, 15]) fill(c, oval(x, 3 + (x % 4 ? 1 : -1), 1.2, 0.8), '#42595e')
    gloss(c, -10, -8, 3, 8, 0.5)
  })
}

/** Зняти вручну: пінцет тримає червеця над листком */
function pickOff(c: Ctx) {
  succulent(c, 54, 80, 37, '#86bd8c', { flat: 0.48 })
  for (const [x, y, s] of [[44, 78, 3.2], [50, 80, 2.6], [47, 75, 2.4]]) {
    fill(c, oval(x, y, s), '#fffdf8')
    line(c, oval(x, y, s), 1.1, '#77707a')
  }
  // Пінцет: дві пружні дужки сходяться біля тільця
  at(c, 94, 8, 2.4, () => {
    const arm = (s: number, col: string) => {
      const p = svg(`M-4,0 L2,${s * 5} C20,${s * 13} 42,${s * 17} 58,${s * 12.5} L72,${s * 8.4} L72.6,${s * 6.4} L58,${s * 8.6} C40,${s * 10.5} 20,${s * 6} 5,0 Z`)
      solid(c, p, col, [-4, -16, 78, 32], { width: 2.3, depth: 0.5 })
      for (let i = 0; i < 4; i++) line(c, poly([[34 + i * 3.6, s * 10.6], [34 + i * 3.6, s * 14]], false), 1.3, '#62767a')
      line(c, svg(`M8,${s * 4.6} C22,${s * 10.4} 34,${s * 12.4} 31,${s * 12.2}`), 1.2, 'rgba(255,255,255,.75)')
    }
    arm(1, '#8ea5a9')
    mealybug(c, 76, 0, Math.PI / 2, 0.86)
    arm(-1, '#b9cbcd')
    solid(c, oval(0, 0, 5.4, 5), '#8fa39a', [-5, -5, 11, 10], { width: 2.1 })
  })
  for (const d of ['M14,42 Q17,36 22,33', 'M8,60 Q7,53 9,48']) line(c, svg(d), 2, 'rgba(59,42,36,.5)')
}

export const CURE_ITEMS = { systemic, acaricide, bti, slugBait, fungicide, predators, rinse, pickOff } satisfies Partial<Record<SupplyId | 'rinse' | 'pickOff', (c: Ctx) => void>>
