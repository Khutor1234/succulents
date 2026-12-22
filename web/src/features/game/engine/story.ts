import { decorOf } from './decor'
import { give } from './goals'
import type { GamePlant } from '../look'
import { canCross } from './genetics'
import { shopPlant, SHOP_PLANTS } from './plants'
import { rank, rarityOf } from './rarity'
import { pick } from './rng'
import { levelOf } from './sim'
import type { Breed, DeviceId, GameState, Outcome, Reward, SeedLot, Tally } from './types'

/**
 * Сюжет: листи бабусі Ганни — ботанікині, яка збудувала цю теплицю, а тепер мандрує батьківщиною ехеверій
 * і пише онуці, чого навчитись далі. Десять розділів, кожен відкривається з рівнем.
 * Кроки — звичайні дії гри: `count` рахує, скільки зроблено від початку розділу, `have` — що вже є зараз.
 * Тексти листів і кроків — texts.ts (STORY, STORY_STEP).
 */

export type Have = 'album' | 'rare' | 'cultivars' | 'size' | 'shelves' | 'lamps' | 'mutants' | `device:${DeviceId}`
export type StoryCheck = { count: Tally } | { have: Have }
export interface StoryStep {
  check: StoryCheck
  need: number
}
export interface StoryReward extends Reward {
  xp?: number
  /** Прикраса в подарунок (engine/decor.ts); уже є — замість неї її ціна монетами */
  decor?: string
  /** Пакетик насіння: дві рослини з альбому (чи прості ехеверії), що схрещуються */
  seeds?: boolean
}
export interface Chapter {
  /** Ключ текстів у STORY */
  id: string
  /** З якого рівня гравця відкривається */
  level: number
  steps: StoryStep[]
  reward: StoryReward
}

const count = (key: Tally, need: number): StoryStep => ({ check: { count: key }, need })
const have = (key: Have, need = 1): StoryStep => ({ check: { have: key }, need })

export const CHAPTERS: readonly Chapter[] = [
  { id: 'letter', level: 1, steps: [count('water', 4), count('leaf', 1), count('trim', 1)], reward: { coins: 40, compost: 3, xp: 15 } },
  { id: 'roots', level: 2, steps: [count('rooted', 1), count('repot', 1), count('sold', 1)], reward: { coins: 60, xp: 20, decor: 'gh-radio' } },
  { id: 'buyers', level: 2, steps: [have('device:brush'), count('planted', 1), count('orders', 1)], reward: { coins: 70, pollen: 2, xp: 20 } },
  { id: 'guests', level: 3, steps: [have('device:loupe'), count('inspect', 3), count('cut', 1)], reward: { coins: 80, compost: 5, xp: 25 } },
  // Подарунок — пакетик насіння від бабусі: щоб посіяти, не чекаючи, поки щось зацвіте
  { id: 'family', level: 3, steps: [count('pup', 1), have('album', 8), have('rare', 1)], reward: { coins: 100, pollen: 4, xp: 25, decor: 'gh-hammock', seeds: true } },
  { id: 'seeds', level: 4, steps: [count('sown', 1), have('cultivars', 1)], reward: { coins: 130, pollen: 4, xp: 30 } },
  // Ехеверії цвітуть здебільшого навесні й улітку — цей розділ може чекати на весну
  { id: 'flowers', level: 5, steps: [count('pollen', 3), count('crossed', 1)], reward: { coins: 130, pollen: 6, xp: 30 } },
  { id: 'bigger', level: 5, steps: [have('size', 3), have('shelves', 6), have('lamps', 1)], reward: { coins: 150, xp: 35, decor: 'gh-birdhouse' } },
  { id: 'show', level: 7, steps: [have('cultivars', 2), count('orders', 3), have('rare', 3)], reward: { coins: 260, pollen: 10, xp: 50, decor: 'gh-stained' } },
  { id: 'home', level: 8, steps: [have('size', 4), have('album', 35)], reward: { coins: 400, pollen: 20, xp: 60, decor: 'shop-chandelier' } },
]

const tally = (s: GameState, key: Tally) => s.done[key] ?? 0
function haveNow(s: GameState, key: Have): number {
  if (key.startsWith('device:')) return s.devices.includes(key.slice(7) as DeviceId) ? 1 : 0
  switch (key) {
    case 'album':
      return s.album.length
    case 'rare':
      return s.album.filter((id) => shopPlant(id) && rank(rarityOf({ shopId: id } as never)) >= 2).length
    case 'cultivars':
      return s.cultivars.length
    case 'size':
      return s.size
    case 'shelves':
      return s.shelves.filter((x) => x.kind !== 'hospital').length
    case 'lamps':
      return s.shelves.filter((x) => x.lamp > 0 && x.kind !== 'hospital').length
    case 'mutants':
      return tally(s, 'mutant')
  }
  return 0
}

/** Ключ тексту кроку (STORY_STEP): `count:water` чи `have:album` */
export const stepKey = (st: StoryStep) => ('count' in st.check ? `count:${st.check.count}` : `have:${st.check.have}`)

function progress(s: GameState, st: StoryStep): number {
  if ('have' in st.check) return haveNow(s, st.check.have)
  const from = s.story?.from?.[st.check.count] ?? 0
  return Math.max(0, tally(s, st.check.count) - from)
}

export interface StoryView {
  /** Номер розділу з нуля; дорівнює CHAPTERS.length, коли все пройдено */
  index: number
  total: number
  chapter: Chapter | null
  /** Розділ ще закритий рівнем */
  locked: boolean
  steps: { key: string; need: number; have: number; done: boolean }[]
  /** Усі кроки виконано й рівня досить — можна забрати нагороду */
  ready: boolean
  finished: boolean
}

export function storyState(s: GameState): StoryView {
  const index = Math.min(s.story?.chapter ?? 0, CHAPTERS.length)
  const chapter = CHAPTERS[index] ?? null
  if (!chapter) return { index, total: CHAPTERS.length, chapter: null, locked: false, steps: [], ready: false, finished: true }
  const locked = levelOf(s.xp) < chapter.level
  const steps = chapter.steps.map((st) => {
    const have = progress(s, st)
    return { key: stepKey(st), need: st.need, have: Math.min(have, st.need), done: have >= st.need }
  })
  return { index, total: CHAPTERS.length, chapter, locked, steps, ready: !locked && steps.every((x) => x.done), finished: false }
}

/** Що зроблено зараз — з цього рахуються кроки наступного розділу */
function snapshot(s: GameState, ch: Chapter | undefined) {
  const from: Partial<Record<string, number>> = {}
  for (const st of ch?.steps ?? []) if ('count' in st.check) from[st.check.count] = tally(s, st.check.count)
  return from
}

/** Насіння від бабусі: мама й тато — з альбому гравця, якщо там є пара близьких родів */
function giftSeeds(s: GameState): SeedLot {
  const own = s.album.map((id) => shopPlant(id)).filter((p) => !!p)
  const pool = own.length >= 2 ? own : SHOP_PLANTS.filter((p) => p.genus === 'Echeveria' && p.price <= 200)
  const mother = pick(s, pool)
  const fathers = pool.filter((p) => p !== mother && canCross(breedOf(mother), breedOf(p)))
  const father = fathers.length ? pick(s, fathers) : pick(s, SHOP_PLANTS.filter((p) => p !== mother && canCross(breedOf(mother), breedOf(p))))
  return { id: `s${s.nextId++}`, mother: breedOf(mother), father: breedOf(father ?? mother) }
}
const breedOf = (p: GamePlant): Breed => ({ shopId: p.id, name: p.name, genus: p.genus, look: p.look })

/** Забрати нагороду розділу й відкрити наступний лист */
export function claimStory(prev: GameState): Outcome {
  const view = storyState(prev)
  if (view.finished || !view.chapter) return { state: prev, tone: 'info', text: 'gone', ok: false }
  if (view.locked) return { state: prev, tone: 'info', text: `storyLocked:${view.chapter.level}`, ok: false }
  if (!view.ready) return { state: prev, tone: 'info', text: 'storyNotYet', ok: false }
  const s = structuredClone(prev)
  const { reward, id } = view.chapter
  give(s, reward)
  s.xp += reward.xp ?? 0
  const decor = reward.decor ? decorOf(reward.decor) : undefined
  s.decor ??= []
  if (decor && !s.decor.includes(decor.id)) s.decor.push(decor.id)
  else if (decor) s.coins += decor.price
  if (reward.seeds) s.seeds.push(giftSeeds(s))
  const next = view.index + 1
  s.story = { chapter: next, claimed: [...(s.story?.claimed ?? []), id], from: snapshot(s, CHAPTERS[next]) }
  return { state: s, tone: 'wow', text: `storyDone:${id}`, ok: true }
}
