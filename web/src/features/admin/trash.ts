import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Timestamp, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, writeBatch, type WriteBatch } from 'firebase/firestore'
import { auth, db, emulatorHost, useEmulators } from '../../firebase/config'

/**
 * «Видалені» (Інструменти → Видалені): видаляючи товар, кладемо його копію в `deletedProducts/{id}`
 * ({ product — усі поля як були, name, deletedAt }) — 7 днів його можна відновити одною кнопкою (з тим самим id,
 * тож фото, замовлення, списки — усе на місці). Старші за тиждень копії прибираються, коли відкривають вкладку.
 */
export const TRASH_DAYS = 7
const KEY = ['admin', 'deletedProducts']

export type Deleted = { id: string; name: string; image?: string; deletedAt: Date | null; product: Record<string, unknown>; fromHistory?: boolean }

/** Перед видаленням — копія в «Видалені» (у тій самій пачці записів, що й видалення). */
export async function trashInBatch(batch: WriteBatch, id: string) {
  const snap = await getDoc(doc(db, 'products', id))
  if (!snap.exists()) return
  const product = snap.data()
  batch.set(doc(db, 'deletedProducts', id), { product, name: (product.name as { uk?: string })?.uk ?? '', deletedAt: serverTimestamp() })
}

export function useDeletedProducts() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Deleted[]> => {
      const snap = await getDocs(collection(db, 'deletedProducts'))
      const weekAgo = Date.now() - TRASH_DAYS * 86400000
      const out: Deleted[] = []
      for (const d of snap.docs) {
        const data = d.data()
        const at = (data.deletedAt as Timestamp | null)?.toDate() ?? null
        // Старші за тиждень — прибираємо назовсім
        if (at && at.getTime() < weekAgo) {
          deleteDoc(d.ref).catch(() => {})
          continue
        }
        const product = data.product as Record<string, unknown>
        out.push({ id: d.id, name: String(data.name ?? ''), image: (product.images as string[] | undefined)?.[0], deletedAt: at, product })
      }
      return out.sort((a, b) => (b.deletedAt?.getTime() ?? Infinity) - (a.deletedAt?.getTime() ?? Infinity))
    },
  })
}

/**
 * Видалені ще до появи «Видалених»: база пам'ятає, якою вона була годину тому, — порівнюємо товари тоді й тепер.
 * Через REST з `readTime` (у бібліотеці сайту такого немає); вхід — той самий, що й у продавця на сайті.
 */
export function useRecentlyGone(currentIds: Set<string> | null) {
  return useQuery({
    queryKey: [...KEY, 'history', currentIds?.size],
    enabled: !!currentIds,
    retry: false,
    queryFn: async (): Promise<Deleted[]> => {
      const token = await auth.currentUser?.getIdToken()
      if (!token || !currentIds) return []
      const project = db.app.options.projectId
      const base = useEmulators ? `http://${emulatorHost}:8080/v1` : 'https://firestore.googleapis.com/v1'
      // Трохи менше години тому, рівно на хвилині — далі в минуле база без резервних копій не пам'ятає
      const readTime = new Date(Math.ceil((Date.now() - 58 * 60000) / 60000) * 60000).toISOString()
      const docs: { name: string; fields?: Record<string, RestValue> }[] = []
      let page = ''
      do {
        const url = `${base}/projects/${project}/databases/(default)/documents/products?pageSize=300&readTime=${readTime}${page ? `&pageToken=${page}` : ''}`
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) return []
        const json = await res.json()
        docs.push(...(json.documents ?? []))
        page = json.nextPageToken ?? ''
      } while (page)
      return docs
        .map((d) => ({ id: d.name.split('/').pop()!, product: decodeFields(d.fields ?? {}) }))
        .filter((d) => !currentIds.has(d.id))
        .map(({ id, product }) => ({
          id,
          product,
          name: (product.name as { uk?: string })?.uk ?? '',
          image: (product.images as string[] | undefined)?.[0],
          deletedAt: null,
          fromHistory: true,
        }))
    },
  })
}

/** Відновити: товар повертається з тим самим id і всіма полями, копія з «Видалених» зникає. */
export function useRestoreProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: Deleted) => {
      const batch = writeBatch(db)
      batch.set(doc(db, 'products', d.id), d.product)
      if (!d.fromHistory) batch.delete(doc(db, 'deletedProducts', d.id))
      await batch.commit()
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

/** Прибрати з «Видалених» назовсім. */
export function useForgetDeleted() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteDoc(doc(db, 'deletedProducts', id)),
    onSuccess: (_, id) => qc.setQueryData<Deleted[]>(KEY, (old) => old?.filter((d) => d.id !== id)),
  })
}

// --- Перетворення відповіді REST у звичайні значення (як їх пише сайт) ---
type RestValue = {
  stringValue?: string
  integerValue?: string
  doubleValue?: number
  booleanValue?: boolean
  nullValue?: null
  timestampValue?: string
  arrayValue?: { values?: RestValue[] }
  mapValue?: { fields?: Record<string, RestValue> }
}

function decodeValue(v: RestValue): unknown {
  if ('stringValue' in v) return v.stringValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return v.doubleValue
  if ('booleanValue' in v) return v.booleanValue
  if ('timestampValue' in v) return Timestamp.fromDate(new Date(v.timestampValue!))
  if ('arrayValue' in v) return (v.arrayValue?.values ?? []).map(decodeValue)
  if ('mapValue' in v) return decodeFields(v.mapValue?.fields ?? {})
  return null
}

function decodeFields(fields: Record<string, RestValue>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decodeValue(v)]))
}

