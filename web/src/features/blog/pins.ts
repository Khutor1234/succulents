import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { queryClient } from '../../app/queryClient'
import { db } from '../../firebase/config'
import { ARTICLES, findArticle } from './articles'

/** Скільки статей показуємо на головній — стільки ж можна й закріпити. */
export const HOME_ARTICLES = 3

// settings/homeArticles: slugs — закріплені статті в порядку, як закріплювали. Читають усі, змінює продавець (Rules: settings).
const pinsRef = () => doc(db, 'settings', 'homeArticles')
const KEY = ['settings', 'homeArticles']

/** Лише статті, які ще є в блозі: видалена з коду стаття не займає місця. */
const known = (slugs: unknown): string[] => (Array.isArray(slugs) ? slugs.filter((s) => typeof s === 'string' && !!findArticle(s)) : [])

const pinned = queryOptions({ queryKey: KEY, queryFn: async () => known((await getDoc(pinsRef())).data()?.slugs), staleTime: 10 * 60 * 1000 })

export function usePinnedArticles() {
  return useQuery(pinned)
}

/**
 * Завантажити закріплені наперед (головна чекає на них під лоадером). Не вдалося — одразу найсвіжіші статті, а не заголовок
 * без карток; updatedAt: 0 — щоб закріплені перечитались, щойно вийде.
 */
export const preloadPinned = async () =>
  // Відомі з минулого разу — не чекаємо: свіжі підтягнуться самі (usePinnedArticles)
  queryClient.getQueryData(KEY) ? undefined : queryClient.fetchQuery(pinned).catch(() => void queryClient.setQueryData<string[]>(KEY, (old) => old ?? [], { updatedAt: 0 }))

/** Статті для головної: спершу закріплені, вільні місця — найсвіжіші. */
export function homeArticles(pinned: string[]) {
  const picked = pinned.flatMap((slug) => findArticle(slug) ?? [])
  return [...picked, ...ARTICLES.filter((a) => !pinned.includes(a.slug))].slice(0, HOME_ARTICLES)
}

/** Закріпити / відкріпити статтю. Список беремо з бази, а не з екрана, — щоб з двох пристроїв не вийшло більше трьох. */
export function useTogglePinnedArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ slug, on }: { slug: string; on: boolean }) =>
      runTransaction(db, async (tx) => {
        const others = known((await tx.get(pinsRef())).data()?.slugs).filter((s) => s !== slug)
        const slugs = on && others.length < HOME_ARTICLES ? [...others, slug] : others
        tx.set(pinsRef(), { slugs, updatedAt: serverTimestamp() })
        return slugs
      }),
    onSuccess: (slugs) => queryClient.setQueryData(KEY, slugs),
  })
}
