/** Теплиця: прикраси, що з'являються з розміром, — арки з трояндами, пальми, фонтан, ліхтарі; табличка «Розширити» й дрібні «історії» */
import { flower, ivy, type Size, W } from './greenhouseBack'
import { alpha, blob, box, castShadow, type Ctx, down, fill, glow, INK, lerp, line, mix, oval, type P2, poly, random, shade, solid, tint } from './ink'
import { at, basket, decorPlant, dots, foliage, inkFor, leaf, moving, pot, rosette, slab, still, TAU, wateringCan, wood } from './props'
import type { Prop, SceneLook } from './scene'

const IRON = '#4f8272'

// ---------- Росте вздовж стін ----------

/** Пальма в діжці: низ по центру в (0, 0), ≈ 190 заввишки */
function palm(c: Ctx, seed: number) {
  const r = random(seed)
  castShadow(c, 6, -3, 40, 12, 0.42)
  const trunk = blob([[-6, -34], [-5, -70], [0, -112], [7, -112], [5, -70], [8, -34]])
  solid(c, trunk, '#a5774e', [-8, -114, 18, 82], { width: 2, detail: () => { for (let y = -108; y < -34; y += 7) line(c, blob([[-10, y], [1, y + 4], [12, y]], false), 1.8, 'rgba(80,48,34,.5)') } })
  // Віяла листя: від задніх до передніх
  const fronds: P2[] = [[-62, -150], [66, -152], [-34, -186], [38, -188], [2, -196], [-70, -112], [72, -110], [-46, -82], [50, -80]]
  fronds.forEach(([fx, fy], i) => {
    const [x0, y0] = [3, -112]
    const bend: P2 = [lerp(x0, fx, 0.55), Math.min(y0, fy) - 26 + i * 1.5]
    const point = (k: number): P2 => [lerp(lerp(x0, bend[0], k), lerp(bend[0], fx, k), k), lerp(lerp(y0, bend[1], k), lerp(bend[1], fy, k), k)]
    const col = mix('#4f9a62', '#8fc274', (i / 9) * 0.7 + r() * 0.2)
    for (let k = 0.16; k < 1; k += 0.075) {
      const [px, py] = point(k)
      const [qx, qy] = point(k + 0.03)
      const a = Math.atan2(qy - py, qx - px)
      for (const s of [-1, 1]) leaf(c, px, py, 25 * Math.sin(k * 2.3 + 0.45) + 3, 5.4, a + s * (0.85 - k * 0.35), s < 0 ? tint(col, 0.16) : shade(col, 0.08), { width: 0.8 })
    }
    line(c, blob([point(0), point(0.35), point(0.7), point(1)], false), 2, shade(col, 0.4))
  })
  pot(c, 0, 0, 52, 40, '#5f9486', { style: 'zig' })
}
/** Плетена шпалера з трояндою */
function trellis(c: Ctx, seed: number, bloom: string | undefined) {
  castShadow(c, 4, -3, 38, 11, 0.4)
  for (const x of [-22, 0, 22]) wood(c, x - 2.5, -168, 5, 150, { color: '#dcb988', vertical: true, seed: seed + x, width: 1.4 })
  for (let y = -156; y < -30; y += 27) wood(c, -28, y, 56, 4.5, { color: '#dcb988', seed: seed - y, width: 1.4 })
  ivy(c, -30, -172, 1, seed, { strands: 4, long: 150, gap: 13, bloom })
  wood(c, -33, -30, 66, 30, { color: '#b9824e', size: 10, seed })
  foliage(c, [{ x: -18, y: -32, r: 11 }, { x: 2, y: -35, r: 12 }, { x: 20, y: -32, r: 11 }], '#6da35a', seed, { dab: 3, width: 1.2, accents: bloom ? [bloom, '#fff3ee'] : undefined, accentEvery: 4 })
}
/** Висока рослина в кошику й маленькі поруч */
function floorPots(c: Ctx, seed: number) {
  castShadow(c, 4, -3, 40, 11, 0.4)
  const k = seed % 4
  if (k === 0) { decorPlant(c, -6, -4, 1.25, 'snake', { pot: '#e9dcc3', style: 'zig', seed }); decorPlant(c, 20, 2, 0.6, 'rosette', { pot: '#d88e8a', seed }) }
  else if (k === 1) { decorPlant(c, 4, -4, 1.3, 'euphorbia', { pot: '#5f95a8', style: 'stripe', seed }); decorPlant(c, -19, 3, 0.58, 'barrel', { pot: '#c96f45', bloom: '#f2b04a', seed }) }
  else if (k === 2) { basket(c, -2, 0, 42, 28); decorPlant(c, -2, -24, 1.2, 'jade', { bare: true, seed }) }
  else { decorPlant(c, -2, -3, 1.25, 'opuntia', { pot: '#e0a94b', style: 'dots', seed }); decorPlant(c, 22, 3, 0.56, 'aloe', { pot: '#7d9a6c', seed }) }
}
/** Уздовж бічних стін, за крайніми рослинами кожного ряду */
export function sideGreens(o: SceneLook, size: Size, rows: readonly number[], last: number): Prop[] {
  const list: Prop[] = []
  rows.forEach((base, i) => {
    for (const s of [0, 1]) {
      const y = base - 62
      const x = s ? W - 54 : 54
      const seed = i * 5 + s * 3 + 2
      const kind = size === 1 || !i ? 'pots' : size === 4 ? ((i + s) % 2 ? 'trellis' : 'palm') : size === 3 ? ((i + s) % 2 ? 'pots' : 'trellis') : 'pots'
      if (size === 1 && (i + s) % 2) continue
      const bloom = o.season === 'winter' ? undefined : ['#f3a7b4', '#fff1ea', '#f2b84a'][seed % 3]
      list.push(still(y, kind === 'palm' ? [x - 108, y - 232, 216, 246] : [x - 52, y - 196, 104, 210], (c) => at(c, x, y, () => (kind === 'palm' ? palm(c, seed) : kind === 'trellis' ? trellis(c, seed, bloom) : floorPots(c, seed)), kind === 'palm' ? 0.96 : 1)))
    }
  })
  if (size > 1) for (const s of [0, 1]) {
    const x = s ? W - 60 : 60
    list.push(still(last + 108, [x - 52, last - 90, 104, 212], (c) => at(c, x, last + 108, () => floorPots(c, s + size))))
  }
  return list
}

// ---------- Уздовж доріжки ----------

/** Дерев'яний стовпчик із ліхтарем */
function lanternPost(c: Ctx, night: boolean) {
  castShadow(c, 4, -1, 15, 5, 0.4)
  wood(c, -4, -88, 8, 88, { color: '#b27744', vertical: true, seed: 4, width: 1.8 })
  slab(c, -7, -93, 14, 7, '#dcae78', { r: 2, width: 1.6 })
  fill(c, oval(0, -108, 40), glow(c, 0, -108, 40, `rgba(255,220,130,${night ? 0.85 : 0.3})`, 'rgba(255,210,110,0)'))
  slab(c, -8, -118, 16, 24, night ? '#ffe9a4' : '#f6edcf', { r: 3, width: 2 })
  for (const x of [-3, 3]) line(c, poly([[x, -117], [x, -95]], false), 1.2, '#3d4f4b')
  fill(c, oval(0, -103, 2.2, 4), '#ff9a3d')
  solid(c, poly([[-12, -117], [0, -128], [12, -117]]), '#3d4f4b', [-12, -128, 24, 11], { width: 1.6 })
  ivy(c, -9, -90, 1, 5, { strands: 1, long: 62, gap: 5 })
}
/** Кований ліхтар із матовою кулею */
function globePost(c: Ctx, night: boolean) {
  castShadow(c, 4, -1, 16, 5, 0.42)
  solid(c, poly([[-9, 0], [-5, -14], [5, -14], [9, 0]]), IRON, [-9, -14, 18, 14], { width: 1.9 })
  slab(c, -3, -112, 6, 99, IRON, { r: 1, width: 1.8, depth: 0.5 })
  for (const y of [-66, -18]) slab(c, -6, y, 12, 5, '#dcb45c', { r: 2, width: 1.5 })
  for (const s of [-1, 1]) line(c, blob([[0, -92], [s * 9, -98], [s * 8, -108]], false), 2.2, IRON)
  fill(c, oval(0, -126, 46), glow(c, 0, -126, 46, `rgba(255,228,150,${night ? 0.9 : 0.36})`, 'rgba(255,214,120,0)'))
  solid(c, oval(0, -125, 12.5), night ? '#fff2c0' : '#fdf6dd', [-13, -138, 26, 26], { width: 2 })
  fill(c, oval(-4, -130, 3.4, 4.4), 'rgba(255,255,255,.85)')
  slab(c, -7, -115, 14, 5, '#dcb45c', { r: 2, width: 1.5 })
  fill(c, oval(0, -139, 2.6), '#dcb45c')
}
/** Арка над доріжкою: тонке залізо, троянди й ліхтарик; стоїть між краями столів */
function arch(c: Ctx, o: SceneLook, seed: number) {
  const [a, b, top] = [-62, 62, -206]
  for (const x of [a, b]) castShadow(c, x + 4, -1, 14, 5, 0.4)
  const curve = (d: number) => {
    const p = new Path2D()
    p.moveTo(a + d, 0)
    p.lineTo(a + d, top + 56)
    p.bezierCurveTo(a + d, top + d * 0.9, b - d, top + d * 0.9, b - d, top + 56)
    p.lineTo(b - d, 0)
    return p
  }
  for (const d of [0, 11]) { line(c, curve(d), 5, inkFor(IRON)); line(c, curve(d), 2.6, tint(IRON, 0.14)) }
  for (let y = -14; y > top + 60; y -= 24) for (const x of [a, b - 11]) line(c, poly([[x + 1, y], [x + 10, y - 12]], false), 1.8, IRON)
  // Листя вздовж дуги
  const r = random(seed)
  const bloom = o.season === 'winter' ? ['#e9f1f4'] : [['#f3a7b4', '#fbd6da'], ['#fff3ea', '#f9dfc2'], ['#f2b04a', '#f8d493']][seed % 3]
  for (let i = 0; i < 190; i++) {
    const k = i / 189
    const t = Math.abs(k - 0.5) * 2
    // Нижче коліна — лише тонкі стебла, щоб не закривати рослини
    if (t > 0.74 && r() < 0.5) continue
    const side = k < 0.5 ? a + 5 : b - 5
    const u = (k - 0.2) / 0.6
    const [x, y] = t > 0.6
      ? [side, lerp(top + 54, -24, (t - 0.6) / 0.4)]
      : [lerp(lerp(lerp(a + 5, a + 5, u), lerp(a + 5, b - 5, u), u), lerp(lerp(a + 5, b - 5, u), lerp(b - 5, b - 5, u), u), u), top + 56 - 3 * u * (1 - u) * 50]
    const spread = t > 0.6 ? 7 : 11
    const col = o.season === 'autumn' && r() < 0.3 ? '#d99a4c' : mix('#3f7c46', '#a6c76a', r())
    leaf(c, x + (r() - 0.5) * spread, y + (r() - 0.5) * spread, 9 + r() * 4, 6.4, r() * TAU, col, { width: 0.9 })
    if (i % 9 === 4) flower(c, x + (r() - 0.5) * 11, y + (r() - 0.5) * 10, 6.6, bloom[i % bloom.length])
  }
  // Ліхтарик посередині
  line(c, poly([[0, top + 14], [0, top + 26]], false), 1.8, '#5c4a3a')
  fill(c, oval(0, top + 38, 36), glow(c, 0, top + 38, 36, `rgba(255,220,130,${o.night ? 0.85 : 0.35})`, 'rgba(255,210,110,0)'))
  solid(c, oval(0, top + 38, 8.5, 10), o.night ? '#ffeeb0' : '#f8eccb', [-9, top + 28, 18, 20], { width: 1.8 })
  for (const x of [-4, 0, 4]) line(c, oval(0, top + 38, Math.abs(x) + 0.4, 10), 0.9, alpha(INK, 0.4))
  slab(c, -5, top + 26, 10, 4, '#a88440', { r: 1.5, width: 1.3 })
}
/** Фонтан із двох чаш; низ по центру в (0, 0) */
const STONE = '#d9cdb6'
function fountain(c: Ctx) {
  castShadow(c, 8, -4, 78, 20, 0.45)
  const bowl = (y: number, rx: number, ry: number, deep: number) => {
    const p = new Path2D()
    p.moveTo(-rx, y)
    p.bezierCurveTo(-rx * 0.9, y + deep * 1.2, rx * 0.9, y + deep * 1.2, rx, y)
    p.closePath()
    solid(c, p, STONE, [-rx, y, rx * 2, deep], { width: 2.2, depth: 0.5 })
    solid(c, oval(0, y, rx, ry), tint(STONE, 0.25), [-rx, y - ry, rx * 2, ry * 2], { width: 2.2, depth: 0.25 })
    fill(c, oval(0, y + 0.5, rx - 6, ry - 2.6), down(c, y - ry, y + ry, '#4f95ab', '#9ed6de'))
    line(c, oval(rx * 0.1, y + 1, rx * 0.42, ry * 0.36), 1.2, 'rgba(255,255,255,.75)')
  }
  // Басейн із мозаїкою
  const basin = new Path2D()
  basin.moveTo(-58, -30)
  basin.lineTo(-55, -8)
  basin.bezierCurveTo(-48, 8, 48, 8, 55, -8)
  basin.lineTo(58, -30)
  basin.closePath()
  solid(c, basin, STONE, [-58, -30, 116, 36], { width: 2.4, depth: 0.45, detail: () => {
    for (let i = -6; i < 7; i++) { const x = i * 9.4; const y = -10 - (x / 60) ** 2 * 11; fill(c, poly([[x - 4.4, y], [x, y - 6], [x + 4.4, y], [x, y + 6]]), ['#5f9fb0', '#e0b45c', '#6f9e8e'][(i + 6) % 3]) }
  } })
  solid(c, oval(0, -31, 60, 17), tint(STONE, 0.28), [-60, -48, 120, 34], { width: 2.4, depth: 0.25 })
  fill(c, oval(0, -30, 51, 12.4), down(c, -43, -18, '#3f87a0', '#8fd0da'))
  for (const [x, y, rx] of [[-22, -27, 15], [24, -32, 13]]) line(c, oval(x, y, rx, 3), 1.2, 'rgba(255,255,255,.6)')
  // Латаття
  for (const [x, y, col] of [[-33, -31, '#6da35a'], [33, -25, '#82b56c']] as const) { fill(c, oval(x, y, 9, 3.4), shade(col, 0.4)); fill(c, oval(x, y - 1, 8.4, 3), col) }
  flower(c, -32, -35, 5.6, '#f7c3cf')
  solid(c, blob([[-8, -30], [-5, -54], [-8, -74], [8, -74], [5, -54], [8, -30]]), STONE, [-8, -74, 16, 44], { width: 2 })
  bowl(-76, 34, 9, 14)
  solid(c, blob([[-5, -78], [-3, -92], [-5, -102], [5, -102], [3, -92], [5, -78]]), STONE, [-5, -102, 10, 24], { width: 1.8 })
  bowl(-104, 17, 5, 9)
  rosette(c, 0, -110, 11, '#8fc0a6', { tip: '#f0b2a2', rings: 2 })
}
/** Вода фонтана: кілька дуг і бризки — дешево щокадру */
function water(c: Ctx, time: number) {
  for (const s of [-1, 1]) for (const [x0, y0, x1, y1, n] of [[15, -103, 25, -80, 3], [31, -74, 43, -35, 5]] as const) {
    const p = new Path2D()
    p.moveTo(s * x0, y0)
    p.quadraticCurveTo(s * (x1 + 1), y0 + 2, s * x1, y1)
    line(c, p, 3, 'rgba(196,236,242,.75)')
    for (let i = 0; i < n; i++) {
      const k = (time * 1.4 + i / n) % 1
      fill(c, oval(s * lerp(x0, x1, 1 - (1 - k) ** 2), lerp(y0, y1, k * k), 1.5, 2.4), '#ffffff')
    }
    const k = (time * 1.1 + (s > 0 ? 0.4 : 0)) % 1
    line(c, oval(s * x1, y1 + 2, 2 + k * 8, 0.8 + k * 2.2), 1.1, `rgba(255,255,255,${0.8 * (1 - k)})`)
  }
}

export const FOUNTAIN = { x: W / 2, base: 306 }
export function alongAisle(o: SceneLook, size: Size, rows: readonly number[]): Prop[] {
  const x = W / 2
  const list: Prop[] = []
  for (const [i, row] of rows.entries()) {
    const y = row - 12
    if (size === 2) for (const s of [-1, 1]) list.push(still(y, [x + s * 61 - 42, y - 152, 84, 164], (c) => at(c, x + s * 61, y, () => lanternPost(c, o.night))))
    if (size === 3) list.push(still(y, [x - 92, y - 234, 184, 246], (c) => at(c, x, y, () => arch(c, o, i + 3))))
    if (size === 4) for (const s of [-1, 1]) list.push(still(y, [x + s * 62 - 48, y - 176, 96, 188], (c) => at(c, x + s * 62, y, () => globePost(c, o.night))))
  }
  if (size === 4) {
    const { base } = FOUNTAIN
    list.push(still(base, [x - 90, base - 130, 184, 152], (c) => at(c, x, base, () => fountain(c))), moving(base + 0.1, [x - 60, base - 112, 120, 96], (c, t) => at(c, x, base, () => water(c, t))))
  }
  return list
}

// ---------- Табличка «Розширити теплицю» ----------

export const GROW = { w: 190, h: 112 }
/** План теплиці на дошці, козли з дошками й інструменти; низ ліворуч у (0, 0) */
export function growSign(c: Ctx, size: Size) {
  castShadow(c, 100, -3, 112, 15, 0.4)
  // Стоси дощок і скло, притулене ззаду
  at(c, 158, -8, () => {
    const pane = poly([[-20, 0], [-12, -74], [28, -74], [22, 0]])
    fill(c, pane, 'rgba(206,236,236,.75)')
    fill(c, poly([[-6, 0], [4, -74], [12, -74], [2, 0]]), 'rgba(255,255,255,.55)')
    line(c, pane, 4.4, inkFor(IRON))
    line(c, pane, 2.2, '#e9f2e6')
    line(c, poly([[-16, -38], [25, -38]], false), 1.8, '#e9f2e6')
  })
  // Мольберт
  for (const [x0, x1] of [[26, 14], [88, 102]]) { line(c, poly([[x0, -104], [x1, 0]], false), 8, INK); line(c, poly([[x0, -104], [x1, 0]], false), 5, '#b27744') }
  slab(c, 6, -100, 104, 70, '#c08a58', { r: 4, width: 2.4 })
  slab(c, 12, -95, 92, 59, '#3f7592', {
    r: 2, width: 1.6, depth: 0.2,
    detail: () => {
      // Креслення: сьогоднішня теплиця й пунктиром — більша
      c.strokeStyle = 'rgba(255,255,255,.16)'
      c.lineWidth = 0.8
      c.beginPath()
      for (let x = 12; x < 106; x += 8) { c.moveTo(x, -95); c.lineTo(x, -36) }
      for (let y = -95; y < -36; y += 8) { c.moveTo(12, y); c.lineTo(104, y) }
      c.stroke()
      const ink = '#f2fafc'
      const k = 0.5 + size * 0.1
      const house = (w: number, h: number) => poly([[-w, 0], [-w, -h * 0.55], [0, -h], [w, -h * 0.55], [w, 0]])
      at(c, 58, -43, () => {
        c.setLineDash([4, 3])
        line(c, house(40, 46), 1.6, '#ffe08a')
        c.setLineDash([])
        line(c, house(40 * k, 46 * k), 1.8, ink)
        for (const s of [-0.5, 0.5]) line(c, poly([[40 * k * s, 0], [40 * k * s, -46 * k * 0.76]], false), 1, ink)
        line(c, poly([[-40 * k, -46 * k * 0.55], [40 * k, -46 * k * 0.55]], false), 1, ink)
      })
      line(c, poly([[98, -84], [98, -46]], false), 1.4, '#ffe08a')
      for (const [y, s] of [[-84, 1], [-46, -1]]) line(c, poly([[95, y + s * 4], [98, y], [101, y + s * 4]], false), 1.4, '#ffe08a')
    },
  })
  for (const [x, col] of [[17, '#d9583c'], [99, '#f2c25a']] as const) fill(c, oval(x, -91, 2.4), col)
  slab(c, 2, -35, 112, 7, '#dcae78', { r: 2, width: 1.8 })
  line(c, poly([[30, -36], [52, -38]], false), 3.4, '#e6b04c')
  // Козли з дошками
  for (const x of [112, 176]) { line(c, poly([[x - 7, 0], [x, -22], [x + 7, 0]], false), 7, INK); line(c, poly([[x - 7, 0], [x, -22], [x + 7, 0]], false), 4, '#9a663c') }
  for (let i = 0; i < 3; i++) wood(c, 96 + i * 3, -30 - i * 7, 92 - i * 5, 7, { color: i % 2 ? '#dcae78' : '#cf9a63', seed: i + 3, width: 1.7 })
  // Молоток і рулетка на дошках
  line(c, poly([[118, -49], [146, -53]], false), 5.6, INK)
  line(c, poly([[118, -49], [146, -53]], false), 3.2, '#c96f45')
  slab(c, 142, -62, 9, 17, '#8fa39a', { r: 2, width: 1.7 })
  solid(c, oval(166, -51, 7.5), '#f2c25a', [158, -59, 16, 16], { width: 1.7 })
  fill(c, oval(166, -51, 2.6), '#7a5a34')
  // Відро з цвяхами й пилка
  at(c, 136, 0, () => {
    solid(c, poly([[-10, -17], [10, -17], [8, 0], [-8, 0]]), '#7fa9b5', [-10, -17, 20, 17], { width: 1.8 })
    fill(c, oval(0, -17, 9, 2.6), '#4c6a74')
    line(c, blob([[-10, -17], [0, -28], [10, -17]], false), 1.4, '#4c6a74')
  })
}

// ---------- Дрібні «історії» ----------

function snail(c: Ctx) {
  castShadow(c, 1, 1, 15, 4, 0.3)
  solid(c, blob([[-15, 0], [-15, -4], [-9, -5], [4, -4], [15, -1], [10, 1]]), '#e6c9a0', [-15, -6, 30, 8], { width: 1.4 })
  for (const x of [-15, -12]) { line(c, poly([[x, -4], [x - 2, -10]], false), 1.2, '#a5825c'); fill(c, oval(x - 2, -10.6, 1.2), INK) }
  solid(c, oval(2, -8, 9, 8.4), '#c9835a', [-7, -17, 18, 18], { width: 1.6 })
  const p = new Path2D()
  for (let i = 0; i < 26; i++) { const a = i * 0.5; const q = 7 - i * 0.25; const [x, y] = [2 + Math.cos(a) * q, -8 + Math.sin(a) * q * 0.94]; if (i) p.lineTo(x, y); else p.moveTo(x, y) }
  line(c, p, 1.3, '#8a5236')
}
function gloves(c: Ctx) {
  for (const [x, rot, col] of [[-7, -0.3, '#e0a94b'], [7, 0.35, '#d99a3c']] as const) at(c, x, 0, () => {
    solid(c, blob([[-6, 2], [-7, -10], [-6, -18], [-2, -20], [2, -19], [6, -15], [6, -8], [10, -11], [11, -7], [6, 0], [5, 3]]), col, [-7, -20, 18, 23], { width: 1.5 })
    slab(c, -7, 0, 13, 5, '#6f9d86', { r: 2, width: 1.3 })
  }, 0.86, rot)
}
/** Горнятко чаю на блюдці з печивом */
function cup(c: Ctx) {
  fill(c, oval(1, 0, 14, 4.4), 'rgba(70,38,32,.25)')
  solid(c, oval(0, -2, 13, 4), '#fff6e4', [-13, -6, 26, 8], { width: 1.4 })
  line(c, oval(8, -9, 4.4, 4.4), 2.6, '#d9775a')
  solid(c, blob([[-8, -15], [8, -15], [6, -3], [-6, -3]]), '#d9775a', [-8, -15, 16, 12], { width: 1.5, detail: () => dots(c, 6, 2, [-7, -12, 14, 7], ['#fff3e0'], [0.9, 1.3], 1) })
  fill(c, oval(0, -15, 7.4, 2.3), '#8a5232')
  fill(c, oval(-9, -3, 3.4, 1.8), '#d9a863')
}
/** Етикетка рослини на паличці */
function tag(c: Ctx, color: string) {
  slab(c, -2, -12, 4, 14, '#d9b27a', { r: 1, width: 1.1 })
  slab(c, -9, -25, 18, 14, '#fff8e6', { r: 2, width: 1.4, depth: 0.1 })
  rosette(c, 0, -18, 5.4, color, { rings: 2, flat: 0.95 })
}
function seeds(c: Ctx) {
  slab(c, -8, -20, 16, 20, '#fff3d8', { r: 1.5, width: 1.4, depth: 0.15 })
  fill(c, box(-8, -20, 16, 5), '#7fb08f')
  flower(c, 0, -8, 5.6, '#e8849a')
  for (const [x, y] of [[12, -1], [15, -3], [13, 1]]) fill(c, oval(x, y, 1.4, 1), '#6a4630')
}
/** Що лежить на столі між горщиками: низ у (x, y), за номером */
export function tableStory(c: Ctx, x: number, y: number, kind: number) {
  at(c, x, y, () => {
    if (kind === 0) tag(c, '#c98297')
    else if (kind === 1) cup(c)
    else if (kind === 2) gloves(c)
    else if (kind === 3) snail(c)
    else if (kind === 4) seeds(c)
    else tag(c, '#86ad8c')
  }, 0.9)
}

/** Розсипане на підлозі: лійка, равлик, пелюстки — лише там, де не ходять до рослин */
export function floorStories(o: SceneLook, size: Size, rows: readonly number[], last: number): Prop[] {
  const list: Prop[] = [
    still(384, [1072, 350, 60, 44], (c) => at(c, 1102, 384, () => snail(c), 1.05)),
    still(last + 74, [58, last + 10, 130, 76], (c) => at(c, 116, last + 72, () => {
      if (size === 1) { castShadow(c, 2, 0, 34, 9, 0.36); wateringCan(c, -4, 0, 0.95, '#d9775a') }
    })),
  ]
  // Пелюстки, а восени листя — біля стін і під арками
  const r = random(13)
  const cols = { spring: ['#f6c3cf', '#fff1f2'], summer: ['#f3a7b4', '#fff1ea'], autumn: ['#d9752f', '#f0b548'], winter: [] }[o.season]
  if (cols.length) for (const row of rows) list.push(still(row + 14, [30, row + 6, W - 60, 84], (c) => {
    for (let i = 0; i < 9; i++) at(c, 40 + r() * (W - 80), row + 22 + r() * 60, () => leaf(c, 0, 0, o.season === 'autumn' ? 9 : 5.5, 4.4, 0, cols[i % 2], { width: 0.7 }), 1, r() * TAU)
  }))
  return list
}

/** Метелик перелітає між рядами */
export function butterfly(h: number): Prop {
  return moving(1e6 - 1, [0, 0, W, h], (c, time) => {
    const t = time * 0.22
    const open = 0.3 + 0.7 * Math.abs(Math.sin(time * 9))
    at(c, W / 2 + Math.sin(t * 1.7) * 430, 480 + Math.sin(t * 2.9) * 110, () => {
      for (const s of [-1, 1]) { fill(c, oval(s * 5 * open, -2.4, 5.4 * open, 5.4), '#f2a43c'); fill(c, oval(s * 4 * open, 3.4, 3.8 * open, 3.6), '#d9822f') }
      fill(c, oval(0, 0, 1.3, 5), INK)
    }, 1, Math.sin(t * 2) * 0.4)
  })
}

/** Підпис на кілочку для вільного місця */
export function peg(c: Ctx, x: number, y: number) {
  castShadow(c, x + 2, y, 8, 3, 0.35)
  slab(c, x - 3, y - 17, 6, 18, '#c9955e', { r: 1.5, width: 1.5 })
  fill(c, box(x - 3, y - 14, 6, 3), '#d9583c')
}
