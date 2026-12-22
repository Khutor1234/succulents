import { alpha, blob, box, type Ctx, fill, glow, inside, line, mix, oval, type P2, poly, random, shade, tint } from './ink'
import { at } from './itemKit'

/**
 * Шкідники «як у лупу» — ближче до макрофото: м'які тіні, блиск, напівпрозорість, волоски, без мультяшного контуру.
 * Кожен — головою вгору, навколо (0,0). Будова — за описами RHS і UC IPM (див. docs/game/research-pests.md).
 */

/** Скільки пікселів в одиниці малюнка: тіні й розмиття задаються в пікселях */
const px = (c: Ctx) => {
  const m = c.getTransform()
  return Math.hypot(m.a, m.b)
}

/** Напрям «до світла» (згори ліворуч на екрані) у поточних, можливо повернутих, координатах */
function toLight(c: Ctx, x = -0.6, y = -0.75): P2 {
  const m = c.getTransform()
  const th = -Math.atan2(m.b, m.a)
  const flip = Math.sign(m.a * m.d - m.b * m.c) || 1
  return [x * Math.cos(th) - y * Math.sin(th), (x * Math.sin(th) + y * Math.cos(th)) * flip]
}

/** Лише розмита копія того, що малює draw (сама форма — далеко за краєм полотна): тіні й «не в фокусі» */
export function ghost(c: Ctx, color: string, blur: number, draw: () => void, dx = 0, dy = 0) {
  const k = px(c)
  const m = c.getTransform()
  c.save()
  c.setTransform(new DOMMatrix([1, 0, 0, 1, -4000, 0]).multiply(m))
  c.shadowColor = color
  c.shadowBlur = blur * k
  c.shadowOffsetX = 4000 + dx * k
  c.shadowOffsetY = dy * k
  draw()
  c.restore()
}

/** М'яка тінь, що падає вправо-вниз (світло згори ліворуч) */
export const dropShadow = (c: Ctx, path: Path2D, blur = 2.4, d = 1.6, a = 0.5) => ghost(c, `rgba(16,24,12,${a})`, blur, () => fill(c, path, '#000'), d * 0.6, d)

/** Дзеркальна форма з правої половини (x ≥ 0), від верху до низу */
export function sym(half: readonly P2[]): Path2D {
  const left = half
    .slice()
    .reverse()
    .filter(([x]) => x !== 0)
    .map(([x, y]) => [-x, y] as P2)
  return blob([...half, ...left])
}

/** Об'ємне тіло: світло згори ліворуч, глибока тінь з протилежного боку, відбите світло по краю, блиск */
export function body(c: Ctx, path: Path2D, color: string, b: readonly [number, number, number, number], o: { gloss?: number; edge?: number; detail?: () => void; rim?: number; dark?: number } = {}) {
  const { gloss = 0.6, edge = 0.4, detail, rim = 0.3, dark = 0.7 } = o
  const [cx, cy, rx, ry] = b
  const r = Math.max(rx, ry)
  const [lx, ly] = toLight(c)
  const [hx, hy] = [cx + rx * lx * 0.6, cy + ry * ly * 0.6]
  const tilt = Math.atan2(ly, lx) + Math.PI / 2
  fill(c, path, color)
  inside(c, path, () => {
    detail?.()
    fill(c, box(cx - r * 2, cy - r * 2, r * 4, r * 4), glow(c, cx + rx * lx * 0.5, cy + ry * ly * 0.5, r * 1.5, alpha(tint(color, 0.55), 0.5), alpha(color, 0), alpha(shade(color, 0.6), 0.22 * dark), alpha(shade(color, 0.8), dark)))
    if (rim) {
      c.save()
      c.translate(lx * r * 0.12, ly * r * 0.12)
      line(c, path, r * 0.12, alpha(tint(color, 0.5), rim))
      c.restore()
    }
  })
  if (edge) line(c, path, 0.45, alpha(shade(color, 0.85), edge))
  if (gloss) {
    const [sx, sy] = [Math.min(rx, ry) * 0.34, Math.min(rx, ry) * 0.2]
    fill(c, oval(hx, hy, sx, sy, tilt), `rgba(255,255,255,${gloss * 0.35})`)
    fill(c, oval(hx + lx * sx * 0.25, hy + ly * sx * 0.25, sx * 0.4, sy * 0.35, tilt), `rgba(255,255,255,${gloss})`)
  }
}

/** Ніжка чи вусик: членики тоншають до кінця, кінчик темніший, світла смужка згори */
export function leg(c: Ctx, pts: readonly P2[], w: number, color: string, o: { tip?: string; taper?: number; joints?: boolean } = {}) {
  const { tip = shade(color, 0.65), taper = 0.5, joints = true } = o
  const n = pts.length - 1
  const [lx, ly] = toLight(c, -0.25, -0.25)
  for (let i = 0; i < n; i++) {
    const ww = w * (1 - (i / Math.max(1, n - 1)) * (1 - taper))
    const seg = poly([pts[i], pts[i + 1]], false)
    const col = i === n - 1 ? mix(color, tip, 0.75) : color
    line(c, seg, ww + 0.45, alpha(shade(col, 0.8), 0.5))
    line(c, seg, ww, col)
    c.save()
    c.translate(lx * ww * 0.7, ly * ww * 0.7)
    line(c, seg, ww * 0.3, alpha(tint(col, 0.7), 0.5))
    c.restore()
    if (joints && i > 0) fill(c, oval(pts[i][0], pts[i][1], ww * 0.55), alpha(shade(color, 0.5), 0.6))
  }
}

/** Вусик з намистинок */
export function beads(c: Ctx, pts: readonly P2[], n: number, r0: number, r1: number, color: string, dark = shade(color, 0.6)) {
  const p = blob(pts, false)
  line(c, p, r1 * 0.9, alpha(dark, 0.8))
  // точки вздовж ламаної
  const len: number[] = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = len[len.length - 1]
  for (let k = 0; k < n; k++) {
    const d = (k / (n - 1)) * total
    let i = 1
    while (i < len.length - 1 && len[i] < d) i++
    const t = (d - len[i - 1]) / (len[i] - len[i - 1] || 1)
    const [x, y] = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]
    const r = r0 + (r1 - r0) * (k / (n - 1))
    fill(c, oval(x, y, r), glow(c, x - r * 0.4, y - r * 0.4, r * 1.3, tint(color, 0.4), color, dark))
  }
}

/** Тонкі волоски */
export function hairs(c: Ctx, list: readonly (readonly [number, number, number, number])[], w: number, col: string) {
  for (const [x, y, a, l] of list) line(c, svg2(x, y, a, l), w, col)
}
/** Кут, дзеркальний для лівого боку */
const out = (sd: number, a: number) => (sd > 0 ? a : Math.PI - a)
const svg2 = (x: number, y: number, a: number, l: number) => {
  const p = new Path2D()
  p.moveTo(x, y)
  p.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 - l * 0.08, x + Math.cos(a) * l, y + Math.sin(a) * l)
  return p
}

/* ——— Шкідники ——— */

/**
 * Борошнистий червець: овальне сегментоване тіло, рожево-сіре під білою восковою пудрою,
 * по краю — короткі воскові нитки (у кореневого — майже немає, тіло видовжене)
 */
export function mealybug(c: Ctx, x: number, y: number, rot: number, s = 1, o: { root?: boolean; seed?: number } = {}) {
  const { root = false, seed = 3 } = o
  at(c, x, y, rot, () => {
    const [rx, ry] = root ? [5.4, 12] : [8.6, 12.5]
    const q = random(seed)
    const shape = oval(0, 0, rx, ry)
    dropShadow(c, oval(0, 0.6, rx + (root ? 1 : 3), ry + (root ? 1 : 3)), 2.6, 1.6, 0.45)
    // Ніжки й вусики трохи виглядають з-під воску
    for (const sd of [-1, 1]) {
      leg(c, [[sd * rx * 0.6, -ry * 0.82], [sd * rx * 0.9, -ry * 1.05], [sd * rx * 1.05, -ry * 1.18]], 0.55, '#a77f78', { joints: false })
      for (const yy of [-0.35, 0, 0.32]) leg(c, [[sd * rx * 0.8, yy * ry], [sd * (rx + 1.4), yy * ry + 0.6]], 0.55, '#a77f78', { joints: false })
    }
    // Воскові нитки по краю: короткі й рівні, ззаду пара довших
    if (!root)
      for (let i = 0; i < 36; i++) {
        const t = (i / 36) * Math.PI * 2 - Math.PI / 2
        const [ex, ey] = [Math.cos(t) * rx, Math.sin(t) * ry]
        const n = Math.hypot(Math.cos(t) / rx, Math.sin(t) / ry)
        const [nx, ny] = [Math.cos(t) / rx / n, Math.sin(t) / ry / n]
        const rear = Math.sin(t) > 0.97
        const L = rear ? 7.5 : 2.6 + q() * 1.1
        const w = rear ? 1.1 : 0.85
        const tip: P2 = [ex + nx * L + (rear ? 0 : (q() - 0.5) * 0.5), ey + ny * L]
        // Воскова «паличка»: заокруглена, світла згори, з тінню знизу
        const p = blob([[ex - nx * 0.6, ey - ny * 0.6], [(ex + tip[0]) / 2, (ey + tip[1]) / 2 + 0.2], tip], false)
        line(c, p, w * 2 + 0.5, 'rgba(110,98,108,.35)')
        line(c, p, w * 2, '#e9e4e2')
        c.save()
        c.translate(-0.25, -0.3)
        line(c, p, w, '#fbf9f7')
        c.restore()
      }
    body(c, shape, root ? '#d7c3bb' : '#bfa3a2', [0, 0, rx, ry], {
      gloss: 0.15,
      edge: 0.25,
      dark: 0.55,
      detail: () => {
        // Воскова пудра пластівцями, між члениками — тонкі борозни
        for (let i = 0; i < (root ? 90 : 200); i++) {
          const [px2, py2] = [(q() - 0.5) * rx * 2.1, (q() - 0.5) * ry * 2.1]
          fill(c, oval(px2, py2, 0.9 + q() * 1.5, 0.7 + q() * 1.1, q() * 3), `rgba(253,250,247,${0.55 + q() * 0.4})`)
        }
        for (let i = 1; i < 11; i++) {
          const yy = -ry + (i / 11) * ry * 2
          const p = new Path2D()
          p.moveTo(-rx, yy + 1.2)
          p.quadraticCurveTo(0, yy - 1.4, rx, yy + 1.2)
          line(c, p, 0.5, 'rgba(140,105,112,.32)')
        }
        if (!root) line(c, poly([[0, -ry * 0.7], [0, ry * 0.8]], false), 0.9, 'rgba(150,110,118,.35)')
        for (let i = 0; i < 40; i++) fill(c, oval((q() - 0.5) * rx * 1.8, (q() - 0.5) * ry * 1.8, 0.25), 'rgba(255,255,255,.95)')
      },
    })
  }, s)
}

/** Клубок воску з яйцями: тонкі кучеряві волокна, крізь них — жовтогарячі яйця */
export function eggSac(c: Ctx, x: number, y: number, r: number, seed: number) {
  const q = random(seed)
  ghost(c, 'rgba(255,255,255,.85)', r * 0.5, () => fill(c, oval(x, y, r * 0.8, r * 0.62), '#000'))
  for (let i = 0; i < 14; i++) {
    const [ex, ey] = [x + (q() - 0.5) * r * 1.1, y + (q() - 0.5) * r * 0.8]
    fill(c, oval(ex, ey, 0.75, 0.55, q() * 3), glow(c, ex - 0.3, ey - 0.3, 1, '#ffe2b0', '#f0b46a', '#c47f3e'))
  }
  for (let i = 0; i < 18; i++) ghost(c, 'rgba(255,255,255,.7)', r * 0.15, () => fill(c, oval(x + (q() - 0.5) * r * 1.4, y + (q() - 0.5) * r, r * (0.15 + q() * 0.2)), '#000'))
  for (let i = 0; i < r * 14; i++) {
    const a = q() * 6.283
    const d = r * Math.sqrt(q())
    const [sx, sy] = [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75]
    const p = new Path2D()
    p.moveTo(sx, sy)
    p.bezierCurveTo(sx + (q() - 0.5) * r * 0.5, sy + (q() - 0.5) * r * 0.5, sx + (q() - 0.5) * r * 0.5, sy + (q() - 0.5) * r * 0.5, sx + (q() - 0.5) * r * 0.45, sy + (q() - 0.5) * r * 0.35)
    line(c, p, 0.22 + q() * 0.25, q() < 0.8 ? 'rgba(255,255,255,.85)' : 'rgba(160,150,165,.5)')
  }
}

/**
 * Попелиця: грушоподібна, напівпрозора, з зародками всередині; довгі ніжки й вусики (довші за тіло),
 * дві трубочки-сифони ззаду й коротенький хвостик. winged — дорослий крилатий переселенець.
 */
export function aphid(c: Ctx, x: number, y: number, rot: number, s = 1, color = '#9cc45a', o: { winged?: boolean; seed?: number } = {}) {
  const { winged = false, seed = 5 } = o
  at(c, x, y, rot, () => {
    const legCol = mix(color, '#e8e0a8', 0.45)
    const dark = '#2f2a1e'
    const shape = sym([[0, -13.2], [2.4, -12.8], [3.2, -10.5], [4.4, -7.6], [6, -3.6], [7.8, 1.5], [8.2, 6.8], [6.6, 11.2], [3.4, 13.8], [0, 14.6]])
    dropShadow(c, shape, 2.2, 1.4, 0.45)
    for (const sd of [-1, 1]) {
      const L = (pts: P2[]) => pts.map(([a, b]) => [a * sd, b] as P2)
      leg(c, L([[3.8, -7], [8.5, -10], [11.6, -15], [12.6, -19.5], [12.2, -21]]), 1.05, legCol, { tip: dark, taper: 0.45 })
      leg(c, L([[5.4, -3], [10.8, -3.6], [16, -1], [19.4, 2.4], [20, 3.6]]), 1.05, legCol, { tip: dark, taper: 0.45 })
      leg(c, L([[6, 0.6], [12, 4.6], [15.2, 12.4], [17.4, 20.6], [17.6, 22.4]]), 1.1, legCol, { tip: dark, taper: 0.45 })
    }
    if (winged)
      for (const sd of [-1, 1])
        at(c, sd * 2.6, -6, sd * -0.18, () => {
          const wing = new Path2D(`M0,0 C${sd * 5},2 ${sd * 7.4},16 ${sd * 5},29 C${sd * 3.4},32 ${sd * 0.4},30 ${sd * -0.6},22 C${sd * -1.2},12 ${sd * -0.6},4 0,0 Z`)
          fill(c, wing, 'rgba(225,235,240,.2)')
          line(c, wing, 0.35, 'rgba(70,70,60,.55)')
          line(c, new Path2D(`M0,0 C${sd * 4},4 ${sd * 5.6},10 ${sd * 6},15`), 0.5, 'rgba(60,55,45,.8)')
          fill(c, oval(sd * 6, 16.5, 0.8, 2.6, sd * -0.15), 'rgba(70,60,40,.75)')
          for (const d of [`M${sd * 6},17 Q${sd * 4},24 ${sd * 2.6},28`, `M${sd * 5.4},14 Q${sd * 2},20 ${sd * 0.4},25`, `M${sd * 4.4},11 Q${sd * 1},14 ${sd * -0.4},18`]) line(c, new Path2D(d), 0.3, 'rgba(70,65,55,.6)')
          fill(c, oval(sd * 3, 14, 1, 6, 0.1), 'rgba(255,255,255,.18)')
        })
    // Сифони й хвостик
    for (const sd of [-1, 1]) leg(c, [[sd * 4.6, 8.2], [sd * 6.6, 12.6], [sd * 7.6, 16]], 1.25, shade(color, 0.25), { tip: shade(color, 0.6), taper: 0.75, joints: false })
    fill(c, sym([[0, 13.6], [1, 15], [0.8, 17], [0, 17.8]]), shade(color, 0.2))
    const q = random(seed)
    body(c, shape, color, [0, 1, 8, 14], {
      gloss: 0.85,
      dark: 0.6,
      detail: () => {
        // Зародки просвічують: темніші округлі тільця з цятками-очима
        for (const [ex, ey, er] of [[-2.6, 6, 3.2], [2.8, 4.2, 2.8], [0, 10, 2.4]]) {
          fill(c, oval(ex, ey, er, er * 0.8, q()), alpha(shade(color, 0.5), 0.35))
          for (const k of [-1, 1]) fill(c, oval(ex + k * er * 0.3, ey - er * 0.55, 0.35), 'rgba(90,20,20,.45)')
        }
        for (const yy of [-6, -2, 2, 6, 9.6]) {
          const p = new Path2D()
          p.moveTo(-9, yy + 1.4)
          p.quadraticCurveTo(0, yy - 0.8, 9, yy + 1.4)
          line(c, p, 0.4, alpha(shade(color, 0.6), 0.35))
        }
        if (winged) fill(c, sym([[0, -9], [3.4, -8.5], [4.6, -5], [4.4, -1.2], [0, 0.4]]), '#3a3426')
      },
    })
    if (winged) fill(c, oval(-1.4, -5.6, 1.4, 1.8), 'rgba(255,255,255,.35)')
    // Очі й вусики
    for (const sd of [-1, 1]) {
      fill(c, oval(sd * 2.9, -11.6, 1.05, 1.2), glow(c, sd * 2.9 - 0.3, -11.9, 1.2, '#b0453c', '#6b1b18', '#3a0c0c'))
      fill(c, oval(sd * 2.9 - 0.35, -12, 0.3), 'rgba(255,255,255,.85)')
      const ant: P2[] = [[sd * 1.4, -13], [sd * 3.6, -17.6], [sd * 8, -20], [sd * 12.6, -18.4], [sd * 16, -12], [sd * 18, -3], [sd * 19, 7]]
      line(c, blob(ant, false), 0.6, legCol)
      line(c, blob(ant.slice(3), false), 0.45, dark)
      for (const [ax, ay] of [ant[1], ant[2], ant[3]]) fill(c, oval(ax, ay, 0.45), alpha(dark, 0.7))
    }
  }, s)
}

/** Павутинний кліщ: 8 ніжок, жовтувато-прозоре тільце з двома темними плямами з боків, довгі щетинки. red — осіння червона самиця */
export function spiderMite(c: Ctx, x: number, y: number, rot: number, s = 1, red = false) {
  at(c, x, y, rot, () => {
    const col = red ? '#d0573e' : '#d3cf86'
    const legCol = red ? '#e9a07c' : '#ece5b6'
    const shape = sym([[0, -6.8], [3.6, -5.6], [5.6, -2], [6, 2.4], [4.8, 6.4], [2.4, 8.4], [0, 8.8]])
    dropShadow(c, shape, 1.6, 1, 0.4)
    for (const sd of [-1, 1]) {
      const L = (pts: P2[]) => pts.map(([a, b]) => [a * sd, b] as P2)
      leg(c, L([[3.2, -4.6], [6.6, -9], [8.6, -13.4], [9.4, -17.6]]), 0.8, legCol, { taper: 0.5 })
      leg(c, L([[4.6, -2.4], [9, -4], [12.6, -6.6], [15.6, -7.6]]), 0.8, legCol, { taper: 0.5 })
      leg(c, L([[5, 1.6], [9.4, 3.6], [12.6, 6.4], [14.8, 8.6]]), 0.8, legCol, { taper: 0.5 })
      leg(c, L([[3.8, 4.8], [7, 8.6], [9, 12.6], [10, 16.4]]), 0.8, legCol, { taper: 0.5 })
      // Волоски на ніжках
      hairs(c, L([[7.4, -10.6], [10.6, -5.2], [10.8, 4.6], [8, 10.4]]).map(([a, b]) => [a, b, out(sd, b < 0 ? -0.9 : 0.6), 1.4] as const), 0.18, 'rgba(255,255,240,.8)')
    }
    // Ротовий апарат
    fill(c, oval(0, -7.4, 1.6, 1.6), shade(col, 0.15))
    body(c, shape, col, [0, 1, 6, 8], {
      gloss: 0.8,
      dark: 0.5,
      detail: () => {
        // Дві темні плями — їжа в кишечнику, просвічує з боків
        for (const sd of [-1, 1]) {
          const p = blob([[sd * 1.6, -1.6], [sd * 4.4, -2.6], [sd * 5.8, 0.6], [sd * 5, 4.8], [sd * 2.6, 4.2], [sd * 2, 1.4]])
          fill(c, p, red ? 'rgba(80,20,15,.45)' : 'rgba(52,48,22,.82)')
          const q = random(sd + 4)
          for (let i = 0; i < 6; i++) fill(c, oval(sd * (2.6 + q() * 2.6), -1 + q() * 4.6, 0.5), 'rgba(30,28,12,.6)')
        }
      },
    })
    // Червоні очні цятки й довгі щетинки на спинці
    for (const sd of [-1, 1]) {
      fill(c, oval(sd * 4.3, -4, 0.6), '#b0231c')
      hairs(c, [[sd * 1.6, -4, out(sd, -1.4), 3], [sd * 2.6, -1, out(sd, -0.2), 3.2], [sd * 2.4, 3, out(sd, 0.5), 3.4], [sd * 1.8, 6.4, out(sd, 1.2), 3]], 0.2, 'rgba(255,255,245,.9)')
    }
  }, s)
}

/** Тверда опукла бляшка щитівки (несправжня щитівка): блискуча, бура, з плямками й світлішим краєм. young — пласка напівпрозора личинка */
export function scaleInsect(c: Ctx, x: number, y: number, rot: number, s = 1, color = '#8b5a2e', young = false, seed = 2) {
  at(c, x, y, rot, () => {
    const [rx, ry] = [7, 9.6]
    const shape = oval(0, 0, rx, ry)
    const q = random(seed)
    if (!young) dropShadow(c, shape, 2.4, 1.6, 0.55)
    fill(c, oval(0, 0, rx + 0.8, ry + 0.8), alpha(tint(color, 0.35), young ? 0.4 : 0.7))
    body(c, shape, young ? tint(color, 0.55) : color, [0, 0, rx, ry], {
      gloss: young ? 0.35 : 0.8,
      dark: young ? 0.3 : 0.55,
      rim: 0.45,
      detail: () => {
        // Мармурові плямки й гребінь посередині
        for (let i = 0; i < 26; i++) fill(c, oval((q() - 0.5) * rx * 1.8, (q() - 0.5) * ry * 1.8, 0.6 + q() * 1.4, 0.5 + q(), q() * 3), alpha(q() < 0.5 ? shade(color, 0.5) : tint(color, 0.4), 0.35))
        line(c, poly([[0, -ry * 0.8], [0, ry * 0.8]], false), 1.2, alpha(tint(color, 0.45), young ? 0.3 : 0.5))
        line(c, oval(0, 0, rx * 0.78, ry * 0.82), 1, alpha(shade(color, 0.6), 0.25))
        if (young) for (const sd of [-1, 1]) fill(c, oval(sd * 2, -ry * 0.62, 0.5), 'rgba(80,30,20,.6)')
      },
    })
  }, s)
}

/** Трипс: вузький і видовжений, 8-членикові вусики, крила-стрічки з довгою торочкою; черевце загострене. rest — крила складені вздовж спинки */
export function thrips(c: Ctx, x: number, y: number, rot: number, s = 1, o: { rest?: boolean; larva?: boolean } = {}) {
  const { rest = false, larva = false } = o
  at(c, x, y, rot, () => {
    const col = larva ? '#f0dc8a' : '#c99a4e'
    const legCol = larva ? '#f3e3a4' : '#d9b46e'
    const shape = sym(larva
      ? [[0, -14.2], [1.6, -13.6], [2.2, -11], [3, -8], [3.6, -2], [3.6, 5], [2.8, 10.6], [1.2, 14.4], [0, 15.4]]
      : [[0, -15], [1.7, -14.6], [2.2, -11.6], [3.2, -10.6], [3.4, -7.4], [3.9, -5.6], [4.1, -0.6], [4, 3], [3.6, 8.4], [2.6, 12.4], [1.1, 15.6], [0, 17.4]])
    dropShadow(c, shape, 1.8, 1.2, 0.45)
    for (const sd of [-1, 1]) {
      const L = (pts: P2[]) => pts.map(([a, b]) => [a * sd, b] as P2)
      leg(c, L([[2.6, -9.4], [5.4, -10.8], [6.6, -13.4], [7, -14.6]]), 0.85, legCol, { taper: 0.6 })
      leg(c, L([[3.6, -4.4], [6.4, -4.4], [8, -2], [8.6, -0.6]]), 0.85, legCol, { taper: 0.6 })
      leg(c, L([[3.8, -1], [6.4, 1.6], [7.4, 5], [7.8, 6.4]]), 0.85, legCol, { taper: 0.6 })
      // Вусики з восьми члеників, уперед
      beads(c, L([[0.9, -14.6], [1.8, -17.4], [3, -20.6], [4.4, -23.6]]), 8, 0.75, 0.5, larva ? '#e6cf86' : '#a77a3e', '#5a3c1c')
    }
    body(c, shape, col, [0, 0, 4, 16], {
      gloss: 0.7,
      dark: 0.55,
      detail: () => {
        // Смужки на члениках черевця
        for (let i = 0; i < 9; i++) {
          const yy = -0.6 + i * 1.9
          fill(c, new Path2D(`M-6,${yy} Q0,${yy + 1} 6,${yy} V${yy + 0.9} Q0,${yy + 1.9} -6,${yy + 0.9} Z`), alpha(larva ? '#c9ab5a' : '#6b4520', larva ? 0.35 : 0.55))
        }
        if (!larva) fill(c, oval(0, -12.4, 2.4, 2.6), alpha('#7a5428', 0.4))
      },
    })
    for (const sd of [-1, 1]) {
      fill(c, oval(sd * 1.65, -13, 0.9, 1.15), glow(c, sd * 1.65 - 0.3, -13.3, 1.1, '#a03a32', '#561414', '#2a0808'))
      fill(c, oval(sd * 1.5, -13.4, 0.25), 'rgba(255,255,255,.8)')
    }
    if (larva) return
    // Крила: вузькі стрічки, задній край — довга торочка з війок
    for (const [sd, front] of [[-1, false], [1, false], [-1, true], [1, true]] as const) {
      const a = rest ? sd * (front ? 0.06 : 0.1) : sd * (front ? 0.34 : 0.5)
      at(c, sd * 2, front ? -6.4 : -3.6, -a, () => {
        const len = front ? 20 : 18
        for (let i = 3; i <= len; i += 0.75) {
          const hp = new Path2D()
          const out = rest ? 0.4 : 1
          hp.moveTo(sd * 0.5, i)
          hp.quadraticCurveTo(sd * 2.2 * out, i + 1.2, sd * 3.8 * out, i + 2.8)
          line(c, hp, 0.16, 'rgba(70,58,48,.7)')
          const hp2 = new Path2D()
          hp2.moveTo(-sd * 0.5, i + 0.3)
          hp2.lineTo(-sd * 1.4, i + 1.4)
          line(c, hp2, 0.14, 'rgba(70,58,48,.55)')
        }
        const strip = new Path2D(`M-0.7,0 Q-1,${len * 0.6} 0,${len} Q1,${len * 0.6} 0.7,0 Z`)
        fill(c, strip, front ? 'rgba(150,120,90,.55)' : 'rgba(190,170,140,.45)')
        line(c, strip, 0.25, 'rgba(70,52,38,.6)')
      })
    }
  }, s)
}

/** Білокрилка зверху: крила складені «дашком», майже плоско, вкриті білою восковою пудрою; червоні очі, жовтуваті ніжки */
export function whitefly(c: Ctx, x: number, y: number, rot: number, s = 1, seed = 1) {
  at(c, x, y, rot, () => {
    const q = random(seed)
    const legCol = '#eadb9a'
    for (const sd of [-1, 1]) {
      const L = (pts: P2[]) => pts.map(([a, b]) => [a * sd, b] as P2)
      leg(c, L([[1.6, -4], [4.6, -5.4], [6, -7.6]]), 0.55, legCol, { taper: 0.6 })
      leg(c, L([[2, -2], [5.6, -1.4], [7.2, 0.4]]), 0.55, legCol, { taper: 0.6 })
      leg(c, L([[2, 0], [5, 2.6], [6.2, 4.8]]), 0.55, legCol, { taper: 0.6 })
      leg(c, L([[1, -8.6], [2.4, -11], [4.2, -12.4], [5.6, -12.8]]), 0.4, '#e8dfb4', { taper: 0.7, joints: false })
    }
    // Голова й груди трохи видно спереду
    body(c, sym([[0, -9.6], [1.8, -9.2], [2.6, -7], [2.4, -4.6], [0, -4]]), '#f0dc8c', [0, -7, 2.6, 3], { gloss: 0.4, dark: 0.4 })
    for (const sd of [-1, 1]) {
      fill(c, oval(sd * 1.9, -8.4, 0.75, 0.9), '#8a2620')
      fill(c, oval(sd * 2.2, -7.1, 0.55, 0.6), '#8a2620')
    }
    // Крила дашком: ліве світліше, праве в тіні
    for (const sd of [-1, 1]) {
      const wing = new Path2D(`M0,-6.6 C${sd * 3.6},-7.4 ${sd * 6.2},-4 ${sd * 6.4},2 C${sd * 6.4},8 ${sd * 3.6},12.6 0,13 Z`)
      dropShadow(c, wing, 1.6, 1.1, 0.35)
      fill(c, wing, sd < 0 ? '#fbfbf7' : '#e6e6e4')
      inside(c, wing, () => {
        fill(c, box(-8, -8, 16, 22), glow(c, sd * 2, -1, 10, sd < 0 ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.4)', 'rgba(255,255,255,0)', 'rgba(150,150,160,.35)'))
        for (let i = 0; i < 60; i++) fill(c, oval(sd * q() * 6.4, -6 + q() * 18, 0.22 + q() * 0.3), q() < 0.7 ? 'rgba(255,255,255,.95)' : 'rgba(170,170,180,.4)')
        line(c, new Path2D(`M${sd * 0.6},-5.6 Q${sd * 3.6},0 ${sd * 3},8`), 0.3, 'rgba(170,170,175,.55)')
      })
      line(c, wing, 0.3, 'rgba(140,140,150,.6)')
    }
    line(c, poly([[0, -6.4], [0, 12.8]], false), 0.35, 'rgba(150,150,160,.7)')
  }, s)
}

/** Личинка білокрилки на звороті листка: пласка напівпрозора лусочка з восковою торочкою */
export function whiteflyNymph(c: Ctx, x: number, y: number, rot: number, s = 1, pupa = false) {
  at(c, x, y, rot, () => {
    const shape = oval(0, 0, 3.4, 4.6)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283
      line(c, poly([[Math.cos(a) * 3.2, Math.sin(a) * 4.4], [Math.cos(a) * (pupa ? 5.2 : 4.1), Math.sin(a) * (pupa ? 6.4 : 5.2)]], false), 0.18, 'rgba(255,255,250,.9)')
    }
    body(c, shape, pupa ? '#ece7b8' : '#d9e3b0', [0, 0, 3.4, 4.6], { gloss: 0.6, dark: 0.3, edge: 0.3 })
    fill(c, oval(0, 0.6, 1.8, 2.6), 'rgba(240,215,120,.35)')
    if (pupa) for (const sd of [-1, 1]) fill(c, oval(sd * 1.4, -2.6, 0.4), '#a3261e')
  }, s)
}

/** Мушка-сциарида збоку, головою ліворуч: темна, тендітна, з довгими ніжками й вусиками-намистинками, крила з Y-подібною жилкою */
export function fungusGnat(c: Ctx, x: number, y: number, rot: number, s = 1) {
  at(c, x, y, rot, () => {
    const dark = '#37333a'
    const legCol = '#5b5056'
    // Далекі ніжки — блідіші
    for (const p of [[[-1, 3], [-4, 7], [-9, 12], [-12, 18]], [[2, 3.6], [3.4, 8], [2.6, 13], [3.4, 18.6]], [[4, 3.6], [8, 7.6], [13, 12], [16.6, 17.6]]] as P2[][]) leg(c, p, 0.6, mix(legCol, '#b9b2a8', 0.4), { taper: 0.6, joints: false })
    const abdomen = blob([[3.4, -2.6], [9, -3], [15, -1.8], [20, 1.2], [23.4, 4.4], [22.6, 6.4], [18, 5.6], [12, 4.8], [6, 4.2], [3, 3]])
    dropShadow(c, abdomen, 2, 1, 0.3)
    body(c, abdomen, '#3f3a40', [13, 1.5, 10, 4.5], {
      gloss: 0.5,
      dark: 0.6,
      detail: () => {
        for (let i = 0; i < 7; i++) line(c, poly([[6 + i * 2.6, -4], [5 + i * 2.6, 6]], false), 0.5, 'rgba(140,130,140,.55)')
      },
    })
    // Крила: прозорі, дымчасті, з райдужним полиском
    const wing = new Path2D('M1,-3 C7,-8 18,-8.6 25,-4.4 C27,-2.6 25.6,-0.4 22,0.2 C14,1 6,0 1,-3 Z')
    fill(c, wing, 'rgba(205,210,220,.22)')
    inside(c, wing, () => {
      fill(c, box(0, -10, 28, 12), glow(c, 13, -5, 10, 'rgba(255,190,230,.18)', 'rgba(170,255,220,.14)', 'rgba(255,255,255,0)'))
      line(c, new Path2D('M1,-3 C7,-7.6 16,-8.4 24.6,-5'), 0.7, 'rgba(60,55,60,.85)')
      line(c, new Path2D('M3,-3 Q10,-4.6 14,-4.4 M14,-4.4 Q19,-6.4 24,-5 M14,-4.4 Q19,-2.6 23.4,-1'), 0.35, 'rgba(70,65,75,.8)')
      line(c, new Path2D('M5,-1.8 Q12,-0.6 20,0.4'), 0.3, 'rgba(70,65,75,.6)')
    })
    line(c, wing, 0.3, 'rgba(70,65,75,.45)')
    // Груди горбиком
    const thorax = blob([[-5, 1], [-4.4, -3], [-0.4, -5.4], [4, -3.8], [5.4, 0.4], [3, 4], [-3, 4]])
    body(c, thorax, dark, [0, -0.5, 5.4, 4.8], { gloss: 0.9, dark: 0.7 })
    fill(c, oval(4, -1.6, 0.7), '#d9d0c4')
    // Ближні ніжки: довгі кульшові членики, тонкі гомілки
    for (const p of [[[-2.6, 3.4], [-4, 7.6], [-8.6, 11.6], [-13.6, 18.4], [-15.4, 19]], [[0.6, 3.6], [1, 8.4], [-0.6, 13.4], [-1.6, 19.2], [-3, 19.6]], [[3, 3.6], [6.4, 8.4], [10.6, 13.2], [14, 19.4], [15.6, 19.8]]] as P2[][]) leg(c, p, 0.8, legCol, { taper: 0.45 })
    // Голова з великим чорним оком
    body(c, oval(-6.8, 0.6, 2.7, 2.6), '#2c282d', [-6.8, 0.6, 2.7, 2.6], { gloss: 0.4 })
    body(c, oval(-7.2, 0.2, 2.1, 2.3), '#141114', [-7.2, 0.2, 2.1, 2.3], { gloss: 1, rim: 0.5 })
    leg(c, [[-8.4, 2.4], [-9.6, 3.6]], 0.6, legCol, { joints: false })
    beads(c, [[-8.6, -1.6], [-11.6, -5.4], [-14.6, -10.2], [-15.6, -15.2]], 15, 0.65, 0.42, '#4a4248', '#1e1a1e')
    beads(c, [[-8, -2], [-10, -6.4], [-11.6, -11.4], [-11.4, -16]], 15, 0.55, 0.36, '#5c5258', '#2a252a')
  }, s)
}

/** Личинка сциариди в ґрунті: видовжена молочно-прозора, крізь шкіру темніє кишечник, голівка чорна блискуча */
export function gnatLarva(c: Ctx, pts: readonly P2[], w = 2.2) {
  const p = blob(pts, false)
  ghost(c, 'rgba(10,6,4,.6)', 1.6, () => line(c, p, w + 0.6, '#000'), 0.6, 0.9)
  line(c, p, w, 'rgba(236,230,214,.92)')
  line(c, p, w * 0.32, 'rgba(110,80,60,.55)')
  c.save()
  c.translate(-w * 0.22, -w * 0.22)
  line(c, p, w * 0.25, 'rgba(255,255,255,.8)')
  c.restore()
  for (let i = 1; i < pts.length - 1; i++) fill(c, oval(pts[i][0], pts[i][1], w * 0.52, w * 0.18, Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]) + Math.PI / 2), 'rgba(170,150,130,.35)')
  const [hx, hy] = pts[0]
  const [nx, ny] = pts[1]
  const a = Math.atan2(hy - ny, hx - nx)
  at(c, hx, hy, a, () => {
    body(c, oval(0.4, 0, w * 0.62, w * 0.5), '#17110f', [0.4, 0, w * 0.62, w * 0.5], { gloss: 1, rim: 0.4 })
  })
}

/** Довгоносик зверху: матово-чорний, грушоподібний, з жовтуватими цятками волосків, короткий широкий хоботок, колінчасті вусики з булавою */
export function weevil(c: Ctx, x: number, y: number, rot: number, s = 1) {
  at(c, x, y, rot, () => {
    const col = '#2a2522'
    const legCol = '#2f2926'
    for (const sd of [-1, 1]) {
      // Ніжки короткі й міцні: від основи — 0,75 довжини
      const L = (pts: P2[]) => pts.map(([a, b]) => [(pts[0][0] + (a - pts[0][0]) * 0.75) * sd, pts[0][1] + (b - pts[0][1]) * 0.75] as P2)
      leg(c, L([[3.6, -7], [8.6, -9.4], [11.6, -14.6], [12.4, -18.4], [13.6, -19.6]]), 1.7, legCol, { tip: '#5a4232', taper: 0.42 })
      leg(c, L([[5.6, -2.6], [11, -1.6], [15, 2], [17, 3.4], [18.6, 3.6]]), 1.7, legCol, { tip: '#5a4232', taper: 0.42 })
      leg(c, L([[6.6, 3], [12, 7.6], [14.4, 13.6], [15.6, 17.4], [16.4, 19]]), 1.75, legCol, { tip: '#5a4232', taper: 0.42 })
    }
    const elytra = sym([[0, -4.2], [5, -3.8], [8, -0.6], [9.4, 5.6], [8.6, 12.6], [5.6, 18.2], [2, 20.4], [0, 20.6]])
    const prono = sym([[0, -11.6], [3.4, -11], [4.8, -8.2], [4.8, -5], [3.6, -3.4], [0, -3.2]])
    const head = sym([[0, -16.6], [3, -16.4], [3.4, -14.8], [3, -13.6], [3.2, -12.4], [2.8, -11], [0, -10.8]])
    dropShadow(c, elytra, 2.4, 1.6, 0.55)
    dropShadow(c, prono, 2, 1.2, 0.45)
    const q = random(4)
    body(c, elytra, col, [0, 8, 9.4, 13], {
      gloss: 0.2,
      dark: 0.75,
      rim: 0.25,
      detail: () => {
        // Ряди ямок і пасма жовтуватих волосків
        for (let r = 1; r <= 4; r++)
          for (const sd of [-1, 1])
            for (let i = 0; i < 16; i++) {
              const t = i / 15
              const yy = -3 + t * 22
              const half = 9.2 * Math.sin(Math.PI * (0.18 + t * 0.78))
              fill(c, oval(sd * half * (r / 5), yy, 0.35), 'rgba(0,0,0,.55)')
              fill(c, oval(sd * half * (r / 5) - 0.2, yy - 0.25, 0.22), 'rgba(160,150,140,.35)')
            }
        for (let i = 0; i < 16; i++) {
          const [cx, cy] = [(q() - 0.5) * 15, -1 + q() * 19]
          for (let k = 0; k < 5; k++) fill(c, oval(cx + (q() - 0.5) * 1.6, cy + (q() - 0.5) * 1.6, 0.32), alpha('#d2ad5a', 0.75 + q() * 0.25))
        }
        line(c, poly([[0, -4], [0, 21]], false), 0.45, 'rgba(0,0,0,.6)')
      },
    })
    body(c, prono, col, [0, -7.4, 4.8, 4.2], {
      gloss: 0.15,
      detail: () => {
        for (let i = 0; i < 70; i++) {
          const [gx, gy] = [(q() - 0.5) * 9.6, -11.6 + q() * 8.4]
          fill(c, oval(gx, gy, 0.42), 'rgba(110,100,92,.45)')
          fill(c, oval(gx + 0.15, gy + 0.2, 0.3), 'rgba(0,0,0,.5)')
        }
      },
    })
    body(c, head, '#2e2825', [0, -13.8, 3.2, 3],{
      gloss: 0.25,
      detail: () => {
        for (let i = 0; i < 26; i++) fill(c, oval((q() - 0.5) * 6, -16.4 + q() * 5.6, 0.3), 'rgba(130,118,104,.5)')
        line(c, poly([[0, -16.4], [0, -12.4]], false), 0.4, 'rgba(0,0,0,.6)')
      },
    })
    for (const sd of [-1, 1]) {
      body(c, oval(sd * 2.5, -12.4, 0.85, 1), '#120e0c', [sd * 2.5, -12.4, 0.85, 1], { gloss: 0.8 })
      // Вусики: довгий перший членик назад, «лікоть», далі намистинки й булава
      leg(c, [[sd * 2.8, -15.6], [sd * 5, -13.8], [sd * 6.6, -12.4]], 0.7, '#3e3430', { joints: false, taper: 0.8 })
      beads(c, [[sd * 6.6, -12.4], [sd * 8.4, -14.8], [sd * 9.6, -17.2]], 7, 0.45, 0.42, '#4e423b', '#201a17')
      at(c, sd * 10.2, -18.4, sd * 0.5, () => body(c, oval(0, 0, 0.9, 1.6), '#4d4038', [0, 0, 0.9, 1.6], { gloss: 0.3 }))
    }
  }, s)
}

/** Личинка довгоносика: безнога, пухка, вигнута літерою «С», кремово-біла зі світло-бурою голівкою */
export function weevilGrub(c: Ctx, x: number, y: number, rot: number, s = 1) {
  at(c, x, y, rot, () => {
    const R = 7.6
    const pts: { x: number; y: number; nx: number; ny: number; w: number }[] = []
    const N = 26
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const a = -0.7 + t * 4.3
      const w = 3.2 + Math.sin(Math.PI * Math.min(1, t * 1.15)) * 1.6 - t * 0.6
      pts.push({ x: Math.cos(a) * R, y: Math.sin(a) * R, nx: Math.cos(a), ny: Math.sin(a), w })
    }
    const outline = new Path2D()
    pts.forEach((p, i) => (i ? outline.lineTo(p.x + p.nx * p.w, p.y + p.ny * p.w) : outline.moveTo(p.x + p.nx * p.w, p.y + p.ny * p.w)))
    const end = pts[pts.length - 1]
    outline.arc(end.x, end.y, end.w, Math.atan2(end.ny, end.nx), Math.atan2(end.ny, end.nx) + Math.PI)
    for (let i = pts.length - 1; i >= 0; i--) outline.lineTo(pts[i].x - pts[i].nx * pts[i].w, pts[i].y - pts[i].ny * pts[i].w)
    outline.closePath()
    dropShadow(c, outline, 2.4, 1.4, 0.55)
    body(c, outline, '#f1e6cc', [0, 0, R + 4, R + 4], {
      gloss: 0.5,
      dark: 0.5,
      detail: () => {
        // Складки на кожному члениковi
        for (let i = 1; i < pts.length - 1; i += 2) {
          const p = pts[i]
          const fold = new Path2D()
          fold.moveTo(p.x + p.nx * p.w * 1.1, p.y + p.ny * p.w * 1.1)
          fold.quadraticCurveTo(p.x + p.ny * 0.8, p.y - p.nx * 0.8, p.x - p.nx * p.w * 1.1, p.y - p.ny * p.w * 1.1)
          line(c, fold, 0.5, 'rgba(160,130,90,.55)')
          fill(c, oval(p.x + p.nx * p.w * 0.6, p.y + p.ny * p.w * 0.6, 0.9, 0.5, Math.atan2(p.ny, p.nx)), 'rgba(255,255,255,.35)')
        }
        line(c, blob(pts.map((p) => [p.x - p.nx * 0.6, p.y - p.ny * 0.6] as P2), false), 1.1, 'rgba(150,120,80,.25)')
      },
    })
    // Голівка
    const h = pts[0]
    at(c, h.x + h.ny * 2.2, h.y - h.nx * 2.2, Math.atan2(h.ny, h.nx), () => {
      body(c, oval(0, 0, 3.4, 3), '#b97a43', [0, 0, 3.4, 3], { gloss: 0.9, rim: 0.4 })
      for (const sd of [-1, 1]) fill(c, oval(sd * 1.1, -2.6, 0.9, 0.7, sd * 0.4), '#4a2a16')
      line(c, new Path2D('M-1.6,-1.2 Q0,-0.4 1.6,-1.2'), 0.4, 'rgba(90,50,20,.7)')
    })
  }, s)
}
