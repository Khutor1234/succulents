import type { PlantLook } from '../look'
import type { PlantCondition } from '../plantArtTypes'
import { alpha, clamp, type Ctx, INK, lerp, lightness, mix, oval, type P2, random } from './ink'
import { bright, deep, liven } from './plantColor'
import { along, curve, dist, frill, N, PROFILE, RAD, ribbon, shapeLeaf, trace, type LeafSpec } from './plantShape'

const CX = 60

/*
 * Рослина як художник: тримає кольори й стан, малює листок (тінь від сусідів, об'єм, рум'янець, край, візерунок,
 * відблиск, контур), намистинку, розетку й стебло.
 */
export class Plant {
  g: Ctx
  look: PlantLook
  s: PlantCondition
  /** Випадковість будови й окремо — дрібного розпису: примірка дає ту саму рослину */
  r: () => number
  d: () => number
  /** Точок екрана в одиниці малюнка */
  px: number
  body: string
  edge: string
  varieg: string
  blush: string
  /** Основна товщина контуру */
  w: number
  /** Спільний контур усієї рослини — для товстої зовнішньої лінії */
  sil = new Path2D()
  /** Місця на видимих листках — для шкідників */
  spots: { p: P2; side: P2; r: number }[] = []
  /** Лише приміряти, чи вміститься: рахувати місце, не малюючи */
  dry = false
  /** Найлівіша, найправіша й найвища точки — щоб рослина вміщалась у малюнок */
  box = [CX, CX, 100]

  constructor(g: Ctx, look: PlantLook, s: PlantCondition, seed: number, px: number) {
    this.g = g
    this.look = look
    this.s = s
    this.r = random(seed)
    this.d = random(seed + 77)
    this.px = px
    this.w = clamp(0.74 / px, 0.5, 0.95)
    const st = s.stress
    this.blush = this.tone(liven(look.stress))
    // Густий пушок сріблить листя; дрібний малюнок — трохи світліший, бо ліній на ньому густіше
    const pale = mix(liven(look.color, look.farina), '#ffffff', look.fuzz > 2 ? 0.16 : 0)
    this.body = this.tone(mix(px < 1.2 ? bright(pale, 0.12) : pale, liven(look.stress), st * 0.26))
    this.varieg = this.tone(mix(liven(look.variegationColor), '#fff3cf', 0.35))
    this.edge = this.tone(mix(liven(look.edge), liven(look.stress), st * 0.5))
  }

  /** Загальний стан у кольорі: бліда без світла, тьмяна від посухи, бура — загинула */
  tone(c: string) {
    const { s } = this
    let x = mix(c, '#dcec9a', s.stretch * 0.42)
    x = mix(x, '#b98f63', s.dry * 0.38)
    if (s.dead) x = mix(x, lightness(c) > 0.5 ? '#b08a5e' : '#7d5b40', 0.86)
    return x
  }
  reach(x: number, y: number) {
    this.box = [Math.min(this.box[0], x), Math.max(this.box[1], x), Math.min(this.box[2], y)]
  }
  rand(a: number, b: number) {
    return lerp(a, b, this.r())
  }
  private vary(a: number, b: number) {
    return lerp(a, b, this.d())
  }
  /** Темний теплий контур у колір речі */
  ink(c: string) {
    return mix(deep(c, 0.92), INK, 0.42)
  }
  fill(path: Path2D, paint: string | CanvasGradient) {
    if (this.dry) return
    this.g.fillStyle = paint
    this.g.fill(path)
  }
  stroke(path: Path2D, width: number, paint: string | CanvasGradient) {
    if (this.dry) return
    this.g.strokeStyle = paint
    this.g.lineWidth = width
    this.g.stroke(path)
  }
  private ramp(a: P2, b: P2, stops: [number, string][]) {
    const l = this.g.createLinearGradient(a[0], a[1], b[0], b[1])
    for (const [at, c] of stops) l.addColorStop(at, c)
    return l
  }
  /** М'яка тінь речі на все, що вже намальовано під нею */
  under(path: Path2D, size: number, strength = 1) {
    const { g } = this
    g.save()
    g.globalCompositeOperation = 'source-atop'
    g.translate(size * 0.18, size * 0.42)
    const steps = this.px > 1.8 ? 4 : 2
    for (let i = steps; i > 0; i--) this.stroke(path, (size * 2 * i) / steps, `rgba(38,20,62,${((this.px < 1.2 ? 0.17 : 0.26) * strength) / steps})`)
    g.restore()
  }

  /** Один листок з усіма ознаками */
  leaf(spec: LeafSpec) {
    const { g, look, s, d: r, px, w } = this
    const f = PROFILE[look.leaf]
    const soggy = s.soggy > 0.05 && spec.age > 1 - s.soggy * 0.5
    const rotten = s.rot > 0.05 && spec.age > 1 - s.rot * 0.5
    const healthy = !soggy && !rotten
    const q = healthy ? spec : { ...spec, e0: spec.e0 - 0.2, e1: spec.e1 - 0.5 }
    const { left, right, mid, half, facing } = shapeLeaf(q, look, (1 - s.dry * 0.34) * (s.dead ? 0.6 : 1))
    const n = N
    const tip = mid[n]
    for (const [x, y] of [left[4], right[4], tip]) this.reach(x, y)
    if (this.dry) return
    const tube = look.leaf === 'tube'
    // Дрібний на екрані — без дрібниць
    const big = q.len * px
    const fine = big > 33
    const before = mid[n - 2]
    const tl = dist(before, tip) || 1
    const ta: P2 = [(tip[0] - before[0]) / tl, (tip[1] - before[1]) / tl]

    // ---- Контур
    const sharp = f.sharp || (look.tip > 0 && !f.solid)
    const ext = sharp ? q.len * (f.sharp ? 0.015 : 0.03) * (1 + look.tip) : 0
    const point: P2 = [tip[0] + ta[0] * ext, tip[1] + ta[1] * ext]
    const path = new Path2D()
    path.moveTo(left[0][0], left[0][1])
    let folds: [P2, P2][] = []
    if (look.ruffle && !f.solid && big > 7) {
      const z = frill([...left.slice(0, n), tip, ...right.slice(0, n).reverse()], half * (0.07 + look.ruffle * 0.035), half * [0, 0.9, 0.74, 0.6][look.ruffle], r)
      trace(path, z.out)
      folds = z.folds
    } else if (tube) {
      trace(path, left)
      path.lineTo(right[n][0], right[n][1])
      trace(path, [...right].reverse())
    } else if (sharp) {
      trace(path, [...left.slice(0, n), point])
      trace(path, [point, ...right.slice(0, n).reverse()])
    } else trace(path, [...left.slice(0, n), tip, ...right.slice(0, n).reverse()])
    path.closePath()
    this.sil.addPath(path)

    // ---- Кольори
    const lit = q.lit ?? 0
    let c = this.body
    if (q.age < 0.34) c = lightness(c) < 0.3 ? mix(c, '#8fa04e', (0.34 - q.age) * 0.9) : bright(c, (0.34 - q.age) * 0.55)
    if (soggy) c = mix(c, '#e8c84a', 0.5 + s.soggy * 0.3)
    if (rotten) c = mix(c, '#4a3022', 0.8)
    c = lit > 0 ? bright(c, lit * 0.16) : deep(c, -lit * 0.22)
    const dark = lightness(c) < 0.34
    const rim = look.variegation === 'margin' && healthy ? this.varieg : c
    const ink = this.ink(mix(rim, look.edgeWidth && healthy ? this.edge : rim, 0.5))
    const light = look.farina > 1 ? '#f4f8ff' : dark ? mix(c, '#ffd9d0', 0.5) : bright(rim, 1)
    const shadow = look.farina > 1 ? mix(deep(c, 1), '#463a8c', 0.32) : deep(c, 1)

    // ---- Тінь під листком і товщина знизу
    g.lineJoin = 'round'
    g.lineCap = 'round'
    this.under(path, clamp(half * 0.5, 1.2, 4.6))
    const thick = fine && !f.solid ? clamp(half * 0.11, 0.5, 1.5) : 0
    g.save()
    g.translate(thick ? 0.15 : w * 0.28, thick || w * 0.4)
    if (thick) this.fill(path, deep(rim, 0.42))
    this.stroke(path, w * (thick ? 1 : 1.1), ink)
    g.restore()

    // ---- Основа: від темної глибини до світлого кінця
    const root: P2 = dist(mid[0], tip) < half * 0.8 ? [mid[0][0], mid[0][1] + half * 0.5] : mid[0]
    const st = s.stress * (q.age < 0.34 ? 0.7 : 1)
    const margin = healthy && look.variegation === 'margin'
    const flush = healthy ? clamp(margin ? st * 0.7 : 0.16 + look.tip * 0.05 + st * 0.75) : 0
    const paint = (col: string) =>
      this.ramp(
        root,
        point,
        rotten
          ? [[0, '#1c1210'], [0.5, deep(c, 0.5)], [1, mix(c, '#a07a3c', 0.5)]]
          : soggy
            ? [[0, mix(c, '#8a5a1e', 0.5)], [0.5, bright(c, 0.35)], [1, mix(c, '#c08a34', 0.35)]]
            : [
                [0, deep(col, dark ? 0.6 : 0.72)],
                [0.28, deep(col, dark ? 0.22 : 0.3)],
                [0.58, mix(col, this.blush, clamp(st - 0.35) * 0.8)],
                [0.86, mix(bright(col, dark ? 0.14 : 0.2), this.blush, flush * 0.75)],
                [1, mix(bright(col, 0.1), this.blush, flush)],
              ],
      )
    const base = paint(c)
    if (soggy) g.globalAlpha = 0.93
    this.fill(path, margin ? paint(this.varieg) : base)
    g.globalAlpha = 1

    /** Точка листка: j — уздовж (0..n), k — поперек (-1..1) */
    const at = (j: number, k: number): P2 => {
      const i = Math.min(n - 1, Math.floor(j))
      const side = k < 0 ? left : right
      return along(along(mid[i], side[i], Math.abs(k)), along(mid[i + 1], side[i + 1], Math.abs(k)), j - i)
    }
    const strand = (j0: number, j1: number, k0: number, k1 = k0) => [0, 0.25, 0.5, 0.75, 1].map((t) => at(lerp(j0, j1, t), lerp(k0, k1, t)))
    /** Мазок уздовж листка від k0 до k1, загострений на кінцях */
    const daub = (j0: number, j1: number, k0: number, k1: number) => {
      const m = (k0 + k1) / 2
      const open = [0.6, 1, 1, 1, 0.72, 0]
      const row = (k: number) => open.map((o, i) => at(lerp(j0, j1, i / 5), lerp(m, k, o)))
      return ribbon(row(k0), row(k1))
    }

    g.save()
    g.clip(path)

    // ---- Варієгатність — мазками
    if (healthy && look.variegation !== 'none') {
      const v = paint(this.varieg)
      if (look.variegation === 'streaks') {
        if (r() < 0.2) this.fill(r() < 0.5 ? daub(0, n, -1.1, 0) : daub(0, n, 0, 1.1), v)
        else
          for (let i = fine ? 5 : 3; i > 0; i--) {
            const k = this.vary(-0.95, 0.85)
            this.fill(daub(this.vary(0, 1.5), this.vary(n - 2, n), k, k + this.vary(0.08, 0.34)), v)
          }
      } else {
        const p = margin ? base : v
        g.globalAlpha = 0.45
        this.fill(daub(0, n - 0.9, -0.62, 0.62), p)
        g.globalAlpha = 1
        this.fill(daub(0, n - 1.4, -0.46, 0.46), p)
        if (fine) for (const k of [-0.52, -0.32, 0.08, 0.28]) this.fill(daub(0, n - this.vary(1, 2), k, k + 0.26), p)
      }
    }

    // ---- Об'єм: світлий бік і тінь
    const sun = (left[4][0] - right[4][0]) * 0.6 + (left[4][1] - right[4][1]) * 0.8 < 0 ? -1 : 1
    const a0 = at(4, sun)
    const a1 = at(4, -sun)
    if (dist(a0, a1) > 0.6)
      this.fill(path, this.ramp(a0, a1, [[0, alpha(light, dark ? 0.34 : 0.46)], [0.36, alpha(light, 0)], [0.58, alpha(shadow, 0)], [1, alpha(shadow, dark ? 0.5 : 0.42)]]))
    if (fine) {
      // Чітка тінь-серпик уздовж темного краю
      this.fill(daub(0.2, n, -sun * 0.62, -sun * 1.15), alpha(shadow, 0.2))
      if (!f.solid) {
        this.stroke(curve(strand(0, n - 0.9, 0)), clamp(half * 0.07, 0.4, 0.9), alpha(shadow, 0.34))
        this.stroke(curve(strand(0.6, n - 1.2, sun * 0.08)), clamp(half * 0.06, 0.3, 0.8), alpha(light, 0.4))
      }
      for (const k of [-0.62, -0.3, 0.34, 0.66]) this.stroke(curve(strand(this.vary(0.3, 2), this.vary(n - 2.6, n - 1), k + this.vary(-0.08, 0.08), k * 0.8)), this.vary(0.25, 0.6), alpha(r() < 0.5 ? shadow : light, 0.16))
    }

    // Складки хвилястого краю
    if (look.ruffle > 1 && big > 12)
      for (const [a, b] of folds) {
        const z = clamp(half * 0.16, 0.5, 2.2)
        this.stroke(curve([a, b]), z, this.ramp(a, b, [[0, alpha(shadow, 0.5)], [1, alpha(shadow, 0)]]))
        this.stroke(curve([[a[0] - z * 0.8, a[1]], [b[0] - z * 0.5, b[1]]]), z * 0.7, this.ramp(a, b, [[0, alpha(light, 0.6)], [1, alpha(light, 0)]]))
      }

    // ---- Рум'янець кінчика й кольоровий край
    if (healthy && !s.dead) {
      if (fine || st > 0.3) {
        const R = q.len * (0.26 + st * 0.4)
        const h = g.createRadialGradient(point[0], point[1], 0, point[0], point[1], R)
        h.addColorStop(0, alpha(this.blush, 0.3 + flush * 0.6))
        h.addColorStop(1, alpha(this.blush, 0))
        this.fill(path, h)
      }
      const ew = look.edgeWidth
      const z = clamp(q.len / 34, 0.4, 1.15)
      if (ew) {
        const W = [0, 1.5, 2.7, 4.2][ew] * z
        if (!margin) this.stroke(path, W * 2.6 + st * 5 * z, alpha(this.edge, 0.18))
        this.stroke(path, W * 1.7, alpha(this.edge, margin ? 0.2 : 0.36))
        this.stroke(path, W, alpha(this.edge, 0.95))
      } else {
        if (st > 0.1) this.stroke(path, (2 + st * 6) * z, alpha(this.blush, 0.18 + st * 0.3))
        this.stroke(path, 2.1 * z, alpha(light, dark ? 0.4 : 0.5))
      }
    }
    if (sharp && look.tip && healthy && big > 8) {
      // Темний гострий кінчик
      const k = q.len * (0.07 + look.tip * 0.045)
      const col = this.tone(look.edgeWidth ? mix(this.edge, this.blush, 0.3) : mix(this.blush, '#b23a3a', 0.3))
      const t = g.createRadialGradient(point[0], point[1], 0, point[0], point[1], k)
      t.addColorStop(0.35, deep(col, 0.2))
      t.addColorStop(1, alpha(col, 0))
      this.fill(path, t)
    }

    if (look.leaf === 'window' && healthy && !s.dead) {
      // Прозоре «віконце» з темними жилками
      const glass = bright(mix(c, '#c9f2b4', 0.5), 0.5)
      this.fill(daub(n * 0.42, n, -0.86, 0.86), this.ramp(at(n * 0.42, 0), point, [[0, alpha(glass, 0)], [0.45, alpha(glass, 0.85)], [1, alpha(mix(glass, '#ffffff', 0.35), 0.95)]]))
      for (const k of [-0.52, -0.18, 0.18, 0.52]) this.stroke(curve(strand(n * 0.28, n - 0.6, k, k * 0.5)), clamp(half * 0.09, 0.35, 0.8), alpha(deep(c, 0.55), 0.75))
    }

    // ---- Відблиск або пудровий наліт
    if (!s.dead && !rotten) {
      if (look.farina > 1) {
        g.globalAlpha = 0.17 * (dark ? 0.7 : 1)
        for (const [k, z] of [[0.36, 0.9], [0.42, 0.55], [0.46, 0.28]]) this.stroke(curve(strand(2.3, n - 1.2, sun * k, sun * k * 0.8)), half * z, '#ffffff')
        g.globalAlpha = 1
        if (fine) {
          // Пудра крапками й «відбитки пальців» — де наліт стерто
          const dust = new Path2D()
          for (let i = 0; i < look.farina * 4; i++) dust.addPath(oval(...at(this.vary(1.6, n - 0.4), this.vary(-0.85, 0.85)), this.vary(0.22, 0.5)))
          this.fill(dust, 'rgba(255,255,255,.75)')
          if (r() < 0.45) {
            const p = at(this.vary(2.6, 4.6), -sun * this.vary(0.05, 0.4))
            const z = half * this.vary(0.16, 0.26)
            this.fill(oval(p[0], p[1], z, z * 0.72, q.th), alpha(deep(c, 0.42), 0.3))
            this.fill(oval(p[0] + z * 1.2, p[1] + z * 0.5, z * 0.4, z * 0.3), alpha(deep(c, 0.42), 0.26))
          }
        }
      } else if (!look.fuzz || f.solid) {
        const hl = sun * (look.leaf === 'narrow' ? 0.3 : 0.44)
        const gloss = dark ? alpha('#ffe3e0', 0.62) : `rgba(255,255,255,${soggy || look.farina ? 0.5 : 0.72})`
        const z = clamp(half * 0.17, 0.35, 2)
        const end = n - (tube ? 2 : 1.1)
        if (fine && !f.solid) {
          // Загострений мазок світла, яскравіший до кінчика
          const wide = 0.13 + lit * 0.04
          this.fill(daub(2.2, end, hl - wide, hl + wide), this.ramp(at(2.2, hl), at(end, hl), [[0, alpha('#ffffff', 0)], [0.55, gloss], [1, gloss]]))
          if (!sharp) this.fill(oval(...at(n - 0.75, hl * 0.7), z * 0.42, z * 0.34), gloss)
        } else {
          this.stroke(curve(strand(2.6, end - 0.4, hl, hl * 0.96)), z, gloss)
          if (big > 16) this.fill(oval(...at(1.9, hl), z * 0.5), gloss)
        }
      } else this.stroke(curve(strand(2, n - 1, sun * 0.4)), half * 0.7, 'rgba(255,255,255,.16)')
    }

    if (s.dry > 0.12 && big > 9)
      for (const k of [-0.66, -0.34, 0.06, 0.4, 0.72]) {
        const p = strand(0.8, n - 0.8, k, k * 0.7).map((v, i): P2 => [v[0] + (i % 2 ? 1 : -1) * half * 0.05, v[1]])
        this.stroke(curve(p), clamp(half * 0.09, 0.35, 0.9), alpha(shadow, 0.2 + s.dry * 0.5))
        this.stroke(curve(p.map((v): P2 => [v[0] - 0.5, v[1] - 0.4])), clamp(half * 0.06, 0.25, 0.6), alpha(light, 0.1 + s.dry * 0.35))
      }
    if (s.burn > 0.05 && q.age > 0.12 && big > 8 && r() < 0.25 + s.burn * 0.5) {
      const p = at(this.vary(3.2, 5), sun * this.vary(0.1, 0.45))
      const z = half * (0.2 + s.burn * this.vary(0.1, 0.28))
      const ring = Array.from({ length: 7 }, (_, i): P2 => [p[0] + Math.cos(i * 0.9) * z * this.vary(0.7, 1.5), p[1] + Math.sin(i * 0.9) * z * this.vary(0.5, 1.15)])
      const patch = curve([...ring, ring[0]])
      this.stroke(patch, z * 0.5, alpha('#fff0b0', 0.45))
      this.fill(patch, '#c98d54')
      this.stroke(patch, 0.7, '#7d4a26')
      this.fill(oval(p[0] - z * 0.1, p[1] - z * 0.05, z * 0.5, z * 0.34, 0.4), '#e6bd84')
    }
    g.restore()

    if (look.bumps && big > 9 && q.age > 0.1 && !s.dead) this.warts(at, half, c, fine)

    // ---- Контур і кінчик
    this.stroke(path, w, ink)
    if (tube) {
      // Розтруб з кольоровою губою
      const rx = half * 1.2
      const ry = rx * clamp(Math.abs(facing) * 0.9 + 0.25, 0.4, 0.95)
      const turn = Math.atan2(ta[1], ta[0]) + Math.PI / 2
      const lip = oval(tip[0], tip[1], rx, ry, turn)
      const col = healthy ? mix(this.edge, this.blush, 0.4) : c
      this.fill(lip, col)
      this.stroke(lip, w, ink)
      this.fill(oval(tip[0] + 0.1, tip[1] + ry * 0.1, rx * 0.66, ry * 0.62, turn), deep(mix(c, col, 0.25), 0.45))
      if (big > 10) this.stroke(curve([-2.5, -2, -1.5].map((v): P2 => [tip[0] + Math.cos(v) * rx * 0.82, tip[1] + Math.sin(v) * ry * 0.8])), 0.5, 'rgba(255,255,255,.8)')
    }
    if (look.fuzz && big > 6) this.hairs(left, right, mid, ta, big)
    this.spots.push({ p: mid[5], side: sun < 0 ? left[5] : right[5], r: half })
  }

  /** Бородавки — товсті горбки */
  private warts(at: (j: number, k: number) => P2, half: number, c: string, fine: boolean) {
    const { look, g, w } = this
    const count = Math.round(1 + look.bumps * clamp(half * this.px * 0.16, 0.7, 2.6))
    const col = mix(bright(c, 0.4), this.blush, 0.1 + this.s.stress * 0.45)
    for (let i = 0; i < count; i++) {
      const p = at(lerp(1.8, 5.6, (i + this.d() * 0.7) / count), (i % 2 ? 1 : -1) * this.vary(0.04, 0.6))
      const z = clamp(half * this.vary(0.13, 0.24) * (0.75 + look.bumps * 0.17), 0.5, 4)
      const b = oval(p[0], p[1], z, z * 0.86)
      this.under(b, z * 0.9)
      const s = g.createRadialGradient(p[0] - z * 0.35, p[1] - z * 0.4, 0, p[0], p[1], z * 1.1)
      s.addColorStop(0, bright(col, 0.7))
      s.addColorStop(0.5, col)
      s.addColorStop(1, deep(col, 0.5))
      this.fill(b, s)
      if (fine) {
        this.stroke(b, w * 0.7, alpha(this.ink(col), 0.8))
        this.fill(oval(p[0] - z * 0.35, p[1] - z * 0.4, z * 0.24, z * 0.16, -0.5), 'rgba(255,255,255,.85)')
      }
    }
  }

  private hairs(left: P2[], right: P2[], mid: P2[], ta: P2, big: number) {
    const { look } = this
    const hair = new Path2D()
    const long = clamp((0.4 + look.fuzz * 0.32) * clamp(big / 60, 0.35, 1.2), 0.35, 1.5)
    const steps = big > 40 ? [0, 0.2, 0.4, 0.6, 0.8] : [0, 0.34, 0.67]
    for (const e of [left, right])
      for (let i = 1; i < N; i++)
        for (const k of steps) {
          const p = along(e[i], e[i + 1], k)
          const o = along(mid[i], mid[i + 1], k)
          const z = dist(o, p) || 1
          const v: P2 = [(p[0] - o[0]) / z, (p[1] - o[1]) / z]
          const lean = this.vary(0.2, 0.6)
          const l = long * this.vary(0.75, 1.2)
          hair.moveTo(p[0] - v[0] * 0.5, p[1] - v[1] * 0.5)
          hair.lineTo(p[0] + (v[0] + ta[0] * lean) * l, p[1] + (v[1] + ta[1] * lean) * l)
        }
    this.stroke(hair, clamp(0.45 / this.px, 0.22, 0.5), 'rgba(255,252,240,.85)')
  }

  /** Намистинка: кулька з віконцем-смужкою */
  bead(x: number, y: number, R: number, age: number, slit = false) {
    this.reach(x - R, y - R)
    this.reach(x + R, y)
    if (this.dry) return
    const { g, look, s, w } = this
    const rotten = s.rot > 0.05 && age > 1 - s.rot * 0.55
    const soggy = !rotten && s.soggy > 0.05 && age > 1 - s.soggy * 0.65
    const pale = look.variegation !== 'none' && this.d() < 0.42
    let c = mix(pale ? this.varieg : this.body, this.blush, s.stress * 0.35)
    if (rotten) c = '#4a3022'
    if (soggy) c = mix(c, '#e8c84a', 0.7)
    const rx = R * (1 - s.dry * 0.3)
    const path = oval(x, y, rx, R)
    this.under(path, R * 0.8)
    this.sil.addPath(path)
    const f = g.createRadialGradient(x - R * 0.35, y - R * 0.42, R * 0.05, x, y, R * 1.08)
    f.addColorStop(0, bright(c, look.farina > 1 ? 0.75 : 0.6))
    f.addColorStop(0.48, c)
    f.addColorStop(0.86, mix(deep(c, 0.32), this.blush, 0.1 + s.stress * 0.5))
    f.addColorStop(1, mix(deep(c, 0.15), this.blush, 0.15 + s.stress * 0.5))
    this.fill(path, f)
    const tiny = R * this.px < 2.4
    const meridian = (u: number) => curve([[x + u * rx * 0.75, y - R * 0.75], [x + u * rx * 1.25, y], [x + u * rx * 0.75, y + R * 0.75]])
    if (slit && !tiny) this.stroke(meridian(0.5), R * 0.16, alpha(deep(c, 0.7), 0.5))
    if (s.dry > 0.15 && !tiny) for (const u of [-0.4, 0, 0.4]) this.stroke(meridian(u), 0.5, alpha(deep(c, 1), 0.25 + s.dry * 0.5))
    if (s.burn > 0.05 && this.d() < s.burn * 0.6) {
      const b = oval(x - R * 0.2, y - R * 0.25, R * 0.5, R * 0.38, 0.4)
      this.fill(b, '#e0b274')
      this.stroke(b, 0.5, '#8a5328')
    }
    this.stroke(path, w * 0.9, this.ink(look.edgeWidth ? mix(c, this.edge, 0.5) : c))
    if (!s.dead && !rotten) this.fill(oval(x - rx * 0.36, y - R * 0.42, R * 0.26, R * 0.17, -0.6), `rgba(255,255,255,${look.farina > 1 ? 0.55 : 0.85})`)
    this.spots.push({ p: [x, y], side: [x - R, y], r: R })
  }

  /** Розетка кільцями: від зовнішніх листків до серединки. path — витягнуте стебло, уздовж якого розкидане листя */
  rosette(x: number, y: number, R: number, o: { m?: number; rings?: number; cam?: number; tilt?: number; old?: number; wild?: number; low?: number; path?: P2[] } = {}) {
    const { look, s } = this
    const f = PROFILE[look.leaf]
    const thin = look.leaf === 'narrow' || !!f.solid
    const m0 = o.m ?? [5, 6, 7, 8][look.density] + (thin ? 2 : 0)
    const rings = Math.max(2, (o.rings ?? [3, 3, 4, 5][look.density]) - (s.stretch > 0.5 ? 1 : 0) - (s.dead ? 1 : 0))
    const cam = o.cam ?? 50 * RAD
    const droop = s.dry * 8 + s.stretch * 20 + (s.dead ? 24 : 0)
    const wild = o.wild ?? 0
    const curl = look.leaf === 'pointed' || thin ? 14 : 26
    const turn = this.rand(-0.1, 0.1)
    if (!o.path) this.fill(oval(x, y, R * 0.3, R * 0.22), deep(this.body, 1))
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1)
      const m = Math.max(3, Math.round(m0 * (t > 0.95 ? 0.55 : t > 0.7 ? 0.78 : 1)))
      const e = lerp(o.low ?? 0, 70, t ** 1.05) - droop * (1 - t * 0.6) + (thin ? 8 : 0)
      const up = t * R * 0.22
      let at: P2 = [x, y - up * Math.cos(cam)]
      if (o.path) {
        const q = clamp(t * 1.2) * (o.path.length - 1)
        const i0 = Math.floor(q)
        at = along(o.path[i0], o.path[Math.min(o.path.length - 1, i0 + 1)], q % 1)
        at = [at[0], at[1] - up * 0.5]
      }
      const ring = Array.from({ length: m }, (_, k) => Math.PI / 2 + ((k + (i % 2 ? 0 : 0.5)) / m) * Math.PI * 2 + turn + this.rand(-0.05, 0.05) * (1 + wild * 5)).sort((a, b) => Math.sin(a) - Math.sin(b))
      for (const th of ring) {
        const j = wild ? this.rand(-wild, wild) * 0.8 : this.rand(-0.04, 0.04)
        const r0 = R * 0.08 * (1 - t)
        // Передні листки розкриті до глядача — видно їхній верх, а не торець
        const ee = e - Math.max(0, Math.sin(th)) * e * 0.55
        this.leaf({
          x: at[0] + Math.cos(th) * r0,
          y: at[1] + Math.sin(th) * r0 * Math.sin(cam),
          th,
          e0: (ee + wild * this.rand(-25, 25)) * RAD,
          e1: (ee + curl * (1 - t * 0.7) + s.dry * 22 + wild * this.rand(-40, 30)) * RAD,
          len: R * (1 - (rings > 2 ? 0.7 : 0.48) * t ** 1.15) * (1 + j),
          wide: (1 + 0.22 * t) * (1 + wild * this.rand(-0.4, 0.5)),
          cam,
          tilt: o.tilt,
          age: clamp((1 - t * 0.98) * (o.old ?? 1) - this.r() * 0.1),
          lit: -Math.cos(th) * 0.45 - Math.sin(th) * 0.55 + t * 0.4,
        })
      }
    }
  }

  /** Стебло з рубчиками від листя; гниль — чорна знизу */
  stem(p: P2[], z: number) {
    if (this.dry) return
    const { s, w, g } = this
    g.lineJoin = 'round'
    g.lineCap = 'round'
    const bark = s.dead ? '#8a6748' : mix(mix(this.body, '#b98e5c', 0.66), '#cfdc88', s.stretch * 0.5)
    const path = curve(p)
    this.under(path, z * 0.6)
    this.stroke(path, z + w * 2, this.ink(bark))
    this.stroke(path, z, deep(bark, 0.25))
    const side = (k: number) => curve(p.map(([x, y]): P2 => [x + z * k, y]))
    this.stroke(side(-0.12), z * 0.58, bark)
    this.stroke(side(-0.24), z * 0.2, bright(bark, 0.5))
    if (z > 2.4)
      for (let i = 0; i < p.length - 1; i++)
        for (const t of [0.25, 0.75]) {
          const [x, y] = along(p[i], p[i + 1], t)
          this.stroke(curve([[x - z * 0.4, y - 0.4], [x, y + z * 0.16], [x + z * 0.4, y - 0.4]]), 0.55, alpha(deep(bark, 1), 0.5))
        }
    if (s.rot > 0.05) {
      const bad = curve(p.slice(0, Math.max(2, Math.ceil(p.length * (0.35 + s.rot * 0.5)))))
      this.stroke(bad, z + w * 1.6, '#1b100e')
      this.stroke(bad, z * 0.5, '#4a2c20')
    }
  }
}
