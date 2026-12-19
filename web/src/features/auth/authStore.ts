import { onIdTokenChanged, type User } from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'
import { create } from 'zustand'
import { queryClient } from '../../app/queryClient'
import { claimMine, mineUid } from '../../app/remember'
import { auth, functions } from '../../firebase/config'
import { reportError, setMonitoringUser, track } from '../../lib/monitoring'

export type Role = 'customer' | 'seller'

interface AuthState {
  user: User | null
  role: Role
  /** true, поки Firebase ще не відповів, чи є залогінений користувач. */
  loading: boolean
  /** Скільки вітальних бонусів щойно нараховано (для банера «Вітаємо!»). 0 — нічого не показуємо. */
  welcomeBonus: number
  dismissWelcome: () => void
  /** Ще раз звірити акаунт із сервером — напр. після підтвердження email. */
  resync: () => Promise<void>
}

interface SyncResult {
  role: Role
  changed: boolean
  welcomeBonus: number
  emailVerified: boolean
}

const syncAccount = httpsCallable<void, SyncResult>(functions, 'syncAccount')
/**
 * Вітальна плашка «+100 грн» не зникає сама (після перезавантаження теж) — лише хрестиком (прохання власниці 16.12.2026).
 * Пам'ятаємо в браузері: {uid: сума}; закрили — сума 0.
 */
const WELCOME_KEY = 'succulents.welcome'
const readWelcome = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(WELCOME_KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}
const saveWelcome = (uid: string, amount: number) => {
  try {
    localStorage.setItem(WELCOME_KEY, JSON.stringify({ ...readWelcome(), [uid]: amount }))
  } catch {
    /* приватний режим */
  }
}

// Звіряємо акаунт із сервером один раз за сесію для кожного користувача.
const synced = new Set<string>()

async function sync(user: User) {
  try {
    // Пошту підтвердили за посиланням у листі, а збережений токен ще старий (email_verified = false) —
    // без оновлення сервер не нарахує вітальний бонус, а смужки з кнопкою «Я підтвердила» вже немає.
    if (user.emailVerified && (await user.getIdTokenResult()).claims.email_verified !== true) {
      await user.getIdToken(true)
    }
    const { data } = await syncAccount()
    if (data.welcomeBonus > 0) {
      track('welcome_bonus_granted', { amount: data.welcomeBonus })
      saveWelcome(user.uid, data.welcomeBonus)
      useAuth.setState({ welcomeBonus: data.welcomeBonus })
      void queryClient.invalidateQueries({ queryKey: ['bonuses'] })
    }
    // Роль змінилась на сервері — оновлюємо токен; onIdTokenChanged спрацює ще раз уже з новою роллю.
    if (data.changed) await user.getIdToken(true)
  } catch (e) {
    reportError(e, { action: 'account_sync' })
  }
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  role: 'customer',
  loading: true,
  // Плашка — одразу, а не коли Firebase перевірить вхід (інакше зсуває сторінку вниз)
  welcomeBonus: readWelcome()[mineUid() ?? ''] ?? 0,
  dismissWelcome: () => {
    const uid = auth.currentUser?.uid
    if (uid) saveWelcome(uid, 0)
    set({ welcomeBonus: 0 })
  },
  resync: async () => {
    const user = auth.currentUser
    if (!user) return
    await user.reload()
    await user.getIdToken(true) // свіжий токен з email_verified = true
    useAuth.setState({ user: auth.currentUser })
    await sync(user)
  },
}))

/**
 * Продавці зі списку VITE_SELLER_EMAILS (з підтвердженим email) бачать адмінку, навіть поки сервер ще не видав
 * їм роль. Це лише показ кнопок: доступ до даних однаково перевіряють правила Firestore за тим самим списком.
 */
const SELLER_EMAILS = (import.meta.env.VITE_SELLER_EMAILS ?? '')
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean)
const isListedSeller = (user: User) => user.emailVerified && !!user.email && SELLER_EMAILS.includes(user.email.toLowerCase())

/**
 * Хто зайшов — для шапки й меню внизу. Поки Firebase ще перевіряє вхід (мить після перезавантаження), беремо
 * те, що було минулого разу (localStorage), щоб кошик / адмінка / «Увійти» не блимали (прохання власниці 16.12.2026).
 * Лише для показу кнопок: доступ однаково перевіряють правила й сторінки адмінки.
 */
export type Who = 'guest' | 'customer' | 'seller'
const WHO_KEY = 'succulents.who'
const lastWho = (): Who => {
  try {
    const v = localStorage.getItem(WHO_KEY)
    return v === 'seller' || v === 'customer' ? v : 'guest'
  } catch {
    return 'guest'
  }
}
const rememberWho = (who: Who) => {
  try {
    localStorage.setItem(WHO_KEY, who)
  } catch {
    /* приватний режим */
  }
}
export function useWho(): Who {
  const { user, role, loading } = useAuth()
  if (loading) return lastWho()
  return role === 'seller' ? 'seller' : user ? 'customer' : 'guest'
}

// Роль береться з custom claims токена — клієнт не може її підробити.
onIdTokenChanged(auth, async (user) => {
  claimMine(user?.uid ?? null)
  if (!user) {
    rememberWho('guest')
    useAuth.setState({ user: null, role: 'customer', loading: false, welcomeBonus: 0 })
    setMonitoringUser(null)
    return
  }
  const token = await user.getIdTokenResult()
  const role: Role = token.claims.role === 'seller' || isListedSeller(user) ? 'seller' : 'customer'
  rememberWho(role === 'seller' ? 'seller' : 'customer')
  useAuth.setState({ user, role, loading: false, welcomeBonus: role === 'seller' ? 0 : readWelcome()[user.uid] ?? 0 })
  setMonitoringUser({ uid: user.uid, role })

  if (!synced.has(user.uid)) {
    synced.add(user.uid)
    await sync(user)
  }
})

/** Чи показувати сторінку як продавцю. Одразу після перезавантаження — як минулого разу, щоб кнопки й списки не мигали. */
export const useIsSeller = () => useWho() === 'seller'
