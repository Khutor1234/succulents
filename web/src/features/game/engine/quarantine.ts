import { move } from './actions'
import { SLOTS } from './sim'
import { PESTS, type GameState, type PestId, type Plant } from './types'

/**
 * Карантин: хворих на одне й те саме — разом на окрему полицю. Шкідники переходять лише на сусіда по полиці
 * (spread у sim.ts), тож важливо, щоб поруч із хворою не стояла здорова.
 */
export interface Transfer {
  id: string
  shelf: number
  slot: number
}

const sick = (p: Plant) => !p.dead && !!p.pest?.seen
const healthy = (p: Plant) => !p.dead && !p.pest?.seen && p.stage !== 'leaf'
/** Лікарня закрита: у ній ніхто ні до кого не торкається */
const touching = (s: GameState, a: Plant, b: Plant) => a.shelf === b.shelf && Math.abs(a.slot - b.slot) === 1 && s.shelves[a.shelf]?.kind !== 'hospital'

/** Здорові, на яких шкідник може перейти: стоять поруч із хворою (з однією чи з усіма) */
export const atRisk = (s: GameState, from?: Plant) =>
  s.plants.filter((p) => healthy(p) && s.plants.some((x) => sick(x) && (!from || x.id === from.id) && touching(s, p, x)))

const apply = (s: GameState, list: Transfer[]) => list.reduce((g, t) => move(g, t.id, t.shelf, t.slot).state, s)

/** Куди переставити хворих, щоб поруч лишилось якнайменше здорових; порожньо — краще, ніж є, не вийде */
export function quarantine(start: GameState, only?: PestId): Transfer[] {
  let s = start
  const all: Transfer[] = []
  const taken = new Set<number>()
  for (const pest of PESTS) {
    if (only && pest !== only) continue
    const group = s.plants.filter((p) => sick(p) && p.pest!.id === pest)
    for (let i = 0; i < group.length; i += SLOTS) {
      const part = group.slice(i, i + SLOTS)
      let best: { score: number; list: Transfer[] } = { score: atRisk(s).length * 10, list: [] }
      // Спершу — лікарня, якщо вона є й вільна: там хворі не заразять нікого
      const order = [...s.shelves.keys()].sort((a, b) => Number(s.shelves[b].kind === 'hospital') - Number(s.shelves[a].kind === 'hospital'))
      for (const shelf of order) {
        if (taken.has(shelf)) continue
        for (const right of [false, true]) {
          // Хто вже на місці, той не рухається
          const slots = part.map((_, k) => (right ? SLOTS - 1 - k : k))
          const stay = new Set(part.filter((p) => p.shelf === shelf && slots.includes(p.slot)).map((p) => p.slot))
          const free = slots.filter((x) => !stay.has(x))
          const list = part.filter((p) => !(p.shelf === shelf && stay.has(p.slot))).map((p, k) => ({ id: p.id, shelf, slot: free[k] }))
          const score = atRisk(apply(s, list)).length * 10 + list.length - (s.shelves[shelf].kind === 'hospital' ? 0.5 : 0)
          if (score < best.score) best = { score, list }
        }
      }
      if (best.list.length) taken.add(best.list[0].shelf)
      s = apply(s, best.list)
      all.push(...best.list)
    }
  }
  return all
}
