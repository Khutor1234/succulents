/**
 * Лікарня в теплиці: полиця, закрита скляною шафою-ізолятором з червоним хрестиком.
 * Стіл і місця для горщиків ті самі, що в звичайної полиці; шафа лише обрамлює їх.
 * y — верх стільниці спереду, d — глибина стільниці (задній край — y − d).
 */
import { alpha, box, down, fill, line, poly, solid } from './ink'
import type { Ctx } from './ink'
import { slab } from './props'

const FRAME = '#eef3ef'
const INKY = '#5f7d74'
const RED = '#d9483c'
/** Висота шафи над стільницею */
const TALL = 156

function cross(c: Ctx, x: number, y: number, s: number) {
  fill(c, box(x - s * 0.32, y - s, s * 0.64, s * 2, 1.2), RED)
  fill(c, box(x - s, y - s * 0.32, s * 2, s * 0.64, 1.2), RED)
}

/** Під стільницею — закрита біла шафка з ліками замість ящиків і горщиків */
export function hospitalUnder(c: Ctx, x: number, y: number, w: number, top: number) {
  const [x0, x1, y0, y1] = [x + 12, x + w - 12, y + 6, y + top - 2]
  slab(c, x0, y0, x1 - x0, y1 - y0, '#f4f1e8', { r: 2, width: 1.8, depth: 0.3 })
  const mid = (x0 + x1) / 2
  line(c, poly([[mid, y0 + 3], [mid, y1 - 3]], false), 1.4, alpha(INKY, 0.6))
  for (const k of [-1, 1]) {
    fill(c, box(mid + k * 8 - 1.5, y0 + 9, 3, 12, 1.5), '#b8c4c0')
    line(c, box(mid + k * 8 - 1.5, y0 + 9, 3, 12, 1.5), 1, alpha(INKY, 0.8))
  }
  cross(c, x0 + 34, (y0 + y1) / 2, 7)
  cross(c, x1 - 34, (y0 + y1) / 2, 7)
}

/** Задня скляна стінка й боки — за рослинами */
export function hospitalBack(c: Ctx, x: number, y: number, w: number, d: number) {
  const back = y - d
  const glass = box(x, back - TALL, w, TALL, 2)
  fill(c, glass, down(c, back - TALL, back, 'rgba(214,240,234,.42)', 'rgba(200,232,226,.26)'))
  for (let k = 0; k < 4; k++) fill(c, poly([[x + 40 + k * 110, back - TALL], [x + 70 + k * 110, back - TALL], [x + 20 + k * 110, back], [x - 10 + k * 110, back]]), 'rgba(255,255,255,.16)')
  line(c, glass, 1.6, alpha(INKY, 0.55))
  // Бокові шибки: від задньої стійки до передньої
  for (const [bx, fx] of [[x, x - 6], [x + w, x + w + 6]] as const) {
    const side = poly([[bx, back - TALL], [fx, y - TALL], [fx, y + 2], [bx, back]])
    fill(c, side, 'rgba(210,236,230,.35)')
    line(c, side, 1.4, alpha(INKY, 0.5))
  }
  for (const px of [x - 3, x + w - 3]) slab(c, px, back - TALL - 2, 6, TALL + 2, FRAME, { r: 1, width: 1.3, depth: 0.2 })
  slab(c, x - 3, back - TALL - 4, w + 6, 6, FRAME, { r: 1, width: 1.3, depth: 0.2 })
}

/** Передня шибка, рамка, скляний дах і табличка з хрестом — перед рослинами, майже прозоре */
export function hospitalFront(c: Ctx, x: number, y: number, w: number, d: number, night: boolean) {
  const [l, r] = [x - 8, x + w + 8]
  const top = y - TALL
  const back = y - d - TALL
  // Скляний дах — смуга над рослинами
  const roof = poly([[l, top], [x - 2, back], [x + w + 2, back], [r, top]])
  fill(c, roof, 'rgba(222,244,238,.5)')
  for (let k = 1; k < 6; k++) line(c, poly([[l + ((r - l) * k) / 6, top], [x + (w * k) / 6, back]], false), 1.2, alpha(INKY, 0.35))
  line(c, roof, 1.6, alpha(INKY, 0.7))
  // Передня шибка: лише відблиски й легкий холодний відтінок
  const front = box(l, top, r - l, y + 13 - top)
  fill(c, front, night ? 'rgba(190,240,230,.1)' : 'rgba(225,246,242,.1)')
  for (let k = 0; k < 5; k++) {
    const gx = l + 30 + k * 96
    fill(c, poly([[gx, top + 4], [gx + 26, top + 4], [gx - 36, y + 10], [gx - 62, y + 10]]), 'rgba(255,255,255,.13)')
    fill(c, poly([[gx + 34, top + 4], [gx + 40, top + 4], [gx - 22, y + 10], [gx - 28, y + 10]]), 'rgba(255,255,255,.18)')
  }
  // Рамка: стійки по краях і посередині (між другим і третім горщиком), верхня планка
  for (const px of [l, x + w / 2 - 3, r - 6]) slab(c, px, top, 6, y + 12 - top, FRAME, { r: 1, width: 1.4, depth: 0.25 })
  slab(c, l - 2, top - 6, r - l + 4, 9, FRAME, { r: 2, width: 1.6, depth: 0.25 })
  // Ручки дверцят
  for (const k of [-1, 1]) {
    const hx = x + w / 2 + k * 9
    fill(c, box(hx - 1.5, y - 96, 3, 22, 1.5), '#b8c4c0')
    line(c, box(hx - 1.5, y - 96, 3, 22, 1.5), 1, INKY)
  }
  // Табличка з червоним хрестом на даху
  const sx = x + w / 2
  solid(c, box(sx - 24, top - 38, 48, 30, 5), '#ffffff', [sx - 24, top - 38, 48, 30], { width: 1.8, ink: INKY })
  cross(c, sx, top - 23, 9)
  if (night) fill(c, box(sx - 24, top - 38, 48, 30, 5), 'rgba(255,120,110,.12)')
  for (const px of [sx - 14, sx + 14]) line(c, poly([[px, top - 8], [px, top - 4]], false), 2, INKY)
}
