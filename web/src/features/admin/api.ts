import { useMemo } from 'react'
import { useRemembered } from '../../app/remember'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  deleteDoc,
  deleteField,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { trashInBatch } from './trash'
import type { Order, OrderStatus, Product } from '../../lib/types'
import type { KindTag } from '../../lib/plants'
import { notDisabled, withKnownTags } from '../catalog/api'

const skipDisabled = (list: Product[]) => list.filter(notDisabled)

/**
 * Усі товари, включно з прихованими (Rules дозволяють це тільки продавцю).
 * Вимкнених (рослини тимчасово немає) не показуємо; `withDisabled` — разом із ними (вкладка «Вимкнені», імпорт,
 * перевірка назв у формі — щоб не створити дубль, аналітика продажів).
 */
export function useAllProducts(withDisabled = false) {
  return useQuery({
    queryKey: ['admin', 'products'],
    select: withDisabled ? undefined : skipDisabled,
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc')))
      return snap.docs.map((d) => withKnownTags({ id: d.id, ...d.data() } as Product))
    },
    staleTime: 0,
  })
}

export function useProductById(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'product', id],
    enabled: !!id,
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'products', id!))
      return snap.exists() ? withKnownTags({ id: snap.id, ...snap.data() } as Product) : null
    },
    staleTime: 0,
  })
}

export type ProductInput = Omit<Product, 'id' | 'createdAt'>

export async function isSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
  const snap = await getDocs(query(collection(db, 'products'), where('slug', '==', slug), limit(2)))
  return snap.docs.some((d) => d.id !== exceptId)
}

/** Запити, що показують товари: вітрина (['products'…], ['product'…]) і списки адмінки (['admin', 'products' | 'product'…]). */
export const isProductQuery = (key: readonly unknown[]) =>
  key[0] === 'products' || key[0] === 'product' || (key[0] === 'admin' && (key[1] === 'products' || key[1] === 'product'))

/**
 * Швидкі дії продавця на картці (кількість, показати, у продаж, видалити) змінюють один товар — тож не перечитуємо
 * з бази весь сайт, а правимо цей товар прямо в уже завантажених списках. Списки товарів позначаємо застарілими:
 * перечитаються самі, коли їх відкриють наступного разу (і тоді, напр., прихований зникне з вітрини покупця).
 */
function patchProduct(queryClient: QueryClient, id: string, patch: Partial<Product> | null) {
  const apply = (p: Product) => (patch ? { ...p, ...patch } : null)
  queryClient.setQueriesData({ predicate: (q) => isProductQuery(q.queryKey) }, (data: unknown) => {
    if (Array.isArray(data)) {
      if (!data.some((p: Product) => p?.id === id)) return data
      return data.flatMap((p: Product) => (p?.id === id ? (apply(p) ?? []) : [p]))
    }
    if (data && typeof data === 'object' && (data as Product).id === id) return apply(data as Product)
    return data
  })
  return queryClient.invalidateQueries({ predicate: (q) => isProductQuery(q.queryKey), refetchType: 'none' })
}

export function useSaveProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: ProductInput }) => {
      if (id) {
        await updateDoc(doc(db, 'products', id), { ...data, updatedAt: serverTimestamp() })
        return id
      }
      const ref = await addDoc(collection(db, 'products'), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return ref.id
    },
    // Перечитуємо товари одразу — і ті сторінки, що зараз закриті (каталог, пошук, сторінка товару):
    // форма чекає на це, тож після «Зберегти» й «Назад» ніде не мигне старий стан (напр., без нового фото).
    // Решту кешу (замовлення, аналітика…) просто позначаємо застарілим.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ predicate: (q) => isProductQuery(q.queryKey), refetchType: 'all' }),
        queryClient.invalidateQueries(),
      ]),
  })
}

/** Залишок на складі — швидко з картки (кнопки − / +), без форми редагування. */
export function useSetStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stock }: { id: string; stock: number }) => updateDoc(doc(db, 'products', id), { stock: Math.max(0, stock), updatedAt: serverTimestamp() }),
    onSuccess: (_, { id, stock }) => patchProduct(queryClient, id, { stock: Math.max(0, stock) }),
  })
}

/** Ціна (у копійках) — прямо зі списку товарів, без форми редагування. */
export function useSetPrice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, price }: { id: string; price: number }) => updateDoc(doc(db, 'products', id), { price: Math.max(0, price), updatedAt: serverTimestamp() }),
    onSuccess: (_, { id, price }) => patchProduct(queryClient, id, { price: Math.max(0, price) }),
  })
}

/** Показати / приховати товар. Залишок на складі не змінюється — лише видимість для покупців. */
export function useToggleProductActive() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateDoc(doc(db, 'products', id), { isActive, updatedAt: serverTimestamp() }),
    onSuccess: (_, { id, isActive }) => patchProduct(queryClient, id, { isActive }),
  })
}

/**
 * Вимкнути рослину (тимчасово немає) — зникає скрізь, крім «Товари → Вимкнені», і покупцям теж;
 * увімкнути — повертається з тією видимістю, що була до вимкнення.
 */
export function useToggleDisabled() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ product, disabled }: { product: Product; disabled: boolean }) =>
      updateDoc(
        doc(db, 'products', product.id),
        disabled
          ? { disabled: true, activeBefore: product.isActive, isActive: false, updatedAt: serverTimestamp() }
          : { disabled: deleteField(), activeBefore: deleteField(), isActive: product.activeBefore ?? false, updatedAt: serverTimestamp() },
      ),
    onSuccess: (_, { product, disabled }) => {
      // Із вітрини (каталог, пошук) — одразу прибираємо; у списках адмінки товар лишається й переходить у «Вимкнені»
      if (disabled)
        queryClient.setQueriesData({ predicate: (q) => q.queryKey[0] === 'products' && q.queryKey[3] !== true }, (data: unknown) =>
          Array.isArray(data) ? data.filter((p: Product) => p?.id !== product.id) : data,
        )
      return patchProduct(
        queryClient,
        product.id,
        disabled
          ? { disabled: true, activeBefore: product.isActive, isActive: false }
          : { disabled: undefined, activeBefore: undefined, isActive: product.activeBefore ?? false },
      )
    },
  })
}

/** Позначити «на головну» / зняти позначку (шпилька на картці продавця). */
export function useToggleOnHome() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, onHome }: { id: string; onHome: boolean }) =>
      updateDoc(doc(db, 'products', id), {
        onHome,
        onHomeAt: onHome ? serverTimestamp() : deleteField(),
        updatedAt: serverTimestamp(),
      }),
    // Список позначених на головній перечитуємо одразу (він маленький) — щоб щойно позначена рослина стала першою
    onSuccess: async (_, { id, onHome }) => {
      await patchProduct(queryClient, id, { onHome })
      await queryClient.refetchQueries({ queryKey: ['products', 'home'] })
    },
  })
}

/** У продаж / зняти з продажу. Залишок не змінюється — покупці просто бачать 0, поки рослина не на продаж. */
export function useToggleForSale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, forSale }: { id: string; forSale: boolean }) =>
      updateDoc(doc(db, 'products', id), { forSale, updatedAt: serverTimestamp() }),
    onSuccess: (_, { id, forSale }) => patchProduct(queryClient, id, { forSale }),
  })
}

/** «Живець» (тег 'cutting') чи «Дітка» ('baby'): швидко з картки, без форми. Інші теги не чіпаємо. */
export function useToggleKind() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, kind, on }: { id: string; kind: KindTag; on: boolean; tags?: Product['tags'] }) =>
      updateDoc(doc(db, 'products', id), { tags: on ? arrayUnion(kind) : arrayRemove(kind), updatedAt: serverTimestamp() }),
    onSuccess: (_, { id, kind, on, tags }) =>
      patchProduct(queryClient, id, { tags: on ? [...new Set([...(tags ?? []), kind])] : (tags ?? []).filter((t) => t !== kind) }),
  })
}

/**
 * Видаляє товар. Копія тиждень лежить в «Інструменти → Видалені» (trash.ts) — звідти його можна відновити.
 * Фото у сховищі не чіпаємо: на них посилаються замовлення й копія у «Видалених».
 */
export function useDeleteProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const batch = writeBatch(db)
      await trashInBatch(batch, id)
      batch.delete(doc(db, 'products', id))
      await batch.commit()
    },
    onSuccess: (_, id) => {
      patchProduct(queryClient, id, null)
      queryClient.invalidateQueries({ queryKey: ['admin', 'deletedProducts'] })
    },
  })
}

export function useOrders(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['admin', 'orders'],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200)))
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order)
    },
    staleTime: 0,
    refetchInterval: 60_000,
  })
}

/** Цифри про замовлення для головної й меню: поки замовлення вантажаться — з минулого разу, щоб нічого не мигало */
export function useOrderFigures() {
  const { data: orders } = useOrders()
  const figures = useMemo(() => {
    if (!orders) return undefined
    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    return {
      fresh: orders.filter((o) => o.status === 'new').length,
      inWork: orders.filter((o) => o.status === 'confirmed' || o.status === 'shipped').length,
      // Виручка з початку місяця — без скасованих замовлень
      revenue: orders.filter((o) => o.status !== 'cancelled' && (o.createdAt?.toMillis() ?? 0) >= start).reduce((sum, o) => sum + o.total, 0),
    }
  }, [orders])
  return useRemembered('orders', figures)
}

export function useUpdateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string; status?: OrderStatus; payment?: Order['payment']; ttn?: string }) =>
      updateDoc(doc(db, 'orders', id), { ...patch, updatedAt: serverTimestamp() }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  })
}

/** Видалити скасоване замовлення назавжди (Rules дозволяють лише скасовані) */
export function useDeleteOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteDoc(doc(db, 'orders', id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  })
}

/** Збережена відповідь Claude про одну рослину («Завдання Claude», claudeTask.ts). */
export interface SavedCheck {
  id: string
  /** Клітинки старих колонок (originCheck.ts) — їх читають «Виправлення» */
  cells: string[]
  /** Усі клітинки за колонками (у старих перевірок немає — тоді з cells) */
  fields?: Record<string, string>
  /** Що з відповіді вже застосовано */
  applied?: string[]
  checkedAt?: Timestamp
}

/** Усі збережені перевірки — новіші першими (якщо про рослину кілька рядків, діє найновіший). */
export function useOriginChecks() {
  return useQuery({
    queryKey: ['admin', 'originChecks'],
    queryFn: async () => {
      const snap = await getDocs(collection(db, 'originChecks'))
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as SavedCheck)
        .sort((a, b) => (b.checkedAt?.toMillis() ?? 0) - (a.checkedAt?.toMillis() ?? 0))
    },
  })
}

/**
 * «Неактуально» в «Інструменти → Виправлення»: документ на кожну відхилену пропозицію (id — «товар__правило»).
 * sig — відбиток саме тієї пропозиції: якщо пропозиція зміниться, вона з'явиться знову.
 */
export interface FixDismissal {
  id: string
  sig: string
}

export function useFixDismissals() {
  return useQuery({
    queryKey: ['admin', 'fixDismissals'],
    queryFn: async () => (await getDocs(collection(db, 'fixDismissals'))).docs.map((d) => ({ id: d.id, sig: String(d.data().sig ?? '') })),
  })
}

/** Позначити пропозицію «неактуально» (sig) або повернути її (sig = null). */
export function useSetFixDismissal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, sig }: { id: string; sig: string | null }) => {
      if (sig === null) await deleteDoc(doc(db, 'fixDismissals', id))
      else await setDoc(doc(db, 'fixDismissals', id), { sig, at: serverTimestamp() })
    },
    onSuccess: (_, { id, sig }) =>
      qc.setQueryData<FixDismissal[]>(['admin', 'fixDismissals'], (old = []) => [...old.filter((d) => d.id !== id), ...(sig === null ? [] : [{ id, sig }])]),
  })
}

/** Зберегти відповіді Claude (уже доповнені попередніми — mergeAnswers). */
export function useSaveOriginChecks() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rows: Omit<SavedCheck, 'checkedAt'>[]) => {
      for (let i = 0; i < rows.length; i += 400) {
        const batch = writeBatch(db)
        for (const { id, ...r } of rows.slice(i, i + 400)) batch.set(doc(db, 'originChecks', id), { ...r, checkedAt: serverTimestamp() })
        await batch.commit()
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'originChecks'] }),
  })
}
