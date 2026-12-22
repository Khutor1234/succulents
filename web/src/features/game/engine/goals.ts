import { shopPlant } from './plants'
import { rarityOf, RARITY_POINTS, rank } from './rarity'
import { pick, roll } from './rng'
import { levelOf } from './sim'
import { leafOdds, POLLEN_KEEP } from './biology'
import { canCross } from './genetics'
import { PESTS, type Counted, type GameState, type Outcome, type Quest, type Reward, type Tally } from './types'

/** Завдання (три на вибір, виконали — нове) і досягнення (раз за гру). За них — монети, компост і пилок. */

/**
 * Завдання — лише ті, які зараз справді можна виконати: є кого полити, є доросла для листка, є пензлик для пилку…
 * `can` перевіряє це за станом гри; немає жодного підхожого — беремо найпростіші (полити, пересадити).
 */
interface QuestKind {
  kind: Counted
  need: [number, number]
  level: number
  reward: Reward
  can: (s: GameState) => boolean
}
const alive = (s: GameState) => s.plants.filter((p) => !p.dead)
const rooted = (s: GameState) => alive(s).filter((p) => p.stage === 'young' || p.stage === 'adult')
const adults = (s: GameState) => alive(s).filter((p) => p.stage === 'adult')
const flowers = (s: GameState) => alive(s).filter((p) => p.bloomUntil > s.day && !p.pods)
const QUESTS: QuestKind[] = [
  { kind: 'water', need: [4, 8], level: 1, reward: { coins: 15 }, can: (s) => alive(s).length > 0 },
  { kind: 'trim', need: [2, 4], level: 1, reward: { coins: 12, compost: 2 }, can: (s) => rooted(s).length >= 2 },
  { kind: 'feed', need: [2, 3], level: 1, reward: { coins: 16 }, can: (s) => rooted(s).length >= 2 },
  { kind: 'sold', need: [1, 3], level: 1, reward: { coins: 22 }, can: (s) => rooted(s).length >= 4 },
  { kind: 'leaf', need: [1, 3], level: 1, reward: { coins: 18, compost: 1 }, can: (s) => adults(s).some((p) => leafOdds(p.breed.genus, p.breed.look.ruffle) >= 0.2) },
  { kind: 'rooted', need: [1, 2], level: 1, reward: { coins: 24, compost: 1 }, can: (s) => alive(s).some((p) => p.stage === 'leaf' || p.stage === 'cutting') },
  { kind: 'repot', need: [1, 2], level: 1, reward: { coins: 16, compost: 2 }, can: (s) => rooted(s).some((p) => p.soilType === 'universal') },
  { kind: 'grown', need: [1, 2], level: 1, reward: { coins: 25 }, can: (s) => alive(s).some((p) => p.stage === 'young') },
  { kind: 'planted', need: [1, 2], level: 1, reward: { coins: 20 }, can: (s) => s.coins >= 40 },
  { kind: 'orders', need: [1, 2], level: 1, reward: { coins: 30, pollen: 1 }, can: (s) => s.orders.length > 0 },
  // Лікувати просимо, лише коли є кого: хворіють рідко
  { kind: 'cured', need: [1, 1], level: 2, reward: { coins: 28, pollen: 1 }, can: (s) => alive(s).some((p) => p.pest?.seen) },
  { kind: 'pup', need: [1, 1], level: 2, reward: { coins: 22, compost: 1 }, can: (s) => alive(s).some((p) => p.pups > 0) },
  // Пилок і запилення — лише коли хтось цвіте: ехеверії цвітуть здебільшого навесні й улітку
  { kind: 'pollen', need: [1, 3], level: 2, reward: { coins: 24, pollen: 2 }, can: (s) => s.devices.includes('brush') && flowers(s).some((p) => p.pollenOf !== p.bloomUntil) },
  {
    kind: 'crossed', need: [1, 1], level: 3, reward: { coins: 35, pollen: 3 },
    can: (s) => s.devices.includes('brush') && flowers(s).some((m) => alive(s).some((f) => f !== m && canCross(m.breed, f.breed) && (f.bloomUntil > s.day || (f.pollenDay !== undefined && s.day <= f.pollenDay + POLLEN_KEEP)))),
  },
  { kind: 'sown', need: [1, 1], level: 3, reward: { coins: 30, pollen: 2 }, can: (s) => s.seeds.length > 0 || alive(s).some((p) => p.pods) },
]
export const QUEST_SLOTS = 3

export function newQuest(s: GameState, not?: Counted): Quest {
  const level = levelOf(s.xp)
  const busy = new Set(s.quests.map((q) => q.kind))
  if (not) busy.add(not)
  const open = QUESTS.filter((x) => x.level <= level && !busy.has(x.kind))
  const fit = open.filter((x) => x.can(s))
  const q = pick(s, fit.length ? fit : open.length ? open : QUESTS.filter((x) => x.kind === 'water' || x.kind === 'repot'))
  const need = q.need[0] + Math.floor(roll(s) * (q.need[1] - q.need[0] + 1))
  // Більше роботи й вищий рівень — більша нагорода
  const k = (need / q.need[0]) ** 0.7 * (1 + (level - 1) * 0.12)
  return { id: `q${s.nextId++}`, kind: q.kind, need, have: 0, reward: { ...q.reward, coins: Math.round((q.reward.coins ?? 0) * k) } }
}
/** Чи це завдання зараз можна виконати (ні — екран може підказати «Замінити») */
export const questPossible = (s: GameState, q: Quest) => q.have >= q.need || (QUESTS.find((x) => x.kind === q.kind)?.can(s) ?? true)
/** Замінити завдання на інше: раз на ігровий день, безкоштовно */
export const canSwapQuest = (s: GameState) => s.questSwapDay !== s.day
export function swapQuest(prev: GameState, id: string): Outcome {
  const at = prev.quests.findIndex((q) => q.id === id)
  if (at < 0) return { state: prev, tone: 'info', text: 'gone', ok: false }
  if (!canSwapQuest(prev)) return { state: prev, tone: 'info', text: 'questSwapLater', ok: false }
  const s = structuredClone(prev)
  s.quests[at] = newQuest(s, s.quests[at].kind)
  s.questSwapDay = s.day
  return { state: s, tone: 'good', text: 'questSwapped', ok: true }
}
export function count(s: GameState, kind: Tally, n = 1) {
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
  ...steps('mutants', (s) => s.done.mutant ?? 0, [[1, { coins: 80, pollen: 4 }], [5, { coins: 300, pollen: 15 }]]),
  ...steps('size', (s) => s.size, [[2, { coins: 40 }], [3, { coins: 120, compost: 5 }], [4, { coins: 300, pollen: 10 }]]),
  ...steps('shelves', (s) => s.shelves.filter((x) => x.kind !== 'hospital').length, [[4, { coins: 60 }], [10, { coins: 500, pollen: 15 }], [16, { coins: 900, pollen: 25 }]]),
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
