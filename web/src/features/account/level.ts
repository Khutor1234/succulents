import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { useRemembered } from '../../app/remember'
import { db } from '../../firebase/config'
import { activeLevels, levelOf, orderValue } from '../../lib/promo'
import type { Order } from '../../lib/types'
import { useAuth, useWho } from '../auth/authStore'
import { usePromo } from '../cart/promo'

/**
 * Рівень покупця: spent — «Виконані» замовлення за весь час за повною ціною (так само рахує сервер, functions/src/levels.ts),
 * level — теперішній рівень (ще немає — undefined, тоді діє початковий, без знижки), at — його номер (0 — початковий), name — назва, next — наступний. Гість і продавець рівня не мають.
 * Рівень разом із теперішнім кошиком — useOrderLevel (cart/promo.ts).
 */
export function useMyLevel() {
  const uid = useAuth((s) => s.user?.uid)
  const who = useWho()
  const promo = usePromo()
  const q = useQuery({
    // Під «orders / mine» — оновлюється разом із замовленнями покупця
    queryKey: ['orders', 'mine', uid, 'spent'],
    enabled: !!uid && who === 'customer',
    staleTime: 60 * 1000,
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, 'orders'), where('userId', '==', uid), where('status', '==', 'done')))
      return snap.docs.reduce((sum, d) => sum + orderValue(d.data() as Order), 0)
    },
  })
  // Поки вантажиться — сума з минулого разу, щоб ціни в кошику не стрибали
  const known = useRemembered('spent', q.data)
  const spent = who === 'customer' ? (known ?? 0) : 0
  const levels = activeLevels(promo)
  const level = who === 'customer' ? levelOf(spent, promo) : undefined
  return { spent, known: known !== undefined, levels, level, at: level ? levels.indexOf(level) + 1 : 0, name: level?.name ?? promo.startName, next: levels.find((l) => l.from > spent) }
}
