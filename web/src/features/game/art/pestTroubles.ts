import { across, alpha, box, type Ctx, down, fill, glow, inside, line, mix, oval, type P2, random, shade, tint } from './ink'
import { at, svg } from './itemKit'
import { body, dropShadow, ghost } from './pestMacro'
import { ALL, bokeh, dew, fleshLeaf, patch } from './pestScenes'
import type { PestScene } from './pests'

/** Негаразди без шкідників — гниль, витягування, опік, спрага, мороз — у тому ж «макро» стилі, що й шкідники */

/** Глиняний горщик: кругла форма, світло ліворуч, шорстка поверхня, товстий обідок */
function clayPot(c: Ctx, cx: number, top: number, w: number, h: number, color: string, soilCol: string, seed = 3) {
  const [x0, x1] = [cx - w / 2, cx + w / 2]
  const bodyP = svg(`M${x0 + 2},${top + 5} L${x1 - 2},${top + 5} L${x1 - w * 0.12},${top + h} Q${cx},${top + h + 3} ${x0 + w * 0.12},${top + h} Z`)
  dropShadow(c, bodyP, 4, 2.6, 0.5)
  const shadeIt = (p: Path2D, x: number, y: number, ww: number, hh: number) => {
    fill(c, p, color)
    inside(c, p, () => {
      fill(c, box(x - 2, y - 2, ww + 4, hh + 4), across(c, x, x + ww, alpha(tint(color, 0.5), 0.6), alpha(color, 0), alpha(shade(color, 0.6), 0.25), alpha(shade(color, 0.7), 0.7)))
      const q = random(seed)
      for (let i = 0; i < ww * hh * 0.12; i++) fill(c, oval(x + q() * ww, y + q() * hh, 0.25 + q() * 0.4), alpha(q() < 0.5 ? tint(color, 0.6) : shade(color, 0.6), 0.35))
    })
  }
  shadeIt(bodyP, x0, top + 5, w, h)
  const rim = svg(`M${x0},${top} H${x1} V${top + 7} Q${cx},${top + 9} ${x0},${top + 7} Z`)
  shadeIt(rim, x0, top, w, 9)
  line(c, svg(`M${x0 + 1},${top + 7.4} Q${cx},${top + 9.4} ${x1 - 1},${top + 7.4}`), 0.8, alpha(shade(color, 0.7), 0.6))
  fill(c, oval(cx, top + 0.4, w / 2 - 2, 3.2), soilCol)
  ghost(c, 'rgba(0,0,0,.5)', 1.2, () => line(c, oval(cx, top + 0.4, w / 2 - 2, 3.2), 1, '#000'), 0, 0.6)
}

/** Розетка ехеверії, трохи згори: кільця м'ясистих листків, від зовнішніх до серцевини */
function rosette(c: Ctx, cx: number, cy: number, r: number, o: { flat?: number; color?: (ring: number, i: number) => string; tip?: string; detail?: (ring: number, i: number, len: number, w: number) => void; rings?: number } = {}) {
  const { flat = 0.72, color = (k) => mix('#7fae9a', '#b5d3a8', k / 3), tip = '#c9707e', detail, rings = 4 } = o
  c.save()
  c.translate(cx, cy)
  c.scale(1, flat)
  for (let k = 0; k < rings; k++) {
    const n = [9, 8, 6, 5][k] ?? 4
    const len = r * (1 - k * 0.22)
    const w = len * 0.32
    const list = Array.from({ length: n }, (_, i) => ((i + (k % 2) * 0.5) / n) * 6.283 + k * 0.2)
    list.sort((a, b) => -Math.cos(a) - -Math.cos(b))
    list.forEach((a, i) => fleshLeaf(c, 0, 0, len, w, a, color(k, i), tip, detail ? (l, ww) => detail(k, Math.round((a / 6.283) * n) % n, l, ww) : undefined))
  }
  c.restore()
}

/** Гниль: мокрий ґрунт, стебло біля землі чорне й м'яке, нижнє листя жовте, склисте, осідає */
function rot(c: Ctx) {
  bokeh(c, [[16, 18, 16, 'rgba(200,215,200,.8)'], [86, 26, 12, 'rgba(150,175,160,.8)']], 9)
  clayPot(c, 50, 70, 78, 36, '#c4734a', '#24150f', 5)
  // Калюжки на мокрому ґрунті
  for (const [x, y, w] of [[26, 71, 7], [72, 72, 8]]) {
    fill(c, oval(x, y, w, 1.6), 'rgba(150,180,190,.55)')
    fill(c, oval(x - 2, y - 0.4, w * 0.45, 0.5), 'rgba(255,255,255,.9)')
  }
  // Стебло біля землі: чорне, мокре, блискуче
  const stem = svg('M41,72 C38,64 44,58 43,48 L58,48 C57,58 63,64 60,72 Q50,76 41,72 Z')
  body(c, stem, '#2a1a17', [50, 60, 10, 13], {
    gloss: 0.9,
    rim: 0.4,
    detail: () => {
      fill(c, box(36, 44, 30, 10), down(c, 44, 56, 'rgba(130,160,90,.9)', 'rgba(110,90,50,0)'))
      for (const d of ['M45,58 q3,8 -1,14', 'M53,56 q3,9 0,16']) line(c, svg(d), 1, 'rgba(10,5,5,.8)')
    },
  })
  // Нижнє листя: жовте, напівпрозоре, з бурою водянистою основою
  const rotten = (l: number, w: number) => {
    fill(c, box(-w * 1.5, -l * 1.1, w * 3, l * 1.2), down(c, 0, -l, 'rgba(70,40,20,.85)', 'rgba(150,110,40,.4)', 'rgba(230,200,90,0)'))
    fill(c, oval(0, -l * 0.6, w * 0.5, l * 0.25), 'rgba(255,245,180,.45)')
  }
  for (const [a, l] of [[-1.95, 34], [1.95, 34], [-2.45, 26], [2.4, 27]] as const) fleshLeaf(c, 50, 50, l, l * 0.32, a, '#d9c35a', '#c9a14a', rotten)
  rosette(c, 50, 40, 30, { color: (k) => mix('#9cbf82', '#c9dba0', k / 3), tip: '#c98a5a', rings: 3 })
  dew(c, 20, 64, 3, '#d9c060')
  dew(c, 79, 62, 3.4, '#d9c060')
}

/** Витягнулась: довге бліде стебло, листя рідке й дрібне, хилиться до світлого вікна */
function stretch(c: Ctx) {
  // Яскраве вікно не в фокусі
  ghost(c, 'rgba(255,250,225,.95)', 6, () => fill(c, box(-6, 2, 34, 54, 3), '#000'))
  ghost(c, 'rgba(190,170,140,.6)', 3, () => line(c, svg('M11,4 V56 M-6,30 H28'), 2.4, '#000'))
  fill(c, ALL, glow(c, 10, 28, 90, 'rgba(255,240,190,.55)', 'rgba(255,240,190,.15)', 'rgba(255,240,190,0)'))
  clayPot(c, 68, 74, 34, 26, '#c4734a', '#4a2e22', 2)
  c.save()
  c.translate(8, 10)
  c.scale(0.88, 0.88)
  const pt = (t: number): P2 => {
    const u = 1 - t
    return [u * u * 68 + 2 * u * t * 74 + t * t * 40, u * u * 74 + 2 * u * t * 38 + t * t * 20]
  }
  const stem = svg('M68,74 Q74,38 40,20')
  ghost(c, 'rgba(30,30,10,.45)', 2, () => line(c, stem, 5.4, '#000'), 1, 1.4)
  line(c, stem, 5.4, '#a9c27e')
  line(c, stem, 5.4, across(c, 60, 76, 'rgba(255,255,220,.5)', 'rgba(255,255,220,0)', 'rgba(60,80,30,.45)'))
  // Рубці від опалих листків — видно, як рідко вони росли
  for (const t of [0.12, 0.28, 0.46, 0.66]) {
    const [x, y] = pt(t)
    line(c, svg(`M${x - 2.4},${y} q2.4,1.6 4.8,0`), 0.9, 'rgba(110,120,60,.8)')
  }
  const pale = '#c6dca4'
  for (const [t, s, l] of [[0.2, 1, 15], [0.38, -1, 16], [0.55, 1, 16], [0.72, -1, 15], [0.86, 1, 13]] as const) {
    const [x, y] = pt(t)
    fleshLeaf(c, x, y, l, l * 0.26, s * 1.7 - t * 0.7, mix(pale, '#e6e8b0', t * 0.4), '#e3d6a2')
  }
  at(c, 40, 20, -0.8, () => {
    for (const a of [-1.4, 1.4, -0.8, 0.8, -0.3, 0.3, 0]) fleshLeaf(c, 0, 0, a === 0 ? 11 : 15, 4.4, a, pale, '#e3d6a2')
  })
  c.restore()
}

/** Опік: на листі, повернутому до сонця, сухі бежеві й бурі плями з темним краєм */
function burn(c: Ctx) {
  // Сліпуче сонце й промені
  ghost(c, 'rgba(255,250,200,1)', 10, () => fill(c, oval(76, 16, 14), '#000'))
  fill(c, oval(76, 16, 8), glow(c, 76, 16, 9, '#ffffff', 'rgba(255,250,210,.9)', 'rgba(255,240,170,0)'))
  for (let i = 0; i < 8; i++) at(c, 76, 16, (i / 8) * 6.283 + 0.2, () => fill(c, svg('M-1.6,0 L0,-34 L1.6,0 Z'), 'rgba(255,245,200,.35)'))
  fill(c, ALL, glow(c, 76, 16, 90, 'rgba(255,230,160,.3)', 'rgba(255,230,160,0)'))
  const hot = new Set(['0:1', '0:2', '0:8', '1:1', '1:7', '0:0', '2:1'])
  const scorch = (k: number, i: number, l: number, w: number) => {
    if (!hot.has(`${k}:${i}`)) return
    const [x, y, r] = [w * 0.1, -l * 0.66, w * 0.7]
    ghost(c, 'rgba(120,70,30,.7)', 1.2, () => fill(c, patch(x, y, r * 1.15, k * 9 + i, 0.5), '#000'))
    fill(c, patch(x, y, r, k * 9 + i, 0.5), glow(c, x - r * 0.2, y - r * 0.2, r * 1.2, '#f1e3c2', '#d4b48a', '#a6774c'))
    line(c, patch(x, y, r, k * 9 + i, 0.5), 0.6, 'rgba(90,50,25,.8)')
    for (let j = 0; j < 3; j++) line(c, svg(`M${x - r * 0.6},${y + r * (j * 0.4 - 0.4)} q${r * 0.5},${-r * 0.2} ${r * 1.1},${r * 0.1}`), 0.35, 'rgba(110,70,40,.6)')
  }
  rosette(c, 46, 58, 34, { flat: 0.74, color: (k) => mix('#6fa88e', '#a9cfa4', k / 3), detail: scorch })
}

/** Спрага: листя тонке, зморщене вздовж, нижнє — сухе й буре; ґрунт відійшов від стінок і потріскав */
function dry(c: Ctx) {
  bokeh(c, [[16, 18, 16, 'rgba(240,225,190,.8)'], [86, 26, 12, 'rgba(230,205,160,.8)']], 9)
  clayPot(c, 50, 70, 74, 34, '#cc8458', '#b48c66', 4)
  // Сухий ґрунт: тріщини й щілина біля стінки
  line(c, svg('M15.4,70.6 Q50,75.6 84.6,70.6'), 1.4, 'rgba(40,25,15,.8)')
  for (const d of ['M24,71 L32,70 L38,72 L48,70.6 L58,72.4 L74,70.4', 'M32,70 L35,68.6', 'M58,72.4 L60,74', 'M48,70.6 L46,68.8']) line(c, svg(d), 0.7, 'rgba(60,40,28,.9)')
  const wrinkled = (dead: boolean) => (l: number, w: number) => {
    for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) {
      line(c, svg(`M${w * k * 0.4},${-l * 0.08} C${w * k * 1.4},${-l * 0.35} ${w * k * 0.6},${-l * 0.62} ${w * k * 0.4},${-l * 0.9}`), 0.7, dead ? 'rgba(80,50,25,.7)' : 'rgba(80,90,50,.45)')
      line(c, svg(`M${w * k * 0.4 - 0.5},${-l * 0.08} C${w * k * 1.4 - 0.5},${-l * 0.35} ${w * k * 0.6 - 0.5},${-l * 0.62} ${w * k * 0.4 - 0.5},${-l * 0.9}`), 0.4, 'rgba(255,250,220,.5)')
    }
    if (!dead) fill(c, box(-w * 1.5, -l * 1.1, w * 3, l * 0.4), down(c, -l, -l * 0.7, 'rgba(150,95,50,.85)', 'rgba(150,95,50,0)'))
  }
  // Нижнє листя засохло й скрутилось
  for (const [a, l] of [[-2.1, 30], [2.05, 31], [-1.6, 32], [1.7, 30], [-2.6, 24], [2.6, 24]] as const) fleshLeaf(c, 50, 54, l, l * 0.2, a, '#ad7a48', '#8a5a34', wrinkled(true))
  rosette(c, 50, 46, 26, { flat: 0.8, color: (k) => mix('#a7aa76', '#b9c48e', k / 3), tip: '#9a6a3e', detail: (_k, _i, l, w) => wrinkled(false)(l, w), rings: 3 })
  // Сухий листок, що відпав
  fleshLeaf(c, 24, 70, 15, 3.6, -1.3, '#9c6a3c', '#7a4a28', wrinkled(true))
}

/** Мороз: зовнішнє листя розмерзлось — темне, склисте, обвисло; на верхньому — іній; на склі — крижані візерунки */
function cold(c: Ctx) {
  fill(c, ALL, glow(c, 50, 30, 80, 'rgba(225,240,255,.5)', 'rgba(180,210,235,.2)', 'rgba(120,160,200,.3)'))
  // Сніжинки за склом — не в фокусі
  const q = random(6)
  for (let i = 0; i < 18; i++) ghost(c, 'rgba(255,255,255,.9)', 1.6 + q() * 2, () => fill(c, oval(q() * 100, q() * 46, 0.8 + q() * 1.6), '#000'))
  clayPot(c, 50, 72, 70, 30, '#a87a68', '#3a2a26', 6)
  // Іній на обідку
  for (let i = 0; i < 80; i++) fill(c, oval(16 + q() * 68, 71 + q() * 3, 0.3 + q() * 0.5), 'rgba(250,253,255,.9)')
  const frost = (k: number, i: number, l: number, w: number) => {
    if (k === 0) {
      // Розмерзлі тканини: темні, напівпрозорі, водянисті
      fill(c, box(-w * 1.5, -l * 1.1, w * 3, l * 1.2), down(c, -l, -l * 0.2, 'rgba(45,40,45,.85)', 'rgba(70,75,70,.55)', 'rgba(90,110,90,0)'))
      fill(c, patch(0, -l * 0.55, w * 0.45, i + 3, 0.6), 'rgba(30,28,34,.55)')
      fill(c, oval(-w * 0.3, -l * 0.6, w * 0.12, l * 0.2), 'rgba(220,240,250,.5)')
    } else {
      // Іній по краю й кристалики
      const r = random(k * 9 + i)
      line(c, svg(`M${-w * 0.95},${-l * 0.55} Q${-w * 0.8},${-l * 0.9} 0,${-l} Q${w * 0.8},${-l * 0.9} ${w * 0.95},${-l * 0.55}`), 1.8, 'rgba(250,253,255,.85)')
      for (let j = 0; j < 22; j++) fill(c, oval((r() - 0.5) * w * 1.8, -l * (0.3 + r() * 0.65), 0.25 + r() * 0.45), 'rgba(255,255,255,.95)')
    }
  }
  rosette(c, 50, 50, 36, { flat: 0.74, color: (k) => (k === 0 ? '#71806c' : mix('#86b8a6', '#b4d6c8', k / 3)), tip: '#6a5662', detail: frost })
}

export const TROUBLE_SCENES = {
  rot: { bg: '#8fa894', draw: rot },
  stretch: { bg: '#b9ab98', draw: stretch },
  burn: { bg: '#e2c78e', draw: burn },
  dry: { bg: '#d9bf94', draw: dry },
  cold: { bg: '#9cbad2', draw: cold },
} satisfies Record<string, PestScene>
