import type { PlantLook } from '../look'
import type { PlantCondition } from '../plantArtTypes'
import { alpha, clamp, type Ctx, INK, lerp, lightness, mix, oval, type P2, random, rgb } from './ink'
import { bright, deep, liven } from './plantColor'
import { type Part, Sculpt, type Skin, spread, type Tones } from './plantMesh'
import { along, type Body, bodyOf, curve, GOLDEN, grow, type Grown, RAD, skinLeaf, type LeafSpec } from './plantShape'

const CX = 60

/** Число з тексту — для сталих «випадковостей» */
export function hashText(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
/** Відстань між шарами: пізніше намальований листок лежить зверху */
const LAYER = 400

/*
 * Рослина як художник: тримає кольори й стан, ліпить листок, намистинку, розетку й стебло.
 * Листя збирається в об'ємний шар (plantMesh) і лягає на полотно, щойно треба намалювати щось пласке.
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
  /** Місця на видимих листках — для шкідників */
  spots: { p: P2; side: P2; r: number }[] = []
  /** Лише приміряти, чи вміститься: рахувати місце, не малюючи */
  dry = false
  /** Найлівіша, найправіша, найвища й найнижча точки — щоб рослина вміщалась у малюнок */
  box = [CX, CX, 100, 0]
  private form: Body
  private sculpt: Sculpt
  private order = 0
  private grouped = false
  /** Молодше листя розетки — трохи ближче, щоб хвилі сусідів не прохромлювали одне одного */
  private rise = 0
  private skins = new Map<string, Skin>()
  /** Наскільки рослина ще дитяча: 1 — сіянець, 0 — доросла */
  juvenile = 0
  /** Повнота дорослої: старша — більше листя */
  full = 1
  /** Характер сорту — сталий для однакових ознак: густота, ширина, вигин, розкритість */
  char: { count: number; wide: number; curl: number; open: number; base: number }

  constructor(g: Ctx, look: PlantLook, s: PlantCondition, seed: number, px: number, w: number, h: number, dy: number) {
    this.g = g
    this.look = look
    this.s = s
    this.r = random(seed)
    this.d = random(seed + 77)
    this.px = px
    this.w = clamp(0.74 / px, 0.5, 0.95)
    this.form = bodyOf(look)
    const c = random(hashText(JSON.stringify(look)))
    this.char = { count: lerp(0.86, 1.16, c()), wide: lerp(0.9, 1.12, c()), curl: lerp(-9, 12, c()), open: lerp(-3, 7, c()), base: c() }
    this.sculpt = new Sculpt(w, h, px)
    this.sculpt.dy = dy
    const st = s.stress
    this.blush = this.tone(liven(look.stress))
    // Густий пушок сріблить листя
    const pale = mix(liven(look.color, look.farina), '#ffffff', look.fuzz > 2 ? 0.12 : 0)
    this.body = this.tone(mix(pale, liven(look.stress), st * 0.26))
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
  private reach(x: number, y: number) {
    this.box = [Math.min(this.box[0], x), Math.max(this.box[1], x), Math.min(this.box[2], y), Math.max(this.box[3], y)]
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
  /** Покласти зібране листя на полотно */
  flush() {
    if (this.sculpt.empty) return
    this.sculpt.flush(this.g, ([x, y, sx, sy, r], side) => this.spots.push({ p: [x, y], side: side ? [sx, sy] : [x, y], r }))
    this.order = 0
  }
  fill(path: Path2D, paint: string | CanvasGradient) {
    if (this.dry) return
    this.flush()
    this.g.fillStyle = paint
    this.g.fill(path)
  }
  stroke(path: Path2D, width: number, paint: string | CanvasGradient) {
    if (this.dry) return
    this.flush()
    this.g.strokeStyle = paint
    this.g.lineWidth = width
    this.g.stroke(path)
  }
  /** М'яка тінь речі на все, що вже намальовано під нею */
  under(path: Path2D, size: number, strength = 1) {
    if (this.dry) return
    this.flush()
    const { g } = this
    g.save()
    g.globalCompositeOperation = 'source-atop'
    g.translate(size * 0.18, size * 0.42)
    const steps = this.px > 1.8 ? 4 : 2
    for (let i = steps; i > 0; i--) this.stroke(path, (size * 2 * i) / steps, `rgba(38,20,62,${((this.px < 1.2 ? 0.17 : 0.26) * strength) / steps})`)
    g.restore()
  }

  /** Відтінки вздовж листка в тіні, посередині й на світлі */
  private tones(stops: [number, string][]): Tones {
    const at = (f: (c: string) => string) => spread(stops.map(([u, c]) => [u, f(c)]))
    return {
      dark: at((c) => deep(c, lightness(c) < 0.3 ? 0.55 : 0.68)),
      mid: at((c) => (lightness(c) < 0.3 ? deep(c, 0.14) : c)),
      light: at((c) => bright(c, lightness(c) < 0.3 ? 0.07 : 0.42)),
    }
  }

  /** Фарби листка за віком і станом; однакові — спільні */
  private skin(age: number, state: 'ok' | 'soggy' | 'rot'): Skin {
    const step = Math.round(clamp(age) * 6)
    const key = `${step}${state}`
    const seen = this.skins.get(key)
    if (seen) return seen
    const { look, s } = this
    const a = step / 6
    const ok = state === 'ok'
    const dark = lightness(this.body) < 0.34
    let c = this.body
    // Молоде листя в серединці свіжіше й зеленіше
    const young = clamp((0.5 - a) * 2)
    if (this.juvenile && !s.dead && !dark) c = mix(c, '#a6c77c', this.juvenile * 0.22)
    // У темних сортів серцевина яскраво-зелена, як на фото
    if (!s.dead) c = dark ? mix(c, '#7f9c42', clamp((0.52 - a) * 2.1) * 0.78) : mix(bright(c, young * 0.2), '#b9d08a', young * 0.12)
    // Старе листя знизу трохи темніше й рум'яніше, серединка світліша
    if (!dark) c = a > 0.5 ? mix(deep(c, (a - 0.5) * 0.2), this.blush, (a - 0.5) * 0.18) : bright(c, (0.5 - a) * 0.16)
    if (state === 'soggy') c = mix(c, '#e8c84a', 0.5 + s.soggy * 0.3)
    if (state === 'rot') c = mix(c, '#4a3022', 0.8)
    const st = s.stress * (0.7 + a * 0.3)
    const margin = look.variegation === 'margin'
    const ramp = (col: string): [number, string][] =>
      state === 'rot'
        ? [[0, '#1c1210'], [0.5, deep(col, 0.5)], [1, mix(col, '#a07a3c', 0.5)]]
        : state === 'soggy'
          ? [[0, mix(col, '#8a5a1e', 0.5)], [0.5, bright(col, 0.35)], [1, mix(col, '#c08a34', 0.35)]]
          : [
              [0, deep(mix(col, this.char.base > 0.5 ? '#cfd98c' : '#8fae6a', 0.1 + this.char.base * 0.12), 0.3)],
              [0.3, deep(mix(col, '#a9c46a', 0.06), 0.08)],
              [0.62, mix(col, this.blush, clamp(st - 0.35) * 0.7)],
              [1, mix(bright(col, 0.14), this.blush, clamp((0.1 + look.tip * 0.03) * (1 - this.juvenile * 0.6) + st * 0.6))],
            ]
    const rim = margin && ok ? this.varieg : c
    const tipped = ok && !s.dead && look.tip > 0 && !this.form.solid
    const sharpTip = look.leaf !== 'round' && look.leaf !== 'spoon'
    const skin: Skin = {
      tones: this.tones(ramp(c)),
      pale: ok && look.variegation !== 'none' ? this.tones(ramp(this.varieg)) : undefined,
      variegation: ok ? look.variegation : 'none',
      ink: rgb(mix(this.ink(mix(rim, look.edgeWidth && ok ? this.edge : rim, 0.35)), deep(rim, 0.8), 0.45)),
      edge: rgb(this.edge),
      edgeWidth: ok && !s.dead ? [0, 0.011, 0.021, 0.046][look.edgeWidth] * (look.ruffle > 1 ? 2 : 1) : 0,
      edgeStrength: look.ruffle > 1 ? 0.92 : [0, 0.62, 0.86, 0.95][look.edgeWidth],
      // Червоний кінчик-колючка — насичений колір краю
      tipColor: rgb(this.tone(look.tip > 2 && sharpTip && look.edgeWidth ? this.edge : mix(look.edgeWidth ? mix(this.edge, this.blush, 0.3) : this.blush, '#b23a3a', 0.25))),
      tip: tipped ? 0.03 + look.tip * 0.03 : 0,
      tipHeavy: tipped && look.tip > 2 && sharpTip,
      blush: rgb(this.blush),
      flush: ok && !s.dead ? clamp((margin ? 0.08 : look.tip > 2 && sharpTip ? 0.04 : 0.16) + st * 0.9) : 0,
      gloss: s.dead || state === 'rot' ? 0 : state === 'soggy' ? 0.5 : look.fuzz ? 0.06 : [0.6, 0.36, 0.12, 0.04][look.farina],
      farina: ok && !s.dead ? [0, 0.22, 0.52, 0.8][look.farina] * (dark ? 0.55 : 1) : 0,
      wax: rgb(mix('#eef2f8', liven(look.stress), 0.07)),
      rim: s.dead || state === 'rot' || look.fuzz > 1 ? 0 : dark ? 0.28 : 0.62,
      glow: ok && !s.dead ? (dark ? 0.18 : 0.3) * (1 - look.farina * 0.18) : 0,
      window: ok && !s.dead && look.leaf === 'window',
      dry: s.dry,
      mouth: look.leaf === 'tube' ? rgb(ok ? mix(this.edge, this.blush, 0.4) : deep(c, 0.3)) : undefined,
    }
    this.skins.set(key, skin)
    return skin
  }

  private part(skin: Skin, len: number, half: number, thick: number, step: number): Part {
    if (!this.grouped || !this.order) this.order++
    // Кожен листок трохи свій: світліший чи темніший, тепліший чи холодніший
    const v = this.vary(-0.045, 0.045)
    const h = this.vary(-0.025, 0.025)
    const tint: [number, number, number] = [1 + v + h, 1 + v, 1 + v - h]
    return { skin, len, half, thick, wide: this.form.wide, seed: this.vary(0, 240), bias: this.vary(-1, 1), shift: this.order * (LAYER - step), line: clamp(len / 26, 0.5, 1), rim: clamp(half * 0.085, 0.8 / this.px, 1.1), tint }
  }

  /** Один листок з усіма ознаками */
  leaf(spec: LeafSpec) {
    const { look, s, px, form } = this
    const soggy = s.soggy > 0.05 && spec.age > 1 - s.soggy * 0.5
    const rotten = s.rot > 0.05 && spec.age > 1 - s.rot * 0.5
    const ok = !soggy && !rotten
    // Листки трохи різні завширшки — живі, а не штамповані
    const q0 = { ...spec, wide: (spec.wide ?? 1) * this.vary(0.94, 1.06) }
    const q = ok ? q0 : { ...q0, e0: spec.e0 - 0.2, e1: spec.e1 - 0.5 }
    const g = grow(q, form, (1 - s.dry * 0.3) * (s.dead ? 0.6 : 1))
    for (const u of [0.3, 0.55, 0.8, 1])
      for (const v of [-1, 0, 1]) {
        const p = g.at(u, v)
        this.reach(p[0], p[1])
        if (!v) this.reach(p[0], p[1] + (look.leaf === 'tube' ? g.half * 1.5 : g.thick))
      }
    if (this.dry) return
    const big = q.len * px
    const part = this.part(this.skin(q.age, rotten ? 'rot' : soggy ? 'soggy' : 'ok'), q.len, g.half, g.thick, this.grouped ? 3 : 1.4)
    const lift = this.order * LAYER + this.rise
    if (s.burn > 0.05 && q.age > 0.12 && this.d() < 0.25 + s.burn * 0.5) part.burn = [this.vary(0.5, 0.8), this.vary(-0.4, 0.4), 0.14 + s.burn * this.vary(0.08, 0.24)]
    part.flat = q.flat
    if (ok && !s.dead && q.age > 0.55 && this.d() < 0.55) part.blotch = (q.age - 0.5) * 2 * this.vary(0.4, 1)
    const a = g.at(0.78, 0)
    const b = g.at(0.78, g.at(0.78, -1)[0] < g.at(0.78, 1)[0] ? -0.9 : 0.9)
    part.spot = [a[0], a[1], b[0], b[1], g.half]
    const id = this.sculpt.add(part)
    skinLeaf(this.sculpt, id, part, g, form, { big, ruffle: form.solid ? 0 : look.ruffle, tube: look.leaf === 'tube', lift, phase: this.d() * 6.28 })
    if (look.bumps && look.leaf !== 'window' && big > 9 && q.age > 0.1 && !s.dead && ok) this.warts(g, lift, big, q.age)
    if (look.fuzz && big > 6) this.hairs(g, lift, big)
  }

  /** Бородавки: одна велика крапля посередині або кілька дрібних горбків */
  private warts(g: Grown, lift: number, big: number, age: number) {
    const { look } = this
    const key = `wart${Math.round(age * 3)}`
    let skin = this.skins.get(key)
    if (!skin) {
      const col = mix(bright(this.body, 0.1), this.blush, 0.16 + this.s.stress * 0.4)
      skin = { ...this.skin(age, 'ok'), tones: this.tones([[0, bright(col, 0.18)], [0.6, col], [1, deep(col, 0.3)]]), pale: undefined, ball: true, gloss: 0.5 * (look.farina > 1 ? 0.5 : 1) }
      this.skins.set(key, skin)
    }
    const at: [number, number, number][] = look.bumps > 1 ? [[0.62, 0, 0.36 + look.bumps * 0.06]] : []
    const small = look.bumps > 1 ? (big > 40 && look.bumps > 2 ? 2 : 0) : big > 26 ? 5 : 3
    for (let i = 0; i < small; i++) at.push([this.vary(0.4, 0.86), (i % 2 ? 1 : -1) * this.vary(0.2, 0.7), this.vary(0.08, 0.14)])
    for (const [u, v, z] of at) {
      const p = g.at(u, v)
      const r = g.half * z
      const part = this.grouped ? this.part(skin, r * 3, r, r, 3) : { ...this.part(skin, r * 3, r, r, 1.4) }
      this.sculpt.ball(this.sculpt.add(part), p[0], p[1], p[2] + lift - r * 0.15 + (this.grouped ? 0 : LAYER), r, r * 0.94)
    }
  }

  private hairs(g: Grown, lift: number, big: number) {
    const { look, sculpt } = this
    const long = clamp((0.5 + look.fuzz * 0.34) * clamp(big / 46, 0.4, 1.3), 0.4, 1.9)
    const { d, s, n } = g
    const hair = (u: number, v: number, out: number, up: number) => {
      const p = g.at(u, v)
      const l = long * this.vary(0.7, 1.2)
      const f = this.vary(0.2, 0.7)
      const go = (i: number) => (s[i] * out + n[i] * up + d[i] * f) * l
      sculpt.hair.push(p[0], p[1], p[2] + lift, go(0), go(1), go(2))
    }
    const edge = Math.round(clamp(big / 2.6, 6, 26))
    for (let i = 0; i < edge; i++) for (const v of [-1, 1]) hair(lerp(0.3, 1, (i + this.d() * 0.6) / edge), v, v, 0.3)
    if (look.fuzz > 1 && big > 16) for (let i = Math.round(clamp(big / 2, 8, 46)); i > 0; i--) hair(this.vary(0.25, 0.97), this.vary(-0.85, 0.85), 0, 0.9)
  }

  /** Намистинка: кулька з віконцем-смужкою */
  bead(x: number, y: number, R: number, age: number, slit = false) {
    this.reach(x - R, y - R)
    this.reach(x + R, y + R)
    if (this.dry) return
    const { look, s } = this
    const rotten = s.rot > 0.05 && age > 1 - s.rot * 0.55
    const soggy = !rotten && s.soggy > 0.05 && age > 1 - s.soggy * 0.65
    const pale = look.variegation !== 'none' && this.d() < 0.42
    const key = `bead${rotten}${soggy}${pale}${slit}`
    let skin = this.skins.get(key)
    if (!skin) {
      let c = mix(pale ? this.varieg : this.body, this.blush, s.stress * 0.35)
      if (rotten) c = '#4a3022'
      if (soggy) c = mix(c, '#e8c84a', 0.7)
      const low = mix(deep(c, 0.12), this.blush, 0.2 + s.stress * 0.5)
      skin = { ...this.skin(1, rotten ? 'rot' : 'ok'), tones: this.tones([[0, bright(c, 0.15)], [0.5, c], [1, low]]), pale: undefined, ball: true, slit: slit && R * this.px > 2.4, ink: rgb(this.ink(look.edgeWidth ? mix(c, this.edge, 0.4) : c)) }
      this.skins.set(key, skin)
    }
    const part = this.part(skin, R * 2, R, R, 1.6)
    part.line = 0.85
    part.spot = [x, y, x - R * 0.8, y, R]
    this.sculpt.ball(this.sculpt.add(part), x, y, this.order * LAYER, R * (1 - s.dry * 0.3), R)
  }

  /** Розетка: листя по спіралі під золотим кутом, від старого знизу до бруньки. path — витягнуте стебло */
  rosette(x: number, y: number, R: number, o: { n?: number; cam?: number; tilt?: number; old?: number; wild?: number; low?: number; path?: P2[]; bare?: boolean } = {}) {
    const { look, s, form } = this
    const thin = look.leaf === 'narrow' || look.leaf === 'finger'
    const tube = look.leaf === 'tube'
    const curled = form.cup < 0
    let n = o.n ?? [13, 18, 25, 30][look.density] * this.char.count * this.full * (1 - this.juvenile * 0.45) * (thin ? 1.35 : tube ? 1.05 : look.leaf === 'round' && look.density < 3 ? 0.72 : look.leaf === 'spoon' ? 0.9 : 1)
    n = Math.max(5, Math.round(n * (1 - s.stretch * 0.35) * (s.dead ? 0.7 : 1)))
    const cam = o.cam ?? 54 * RAD
    const droop = s.dry * 8 + s.stretch * 20 + (s.dead ? 24 : 0)
    const wild = o.wild ?? 0
    const low = o.low ?? (look.density > 2 ? 6 : 2) + (thin || tube ? 10 : 0) + this.juvenile * 8
    const turn = this.rand(0, 6.28)
    // Темна серединка знизу; bare — головки однієї рослини лягають разом, без окремого шару на кожну
    if (!o.path && !o.bare) this.fill(oval(x, y, R * 0.26, R * 0.18), deep(this.body, 1))
    if (!this.dry) this.order++
    this.grouped = true
    for (let i = 0; i < n; i++) {
      // t: 0 — найнижчий, 1 — брунька
      const t = i / (n - 1)
      const th = turn - i * GOLDEN + this.rand(-0.05, 0.05) * (1 + wild * 8)
      const e = lerp(low, 80, t ** (look.density > 2 ? 1.7 : 1.9)) + this.char.open * (1 - t) - droop * (1 - t * 0.6)
      const up = t * R * 0.2
      let at: P2 = [x, y - up * Math.cos(cam)]
      if (o.path) {
        const q = clamp(t * 1.1) * (o.path.length - 1)
        const i0 = Math.floor(q)
        at = along(o.path[i0], o.path[Math.min(o.path.length - 1, i0 + 1)], q % 1)
        at = [at[0], at[1] - up * 0.5]
      }
      this.rise = i * R * (curled ? 0.004 : 0.024)
      const r0 = R * 0.07 * (1 - t)
      const sn = Math.sin(th)
      // Передні листки трохи розкриті до глядача — видно їхній верх
      const ee = e - Math.max(0, sn) * e * 0.3 * (1 - t)
      const curl = (form.curl + this.char.curl) * (curled ? 1 - t * 0.55 : 1 - t * 0.62)
      this.leaf({
        x: at[0] + Math.cos(th) * r0,
        y: at[1] + sn * r0 * Math.sin(cam),
        th,
        e0: (ee + wild * this.rand(-25, 25)) * RAD,
        e1: (ee + curl + s.dry * 22 + wild * this.rand(-40, 30)) * RAD,
        len: R * (1 - 0.94 * Math.max(0, t - 0.12) ** (look.density > 2 ? 1 : 0.9)) * (curled ? 1.12 : 1) * (1 + this.rand(-0.05, 0.05) + (wild ? this.rand(-wild, wild) * 0.7 : 0)),
        wide: (1 + 0.16 * t) * [0.84, 0.86, 0.92, 1][look.density] * this.char.wide * (1 + this.juvenile * 0.12) * (1 + wild * this.rand(-0.4, 0.5)),
        cam,
        tilt: o.tilt,
        age: clamp((1 - t * 0.98) * (o.old ?? 1) - this.r() * 0.08),
      })
    }
    this.grouped = false
    this.rise = 0
  }

  /** Стебло з рубчиками від листя; гниль — чорна знизу */
  stem(p: P2[], z: number) {
    if (this.dry) return
    this.flush()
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
