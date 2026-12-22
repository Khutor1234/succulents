import type { PlantLook } from '../look'
import { HEALTHY, type PlantCondition, type PotKind } from '../plantArtTypes'
import { clamp, type Ctx, fill, glow, lerp, mix, oval } from './ink'
import { deep } from './plantColor'
import { pests, stalk } from './plantExtras'
import { branch, bush, column, crest, CX, fallen, leafCutting, mat, rosette, seedlings, SOIL, trailing } from './plantGrowth'
import { hashText, Plant } from './plantLeaf'
import { paintPot, paintTray, TRAY } from './pot'

/*
 * Рослина в горщику. Малюється шарами: горщик → тінь рослини на ньому → рослина з товстим зовнішнім контуром.
 * Для світу гри — plantSprite: готова картинка з пам'яті.
 */

/** Розмір малюнка; горщик стоїть унизу посередині */
export const PLANT_BOX = { w: 120, h: 140 } as const

export interface PlantPaintOptions {
  condition?: Partial<PlantCondition>
  /** Стале число — щоб однакові рослини трохи різнились */
  seed?: number
  pot?: PotKind
}

/** Розмір рослини за віком: щойно й найбільша */
const SCALE: Record<PlantCondition['stage'], [number, number]> = { leaf: [1, 1], seedling: [0, 1], cutting: [0.5, 0.64], young: [0.46, 0.74], adult: [0.82, 1] }


function sheet(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return { el, g: el.getContext('2d')! }
}
/** Чернетки для шарів — одні на всіх */
const scratch: ReturnType<typeof sheet>[] = []
function layer(i: number, w: number, h: number, px: number) {
  const l = (scratch[i] ??= sheet(w, h))
  l.el.width = w
  l.el.height = h
  l.g.scale(px, px)
  return l
}

/** Уся рослина за віком і видом росту; row — де ґрунт у лотку сіянців */
function plantAt(p: Plant, k: number, size: number, row: number) {
  const { look, s } = p
  // Дитяча — рідше й свіжіше листя; доросла з віком пишніша
  p.juvenile = s.stage === 'seedling' || s.stage === 'leaf' ? 1 : s.stage === 'cutting' ? 0.7 : s.stage === 'young' ? 1 - size * 0.55 : 0
  p.full = s.stage === 'adult' ? 0.86 + size * 0.2 : 1
  if (!p.dry && (s.stage === 'adult' || s.stage === 'young') && !s.dead && (s.bloom || s.pods)) {
    const low = look.growth === 'mat' || look.growth === 'trailing'
    stalk(p, CX + 5, SOIL - (low ? 18 : look.growth === 'rosette' ? 20 : 40) * k, low ? 28 : 5)
  }
  if (row) seedlings(p, size, row, 41)
  else if (s.stage === 'leaf') leafCutting(p, size)
  else if (s.stage === 'cutting' && look.growth !== 'rosette' && !look.crest) branch(p, k)
  else if (s.stage === 'cutting') rosette(p, k, { n: 16, lift: 11 })
  else if (look.crest) crest(p, k)
  else if (look.growth === 'bush') bush(p, k)
  else if (look.growth === 'column') column(p, k)
  else if (look.growth === 'mat') mat(p, k)
  else if (look.growth === 'trailing') trailing(p, k)
  else rosette(p, k, { pups: look.clumping && s.stage === 'adult' && size > 0.45 })
  if (!row && (s.soggy > 0.3 || s.dead)) fallen(p)
  p.flush()
}

/** Малює в полотно рівно на рослину; px — точок в одиниці малюнка */
function compose(g: Ctx, w: number, h: number, px: number, look: PlantLook, o: PlantPaintOptions) {
  const s: PlantCondition = { ...HEALTHY, ...o.condition }
  const pot = o.pot ?? 'plastic'
  const seed = o.seed ?? hashText(JSON.stringify(look))
  const tray = s.stage === 'seedling'
  const size = clamp(s.size)
  const [a, b] = SCALE[s.stage]
  // У цвіту — трохи менша, щоб лишилось місце на квітконіс
  let k = lerp(a, b, size) * (s.dead ? 0.86 : 1) * ((s.bloom || s.pods) && look.growth !== 'mat' && look.growth !== 'trailing' ? 0.88 : 1)
  // Без горщика рослина стоїть на самому низу малюнка
  let dy = pot === 'none' ? (look.growth === 'trailing' && !look.crest ? 3 : look.growth === 'mat' && !look.crest ? 28 : 34) : 0
  const grow = (dry = false) => {
    const l = layer(0, w, h, px)
    l.g.translate(0, dy)
    const p = new Plant(l.g, look, s, seed, px, w, h, dy)
    p.dry = dry
    plantAt(p, k, size, tray ? (pot === 'none' ? SOIL + 1 : TRAY.soil - 5) : 0)
    return { top: l, p }
  }
  if (!tray && s.stage !== 'leaf') {
    // Не вміщається — трохи меншою
    for (let i = 0; i < 2; i++) {
      const { box } = grow(true).p
      const side = look.ruffle ? 55 : 56.5
      const fit = Math.min(1, side / Math.max(CX - box[0], box[1] - CX, 1), (SOIL - 5) / Math.max(SOIL - box[2], 1))
      k *= fit
      if (pot === 'none') dy = Math.min(dy, PLANT_BOX.h - 4 - box[3])
      if (fit > 0.96) break
    }
  }
  const { top, p } = grow()
  // Ледь помітний обрис лише зовні (як на фото — без контуру, лише щоб рослина не зливалась із тлом)
  const rim = layer(1, w, h, 1)
  const thick = clamp(0.3, 0.5 / px, 0.6) * px * (tray ? 0.7 : 1)
  const turns = thick > 3 ? 20 : 12
  for (let i = 0; i < turns; i++) rim.g.drawImage(top.el, (Math.cos((i / turns) * 6.283) * 0.8 + 0.3) * thick, (Math.sin((i / turns) * 6.283) * 0.8 + 0.42) * thick)
  rim.g.globalCompositeOperation = 'source-in'
  // Не чорний: просвіти між листками мають бути тінню, а не дірою
  rim.g.fillStyle = mix(p.ink(p.body), deep(p.body, 0.62), 0.6)
  rim.g.fillRect(0, 0, w, h)
  top.g.save()
  top.g.setTransform(1, 0, 0, 1, 0, 0)
  top.g.globalCompositeOperation = 'destination-over'
  top.g.globalAlpha = 0.42
  top.g.drawImage(rim.el, 0, 0)
  top.g.restore()

  const wet = Math.max(s.soggy, s.rot * 0.8)
  g.save()
  g.scale(px, px)
  if (pot !== 'none') {
    if (tray) paintTray(g, wet, px, seed)
    else paintPot(g, pot, wet, px, seed)
    // Мʼяка тінь під розеткою на ґрунті
    if (!tray && s.stage !== 'leaf') fill(g, oval(CX, SOIL + 0.5, 21 * k + 4, 4.6), glow(g, CX, SOIL + 0.5, 21 * k + 4, 'rgba(30,16,14,.5)', 'rgba(30,16,14,.25)', 'rgba(30,16,14,0)'))
    if (s.rot > 0.05 && !tray) fill(g, oval(CX, SOIL, 9 + s.rot * 12, 2.6 + s.rot * 2.6), 'rgba(28,14,12,.8)')
  }
  g.restore()
  if (pot !== 'none') {
    // Тінь рослини на горщику: її ж силует, зсунутий униз праворуч
    const dim = layer(1, w, h, 1)
    dim.g.drawImage(top.el, 0, 0)
    dim.g.globalCompositeOperation = 'source-in'
    dim.g.fillStyle = '#2d1136'
    dim.g.fillRect(0, 0, w, h)
    g.save()
    g.globalCompositeOperation = 'source-atop'
    g.globalAlpha = 0.15
    for (const [x, y] of [[0.6, 2.4], [1.4, 4], [2.2, 5.6]]) g.drawImage(dim.el, x * px, y * px)
    g.restore()
  }
  pests(p)
  g.drawImage(top.el, 0, 0)
}

/** Малює рослину в горщику: місце — 0..120 × 0..140, розмір задає масштаб полотна */
export function paintPlant(c: Ctx, look: PlantLook, o: PlantPaintOptions = {}): void {
  const t = c.getTransform()
  const px = clamp(Math.hypot(t.a, t.b), 0.2, 10)
  const w = Math.ceil(PLANT_BOX.w * px)
  const h = Math.ceil(PLANT_BOX.h * px)
  const l = layer(2, w, h, 1)
  compose(l.g, w, h, px, look, o)
  c.drawImage(l.el, 0, 0, w / px, h / px)
}

const LIMIT = 300
const cache = new Map<string, HTMLCanvasElement>()
/** Ознаки текстом — для ключа; рахуються раз на рослину, а не щокадру */
const names = new WeakMap<PlantLook, string>()
function nameOf(look: PlantLook) {
  let v = names.get(look)
  if (!v) names.set(look, (v = JSON.stringify(look)))
  return v
}
const tenth = (v: number) => Math.round(v * 10) / 10

/** Готова картинка рослини завширшки width (точок сторінки); однакові беруться з пам'яті */
export function plantSprite(look: PlantLook, o: PlantPaintOptions = {}, width = 120): HTMLCanvasElement {
  const w = Math.max(1, Math.round(width * (window.devicePixelRatio || 1)))
  const condition = Object.fromEntries(Object.entries({ ...HEALTHY, ...o.condition }).map(([k, v]) => [k, typeof v === 'number' ? tenth(v) : v])) as unknown as PlantCondition
  const key = `${nameOf(look)}${JSON.stringify(condition)}|${o.seed}|${o.pot}|${w}`
  let el = cache.get(key)
  if (el) cache.delete(key)
  else {
    const h = Math.round((w * PLANT_BOX.h) / PLANT_BOX.w)
    const s = sheet(w, h)
    compose(s.g, w, h, w / PLANT_BOX.w, look, { ...o, condition })
    el = s.el
  }
  cache.set(key, el)
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value!)
  return el
}
