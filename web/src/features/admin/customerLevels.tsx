import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { useMemo } from 'react'
import { useRemembered } from '../../app/remember'
import { db } from '../../firebase/config'
import { activeLevels, levelOf, orderValue } from '../../lib/promo'
import type { Order } from '../../lib/types'
import { LevelBadge } from '../account/LevelBadge'
import { usePromo } from '../cart/promo'

/**
 * Рівні покупців для адмінки — щоб біля кожного імені було видно монету (прохання власниці 20.12.2026).
 * Рахуємо з усіх «Виконаних» замовлень так само, як покупцю в кабінеті й серверу (orderValue). Гість рівня не має.
 * of(uid) — рівень акаунта, ofChat(chatId) — рівень співрозмовника в Telegram (акаунт — з його замовлень).
 */
export function useCustomerLevels() {
  const promo = usePromo()
  const { data } = useQuery({
    // Під «admin / orders» — оновлюється, коли продавець міняє статус замовлення
    queryKey: ['admin', 'orders', 'levels'],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, 'orders'), where('userId', '!=', null)))
      // Звичайні об’єкти, а не Map: useRemembered зберігає їх у браузері як текст, Map після цього порожній
      const spent: Record<string, number> = {}
      const chats: Record<string, string> = {}
      for (const d of snap.docs) {
        const o = d.data() as Order
        if (!o.userId) continue
        if (o.status === 'done') spent[o.userId] = (spent[o.userId] ?? 0) + orderValue(o)
        if (o.telegram?.chatId) chats[String(o.telegram.chatId)] = o.userId
      }
      return { spent, chats }
    },
  })
  const known = useRemembered('levelsByCustomer', data)
  return useMemo(() => {
    const levels = activeLevels(promo)
    const of = (uid: string | null | undefined) => {
      if (!uid || !known || !levels.length) return null
      const level = levelOf(known.spent[uid] ?? 0, promo)
      return { at: level ? levels.findIndex((l) => l.from === level.from) + 1 : 0, name: level?.name ?? promo.startName, percent: level?.percent ?? 0 }
    }
    return { levels, startName: promo.startName, ready: !!known, of, spentOf: (uid: string) => known?.spent[uid] ?? 0, ofChat: (chatId: string | number) => of(known?.chats[String(chatId)]) }
  }, [known, promo])
}

/** Монета рівня з назвою й знижкою; coin — лише монета (назва — у підказці) */
export function LevelTag({ level, coin, className = '' }: { level: { at: number; name: string; percent: number } | null; coin?: boolean; className?: string }) {
  if (!level) return null
  const text = level.percent ? `${level.name} −${level.percent}%` : level.name
  if (coin)
    return (
      <span title={text} className={`shrink-0 ${className}`}>
        <LevelBadge i={level.at} className="h-6 w-6" />
        <span className="sr-only">{text}</span>
      </span>
    )
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-bold whitespace-nowrap text-sand-700 ${className}`}>
      <LevelBadge i={level.at} className="h-6 w-6" />
      {text}
    </span>
  )
}
