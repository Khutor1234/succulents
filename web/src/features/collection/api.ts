import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { app, db, emulatorHost, functions, useEmulators } from '../../firebase/config'
import { reportError, track } from '../../lib/monitoring'
import { cleanTraits, type PlantTraits } from '../../lib/plantTraits'
import { useAuth } from '../auth/authStore'

/** Колекція покупця — collections/{uid}; приватна, доки власник сам її не відкриє */
export interface CollectionProfile {
  uid: string
  public: boolean
  /** Продавець прибрав її з сайту (скарга, недоречне фото) */
  blocked: boolean
  name: string
  about: string
  /** Профіль як в Instagram: нікнейм (без @), з якого місяця збирає «2021-05», місто, улюблені рослини — усе за бажанням */
  nick: string
  started: string
  city: string
  favorite: string
  updatedAt?: Timestamp
}
export type ProfileInput = Pick<CollectionProfile, 'public' | 'blocked' | 'name' | 'about' | 'nick' | 'started' | 'city' | 'favorite'>
const PROFILE_DEFAULTS = { public: false, blocked: false, name: '', about: '', nick: '', started: '', city: '', favorite: '' }

/** Рослина в колекції — collections/{uid}/plants/{id} */
export interface CollectionPlant {
  id: string
  /** shop — з виконаного замовлення (додає сервер, functions/src/collections.ts), own — додав сам покупець */
  source: 'shop' | 'own'
  productId?: string
  name: string
  /** Власне фото: адреса у сховищі без початку (photoUrl); '' — немає, тоді фото з магазину */
  photo: string
  shopImage?: string
  note: string
  qty: number
  /** Коли з'явилась: «2026-12-20» або '' */
  acquired: string
  traits: PlantTraits
  createdAt?: Timestamp
}
export type PlantInput = Pick<CollectionPlant, 'name' | 'photo' | 'note' | 'qty' | 'acquired' | 'traits'>

/** Скільки рослин показуємо (і можна додати) в одній колекції */
export const MAX_PLANTS = 500

const profileRef = (uid: string) => doc(db, 'collections', uid)
const plantsRef = (uid: string) => collection(db, 'collections', uid, 'plants')

const STORAGE = useEmulators ? `http://${emulatorHost}:9199` : 'https://firebasestorage.googleapis.com'
const photoUrl = (photo: string) => `${STORAGE}/v0/b/${app.options.storageBucket}/o/${photo}`
export const plantImage = (p: Pick<CollectionPlant, 'photo' | 'shopImage'>) => (p.photo ? photoUrl(p.photo) : p.shopImage || undefined)

/** Чужу приватну колекцію база не віддає — для сайту це те саме, що «немає» */
const orNull = (e: unknown) => {
  if ((e as { code?: string }).code === 'permission-denied') return null
  throw e
}

const syncCollection = httpsCallable<{ uid?: string }, { added: number }>(functions, 'syncCollection')
const synced = new Map<string, Promise<unknown>>()
/** Один раз за відвідування просимо сервер дописати рослини з виконаних замовлень. Не вийшло — показуємо те, що є */
function syncOnce(uid: string, mine: boolean) {
  let run = synced.get(uid)
  if (!run) {
    run = syncCollection(mine ? {} : { uid }).catch((e) => {
      synced.delete(uid)
      reportError(e, { action: 'collection_sync' })
    })
    synced.set(uid, run)
  }
  return run
}

/** Колекція з рослинами: своя, відкрита чужа, а продавцю — будь-чия. null — такої немає або вона приватна */
export function useCollection(uid: string | undefined) {
  const me = useAuth((s) => s.user?.uid)
  const seller = useAuth((s) => s.role === 'seller')
  const loading = useAuth((s) => s.loading)
  const mine = !!uid && uid === me
  return useQuery({
    queryKey: ['collection', uid, mine || seller],
    enabled: !!uid && !loading,
    staleTime: mine ? 0 : 60 * 1000,
    queryFn: async () => {
      if (mine || seller) await syncOnce(uid!, mine)
      const snap = await getDoc(profileRef(uid!)).catch(orNull)
      if (!snap || (!snap.exists() && !mine && !seller)) return null
      const profile: CollectionProfile = { ...PROFILE_DEFAULTS, ...snap.data(), uid: uid! }
      const plants = await getDocs(query(plantsRef(uid!), orderBy('createdAt', 'desc'), limit(MAX_PLANTS)))
      return { profile, plants: plants.docs.map((d) => ({ id: d.id, ...d.data() }) as CollectionPlant) }
    },
  })
}

const countPlants = async (uid: string) => (await getCountFromServer(plantsRef(uid))).data().count

/** Скільки рослин у моїй колекції — для плитки в кабінеті */
export function useMyPlantCount() {
  const uid = useAuth((s) => s.user?.uid)
  return useQuery({
    queryKey: ['collection', uid, 'count'],
    enabled: !!uid,
    staleTime: 0,
    queryFn: async () => {
      await syncOnce(uid!, true)
      return countPlants(uid!)
    },
  })
}

export interface CollectionSummary extends CollectionProfile {
  count: number
  plants: CollectionPlant[]
}
/** Колекції з кількістю й чотирма найновішими рослинами (для обкладинки). Порожні — лише в адмінці */
async function summaries(list: CollectionProfile[], withEmpty: boolean): Promise<CollectionSummary[]> {
  const all = await Promise.all(
    list.map(async (c) => {
      // Колекцію могли закрити саме в цю мить — тоді просто пропускаємо
      const got = await Promise.all([countPlants(c.uid), getDocs(query(plantsRef(c.uid), orderBy('createdAt', 'desc'), limit(4)))]).catch(orNull)
      return got && { ...c, count: got[0], plants: got[1].docs.map((d) => ({ id: d.id, ...d.data() }) as CollectionPlant) }
    }),
  )
  return all.filter((c): c is CollectionSummary => !!c && (withEmpty || c.count > 0))
}

/** Відкриті колекції — сторінка «Колекції», свіжіші вгорі */
export function usePublicCollections() {
  return useQuery({
    queryKey: ['collections', 'public'],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const snap = await getDocs(
        query(collection(db, 'collections'), where('public', '==', true), where('blocked', '==', false), orderBy('updatedAt', 'desc'), limit(30)),
      )
      return summaries(snap.docs.map((d) => ({ ...PROFILE_DEFAULTS, ...d.data(), uid: d.id }) as CollectionProfile), false)
    },
  })
}

export const REPORT_REASONS = ['photo', 'text', 'spam', 'other'] as const
export type ReportReason = (typeof REPORT_REASONS)[number]
export interface CollectionReport {
  id: string
  uid: string
  by: string
  reason: ReportReason
}

/** Адмінка: усі колекції, і приватні теж, разом зі скаргами */
export function useAllCollections() {
  return useQuery({
    queryKey: ['collections', 'admin'],
    staleTime: 0,
    queryFn: async () => {
      const [list, reports] = await Promise.all([
        getDocs(query(collection(db, 'collections'), orderBy('updatedAt', 'desc'), limit(200))),
        getDocs(collection(db, 'collectionReports')),
      ])
      return {
        collections: await summaries(list.docs.map((d) => ({ ...PROFILE_DEFAULTS, ...d.data(), uid: d.id }) as CollectionProfile), true),
        reports: reports.docs.map((d) => ({ id: d.id, ...d.data() }) as CollectionReport),
      }
    },
  })
}

/** Після зміни перечитуємо колекції: саму сторінку, лічильник у кабінеті й списки */
function useRefresh() {
  const client = useQueryClient()
  return () => Promise.all([client.invalidateQueries({ queryKey: ['collection'] }), client.invalidateQueries({ queryKey: ['collections'] })])
}

const photos = () => import('../admin/imageUpload')

/** Додати рослину або змінити наявну (`plant`). `file` — нове фото: завантажуємо лише тепер, коли натиснули «Зберегти» */
export function useSavePlant(uid: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationKey: ['collection_save'],
    mutationFn: async ({ plant, values, file }: { plant?: CollectionPlant; values: PlantInput; file?: File | null }) => {
      const photo = file ? await (await photos()).uploadCollectionPhoto(file, uid) : values.photo
      const data = { ...values, photo, traits: cleanTraits(values.traits), updatedAt: serverTimestamp() }
      if (plant) await updateDoc(doc(plantsRef(uid), plant.id), data)
      else {
        await addDoc(plantsRef(uid), { ...data, source: 'own', createdAt: serverTimestamp() })
        track('collection_add')
        // Щоб колекція стала першою серед відкритих; не вийшло — рослину вже збережено
        await updateDoc(profileRef(uid), { updatedAt: serverTimestamp() }).catch(() => undefined)
      }
      if (plant?.photo && plant.photo !== photo) void (await photos()).deleteCollectionPhoto(plant.photo)
    },
    onSuccess: refresh,
  })
}

export function useDeletePlant(uid: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationKey: ['collection_delete'],
    mutationFn: async (plant: CollectionPlant) => {
      await deleteDoc(doc(plantsRef(uid), plant.id))
      if (plant.photo) void (await photos()).deleteCollectionPhoto(plant.photo)
    },
    onSuccess: refresh,
  })
}

export function useSaveProfile(uid: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationKey: ['collection_profile'],
    mutationFn: (p: ProfileInput) =>
      setDoc(profileRef(uid), {
        public: p.public,
        blocked: p.blocked,
        name: p.name,
        about: p.about,
        nick: p.nick,
        started: p.started,
        city: p.city,
        favorite: p.favorite,
        updatedAt: serverTimestamp(),
      }),
    onSuccess: refresh,
  })
}

/** Продавець: прибрати колекцію з сайту або повернути */
export function useBlockCollection() {
  const refresh = useRefresh()
  return useMutation({
    mutationKey: ['collection_block'],
    mutationFn: ({ uid, blocked }: { uid: string; blocked: boolean }) => updateDoc(profileRef(uid), { blocked }),
    onSuccess: refresh,
  })
}

export function useCloseReports() {
  const refresh = useRefresh()
  return useMutation({
    mutationKey: ['collection_reports_close'],
    mutationFn: (ids: string[]) => Promise.all(ids.map((id) => deleteDoc(doc(db, 'collectionReports', id)))),
    onSuccess: refresh,
  })
}

export function useReport(uid: string) {
  const me = useAuth((s) => s.user?.uid)
  return useMutation({
    mutationKey: ['collection_report'],
    mutationFn: (reason: ReportReason) => setDoc(doc(db, 'collectionReports', `${uid}_${me}`), { uid, by: me, reason, createdAt: serverTimestamp() }),
  })
}
