import { shopPlant } from './plants'
import { rarityOf, RARITY_POINTS, rank } from './rarity'
import { pick, roll } from './rng'
import { levelOf } from './sim'
import { PESTS, type Counted, type GameState, type Outcome, type Quest, type Reward } from './types'

/** Завдання (три на вибір, виконали — нове) і досягнення (раз за гру). За них — монети, компост і пилок. */

const QUESTS: { kind: Counted; need: [number, number]; level: number; reward: Reward }[] = [
  { kind: 'water', need: [5, 10], level: 1, reward: { coins: 15 } },
  { kind: 'trim', need: [3, 5], level: 1, reward: { coins: 12, compost: 2 } },
  { kind: 'feed', need: [2, 4], level: 1, reward: { coins: 16 } },
  { kind: 'sold', need: [2, 4], level: 1, reward: { coins: 25 } },
  { kind: 'leaf', need: [2, 4], level: 1, reward: { coins: 18, compost: 1 } },
  { kind: 'repot', need: [1, 3], level: 1, reward: { coins: 16, compost: 2 } },
  { kind: 'grown', need: [1, 3], level: 1, reward: { coins: 25 } },
  { kind: 'planted', need: [1, 2], level: 1, reward: { coins: 22 } },
  { kind: 'orders', need: [1, 2], level: 1, reward: { coins: 30, pollen: 1 } },
  { kind: 'cured', need: [1, 1], level: 2, reward: { coins: 28, pollen: 1 } },
  { kind: 'pollen', need: [3, 6], level: 2, reward: { coins: 24, pollen: 2 } },
  { kind: 'crossed', need: [1, 1], level: 2, reward: { coins: 30, pollen: 3 } },
]
export const QUEST_SLOTS = 3

export function newQuest(s: GameState): Quest {
  const level = levelOf(s.xp)
  const busy = new Set(s.quests.map((q) => q.kind))
  // Лікувати просимо, лише коли є кого: хворіють рідко
  if (!s.plants.some((p) => p.pest?.seen && !p.dead)) busy.add('cured')
  const q = pick(s, QUESTS.filter((x) => x.level <= level && !busy.has(x.kind)))
  const need = q.need[0] + Math.floor(roll(s) * (q.need[1] - q.need[0] + 1))
  // Більше роботи й вищий рівень — більша нагорода
  const k = (need / q.need[0]) ** 0.7 * (1 + (level - 1) * 0.12)
  return { id: `q${s.nextId++}`, kind: q.kind, need, have: 0, reward: { ...q.reward, coins: Math.round((q.reward.coins ?? 0) * k) } }
}
export function count(s: GameState, kind: Counted, n = 1) {
  s.done[kind] = (s.done[kind] ?? 0) + n
  for (const q of s.quests) if (q.kind === kind) q.have = Math.min(q.need, q.have + n)
}

export interface Goal {
  id: string
  /** Скільки є й скільки треба */
  have: (s: GameState) => number
  need: number
  reward: Reward
}
const inAlbum = (s: GameState, from: number) => s.album.filter((id) => shopPlant(id) && rank(rarityOf({ shopId: id } as never)) >= from).length
const steps = (id: string, have: Goal['have'], list: [number, Reward][]): Goal[] => list.map(([need, reward]) => ({ id: `${id}:${need}`, have, need, reward }))
export const GOALS: Goal[] = [
  ...steps('album', (s) => s.album.length, [[10, { coins: 60 }], [30, { coins: 150, pollen: 5 }], [80, { coins: 400, pollen: 15 }], [200, { coins: 1200, pollen: 40 }]]),
  ...steps('rare', (s) => inAlbum(s, 2), [[1, { coins: 40, pollen: 2 }], [10, { coins: 200, pollen: 10 }]]),
  ...steps('epic', (s) => inAlbum(s, 3), [[1, { coins: 100, pollen: 5 }]]),
  ...steps('legendary', (s) => inAlbum(s, 4), [[1, { coins: 250, pollen: 12 }], [5, { coins: 900, pollen: 40 }]]),
  ...steps('cured', (s) => s.done.cured ?? 0, [[1, { coins: 25 }], [10, { coins: 120, compost: 10 }], [40, { coins: 400, compost: 25 }]]),
  ...steps('pests', (s) => PESTS.filter((p) => s.met.includes(p)).length, [[4, { coins: 50 }], [PESTS.length, { coins: 250, pollen: 10 }]]),
  ...steps('cultivars', (s) => s.cultivars.length, [[1, { coins: 60, pollen: 3 }], [10, { coins: 350, pollen: 20 }]]),
  ...steps('orders', (s) => s.stats.orders, [[5, { coins: 60 }], [25, { coins: 250, pollen: 8 }]]),
  ...steps('trim', (s) => s.done.trim ?? 0, [[20, { coins: 50, compost: 10 }]]),
  ...steps('shelves', (s) => s.shelves.length, [[4, { coins: 60 }], [10, { coins: 500, pollen: 15 }], [16, { coins: 900, pollen: 25 }]]),
]
export const goalReady = (s: GameState, g: Goal) => !s.goals.includes(g.id) && g.have(s) >= g.need
/** Показуємо з кожного ряду лише найближче досягнення — довгого списку ніхто не читає */
export const openGoals = (s: GameState) => {
  const seen = new Set<string>()
  return GOALS.filter((g) => {
    const row = g.id.split(':')[0]
    if (s.goals.includes(g.id) || seen.has(row)) return false
    seen.add(row)
    return true
  })
}
export const readyCount = (s: GameState) => s.quests.filter((q) => q.have >= q.need).length + openGoals(s).filter((g) => goalReady(s, g)).length

export function give(s: GameState, r: Reward) {
  s.coins += r.coins ?? 0
  s.compost += r.compost ?? 0
  s.pollen += r.pollen ?? 0
}
export function claim(prev: GameState, id: string): Outcome {
  const s = structuredClone(prev)
  const quest = s.quests.find((q) => q.id === id && q.have >= q.need)
  const goal = GOALS.find((g) => g.id === id && goalReady(s, g))
  const reward = quest?.reward ?? goal?.reward
  if (!reward) return { state: prev, tone: 'info', text: 'gone', ok: false }
  give(s, reward)
  s.xp += quest ? 14 : 25
  if (quest) {
    const at = s.quests.indexOf(quest)
    s.quests[at] = newQuest(s)
  } else s.goals.push(id)
  return { state: s, tone: quest ? 'good' : 'wow', text: `claimed:${reward.coins ?? 0}:${reward.compost ?? 0}:${reward.pollen ?? 0}`, ok: true }
}

/** Новий рівень: невеликий подарунок. Повертає рівень, якщо він щойно виріс */
export function levelUp(prev: GameState, s: GameState): { state: GameState; level: number } | null {
  const level = levelOf(s.xp)
  if (level <= levelOf(prev.xp)) return null
  const state = structuredClone(s)
  give(state, levelGift(level))
  return { state, level }
}
export const levelGift = (level: number): Reward => ({ coins: 20 + level * 10, pollen: 1 + Math.floor(level / 2), compost: 2 })

/** Очки рейтингу: досвід, рідкісність зібраного й виведене. Монети не рахуються — їх не можна «купити» */
export const scoreOf = (s: GameState) =>
  s.xp + s.album.reduce((n, id) => n + RARITY_POINTS[rarityOf({ shopId: id } as never)], 0) + s.cultivars.length * 15 + s.stats.orders * 5
