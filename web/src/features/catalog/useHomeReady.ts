import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useBonusBalance } from '../account/api'
import { useOrders } from '../admin/api'
import { useAuth } from '../auth/authStore'
import { useHomePicks } from './api'
import { useCategories } from './categories'

/** Довше не чекаємо: якщо щось зависло (поганий інтернет) — показуємо головну з тим, що вже є */
const MAX_WAIT = 8000
/** Висота головної перед перезавантаженням — щоб лоадер зайняв стільки ж місця й сторінка лишилась на тому самому місці */
const HEIGHT_KEY = 'succulents.homeHeight'

const savedHeight = () => {
  try {
    return Number(sessionStorage.getItem(HEIGHT_KEY)) || 0
  } catch {
    return 0
  }
}

/**
 * Статті для головної разом із закріпленими. Вантажаться окремо — щоб тексти блогу не потрапляли в перший файл сайту;
 * сюди приходять уже готовими, тож блок з'являється одразу з картками.
 */
function useHomeArticles() {
  return useQuery({
    queryKey: ['home', 'articles'],
    queryFn: async () => {
      const [block] = await Promise.all([import('../blog/HomeArticles'), import('../blog/pins').then((m) => m.preloadPinned())])
      return { Articles: block.default }
    },
  })
}

/**
 * Головна з'являється вся одразу: поки щось іще вантажиться (вхід, бонуси, новинки, статті, у продавця — замовлення),
 * показуємо один лоадер без заголовків — інакше блоки й заголовки стрибають (прохання власниці 19.12.2026).
 * Новий блок на головній, що вантажить дані, — додати сюди.
 */
export function useHomeReady() {
  const authLoading = useAuth((s) => s.loading)
  const isSeller = useAuth((s) => s.role === 'seller')
  const picks = useHomePicks()
  const categories = useCategories()
  const bonuses = useBonusBalance()
  const orders = useOrders(isSeller)
  const articles = useHomeArticles()
  const [tooLong, setTooLong] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setTooLong(true), MAX_WAIT)
    return () => clearTimeout(timer)
  }, [])

  const loading = authLoading || picks.isLoading || categories.isLoading || bonuses.isLoading || orders.isLoading || articles.isLoading
  // Уже показану головну назад у лоадер не ховаємо (напр. коли покупець увійшов)
  const [shown, setShown] = useState(false)
  const ready = shown || !loading || tooLong
  if (ready && !shown) setShown(true)

  const page = useRef<HTMLDivElement>(null)
  const [height] = useState(savedHeight)
  useEffect(() => {
    if (!ready) return
    const save = () => {
      try {
        sessionStorage.setItem(HEIGHT_KEY, String(page.current?.offsetHeight ?? 0))
      } catch {
        /* приватний режим */
      }
    }
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [ready])

  return { ready, height, page, Articles: articles.data?.Articles }
}
