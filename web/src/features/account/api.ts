import { useQuery } from '@tanstack/react-query'
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where, type Timestamp } from 'firebase/firestore'
import { useRemembered } from '../../app/remember'
import { db } from '../../firebase/config'
import type { Order } from '../../lib/types'
import { useAuth } from '../auth/authStore'

export interface BonusEntry {
  id: string
  type: 'spend' | 'earn' | 'refund' | 'revoke' | 'welcome' | 'welcomeRevoke'
  amount: number
  orderNumber: string
  createdAt?: Timestamp
}

/** Баланс бонусів залогіненого покупця (у копійках). Для гостя — 0. */
export function useBonusBalance() {
  const uid = useAuth((s) => s.user?.uid)
  const authLoading = useAuth((s) => s.loading)
  const q = useQuery({
    queryKey: ['bonuses', uid],
    enabled: !!uid,
    staleTime: 0,
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'bonuses', uid!))
      return Math.max(0, (snap.data()?.balance as number | undefined) ?? 0)
    },
  })
  // Поки вантажиться — сума з минулого разу, щоб не мигало «0 грн»
  const balance = useRemembered('bonuses', q.data)
  return { balance: uid || authLoading ? (balance ?? 0) : 0, known: balance !== undefined }
}

export function useBonusHistory() {
  const uid = useAuth((s) => s.user?.uid)
  return useQuery({
    queryKey: ['bonuses', uid, 'history'],
    enabled: !!uid,
    staleTime: 0,
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, 'bonuses', uid!, 'history'), orderBy('createdAt', 'desc'), limit(300)))
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BonusEntry)
    },
  })
}

export function useMyOrders() {
  const uid = useAuth((s) => s.user?.uid)
  return useQuery({
    queryKey: ['orders', 'mine', uid],
    enabled: !!uid,
    staleTime: 0,
    queryFn: async () => {
      const snap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(300)),
      )
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order)
    },
  })
}
