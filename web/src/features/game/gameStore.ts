import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { create } from 'zustand'
import { db } from '../../firebase/config'
import { reportError } from '../../lib/monitoring'
import { fillIn, newGame } from './engine/actions'
import { levelUp } from './engine/goals'
import { levelOf, nextDay } from './engine/sim'
import type { GameState, Outcome, Tone } from './engine/types'
import { saveRank } from './ranking'

/**
 * Гра одного гравця: стан у пам'яті, одразу копія в браузері, а в базу (games/{uid}) — не частіше ніж раз на хвилину
 * й коли людина йде зі сторінки. Стан лежить одним рядком (data): так база не будує зайвих індексів по кожній рослині.
 */

/** Скільки справжніх мілісекунд триває ігровий день за звичайної швидкості */
export const DAY_MS = 8000
export const SPEEDS = [0, 1, 4] as const
export type Speed = (typeof SPEEDS)[number]
/** Поки гравця немає, час іде поволі (день за годину) й щонайбільше стільки днів — за ніч теплиця не загине */
const AWAY_MAX = 10
const SAVE_EVERY = 60_000

const key = (uid: string) => `succulents.game.${uid}`

interface Message {
  id: number
  tone: Tone
  text: string
}
interface GameStore {
  uid: string | null
  status: 'idle' | 'loading' | 'new' | 'ready' | 'error'
  game: GameState | null
  speed: Speed
  /** Остання відповідь гри — показується плашкою */
  message: Message | null
  /** Щойно досягнутий рівень — вікно з подарунком */
  level: number | null
  saveFailed: boolean
  load: (uid: string) => Promise<void>
  start: () => void
  /** `quiet` — без плашки з відповіддю */
  act: (run: (s: GameState) => Outcome, quiet?: boolean) => Outcome | null
  tell: (tone: Tone, text: string) => void
  tick: () => void
  setSpeed: (speed: Speed) => void
  dismiss: () => void
  setNick: (nick: string | undefined) => void
  closeLevel: () => void
  save: (force?: boolean) => void
}

const valid = (raw: unknown): GameState | null => {
  if (typeof raw !== 'string') return null
  try {
    const s = JSON.parse(raw) as GameState
    return s?.v === 1 && Array.isArray(s.plants) ? fillIn(s) : null
  } catch {
    return null
  }
}
const readLocal = (uid: string) => {
  try {
    return valid(localStorage.getItem(key(uid)))
  } catch {
    return null
  }
}

/** Час, поки гравця не було: рослини трохи підросли, та нічого не загинуло */
function catchUp(s: GameState, now: number): { game: GameState; days: number } {
  const days = Math.min(AWAY_MAX, Math.floor((now - s.savedAt) / 3_600_000))
  let game = s
  for (let i = 0; i < days; i++) game = nextDay(game, true)
  return { game, days: Math.max(0, days) }
}

let lastSave = 0
let saved: GameState | null = null
let messageId = 0

export const useGame = create<GameStore>((set, get) => ({
  uid: null,
  status: 'idle',
  game: null,
  speed: 1,
  message: null,
  level: null,
  saveFailed: false,

  load: async (uid) => {
    if (get().uid === uid && get().status !== 'idle' && get().status !== 'error') return
    set({ uid, status: 'loading', game: null, message: null, saveFailed: false })
    const local = readLocal(uid)
    let remote: GameState | null = null
    try {
      remote = valid((await getDoc(doc(db, 'games', uid))).data()?.data)
    } catch (e) {
      // Бази немає на зв'язку: якщо є копія в браузері — граємо з неї
      reportError(e, { action: 'game_load' })
      if (!local) {
        // Немає зв'язку — нову гру не починаємо, щоб не затерти збережену. Заборонено правилами — затерти й не вийде.
        const denied = (e as { code?: string }).code === 'permission-denied'
        set({ status: denied ? 'new' : 'error', saveFailed: true })
        return
      }
    }
    if (get().uid !== uid) return
    const last = [local, remote].filter((s) => s !== null).sort((a, b) => b.savedAt - a.savedAt)[0]
    if (!last) return set({ status: 'new' })
    const { game, days } = catchUp(last, Date.now())
    set({ status: 'ready', game, message: days > 0 ? { id: ++messageId, tone: 'info', text: `away:${days}` } : null })
  },

  start: () => {
    set({ status: 'ready', game: newGame(Date.now(), (Math.random() * 2 ** 31) | 0) })
    get().save(true)
  },

  tell: (tone, text) => set({ message: { id: ++messageId, tone, text } }),

  act: (run, quiet) => {
    const { game } = get()
    if (!game) return null
    const result = run(game)
    const up = levelUp(game, result.state)
    if (up) {
      set({ game: up.state, level: up.level, ...(!quiet && { message: null }) })
      get().save()
      return result
    }
    set({ game: result.state, ...(!quiet && { message: { id: ++messageId, tone: result.tone, text: result.text } }) })
    get().save()
    return result
  },

  tick: () => {
    const { game } = get()
    if (!game) return
    const day = nextDay(game)
    const up = levelUp(game, day)
    const next = up?.state ?? day
    if (up) set({ level: up.level })
    // Найважливіше, що сталося за день, — плашкою (решта — у щоденнику)
    const news = next.log[0]?.day === next.day ? next.log[0] : null
    set({ game: next, ...(news && { message: { id: ++messageId, tone: news.tone, text: news.text } }) })
    get().save()
  },

  setSpeed: (speed) => set({ speed }),
  dismiss: () => set({ message: null }),
  setNick: (nick) => {
    set((s) => ({ game: s.game && { ...s.game, nick } }))
    get().save(true)
  },
  closeLevel: () => set({ level: null }),

  save: (force = false) => {
    const { uid, game } = get()
    if (!uid || !game || (game === saved && !force)) return
    const now = Date.now()
    const snapshot = { ...game, savedAt: now }
    const data = JSON.stringify(snapshot)
    try {
      localStorage.setItem(key(uid), data)
    } catch {
      /* приватний режим — лишається база */
    }
    if (!force && now - lastSave < SAVE_EVERY) return
    lastSave = now
    saved = game
    if (game.nick) void saveRank(uid, game)
    setDoc(doc(db, 'games', uid), { data, day: game.day, level: levelOf(game.xp), plants: game.plants.length, updatedAt: serverTimestamp() })
      .then(() => set({ saveFailed: false }))
      .catch((e: unknown) => {
        reportError(e, { action: 'game_save' })
        set({ saveFailed: true })
      })
  },
}))
