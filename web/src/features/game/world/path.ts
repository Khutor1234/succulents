import type { Rect } from '../art/scene'

/** Куди можна ступити й як обійти меблі: сітка клітинок по 16 одиниць і пошук найкоротшого шляху (A*) */

const CELL = 16
/** Наскільки близько героїня підходить до меблів */
const PAD_X = 17
const PAD_Y = 7
export type Point = { x: number; y: number }

export class Ground {
  private cols: number
  private rows: number
  private blocked: Uint8Array
  private walls: Rect[]
  private w: number
  private h: number

  constructor(w: number, h: number, walls: Rect[]) {
    this.w = w
    this.h = h
    this.walls = walls
    this.cols = Math.ceil(w / CELL)
    this.rows = Math.ceil(h / CELL)
    this.blocked = new Uint8Array(this.cols * this.rows)
    for (let i = 0; i < this.blocked.length; i++) if (!this.free(this.center(i))) this.blocked[i] = 1
  }

  free({ x, y }: Point) {
    if (x < 8 || y < 8 || x > this.w - 8 || y > this.h - 8) return false
    return !this.walls.some(([wx, wy, ww, wh]) => x > wx - PAD_X && x < wx + ww + PAD_X && y > wy - PAD_Y && y < wy + wh + PAD_Y)
  }

  private center(i: number): Point {
    return { x: ((i % this.cols) + 0.5) * CELL, y: (Math.floor(i / this.cols) + 0.5) * CELL }
  }

  /** Найближча до точки вільна клітинка */
  private cell(p: Point) {
    let best = -1
    let near = Infinity
    for (let i = 0; i < this.blocked.length; i++) {
      if (this.blocked[i]) continue
      const c = this.center(i)
      const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2
      if (d < near) [near, best] = [d, i]
    }
    return best
  }

  private clear(a: Point, b: Point) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6)
    for (let i = 1; i < n; i++) if (!this.free({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })) return false
    return true
  }

  /** Шлях без початкової точки. Туди не дійти — до найближчого місця. `exact` — стати саме в цю точку (біля меблів) */
  route(from: Point, to: Point, exact = false): Point[] {
    const start = this.cell(from)
    const goal = this.cell(to)
    if (start < 0 || goal < 0) return []
    const end = exact || this.free(to) ? to : this.center(goal)
    if (this.clear(from, end)) return [end]
    const size = this.blocked.length
    const cost = new Float32Array(size).fill(Infinity)
    const prev = new Int32Array(size).fill(-1)
    const closed = new Uint8Array(size)
    const target = this.center(goal)
    const guess = (i: number) => Math.hypot(this.center(i).x - target.x, this.center(i).y - target.y) / CELL
    const open = [start]
    const score = new Float32Array(size).fill(Infinity)
    cost[start] = 0
    score[start] = guess(start)
    while (open.length) {
      let k = 0
      for (let i = 1; i < open.length; i++) if (score[open[i]] < score[open[k]]) k = i
      const at = open.splice(k, 1)[0]
      if (at === goal) break
      if (closed[at]) continue
      closed[at] = 1
      const cx = at % this.cols
      const cy = Math.floor(at / this.cols)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx
          const ny = cy + dy
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue
          const next = ny * this.cols + nx
          if (this.blocked[next] || closed[next]) continue
          // Навскіс — лише якщо обидва боки вільні, щоб не зрізати кути столів
          if (dx && dy && (this.blocked[cy * this.cols + nx] || this.blocked[ny * this.cols + cx])) continue
          const c = cost[at] + (dx && dy ? 1.414 : 1)
          if (c >= cost[next]) continue
          cost[next] = c
          prev[next] = at
          score[next] = c + guess(next)
          open.push(next)
        }
    }
    if (prev[goal] < 0 && goal !== start) return []
    const cells: Point[] = []
    for (let i = goal; i !== start && i >= 0; i = prev[i]) cells.unshift(this.center(i))
    cells.push(end)
    // Зайві повороти прибираємо: ідемо навпростець, поки видно дорогу
    const path: Point[] = []
    let at = from
    for (let i = 0; i < cells.length; ) {
      let j = cells.length - 1
      while (j > i && !this.clear(at, cells[j])) j--
      at = cells[j]
      path.push(at)
      i = j + 1
    }
    return path
  }
}
