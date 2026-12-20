import { collection, deleteDoc, doc, getCountFromServer, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { reportError } from '../../lib/monitoring'
import { useAuth } from '../auth/authStore'
import { scoreOf } from './engine/goals'
import { levelOf } from './engine/sim'
import type { GameState } from './engine/types'

/** Рейтинг гри: gameRanking/{uid}. У ньому лише ті, хто вигадав собі нікнейм; справжнього імені там немає. */
export interface Rank {
  uid: string
  nick: string
  score: number
  level: number
  album: number
  bred: number
  /** Власниця магазину: може поповнювати собі рахунок, тож показується без місця */
  seller: boolean
  blocked: boolean
}
const TOP = 50
const all = collection(db, 'gameRanking')
/** Чи прибрано з рейтингу продавцем: правила не дають це змінити, тож треба надсилати те саме */
let blocked = false

export const NICK = { min: 2, max: 20 }
/** Лише літери, цифри, пробіл, дефіс, крапка й підкреслення */
export const cleanNick = (raw: string) => raw.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NICK.max)

export async function saveRank(uid: string, s: GameState) {
  const row = () => ({
    nick: s.nick!, score: scoreOf(s), level: levelOf(s.xp), album: s.album.length, bred: s.cultivars.length,
    seller: useAuth.getState().role === 'seller', blocked, updatedAt: serverTimestamp(),
  })
  try {
    await setDoc(doc(all, uid), row())
  } catch {
    blocked = !blocked
    await setDoc(doc(all, uid), row()).catch((e: unknown) => {
      blocked = !blocked
      reportError(e, { action: 'game_rank' })
    })
  }
}
export const leaveRank = (uid: string) => deleteDoc(doc(all, uid))
export const blockRank = (uid: string, on: boolean) => updateDoc(doc(all, uid), { blocked: on })

export async function loadRanks(): Promise<Rank[]> {
  const found = await getDocs(query(all, orderBy('score', 'desc'), limit(TOP)))
  return found.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Rank, 'uid'>) }))
}
/** Місце того, хто не вмістився в перші 50 */
export const placeOf = async (score: number) => (await getCountFromServer(query(all, where('score', '>', score)))).data().count + 1
