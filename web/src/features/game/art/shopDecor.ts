/** Крамниця: світло з вікна, блиск підлоги й дрібні «історії» — сушені трави, плед, клубок, мисочка кота, посилки, листівки */
import { alpha, across, blob, box, castShadow, down, fill, glow, inside, line, oval, poly, random, solid, tint } from './ink'
import type { Ctx } from './ink'
import { TAU, at, crate, decorPlant, dots, inkFor, leaf, slab, still } from './props'
import type { Prop, SceneLook } from './scene'

/** Натертий паркет: м'які віддзеркалення меблів, тіні листя з вікна, потемніле дерево по кутках */
export function floorShine(c: Ctx, o: SceneLook, w: number, wall: number, h: number) {
  const r = random(37)
  for (let i = 0; i < 46; i++) {
    const [x, y, q] = [r() * w, wall + 30 + r() * (h - wall - 60), 40 + r() * 90]
    fill(c, oval(x, y, q, 3 + r() * 4), `rgba(255,246,214,${0.07 + r() * 0.07})`)
  }
  // Відбиток прилавка, полиць і шафи
  for (const [x, y, q, col] of [[385, 374, 284, '#7a4426'], [702, 252, 166, '#2f6a78'], [26, 348, 238, '#8a5a33'], [712, 514, 266, '#8a6a4a']] as const) fill(c, box(x + 6, y, q - 12, 34), down(c, y, y + 34, alpha(col, 0.2), alpha(col, 0)))
  if (!o.night) {
    // Гілочка за вікном кидає тінь на світлу пляму
    inside(c, poly([[176, 386], [362, 386], [434, 500], [248, 500]]), () => {
      for (let k = 0; k < 3; k++) at(c, 214 + k * 64, 400 + k * 22, () => {
        line(c, blob([[0, 0], [34, 14], [74, 20]], false), 2.4, 'rgba(100,64,60,.16)')
        for (let i = 0; i < 7; i++) fill(c, oval(8 + i * 10, 4 + i * 2.4 + (i % 2 ? 8 : -8), 9, 4, i % 2 ? 0.8 : -0.5), 'rgba(100,64,60,.14)')
      })
    })
    fill(c, oval(300, 446, 190), glow(c, 300, 446, 190, 'rgba(255,240,190,.28)', 'rgba(255,240,190,0)'))
  }
  for (const [x, y] of [[0, h], [w, h], [0, wall], [w, wall]]) fill(c, oval(x, y, 240), glow(c, x, y, 240, 'rgba(70,36,46,.26)', 'rgba(70,36,46,0)'))
}

/** Пучок сушених трав на балці: мотузка від (x, y) */
function herbs(c: Ctx, x: number, y: number, s: number, kind: number) {
  const [stem, bloom] = [['#8d9a62', '#a98bc4'], ['#a39a5c', '#e0b45c'], ['#7f955f', '#d98a8a']][kind]
  at(c, x, y, () => {
    line(c, poly([[0, -2], [0, 9]], false), 1.6, '#8a6a4a')
    const r = random(kind + 4)
    for (let i = 0; i < 13; i++) {
      const t = (i - 6) * 1.8
      const len = 25 + r() * 9
      line(c, blob([[t * 0.25, 6], [t * 0.4, 14], [t * 1.3, 8 + len]], false), 1.3, stem)
      for (let k = 0; k < 4; k++) fill(c, oval(t * (1.3 - k * 0.12), 8 + len - k * 3.6, 2.7, 2.2), k % 2 ? bloom : tint(bloom, 0.3))
    }
    slab(c, -4, 9, 8, 5, '#d9614a', { r: 2, width: 1.2 })
  }, s)
}
export function ceilingHerbs(c: Ctx) {
  for (const [x, s, k] of [[500, 0.86, 0], [527, 1, 1], [554, 0.84, 2], [254, 0.8, 1], [680, 0.9, 0]] as const) herbs(c, x, 13, s, k)
}

/** Плетений плед, перекинутий через бильце крісла; крісло стоїть у (x, base) */
function blanket(c: Ctx, x: number, base: number) {
  const p = blob([[x + 33, base - 58], [x + 46, base - 62], [x + 59, base - 57], [x + 60, base - 36], [x + 58, base - 20], [x + 35, base - 21], [x + 34, base - 40]])
  solid(c, p, '#f1e2c0', [x + 33, base - 62, 27, 42], { width: 1.9, detail: () => {
    for (const [k, col] of [[-54, '#6f9d86'], [-44, '#d9775a'], [-34, '#6f9d86']] as const) fill(c, box(x + 30, base + k, 34, 4), col)
    for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) line(c, poly([[x + 33 + i * 5, base - 60 + j * 5], [x + 35.5 + i * 5, base - 57.5 + j * 5], [x + 38 + i * 5, base - 60 + j * 5]], false), 0.8, 'rgba(120,80,60,.35)')
  } })
  for (let i = 0; i < 6; i++) line(c, poly([[x + 37 + i * 4, base - 20], [x + 36.5 + i * 4, base - 14]], false), 1.5, '#e3cfa2')
}
function catBowl(c: Ctx, x: number, y: number) {
  castShadow(c, x + 2, y, 17, 5, 0.36)
  solid(c, poly([[x - 11, y - 9], [x + 11, y - 9], [x + 14, y], [x - 14, y]]), '#6d9aa5', [x - 14, y - 9, 28, 9], { width: 1.6 })
  fill(c, oval(x, y - 9, 10.5, 3), '#8d5a3a')
  dots(c, 12, 5, [x - 7, y - 11, 14, 3], ['#c98f5a', '#a8693c'], [1, 1.7])
  line(c, oval(x, y - 9, 11, 3.2), 1.5, inkFor('#6d9aa5'))
  // Клубок, що відкотився
  line(c, blob([[x - 22, y - 2], [x - 34, y + 1], [x - 42, y - 4], [x - 54, y]], false), 1.5, '#d9775a')
  solid(c, oval(x - 24, y - 7, 8), '#d9775a', [x - 32, y - 15, 16, 16], { width: 1.6, detail: () => { for (const k of [-4, 0, 4]) line(c, blob([[x - 34, y - 9 + k], [x - 24, y - 12 + k], [x - 14, y - 6 + k]], false), 1, 'rgba(255,235,210,.6)') } })
}
/** Посилки, готові до відправлення */
function parcels(c: Ctx, x: number, y: number) {
  castShadow(c, x + 3, y - 2, 34, 10, 0.4)
  const pack = (px: number, py: number, w: number, h: number, col: string) => {
    slab(c, px, py - h, w, h, col, { r: 2, width: 2, depth: 0.4 })
    fill(c, box(px + w * 0.44, py - h, w * 0.14, h), alpha('#f3e2b8', 0.75))
    slab(c, px + 4, py - h + 5, w * 0.34, h * 0.36, '#fff8e6', { r: 1, width: 1, depth: 0.1 })
  }
  pack(x - 25, y, 50, 28, '#c99a66')
  pack(x - 19, y - 28, 38, 21, '#d6ac7a')
  line(c, poly([[x - 19, y - 40], [x + 19, y - 40]], false), 1.4, '#a05a44')
  leaf(c, x + 3, y - 48, 13, 7, -0.7, '#8db597', { width: 1 })
  leaf(c, x + 3, y - 48, 12, 7, -2.3, '#a7c9a0', { width: 1 })
}
/** Листівки на мотузці під дошкою замовлень */
function postcards(c: Ctx) {
  line(c, blob([[272, 163], [322, 171], [370, 163]], false), 1.4, '#7a5a42')
  const cards = [['#f3c9b4', '#c98297'], ['#cfe3d8', '#6f9f88'], ['#f6dfa4', '#c9775a'], ['#cfdcec', '#7a8fb5']] as const
  cards.forEach(([bg, col], i) => at(c, 284 + i * 25, 166 + (i % 3 ? 3 : 1), () => {
    slab(c, -9, 0, 18, 24, '#fffaf0', { r: 1, width: 1.3, depth: 0.1 })
    fill(c, box(-7, 2, 14, 14), bg)
    for (let k = 0; k < 7; k++) leaf(c, 0, 10, 6, 3.6, (k / 7) * TAU, col, { width: 0.5 })
    slab(c, -1.5, -3, 3, 7, '#d9b27a', { r: 1, width: 0.9 })
  }, 1, (i % 2 ? 1 : -1) * 0.06))
}

export function shopStories(o: SceneLook): Prop[] {
  const cols = { spring: ['#f6c3cf', '#fff1f2'], summer: ['#8fbd75', '#fff1ea'], autumn: ['#d9752f', '#f0b548'], winter: ['#ffffff', '#e9f1f7'] }[o.season]
  const list: Prop[] = [
    still(212, [264, 154, 114, 50], postcards),
    still(720.5, [130, 640, 50, 70], (c) => blanket(c, 106, 716)),
    still(728, [192, 700, 90, 34], (c) => catBowl(c, 262, 728)),
    still(590, [920, 530, 72, 70], (c) => parcels(c, 954, 588)),
    still(746, [420, 680, 170, 66], (c) => {
      // Занесло з двору: пелюстки, листя чи сніг
      const r = random(8)
      for (let i = 0; i < 7; i++) at(c, 436 + r() * 130, 686 + r() * 50, () => (o.season === 'winter' ? fill(c, oval(0, 0, 3 + r() * 5, 1.6 + r() * 1.6), alpha(cols[i % 2], 0.85)) : leaf(c, 0, 0, o.season === 'autumn' ? 9 : 5.5, 4.6, 0, cols[i % 2], { width: 0.7 })), 1, r() * TAU)
    }),
    still(512.5, [676, 452, 50, 66], (c) => {
      castShadow(c, 694, 510, 20, 6, 0.36)
      crate(c, 678, 512, 34, 20, { color: '#c9955e', slats: 2 })
      decorPlant(c, 695, 496, 0.5, 'rosette', { pot: '#e9dcc3', seed: 6 })
    }),
  ]
  if (!o.night) list.push(still(240, [20, 30, 440, 480], (c) => {
    // Прозорий сніп світла від вікна до підлоги
    for (let i = 0; i < 3; i++) {
      const [x0, x1] = [40 + i * 70, 176 + i * 62]
      fill(c, poly([[x0, 40], [x0 + 62, 40], [x1 + 124, 500], [x1 + 70, 500], [x1, 386]]), across(c, x0, x1 + 100, 'rgba(255,246,206,.13)', 'rgba(255,246,206,.1)', 'rgba(255,246,206,.02)'))
    }
  }))
  return list
}
