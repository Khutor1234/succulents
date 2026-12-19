import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { collection, getDocs, limit, orderBy, query, where, type QueryConstraint } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { knownTags } from '../../lib/plants'
import type { Category, Product } from '../../lib/types'

/** Прибирає з товару застарілі теги (напр. колишній 'hybrid'). */
export const withKnownTags = (p: Product): Product => (p.tags ? { ...p, tags: knownTags(p.tags) } : p)

/**
 * Скільки може купити покупець: не на продаж — 0 («немає в наявності»), у продажу — увесь залишок.
 * її лишаємо собі. Продавець бачить справжній залишок.
 */
export const buyerStock = (p: Pick<Product, 'stock' | 'forSale' | 'category'>) =>
  p.forSale === false ? 0 : p.stock

export const forBuyer = (p: Product): Product => ({ ...p, stock: buyerStock(p) })

/** Для покупця: лише видимі товари, і ті, що не на продаж, — з нульовим залишком. */
async function fetchProducts(...constraints: QueryConstraint[]): Promise<Product[]> {
  return (await fetchAny(where('isActive', '==', true), ...constraints)).filter(notDisabled).map(forBuyer)
}

export const notDisabled = (p: Product) => !p.disabled

/** Продавцю в каталозі, пошуку, пов'язаних рослинах — усе, крім вимкнених. */
async function fetchSeller(...constraints: QueryConstraint[]): Promise<Product[]> {
  return (await fetchAny(...constraints)).filter(notDisabled)
}

/** Без фільтра видимості — приховані товари бачить лише продавець (так дозволяють Rules). */
async function fetchAny(...constraints: QueryConstraint[]): Promise<Product[]> {
  const snap = await getDocs(query(collection(db, 'products'), ...constraints))
  return snap.docs.map((d) => withKnownTags({ id: d.id, ...d.data() } as Product))
}

const newestFirst = (a: Product, b: Product) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)

/** `withHidden` — для продавця: разом із прихованими товарами. */
export function useProducts(category: Category, withHidden = false) {
  return useQuery({
    queryKey: ['products', category, withHidden],
    queryFn: () =>
      withHidden
        ? // Сортуємо в браузері — так не потрібен окремий індекс Firestore для «категорія + дата» без isActive
          fetchSeller(where('category', '==', category)).then((list) => list.sort(newestFirst))
        : fetchProducts(where('category', '==', category), orderBy('createdAt', 'desc')),
  })
}

/**
 * Позначені продавцем «на головну» (кнопка-шпилька на картці) — лише показані, як їх бачить покупець.
 * Два фільтри-рівності — Firestore обходиться без окремого індексу; порядок («як позначали») — на головній.
 */
export function useHomePicks() {
  return useQuery({
    queryKey: ['products', 'home'],
    queryFn: () => fetchProducts(where('onHome', '==', true)),
  })
}

/** Товар уже був у якомусь списку (каталог, головна, пошук) — сторінка відкривається з ним одразу, а свіжі дані довантажуються */
function fromLists(client: QueryClient, slug: string, withHidden: boolean): Product | undefined {
  for (const [key, data] of client.getQueriesData<Product[]>({ queryKey: ['products'] })) {
    // ['products', 'home'] — версія покупця; інакше третій елемент ключа — withHidden
    if ((key[1] === 'home' ? false : key[2]) !== withHidden || !Array.isArray(data)) continue
    const found = data.find((p) => p.slug === slug)
    if (found) return found
  }
}

/** `withHidden` — для продавця: відкривається й прихований товар. */
export function useProduct(slug: string, withHidden = false) {
  const client = useQueryClient()
  return useQuery({
    placeholderData: () => fromLists(client, slug, withHidden),
    queryKey: ['product', slug, withHidden],
    queryFn: async () => {
      const get = withHidden ? fetchAny : fetchProducts
      const found = (await get(where('slug', '==', slug), limit(1)))[0]
      if (found) return found
      // Адресу змінили (напр. виправили рід у «Виправленнях») — старе посилання знаходить товар, сторінка переходить на нову адресу
      return (await get(where('oldSlugs', 'array-contains', slug), limit(1)))[0] ?? null
    },
  })
}

/**
 * Товар саме з такою назвою (або null) — напр., звичайна версія, від якої варієгата «мутація від …»:
 * немає — назву показуємо без посилання, є — показуємо ще й її батьків. Один дешевий запит за точною назвою.
 */
export function useProductByName(name: string | undefined, withHidden = false) {
  return useQuery({
    queryKey: ['product-name', name, withHidden],
    enabled: !!name,
    queryFn: async () =>
      (await (withHidden ? fetchAny : fetchProducts)(where('name.uk', '==', name!), limit(1)))[0] ?? null,
  })
}

/**
 * Увесь видимий каталог — для пошуку (товарів сотні, тож простіше шукати прямо в браузері).
 * `withHidden` — для продавця: разом із прихованими товарами.
 */
/** `withDisabled` — продавцю ще й вимкнені (пов'язані рослини: показуємо з позначкою «Вимкнено»). */
export function useAllProducts(withHidden = false, withDisabled = false) {
  return useQuery({
    queryKey: ['products', 'all', withHidden, withDisabled],
    queryFn: () => (withHidden ? (withDisabled ? fetchAny() : fetchSeller()) : fetchProducts()),
    staleTime: 5 * 60 * 1000,
  })
}
