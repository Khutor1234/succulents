import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { DEFAULT_CATEGORIES, type Category } from '../../lib/types'

/** Документ settings/categories у Firestore: список категорій у порядку показу. */
export interface CategorySetting {
  id: Category
  name: string
  visible: boolean
}

const settingsRef = () => doc(db, 'settings', 'categories')
const DEFAULTS: CategorySetting[] = DEFAULT_CATEGORIES.map((c) => ({ ...c, visible: true }))

// Останній відомий список категорій — у браузері, щоб після перезавантаження приховані категорії не блимали
// й сторінка не стрибала, поки справжній список вантажиться (прохання власниці 16.12.2026)
const CACHE_KEY = 'succulents.categories'
function cached(): CategorySetting[] | undefined {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    return Array.isArray(v) ? v : undefined
  } catch {
    return undefined
  }
}

export function useCategories() {
  const query = useQuery({
    queryKey: ['settings', 'categories'],
    queryFn: async () => {
      const snap = await getDoc(settingsRef())
      const items = snap.data()?.items as Partial<CategorySetting>[] | undefined
      if (!items) return remember(DEFAULTS)
      // Старі записи могли бути без назви — беремо стандартну назву або сам id.
      return remember(items
        .filter((c): c is Partial<CategorySetting> & { id: string } => typeof c.id === 'string')
        .map((c) => ({
          id: c.id,
          name: c.name ?? DEFAULT_CATEGORIES.find((d) => d.id === c.id)?.name ?? c.id,
          visible: c.visible ?? true,
        })))
    },
    placeholderData: cached,
  })
  // Поки налаштування вантажаться — останній відомий список; уперше — стартовий (але плашок тоді не показуємо: known)
  const all = query.data ?? DEFAULTS
  const visible = all.filter((c) => c.visible).map((c) => c.id)
  return {
    all,
    visible,
    exists: (id: Category) => all.some((c) => c.id === id),
    isVisible: (id: Category) => visible.includes(id),
    /** Показана лише одна категорія — тоді її назви на сайті немає ніде (лише в адмінці), прохання власниці 16.12.2026 */
    single: visible.length <= 1,
    /** Назва для показу; якщо категорію видалили — показуємо сам id, щоб нічого не ламалось. */
    nameOf: (id: Category) => all.find((c) => c.id === id)?.name ?? id,
    isLoading: query.isLoading,
    /** Список уже відомий (з бази чи з минулого візиту) — можна показувати плашки категорій */
    known: query.data !== undefined,
  }
}

function remember(items: CategorySetting[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(items))
  } catch {
    /* приватний режим — просто без пам'яті */
  }
  return items
}

export function useSaveCategories() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (items: CategorySetting[]) => setDoc(settingsRef(), { items, updatedAt: serverTimestamp() }),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
