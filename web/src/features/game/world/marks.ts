import { blob, box, type Ctx, fill, INK, line, oval, poly } from '../art/ink'
import type { PestId } from '../engine/types'
import { PEST_ICON } from './pestMarks'

/** Позначки над рослинами (спрагла, шкідник, цвіте…) і дрібні іскри: краплі, сердечка, монетки */
type BaseMark = 'drop' | 'bug' | 'gift' | 'seed' | 'flower' | 'dead' | 'heart' | 'star' | 'leaf' | 'coin'
/** pest:<id> — над рослиною зі шкідником: свій значок для кожного шкідника */
export type MarkKind = BaseMark | `pest:${PestId}`

const DROP = blob([[0, -11], [7.5, 2], [5, 9], [0, 11], [-5, 9], [-7.5, 2]])
const LEAF = blob([[0, 10], [-8, 2], [-5, -8], [4, -11], [9, -3], [6, 6]])
const HEART = blob([[0, 10], [-10, 0], [-9, -8], [-3, -9], [0, -4], [3, -9], [9, -8], [10, 0]])
const STAR = poly(Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 4.5 : 11), -Math.cos((i * Math.PI) / 5) * (i % 2 ? 4.5 : 11)] as const))

const ICON: Record<BaseMark, (c: Ctx) => void> = {
  drop: (c) => {
    fill(c, DROP, '#4aa3cf')
    line(c, DROP, 2, '#1f4f6b')
    fill(c, oval(-2.6, 1, 1.8, 3.2, 0.3), '#d9f3ff')
  },
  bug: (c) => {
    for (const y of [-4, 1, 6]) line(c, poly([[-11, y - 2], [11, y - 2]], false), 2, INK)
    fill(c, oval(0, 2, 7.5, 9), '#d8483a')
    line(c, oval(0, 2, 7.5, 9), 2)
    fill(c, oval(0, -7, 5, 4), INK)
    line(c, poly([[0, -4], [0, 10]], false), 1.8)
    for (const [x, y] of [[-3.5, 1], [3.5, 1], [-3, 6], [3, 6]]) fill(c, oval(x, y, 1.6), INK)
  },
  gift: (c) => {
    const b = box(-10, -4, 20, 14, 2)
    fill(c, b, '#f2a03d')
    line(c, b, 2)
    fill(c, box(-2.5, -4, 5, 14), '#b8487a')
    line(c, blob([[0, -5], [-8, -11], [-9, -5]]), 2.4, '#b8487a')
    line(c, blob([[0, -5], [8, -11], [9, -5]]), 2.4, '#b8487a')
  },
  seed: (c) => {
    line(c, blob([[0, 10], [1, 2], [0, -3]], false), 2.6, '#2e5b45')
    for (const s of [-1, 1]) {
      const p = blob([[0, -2], [s * 9, -10], [s * 11, -3], [s * 5, 1]])
      fill(c, p, '#7fb862')
      line(c, p, 1.8, '#2e5b45')
    }
  },
  flower: (c) => {
    for (let i = 0; i < 5; i++) {
      const p = oval(Math.sin(i * 1.257) * 6.5, -Math.cos(i * 1.257) * 6.5, 5)
      fill(c, p, '#f08fa8')
      line(c, p, 1.6, '#8f3558')
    }
    fill(c, oval(0, 0, 4), '#ffd766')
    line(c, oval(0, 0, 4), 1.5, '#8f3558')
  },
  dead: (c) => {
    line(c, blob([[-2, 11], [0, 2], [5, -5], [2, -10]], false), 2.6, '#7a5a44')
    const p = blob([[1, -2], [-9, 0], [-11, 8], [-4, 6]])
    fill(c, p, '#a98b64')
    line(c, p, 1.8)
  },
  heart: (c) => {
    fill(c, HEART, '#e8607a')
    line(c, HEART, 2, '#7d2740')
  },
  star: (c) => {
    fill(c, STAR, '#ffd766')
    line(c, STAR, 2, '#a36a1c')
  },
  leaf: (c) => {
    fill(c, LEAF, '#8cc06b')
    line(c, LEAF, 2, '#2e5b45')
  },
  coin: (c) => {
    fill(c, oval(0, 0, 10), '#f2c25a')
    line(c, oval(0, 0, 10), 2, '#8f6418')
    line(c, oval(0, 0, 6), 1.6, '#c8923a')
  },
}

/** Іскри (k < 1) — самі малюнки; позначки — на світлій бульбашці з хвостиком */
export function paintMark(c: Ctx, kind: MarkKind, x: number, y: number, k = 1) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  if (k === 1) {
    const b = new Path2D()
    b.arc(0, 0, 18, Math.PI * 0.62, Math.PI * 0.38)
    b.lineTo(0, 25)
    b.closePath()
    fill(c, b, '#fffaf0')
    line(c, b, 2.2)
    c.scale(0.95, 0.95)
  }
  if (kind.startsWith('pest:')) PEST_ICON[kind.slice(5) as PestId](c)
  else ICON[kind as BaseMark](c)
  c.restore()
}
