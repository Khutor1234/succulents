/** Подвір'я: бібліотека зовні, дошка оголошень і прикраси, які купує гравець (арка, ставок, гойдалка). */
import type { SceneLook } from './scene'
import type { Ctx, P2 } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, inside, line, oval, poly, random, shade, solid, tint } from './ink'
import { TAU, at, decorPlant, dots, floorShadow, foliage, inkFor, label, lantern, leaf, panel, rosette, slab, snowCap, wood } from './props'
import { flower } from './greenhouseBack'
import { glassPane } from './yardHouses'

const STONE = '#e6d6b8'
const ROOF = '#4f7a6a'

/** Кам'яна кладка великими блоками */
function ashlar(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = random(seed)
  fill(c, box(x, y, w, h), shade(STONE, 0.18))
  for (let j = 0; j * 20 < h; j++) for (let i = -1; i * 46 < w; i++) {
    const bx = x + i * 46 + (j % 2) * 23
    const by = y + j * 20
    const col = r() < 0.5 ? tint(STONE, r() * 0.3) : shade(STONE, r() * 0.12)
    fill(c, box(bx + 1, by + 1, 44, 18, 2), down(c, by, by + 20, tint(col, 0.1), col))
  }
}
/** Високе вікно з аркою й книжками на полицях усередині; низ ліворуч у (x, y) */
function archWindow(c: Ctx, x: number, y: number, w: number, h: number, night: boolean, seed: number) {
  const p = new Path2D()
  p.moveTo(x, y)
  p.lineTo(x, y - h + w / 2)
  p.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, TAU)
  p.lineTo(x + w, y)
  p.closePath()
  fill(c, box(x - 8, y - h - 6, w + 16, h + 14, [w / 2 + 8, w / 2 + 8, 2, 2]), shade(STONE, 0.2))
  glassPane(c, p, y - h, y, night, () => {
    const r = random(seed)
    for (let s = 0; s < 3; s++) {
      const sy = y - 8 - s * 28
      fill(c, box(x, sy, w, 3), '#6a4630')
      for (let bx = x + 3; bx < x + w - 4; bx += 5 + r() * 3) fill(c, box(bx, sy - 14 - r() * 6, 4, 20, 1), ['#c9775a', '#4f7a6a', '#d9b25c', '#5b6f8f'][Math.floor(r() * 4)])
    }
    fill(c, poly([[x + w * 0.3, y - h], [x + w * 0.5, y - h], [x + w * 0.1, y], [x - w * 0.1, y]]), 'rgba(255,255,255,.3)')
  })
  line(c, p, 5.4, inkFor('#3f5a52'))
  line(c, p, 3, '#f4ecd8')
  line(c, poly([[x + w / 2, y - h], [x + w / 2, y]], false), 2.4, '#f4ecd8')
  line(c, poly([[x, y - h + w / 2], [x + w, y - h + w / 2]], false), 2.4, '#f4ecd8')
  slab(c, x - 8, y - 2, w + 16, 8, tint(STONE, 0.2), { r: 2, width: 1.8 })
  // Замковий камінь
  solid(c, poly([[x + w / 2 - 7, y - h - 8], [x + w / 2 + 7, y - h - 8], [x + w / 2 + 5, y - h + 6], [x + w / 2 - 5, y - h + 6]]), tint(STONE, 0.25), [x + w / 2 - 7, y - h - 8, 14, 14], { width: 1.6 })
}

/** Бібліотека: низ ліворуч у (0, 0), 370 завширшки, двері посередині на x = 185 */
export function libraryFacade(c: Ctx, o: SceneLook) {
  const { night, season } = o
  const snow = season === 'winter'
  const [w, eave, ridge] = [370, -230, -330]
  floorShadow(c, 0, 0, w + 4, 40, 0.42)
  // Стіна
  const wall = box(0, eave, w, -eave)
  inside(c, wall, () => {
    ashlar(c, 0, eave, w, -eave, 3)
    fill(c, box(0, eave, w, 40), down(c, eave, eave + 40, 'rgba(60,40,40,.4)', 'rgba(60,40,40,0)'))
  })
  line(c, wall, 2.6, inkFor(STONE))
  for (const x of [0, w - 18]) slab(c, x, eave, 18, -eave, tint(STONE, 0.15), { r: 1, width: 2, depth: 0.4 })
  slab(c, -6, -26, w + 12, 26, shade(STONE, 0.22), { r: 2, width: 2 })
  for (const x of [38, 276]) archWindow(c, x, -66, 56, 128, night, x)
  // Дах і віконце-годинник
  const roof = poly([[-24, eave + 6], [30, ridge], [w - 30, ridge], [w + 24, eave + 6]])
  inside(c, roof, () => {
    fill(c, box(-24, ridge, w + 48, eave - ridge + 6), ROOF)
    for (let j = 0; j * 13 < eave - ridge + 8; j++) for (let i = -1; i * 18 < w + 48; i++) {
      const [tx, ty] = [-24 + i * 18 + (j % 2) * 9, ridge + j * 13]
      const t = box(tx, ty, 17, 16, [0, 0, 8, 8])
      fill(c, t, down(c, ty, ty + 16, shade(ROOF, 0.25), tint(ROOF, 0.1)))
      line(c, t, 1, alpha(shade(ROOF, 0.8), 0.6))
    }
  })
  line(c, roof, 3, inkFor(ROOF))
  slab(c, 24, ridge - 7, w - 48, 10, shade(ROOF, 0.2), { r: 4 })
  slab(c, -30, eave, w + 60, 12, '#f4ecd8', { r: 3, width: 2.2 })
  for (let i = 0; i < 19; i++) solid(c, box(-24 + i * 21, eave + 12, 10, 7, [0, 0, 3, 3]), '#f4ecd8', [-24 + i * 21, eave + 12, 10, 7], { width: 1.2 })
  const [cx, cy] = [w / 2, ridge + 12]
  solid(c, poly([[cx - 44, eave + 4], [cx - 44, cy - 6], [cx, cy - 52], [cx + 44, cy - 6], [cx + 44, eave + 4]]), tint(STONE, 0.1), [cx - 44, cy - 52, 88, eave - cy + 56], { width: 2.4 })
  solid(c, poly([[cx - 54, cy - 2], [cx, cy - 62], [cx + 54, cy - 2], [cx + 46, cy + 4], [cx, cy - 46], [cx - 46, cy + 4]]), shade(ROOF, 0.1), [cx - 54, cy - 62, 108, 66], { width: 2 })
  solid(c, oval(cx, cy + 6, 22), '#fbf4e2', [cx - 22, cy - 16, 44, 44], { width: 2.4 })
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fill(c, oval(cx + Math.cos(a) * 17, cy + 6 + Math.sin(a) * 17, i % 3 ? 1 : 1.8), INK) }
  line(c, poly([[cx, cy + 6], [cx + 8, cy - 2]], false), 2.4, INK)
  line(c, poly([[cx, cy + 6], [cx, cy - 9]], false), 1.8, INK)
  if (snow) { snowCap(c, 20, ridge - 4, w - 40, 18, 3); snowCap(c, cx - 50, cy - 60, 100, 14, 6); for (const x of [-26, 120, 250]) snowCap(c, x, eave - 2, 130, 12, x) }
  // Портик: колони, фронтон із написом, двері
  const [dl, dr] = [cx - 62, cx + 62]
  slab(c, dl - 20, -150, dr - dl + 40, 16, '#f4ecd8', { r: 2, width: 2.2 })
  solid(c, poly([[dl - 24, -150], [cx, -196], [dr + 24, -150]]), '#f4ecd8', [dl - 24, -196, dr - dl + 48, 46], { width: 2.4 })
  for (const x of [dl - 8, dr - 6]) {
    slab(c, x - 2, -136, 16, 122, '#f6efdd', { r: 1, width: 2, depth: 0.42, detail: () => { for (const k of [3, 7, 11]) fill(c, box(x - 2 + k, -136, 1.4, 122), 'rgba(120,100,80,.22)') } })
    slab(c, x - 5, -140, 22, 7, tint(STONE, 0.2), { r: 2, width: 1.6 })
  }
  slab(c, dl + 18, -136, dr - dl - 36, 136, '#5a3a2a', { r: [40, 40, 0, 0], width: 2.4 })
  for (const d of [0, 1]) {
    const x = dl + 22 + d * ((dr - dl - 44) / 2)
    const dw = (dr - dl - 44) / 2
    slab(c, x, -128, dw, 128, '#3f6f5f', { r: d ? [0, 34, 0, 0] : [34, 0, 0, 0], width: 1.8, detail: () => { panel(c, x + 6, -70, dw - 12, 26, '#3f6f5f'); panel(c, x + 6, -38, dw - 12, 30, '#3f6f5f') } })
    fill(c, oval(d ? x + 6 : x + dw - 6, -64, 3), '#e3bd62')
  }
  const fan = new Path2D()
  fan.ellipse(cx, -98, 32, 26, 0, Math.PI, TAU)
  fill(c, fan, night ? '#ffe39a' : '#cfe7e2')
  line(c, fan, 2.2, '#f4ecd8')
  label(c, 'Бібліотека', cx, -163, 15, '#4f3a2a', { max: 96 })
  slab(c, dl - 30, -10, dr - dl + 60, 10, '#d9cdb6', { r: 2, width: 1.8 })
  slab(c, dl - 20, -4, dr - dl + 40, 8, '#cfc1a8', { r: 2, width: 1.6 })
  // Вазони обабіч і плющ
  for (const x of [dl - 34, dr + 34]) {
    castShadow(c, x + 3, -2, 20, 6, 0.4)
    decorPlant(c, x, 0, 0.8, 'rosette', { pot: '#e9dcc3', style: 'rim', seed: Math.round(x) })
  }
  if (!snow) foliage(c, Array.from({ length: 9 }, (_, i) => ({ x: 8 + Math.sin(i * 1.3) * 6, y: -20 - i * 22, r: 13 - i * 0.5 })), season === 'autumn' ? '#c98a3e' : '#5f9150', 7, { dab: 3.4, width: 1.6 })
  lantern(c, dr + 10, -150, 0.78, night)
}

// ---------- Дошка оголошень ----------

/** Дерев'яна дошка під дашком з приколотими папірцями; низ по центру в (0, 0) */
export function noticeBoard(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 6, -2, 56, 12, 0.42)
  for (const x of [-44, 36]) wood(c, x, -116, 9, 116, { color: '#8a5a38', vertical: true, seed: x + 9 })
  wood(c, -48, -108, 96, 70, { color: '#b9824e', size: 14, r: 2 })
  fill(c, box(-42, -102, 84, 58, 2), '#c99b6a')
  dots(c, 50, 3, [-42, -102, 84, 58], ['rgba(110,70,40,.25)'], [0.8, 1.6], 1)
  const notes: [number, number, number, string][] = [[-30, -96, -0.08, '#fff8e6'], [-4, -98, 0.06, '#f6dfa4'], [20, -94, -0.04, '#cfe3d8'], [-24, -70, 0.07, '#f3c9b4'], [8, -68, -0.05, '#fff8e6']]
  notes.forEach(([x, y, rot, col], i) => at(c, x, y, () => {
    slab(c, -9, 0, 20, 22, col, { r: 1, width: 1.1, depth: 0.08 })
    for (let k = 0; k < 3; k++) line(c, poly([[-6, 7 + k * 4], [8, 7 + k * 4]], false), 0.8, alpha(INK, 0.35))
    if (i === 1) rosette(c, 1, 9, 5, '#8fb597', { rings: 2, flat: 0.9, width: 0.4 })
    fill(c, oval(1, 1, 2), ['#d9483c', '#3f7a5c', '#e0a94b'][i % 3])
  }, 1, rot))
  solid(c, poly([[-58, -108], [0, -134], [58, -108], [52, -102], [0, -124], [-52, -102]]), '#7a4a32', [-58, -134, 116, 32], { width: 2 })
  if (season === 'winter') snowCap(c, -56, -116, 112, 12, 5)
  else leaf(c, 30, -40, 14, 7, 0.6, '#7fae5c')
}

// ---------- Прикраси подвір'я ----------

/** Арка з трояндами над доріжкою: низ по центру в (0, 0) */
export function roseArch(c: Ctx, season: SceneLook['season']) {
  const [a, b, top] = [-56, 56, -176]
  for (const x of [a, b]) castShadow(c, x + 4, -1, 14, 5, 0.4)
  const curve = (d: number) => {
    const p = new Path2D()
    p.moveTo(a + d, 0)
    p.lineTo(a + d, top + 50)
    p.bezierCurveTo(a + d, top + d * 0.8, b - d, top + d * 0.8, b - d, top + 50)
    p.lineTo(b - d, 0)
    return p
  }
  for (const d of [0, 10]) { line(c, curve(d), 6.4, INK); line(c, curve(d), 3.8, '#f4ecd8') }
  for (let y = -16; y > top + 50; y -= 20) for (const x of [a, b - 10]) line(c, poly([[x, y], [x + 10, y - 10]], false), 2, '#f4ecd8')
  const r = random(4)
  const bloom = season === 'winter' ? ['#d9483c'] : season === 'autumn' ? ['#e08a35', '#c2502f'] : ['#f3a7b4', '#fbd6da', '#e8738c']
  for (let i = 0; i < 230; i++) {
    const k = i / 229
    const t = Math.abs(k - 0.5) * 2
    const side = k < 0.5 ? a + 5 : b - 5
    const u = (k - 0.2) / 0.6
    const [x, y]: P2 = t > 0.6 ? [side, top + 50 + (-6 - top - 50) * ((t - 0.6) / 0.4)] : [a + 5 + (b - a - 10) * Math.min(1, Math.max(0, u)), top + 50 - 150 * Math.min(1, Math.max(0, u)) * (1 - Math.min(1, Math.max(0, u))) * 0.36]
    const col = season === 'winter' ? '#6d8f82' : season === 'autumn' && r() < 0.4 ? '#c98a3e' : r() < 0.5 ? '#4f8a4c' : '#8fbd68'
    leaf(c, x + (r() - 0.5) * 16, y + (r() - 0.5) * 14, 11 + r() * 5, 7, r() * TAU, col, { width: 0.8 })
    if (i % (season === 'winter' ? 14 : 4) === 3) flower(c, x + (r() - 0.5) * 10, y + (r() - 0.5) * 10, 6.4, bloom[i % bloom.length])
  }
  if (season === 'winter') at(c, 0, top + 14, () => snowCap(c, -52, 4, 104, 12, 2))
}

/** Ставок із лататтям, очеретом і камінням: центр у (0, 0) */
export function pond(c: Ctx, season: SceneLook['season']) {
  const [rx, ry] = [118, 44]
  const r = random(7)
  const shape = blob(Array.from({ length: 12 }, (_, i): P2 => { const a = (i / 12) * TAU; const k = 0.9 + r() * 0.16; return [Math.cos(a) * rx * k, Math.sin(a) * ry * k] }))
  castShadow(c, 4, 4, rx + 20, ry + 14, 0.25)
  fill(c, shape, season === 'winter' ? down(c, -ry, ry, '#bcd6ea', '#93b9d8') : down(c, -ry, ry, '#3f7f94', '#7cc0cc'))
  inside(c, shape, () => {
    fill(c, oval(-20, -ry * 0.9, rx, ry * 0.5), 'rgba(30,50,40,.28)')
    if (season === 'winter') { for (let i = 0; i < 6; i++) line(c, poly([[-80 + i * 30, -10], [-60 + i * 30, 6]], false), 1.2, 'rgba(255,255,255,.8)'); return }
    for (const [x, y, q] of [[-40, 6, 36], [30, -6, 26], [60, 16, 18]]) line(c, oval(x, y, q, q * 0.22), 1.2, 'rgba(255,255,255,.55)')
  })
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const [x, y] = [Math.cos(a) * rx * 1.02, Math.sin(a) * ry * 1.06]
    solid(c, oval(x, y - 2, 12 + r() * 5, 7 + r() * 2), r() < 0.5 ? '#cbbfab' : '#bfb3a2', [x - 16, y - 10, 32, 18], { width: 1.3 })
    if (season === 'winter') fill(c, oval(x - 2, y - 6, 9, 3), '#fafcfe')
  }
  if (season === 'winter') return
  for (const [x, y, s] of [[-50, -4, 1], [20, 10, 0.8], [56, -12, 0.7]] as const) at(c, x, y, () => {
    fill(c, blob([[-14, 0], [-10, -6], [6, -7], [14, -2], [10, 5], [-6, 6]]), '#5f9a58')
    line(c, poly([[0, 0], [12, -3]], false), 1.4, '#3f7046')
    if (s > 0.9) flower(c, 2, -6, 6.6, '#f7c3cf')
  }, s)
  for (let i = 0; i < 8; i++) {
    const x = rx * 0.7 + i * 5
    line(c, blob([[x, -ry * 0.3], [x + 2, -ry * 0.3 - 30], [x + (i % 2 ? 6 : -2), -ry * 0.3 - 54 - i * 3]], false), 2, season === 'autumn' ? '#b5964f' : '#6f9a58')
    if (i % 3 === 0) fill(c, oval(x + (i % 2 ? 6 : -2), -ry * 0.3 - 60 - i * 3, 3, 9), '#7a5236')
  }
}

/** Каркас гойдалки буквою А: низ по центру в (0, 0), балка на висоті 176 */
export function swingFrame(c: Ctx, season: SceneLook['season']) {
  castShadow(c, 4, -2, 62, 12, 0.36)
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const p = poly([[s * 40, -176], [s * (46 + k * 6) + k * 4, 0]], false)
    line(c, p, 8, INK)
    line(c, p, 5.4, k < 0 ? '#a87348' : '#b9824e')
  }
  wood(c, -60, -184, 120, 12, { color: '#8a5a38', r: 4 })
  if (season === 'winter') snowCap(c, -60, -188, 120, 8, 4)
  else for (let i = 0; i < 7; i++) leaf(c, -48 + Math.sin(i) * 3, -170 + i * 20, 10, 6, i % 2 ? 0.6 : 2.5, season === 'autumn' ? '#c98a3e' : '#5f9150', { width: 0.8 })
}
/** Сидіння гойдалки на мотузках довжиною len від балки (0, 0) */
export function swing(c: Ctx, len: number, sway: number) {
  c.rotate(sway)
  for (const s of [-1, 1]) line(c, poly([[s * 26, 0], [s * 24, len]], false), 2, '#7a5a3a')
  slab(c, -32, len - 2, 64, 9, '#c98a4a', { r: 3, width: 2 })
  slab(c, -18, len - 10, 36, 9, '#e3c38a', { r: 4, width: 1.4 })
  flower(c, -24, 30, 4.6, '#f3a7b4')
  flower(c, 25, 52, 4, '#fff1c4')
}
