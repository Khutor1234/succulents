import { useEffect } from 'react'
import { Timestamp } from 'firebase/firestore'
import { queryClient } from './queryClient'

/**
 * Пам'ять у браузері — щоб після перезавантаження сторінка малювалась одразу з тим, що було минулого разу, а свіжі дані
 * тихо підмінялись, без лоадера й мигання (прохання власниці 19.12.2026).
 * 1) спільні дані сайту (новинки, закріплені статті, заставки) — REMEMBERED;
 * 2) свої числа відвідувача (бонуси, нові замовлення продавця) — useRemembered; після виходу з акаунта стираються.
 */
const PUBLIC_KEY = 'succulents.data'
const MINE_KEY = 'succulents.mine'
const REMEMBERED = [['products', 'home'], ['settings', 'homeArticles'], ['blogCovers']]

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null', revive)
  } catch {
    return null
  }
}
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value, (_, v) => (v instanceof Map ? { mapOf: [...v] } : v)))
  } catch {
    /* приватний режим чи немає місця — просто без пам'яті */
  }
}

/** Дати Firestore і списки Map зберігаються простими об'єктами — повертаємо їм справжній вигляд */
function revive(_: string, v: unknown) {
  if (!v || typeof v !== 'object') return v
  const o = v as { seconds?: unknown; nanoseconds?: unknown; mapOf?: unknown }
  if (typeof o.seconds === 'number' && typeof o.nanoseconds === 'number') return new Timestamp(o.seconds, o.nanoseconds)
  if (Array.isArray(o.mapOf)) return new Map(o.mapOf as [unknown, unknown][])
  return v
}

/** Викликати один раз до першого малювання. updatedAt: 1 — дані вважаються старими, тож одразу перечитуються з бази. */
export function restoreData() {
  const saved = (read(PUBLIC_KEY) ?? {}) as Record<string, unknown>
  for (const key of REMEMBERED) {
    const data = saved[key.join('/')]
    if (data) queryClient.setQueryData(key, data, { updatedAt: 1 })
  }
  queryClient.getQueryCache().subscribe((e) => {
    if (e.type !== 'updated' || e.action.type !== 'success') return
    const name = e.query.queryKey.join('/')
    if (!REMEMBERED.some((k) => k.join('/') === name)) return
    saved[name] = e.query.state.data
    write(PUBLIC_KEY, saved)
  })
}

interface Mine {
  uid: string
  values: Record<string, unknown>
}
let mine = read(MINE_KEY) as Mine | null

/** Хто зайшов (null — вийшли): числа іншого акаунта не показуємо й стираємо */
export function claimMine(uid: string | null) {
  if (mine?.uid === uid) return
  mine = uid ? { uid, values: {} } : null
  if (mine) write(MINE_KEY, mine)
  else
    try {
      localStorage.removeItem(MINE_KEY)
    } catch {
      /* приватний режим */
    }
}
export const mineUid = () => mine?.uid

/** Свіже значення, а поки його немає — те, що було минулого разу */
export function useRemembered<T>(name: string, value: T | undefined): T | undefined {
  const text = JSON.stringify(value)
  useEffect(() => {
    if (text === undefined || !mine || JSON.stringify(mine.values[name]) === text) return
    mine.values[name] = JSON.parse(text)
    write(MINE_KEY, mine)
  }, [name, text])
  return value ?? (mine?.values[name] as T | undefined)
}
