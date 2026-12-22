import { alpha, box, type Ctx, fill, glow, INK, line, oval, PAL } from '../art/ink'
import { paintHero, STRIDE, type Action } from '../art/people'
import type { Dir, Prop, Rect, Scene, Spot } from '../art/scene'
import { paintMark, type MarkKind } from './marks'
import { Ground, type Point } from './path'

/**
 * Сцена: малює місце, героїню й рослини щокадру, веде камеру за героїнею та ловить натискання.
 * Про гру не знає нічого — лише «іди туди», «поливай», «неси це»; усім керує Play.tsx.
 */

export interface Mark {
  kind: MarkKind
  x: number
  y: number
}
/** Те, що змінюється від дії до дії: рослини на столах, позначки над ними */
export interface Things {
  props: Prop[]
  spots: Spot[]
  marks: Mark[]
  /** Вільні місця, куди можна поставити рослину */
  targets: Rect[]
  /** Обведена рослина */
  selected?: Rect
}
export type Tap = { spot: Spot } | { x: number; y: number }
export type Spark = 'drop' | 'heart' | 'star' | 'leaf' | 'coin'

const SPEED = 265
const NEAR = 56
const NO_THINGS: Things = { props: [], spots: [], marks: [], targets: [] }

interface Cached {
  prop: Prop
  image?: HTMLCanvasElement
}
/** Напис, що злітає вгору: «+1 пилок» */
interface Float {
  text: string
  x: number
  y: number
  age: number
}
interface Particle {
  kind: Spark
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
}

const within = (r: Rect, p: Point, pad = 0) => p.x > r[0] - pad && p.x < r[0] + r[2] + pad && p.y > r[1] - pad && p.y < r[1] + r[3] + pad

export class Stage {
  hero = { x: 0, y: 0, dir: 'down' as Dir }
  onTap: (tap: Tap) => void = () => {}
  /** Скільки екрана знизу й праворуч закриває картка — камера зсувається, щоб рослину було видно */
  inset = { right: 0, bottom: 84 }
  /** Швидкість ходи: під час «полити всіх» героїня поспішає */
  hurry = 1
  /** Поки відкрите велике вікно — з клавіатури не керуємо */
  locked = false

  private canvas: HTMLCanvasElement
  private c: Ctx
  private scene: Scene | null = null
  private ground = new Ground(16, 16, [])
  private things = NO_THINGS
  private back: HTMLCanvasElement | null = null
  private furniture: Cached[] = []
  private scale = 1
  private dpr = 1
  private cam = { x: 0, y: 0, ready: false }
  private path: Point[] = []
  private arrive: ((ok: boolean) => void) | null = null
  private act: { action: Action; left: number; total: number; done: (ok: boolean) => void } | null = null
  private holding: ((c: Ctx, time?: number) => void) | null = null
  private phase = 0
  private keys = new Set<string>()
  private hover: Spot | null = null
  /** Де миша, у точках екрана: камера їде, а миша стоїть — під нею вже інше місце */
  private mouse: { clientX: number; clientY: number } | null = null
  /** Намальовані зараз написи: натискається й сам напис, а не лише річ під ним */
  private labels: { area: Rect; spot: Spot }[] = []
  private sparks: Particle[] = []
  private floats: Float[] = []
  /** Хвилі світла, що розходяться від рослини: «вийшло!» */
  private rings: { x: number; y: number; color: string; age: number }[] = []
  private wobbling: { x: number; y: number; age: number } | null = null
  private ripple: { x: number; y: number; age: number } | null = null
  private frame = 0
  private last = 0
  private time = 0
  private stop = new AbortController()

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.c = canvas.getContext('2d')!
    const { signal } = this.stop
    let press: { x: number; y: number } | null = null
    canvas.addEventListener('pointerdown', (e) => (press = { x: e.clientX, y: e.clientY }), { signal })
    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (!press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 14) return
        press = null
        const p = this.toWorld(e)
        const spot = this.spotAt(p, e.pointerType === 'touch' ? 8 : 0)
        this.onTap(spot ? { spot } : p)
      },
      { signal },
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return
        this.mouse = { clientX: e.clientX, clientY: e.clientY }
        this.point()
      },
      { signal },
    )
    canvas.addEventListener('pointerleave', () => (this.mouse = this.hover = null), { signal })
    window.addEventListener('keydown', (e) => this.onKey(e), { signal })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), { signal })
    window.addEventListener('blur', () => this.keys.clear(), { signal })
    this.frame = requestAnimationFrame(this.loop)
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    this.stop.abort()
    this.cancel()
  }

  /** Нове місце; `at` — де героїня з'являється (те саме місце з новими меблями — без `at`) */
  setScene(scene: Scene, at?: { x: number; y: number; dir: Dir }) {
    this.scene = scene
    this.ground = new Ground(scene.w, scene.h, scene.walls)
    this.back = null
    this.furniture = scene.props.map((prop) => ({ prop }))
    this.hover = null
    this.labels = []
    if (at) {
      this.cancel()
      this.hero = { ...at }
      this.cam.ready = false
      this.things = NO_THINGS
    } else if (!this.ground.free(this.hero)) {
      // На місці героїні виросли нові меблі — відступаємо
      const [spot] = this.ground.route({ x: scene.w / 2, y: scene.h - 60 }, this.hero).slice(-1)
      if (spot) Object.assign(this.hero, spot)
    }
  }
  setThings(things: Things) {
    this.things = things
  }
  carry(paint: ((c: Ctx, time?: number) => void) | null) {
    this.holding = paint
  }

  /** Іти в точку. Обіцянка: true — дійшла, false — передумали дорогою */
  walk(to: { x: number; y: number; dir?: Dir }, exact = false): Promise<boolean> {
    this.cancel()
    const path = this.ground.route(this.hero, to, exact)
    if (!path.length) return Promise.resolve(false)
    this.path = path
    return new Promise((resolve) => {
      this.arrive = (ok) => {
        if (ok && to.dir) this.hero.dir = to.dir
        resolve(ok)
      }
    })
  }
  /** Робити щось на місці `seconds` секунд */
  perform(action: Action, seconds: number): Promise<boolean> {
    this.cancel()
    return new Promise((done) => {
      this.act = { action, left: seconds, total: seconds, done }
    })
  }
  cancel() {
    this.path = []
    const { arrive, act } = this
    this.arrive = null
    this.act = null
    arrive?.(false)
    act?.done(false)
  }
  mark(p: Point) {
    this.ripple = { ...p, age: 0 }
  }
  burst(kind: Spark, x: number, y: number, count = 10) {
    for (let i = 0; i < count; i++)
      this.sparks.push({
        kind,
        x: x + (Math.random() - 0.5) * 46,
        y: y + (Math.random() - 0.5) * 22,
        vx: (Math.random() - 0.5) * (kind === 'drop' ? 30 : 70),
        vy: kind === 'drop' ? 30 + Math.random() * 40 : -50 - Math.random() * 70,
        age: -Math.random() * 0.25,
        life: 0.7 + Math.random() * 0.5,
      })
  }

  /** Хвиля світла від рослини — коли дія вдалась чи рослина підросла */
  ring(x: number, y: number, color = '#ffd36b') {
    this.rings.push({ x, y, color, age: 0 }, { x, y, color, age: -0.18 })
  }

  float(text: string, x: number, y: number) {
    const last = this.floats.at(-1)
    // Кілька написів разом — один під одним, а не купою
    this.floats.push({ text, x, y, age: last && last.age < 0.2 ? last.age - 0.35 : 0 })
  }
  /** Рослина здригається від дотику; area — як у її місця */
  wobble(area: Rect) {
    this.wobbling = { x: area[0] + area[2] / 2, y: area[1] + area[3], age: 0 }
  }

  // ---------- Натискання ----------

  /** На що показує миша */
  private point() {
    if (!this.mouse) return
    this.hover = this.spotAt(this.toWorld(this.mouse))
    const cursor = this.hover ? 'pointer' : 'default'
    if (this.canvas.style.cursor !== cursor) this.canvas.style.cursor = cursor
  }
  private toWorld(e: { clientX: number; clientY: number }): Point {
    const r = this.canvas.getBoundingClientRect()
    return { x: (e.clientX - r.left) / this.scale + this.cam.x, y: (e.clientY - r.top) / this.scale + this.cam.y }
  }
  private spotAt(p: Point, pad = 0): Spot | null {
    const label = this.labels.findLast((l) => within(l.area, p, pad + 4))
    if (label) return label.spot
    return this.things.spots.findLast((s) => within(s.area, p, pad)) ?? this.scene?.spots.find((s) => within(s.area, p, pad)) ?? null
  }
  private onKey(e: KeyboardEvent) {
    const el = e.target as HTMLElement
    if (this.locked || e.ctrlKey || e.metaKey || e.altKey || el.matches('input, textarea, select')) return
    if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) {
      e.preventDefault()
      if (!this.keys.size) this.cancel()
      this.keys.add(e.code)
    } else if ((e.code === 'KeyE' || ((e.code === 'Enter' || e.code === 'Space') && !el.closest('button, a, summary'))) && !e.repeat) {
      const spot = this.nearest()
      if (!spot) return
      e.preventDefault()
      this.onTap({ spot })
    }
  }
  /** Найближче місце, до якого героїня вже підійшла */
  private nearest(): Spot | null {
    let best: Spot | null = null
    let near = NEAR
    for (const s of [...this.things.spots, ...(this.scene?.spots ?? [])]) {
      if (s.quiet) continue
      const d = Math.hypot(s.stand.x - this.hero.x, s.stand.y - this.hero.y)
      if (d < near) [near, best] = [d, s]
    }
    return best
  }

  // ---------- Рух ----------

  private step(dt: number) {
    const { hero } = this
    const held = (a: string, b: string) => this.keys.has(a) || this.keys.has(b)
    const kx = Number(held('ArrowRight', 'KeyD')) - Number(held('ArrowLeft', 'KeyA'))
    const ky = Number(held('ArrowDown', 'KeyS')) - Number(held('ArrowUp', 'KeyW'))
    let moved = 0
    if (kx || ky) {
      const d = (SPEED * dt) / Math.hypot(kx, ky)
      const x = { x: hero.x + kx * d, y: hero.y }
      const y = { x: hero.x, y: hero.y + ky * d }
      // Біля меблів (дійшла туди сама) стоїть упритул — відійти дозволяємо завжди
      const stuck = !this.ground.free(hero)
      if (kx && (stuck || this.ground.free(x))) hero.x = x.x
      if (ky && (stuck || this.ground.free({ x: hero.x, y: y.y }))) hero.y = y.y
      hero.dir = kx ? (kx > 0 ? 'right' : 'left') : ky > 0 ? 'down' : 'up'
      moved = SPEED * dt
    } else if (this.path.length) {
      let left = SPEED * this.hurry * dt
      while (left > 0 && this.path.length) {
        const to = this.path[0]
        const dx = to.x - hero.x
        const dy = to.y - hero.y
        const d = Math.hypot(dx, dy)
        if (d > 2) hero.dir = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
        const go = Math.min(d, left)
        if (d > 0) {
          hero.x += (dx / d) * go
          hero.y += (dy / d) * go
        }
        left -= go
        moved += go
        if (go >= d - 0.01) this.path.shift()
      }
      if (!this.path.length) {
        const { arrive } = this
        this.arrive = null
        arrive?.(true)
      }
    }
    this.phase = moved ? (this.phase + moved / (hero.dir === 'up' || hero.dir === 'down' ? STRIDE.front : STRIDE.side)) % 1 : 0
    if (this.act) {
      this.act.left -= dt
      if (this.act.left <= 0) {
        const { done } = this.act
        this.act = null
        done(true)
      }
    }
    return moved > 0
  }

  // ---------- Малювання ----------

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h || !this.scene) return false
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    // Телефон — ближче, комп'ютер — уся ширина теплиці
    const scale = Math.min(1.3, Math.max(0.74, w / 1160))
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr)
      this.canvas.height = Math.round(h * dpr)
    }
    if (scale !== this.scale || dpr !== this.dpr) {
      this.scale = scale
      this.dpr = dpr
      this.back = null
      for (const f of this.furniture) f.image = undefined
    }
    return true
  }
  private bitmap([x, y, w, h]: Rect, paint: (c: Ctx) => void) {
    const k = this.scale * this.dpr
    const image = document.createElement('canvas')
    image.width = Math.ceil(w * k)
    image.height = Math.ceil(h * k)
    const c = image.getContext('2d')!
    c.scale(k, k)
    c.translate(-x, -y)
    paint(c)
    return image
  }
  private view() {
    const w = this.canvas.clientWidth / this.scale
    const h = this.canvas.clientHeight / this.scale
    return { w, h, right: this.inset.right / this.scale, bottom: this.inset.bottom / this.scale }
  }
  private follow(dt: number) {
    const s = this.scene!
    const v = this.view()
    /** hidden — закрито з кінця (картка, панель), before — з початку (кнопки вгорі) */
    const aim = (hero: number, size: number, view: number, hidden: number, before = 0) => {
      const seen = view - hidden
      if (size <= seen) return (size - seen) / 2
      return Math.min(size - seen, Math.max(0, hero - (seen + before) / 2))
    }
    const x = aim(this.hero.x, s.w, v.w, v.right)
    const y = aim(this.hero.y - 60, s.h, v.h, v.bottom, 80 / this.scale)
    const k = this.cam.ready ? 1 - Math.exp(-dt * 6) : 1
    this.cam.x += (x - this.cam.x) * k
    this.cam.y += (y - this.cam.y) * k
    this.cam.ready = true
  }

  private loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop)
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0)
    this.last = now
    if (!this.resize() || !this.scene) return
    this.time += dt
    const walking = this.step(dt)
    this.follow(dt)
    this.point()
    this.draw(this.scene, walking, dt)
  }

  private draw(scene: Scene, walking: boolean, dt: number) {
    const { c, hero, things, time } = this
    const k = this.scale * this.dpr
    const v = this.view()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = scene.around ?? '#2c3b33'
    c.fillRect(0, 0, this.canvas.width, this.canvas.height)
    c.setTransform(k, 0, 0, k, -this.cam.x * k, -this.cam.y * k)
    this.back ??= this.bitmap([0, 0, scene.w, scene.h], (b) => scene.back(b))
    c.drawImage(this.back, 0, 0, scene.w, scene.h)

    if (this.ripple) {
      const r = this.ripple
      r.age += dt
      if (r.age > 0.5) this.ripple = null
      else line(c, oval(r.x, r.y, 8 + r.age * 34, 4 + r.age * 17), 3, alpha(PAL.cream, 1 - r.age * 2))
    }
    for (const [x, y, w, h] of things.targets) {
      const p = box(x, y, w, h, 12)
      fill(c, p, alpha('#fff6d6', 0.35 + 0.15 * Math.sin(time * 4)))
      line(c, p, 2.5, PAL.green)
    }

    const seen = ([x, y, w, h]: Rect) => x + w > this.cam.x && x < this.cam.x + v.w && y + h > this.cam.y && y < this.cam.y + v.h
    const list: { base: number; draw: () => void }[] = [{ base: hero.y, draw: () => this.drawHero(walking) }]
    for (const f of this.furniture) {
      if (!seen(f.prop.bounds)) continue
      const { bounds } = f.prop
      list.push({
        base: f.prop.base,
        draw: () => {
          if (f.prop.live) return f.prop.paint(c, time)
          f.image ??= this.bitmap(bounds, (b) => f.prop.paint(b, 0))
          c.drawImage(f.image, bounds[0], bounds[1], f.image.width / k, f.image.height / k)
        },
      })
    }
    const w = this.wobbling
    if (w && (w.age += dt) > 0.9) this.wobbling = null
    for (const p of things.props)
      if (seen(p.bounds))
        list.push({
          base: p.base,
          draw: () => {
            if (w && Math.abs(p.bounds[0] + p.bounds[2] / 2 - w.x) < 6 && Math.abs(p.bounds[1] + p.bounds[3] - w.y) < 24) {
              const fade = 1 - w.age / 0.9
              c.translate(w.x, w.y)
              c.rotate(Math.sin(w.age * 24) * 0.07 * fade)
              c.scale(1 + Math.sin(w.age * 18) * 0.03 * fade, 1 - Math.sin(w.age * 18) * 0.04 * fade)
              c.translate(-w.x, -w.y)
            }
            p.paint(c, time)
          },
        })
    if (things.selected) {
      const [x, y, w, h] = things.selected
      const g = glow(c, x + w / 2, y + h - 12, w * 0.75, 'rgba(255,240,170,.95)', 'rgba(255,240,170,.5)', 'rgba(255,240,170,0)')
      list.push({ base: y + h, draw: () => fill(c, oval(x + w / 2, y + h - 12, w * 0.75, w * 0.3), g) })
    }
    list.sort((a, b) => a.base - b.base)
    for (const x of list) {
      c.save()
      x.draw()
      c.restore()
    }

    if (scene.dusk) {
      const g = c.createRadialGradient(hero.x, hero.y - 50, 60, hero.x, hero.y - 50, 620)
      g.addColorStop(0, '#fff0d8')
      g.addColorStop(1, scene.dusk)
      c.globalCompositeOperation = 'multiply'
      c.fillStyle = g
      c.fillRect(this.cam.x, this.cam.y, v.w, v.h)
      c.globalCompositeOperation = 'source-over'
    }
    for (const m of things.marks) paintMark(c, m.kind, m.x, m.y + Math.sin(time * 3 + m.x) * 2)
    this.drawSparks(dt)
    this.drawLabels(scene)
  }

  private drawHero(walking: boolean) {
    const { c, hero, act } = this
    const action: Action = act ? act.action : this.holding ? (walking ? 'carryWalk' : 'carry') : walking ? 'walk' : 'idle'
    const phase = act ? ((act.total - act.left) / 0.8) % 1 : this.phase
    c.translate(hero.x, hero.y)
    paintHero(c, { dir: hero.dir, action, time: this.time, phase, holding: this.holding ?? undefined })
  }

  private drawSparks(dt: number) {
    const { c } = this
    this.rings = this.rings.filter((r) => r.age < 0.8)
    for (const r of this.rings) {
      r.age += dt
      if (r.age < 0) continue
      const t = r.age / 0.8
      const ease = 1 - (1 - t) ** 3
      c.save()
      c.globalAlpha = (1 - t) * 0.9
      c.lineWidth = 7 * (1 - t) + 1
      c.strokeStyle = r.color
      c.shadowColor = r.color
      c.shadowBlur = 14
      c.beginPath()
      c.ellipse(r.x, r.y, 14 + ease * 62, (14 + ease * 62) * 0.42, 0, 0, Math.PI * 2)
      c.stroke()
      c.restore()
    }
    this.sparks = this.sparks.filter((p) => p.age < p.life)
    for (const p of this.sparks) {
      p.age += dt
      if (p.age < 0) continue
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += (p.kind === 'drop' ? 260 : 60) * dt
      c.globalAlpha = Math.min(1, (p.life - p.age) * 3)
      paintMark(c, p.kind, p.x, p.y, 0.5)
    }
    this.floats = this.floats.filter((f) => f.age < 1.6)
    c.textAlign = 'center'
    c.font = '800 19px "DM Sans", sans-serif'
    for (const f of this.floats) {
      f.age += dt
      if (f.age < 0) continue
      c.globalAlpha = Math.min(1, (1.6 - f.age) * 2.5, f.age * 8)
      const y = f.y - 44 * (1 - (1 - f.age / 1.6) ** 2)
      c.lineWidth = 5
      c.lineJoin = 'round'
      c.strokeStyle = INK
      c.strokeText(f.text, f.x, y)
      c.fillStyle = '#ffe9a8'
      c.fillText(f.text, f.x, y)
    }
    c.globalAlpha = 1
  }

  private drawLabels(scene: Scene) {
    const { c } = this
    const near = this.nearest()
    // Не під кнопками вгорі екрана; меблі вже майже сховались — підпису не треба
    const top = this.cam.y + 82 / this.scale
    const v = this.view()
    const bottom = this.cam.y + v.h - v.bottom - 24
    // На телефоні місце дрібніше, а напис має читатись і натискатись так само
    const u = 1 / Math.min(1, this.scale)
    this.labels = []
    const label = (s: Spot, strong: boolean) => {
      if (s.area[1] + s.area[3] < top + 40 || s.area[1] > bottom + 60) return
      const size = (strong ? 16 : 14) * u
      c.font = `700 ${size}px "DM Sans", sans-serif`
      const w = c.measureText(s.label).width + 22 * u
      const x = Math.min(scene.w - w / 2 - 8, Math.max(w / 2 + 8, s.area[0] + s.area[2] / 2))
      // Річ унизу закрита кнопками — напис стоїть над ними
      const y = Math.max(top, Math.min(bottom, s.area[1] - 14))
      const area: Rect = [x - w / 2, y - 15 * u, w, 30 * u]
      this.labels.push({ area, spot: s })
      const p = box(...area, 15 * u)
      fill(c, p, strong ? PAL.greenDark : 'rgba(255,246,228,.94)')
      line(c, p, 2, strong ? INK : alpha(INK, 0.55))
      c.fillStyle = strong ? PAL.cream : INK
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(s.label, x, y + 1)
      c.textBaseline = 'alphabetic'
    }
    for (const s of scene.spots) if (s !== near && s !== this.hover && !s.quiet) label(s, false)
    if (this.hover && this.hover !== near) label(this.hover, true)
    if (near) label(near, true)
  }
}
