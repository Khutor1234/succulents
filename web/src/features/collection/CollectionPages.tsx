import { useQuery } from '@tanstack/react-query'
import { doc, getDoc } from 'firebase/firestore'
import { ArrowLeft, Eye, EyeOff, Flag, Lock, ShoppingBag, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'
import { db } from '../../firebase/config'
import type { Product } from '../../lib/types'
import { Aloe, BarrelCactus, Cactus, DesertScene, SunMoon } from '../../shared/desert'
import { ICON } from '../../shared/icon'
import { Bone, CollectionSkeleton, CollectionsSkeleton } from '../../shared/Skeleton'
import { Button } from '../../shared/ui'
import { useAuth, useIsSeller, useWho } from '../auth/authStore'
import { buyerStock } from '../catalog/api'
import { CategoryPills } from '../catalog/pages'
import { REPORT_REASONS, useBlockCollection, useCollection, useDeletePlant, usePublicCollections, useReport, type CollectionPlant } from './api'
import { CollectionCard, OwnerAvatar } from './CollectionCard'
import { Dialog } from './Dialog'
import { PlantGrid, PlantPhoto } from './PlantGrid'
import { TraitsList } from './TraitsEditor'

/** Обкладинка колекції — чотири найновіші рослини */
export function Cover({ plants, className = '' }: { plants: CollectionPlant[]; className?: string }) {
  return (
    <span className={`grid aspect-square grid-cols-2 grid-rows-2 gap-1 overflow-hidden ${className}`}>
      {[0, 1, 2, 3].map((i) =>
        plants[i] ? <PlantPhoto key={i} plant={plants[i]} className="h-full min-h-0 w-full min-w-0" /> : <span key={i} className="bg-sand-200" />,
      )}
    </span>
  )
}

const Empty = ({ text }: { text: string }) => (
  <div className="rounded-3xl border-2 border-dashed border-sand-300 px-6 py-10 text-center">
    <DesertScene main="barrel" />
    <p className="mt-4 font-bold">{text}</p>
  </div>
)

/** Пісочна картка з дюною вгорі сторінки; праворуч на ширшому екрані — кактуси й сонце */
const DunePanel = ({ children }: { children: ReactNode }) => (
  <section className="relative overflow-hidden rounded-[32px] bg-sand-200 px-5 pt-6 pb-10 sm:px-8 md:pr-72">
    <div className="absolute inset-y-0 right-0 hidden w-72 md:block" aria-hidden>
      <SunMoon className="absolute right-12 bottom-14 h-16 dark:bottom-24 dark:h-10" />
      <Cactus className="absolute right-36 bottom-1 h-24" />
      <BarrelCactus className="absolute right-20 bottom-1 h-12" />
      <Aloe className="absolute right-52 bottom-1.5 h-9" />
    </div>
    <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 -bottom-px h-6 w-full fill-sand-300">
      <path d="M0 12C30 2 70 4 100 11s70 8 100-3V20H0Z" />
    </svg>
    <div className="relative">{children}</div>
  </section>
)

/** /collections — вкладка каталогу «Колекції людей»: відкриті колекції покупців */
export function CollectionsPage() {
  const { t } = useTranslation()
  const who = useWho()
  const { data, isPending, isError } = usePublicCollections()
  return (
    <div className="space-y-6">
      <h1 className="sr-only">{t('collection.all')}</h1>
      <CategoryPills people />
      <DunePanel>
        <p className="font-display text-2xl leading-tight font-extrabold text-brand-700 sm:text-3xl">{t('collection.allTitle')}</p>
        <p className="mt-1.5 text-sand-700">{t('collection.allHint')}</p>
        {who !== 'seller' && (
          <Link to="/account/collection" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-sunset-600 px-6 font-bold text-sand-50 hover:bg-sunset-700">
            {who === 'customer' ? t('collection.mine') : t('collection.startOwn')}
          </Link>
        )}
      </DunePanel>
      {isError && <p className="text-red-700">{t('errors.loading')}</p>}
      {isPending && <CollectionsSkeleton />}
      {data?.length === 0 && <Empty text={t('collection.allEmpty')} />}
      {!!data?.length && (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {data.map((c) => (
            <li key={c.uid}>
              <CollectionCard collection={c} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** /collections/:uid — чужа колекція. Продавець бачить і приватні: сюди веде «Дивитись колекцію» в «Покупцях» */
export function CollectionPage() {
  const { t } = useTranslation()
  const { uid } = useParams()
  const seller = useIsSeller()
  const me = useAuth((s) => s.user?.uid)
  const customer = (useLocation().state as { customer?: string } | null)?.customer
  const { data, isPending, isError } = useCollection(uid)
  const block = useBlockCollection()
  const [open, setOpen] = useState<CollectionPlant | null>(null)
  const [reporting, setReporting] = useState(false)
  const profile = data?.profile
  // Прийшли з «Покупців» — туди ж і повертаємось; з каталогу — у каталог
  const fromAdmin = seller && customer !== undefined

  return (
    <div>
      <Link to={fromAdmin ? '/admin/customers' : '/collections'} className="group mb-4 inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline">
        <ArrowLeft {...ICON} className="transition-transform group-hover:-translate-x-1" />
        {fromAdmin ? t('admin.customers.title') : t('collection.all')}
      </Link>
      {isError && <p className="text-red-700">{t('errors.loading')}</p>}
      {isPending && (
        <div className="space-y-6">
          <DunePanel>
            <div className="flex items-center gap-4">
              <Bone className="h-20 w-20 shrink-0 rounded-full sm:h-24 sm:w-24" />
              <Bone className="h-9 w-40 rounded-full" />
            </div>
          </DunePanel>
          <CollectionSkeleton />
        </div>
      )}
      {data === null && <Empty text={t('collection.notVisible')} />}
      {profile && (
        <div className="space-y-6">
          <DunePanel>
            <div className="flex items-center gap-4">
              <OwnerAvatar uid={profile.uid} className="h-20 w-20 border-4 border-sand-50 sm:h-24 sm:w-24" />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl leading-tight font-extrabold break-words text-brand-700 sm:text-4xl">{profile.name || customer || t('collection.noName')}</h1>
                <p className="mt-1 font-bold text-sand-700">{t('collection.count', { count: data.plants.length })}</p>
              </div>
            </div>
            {profile.about && <p className="mt-4 max-w-2xl break-words whitespace-pre-line">{profile.about}</p>}
            {seller && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!profile.public && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-50 px-3 py-1 text-sm font-bold">
                    <Lock size={15} strokeWidth={2.25} aria-hidden />
                    {t('collection.private')}
                  </span>
                )}
                {(profile.public || profile.blocked) && (
                  <Button variant="secondary" disabled={block.isPending} onClick={() => block.mutate({ uid: profile.uid, blocked: !profile.blocked })}>
                    {profile.blocked ? <Eye {...ICON} /> : <EyeOff {...ICON} />}
                    {profile.blocked ? t('collection.unblock') : t('collection.block')}
                  </Button>
                )}
                {block.isError && <span className="text-sm font-bold text-red-700">{t('admin.saveError')}</span>}
              </div>
            )}
          </DunePanel>
          {data.plants.length ? <PlantGrid plants={data.plants} onOpen={setOpen} /> : <p className="text-sand-700">{t('collection.emptyOther')}</p>}
          {me && me !== uid && !seller && (
            <button type="button" onClick={() => setReporting(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-sand-700 hover:underline">
              <Flag size={16} strokeWidth={2.25} aria-hidden />
              {t('collection.report')}
            </button>
          )}
        </div>
      )}
      {open && <PlantDialog uid={uid!} plant={open} seller={seller} onClose={() => setOpen(null)} />}
      {reporting && <ReportDialog uid={uid!} onClose={() => setReporting(false)} />}
    </div>
  )
}

/** Цей товар зараз у магазині? Приховали, видалили чи закінчився — null */
function useShopProduct(id?: string) {
  return useQuery({
    queryKey: ['collection-product', id],
    enabled: !!id,
    queryFn: async () => {
      const snap = await getDoc(doc(db, 'products', id!)).catch(() => null)
      const p = snap?.exists() ? ({ id: snap.id, ...snap.data() } as Product) : null
      return p && p.isActive && buyerStock(p) > 0 ? p : null
    },
  })
}

function PlantDialog({ uid, plant, seller, onClose }: { uid: string; plant: CollectionPlant; seller: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { data: product } = useShopProduct(plant.productId)
  const remove = useDeletePlant(uid)
  const date = plant.acquired && new Date(`${plant.acquired}T12:00:00`).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <Dialog title={plant.name} onClose={onClose} busy={remove.isPending}>
      <div className="space-y-3">
        <PlantPhoto plant={plant} className="aspect-square w-full rounded-2xl" />
        {(date || plant.qty > 1) && (
          <p className="text-sm text-sand-700">
            {[date && t('collection.since', { date }), plant.qty > 1 && t('collection.pcs', { count: plant.qty })].filter(Boolean).join(' · ')}
          </p>
        )}
        {plant.note && <p className="break-words whitespace-pre-line">{plant.note}</p>}
        <TraitsList traits={plant.traits ?? {}} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 empty:hidden">
          {product && (
            <Link to={`/product/${product.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline">
              <ShoppingBag {...ICON} />
              {t('collection.inShop')}
            </Link>
          )}
          {seller && (
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => window.confirm(t('collection.deleteConfirm', { name: plant.name })) && remove.mutate(plant, { onSuccess: onClose })}
              className="inline-flex min-h-11 items-center gap-1.5 font-bold text-red-700 hover:underline disabled:opacity-40"
            >
              <Trash2 {...ICON} />
              {t('collection.delete')}
            </button>
          )}
        </div>
        {remove.isError && <p className="text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
      </div>
    </Dialog>
  )
}

/** «Поскаржитися» — одна скарга від людини на колекцію; продавець бачить їх у «Покупці → Колекції» */
function ReportDialog({ uid, onClose }: { uid: string; onClose: () => void }) {
  const { t } = useTranslation()
  const report = useReport(uid)
  return (
    <Dialog title={t('collection.report')} onClose={onClose} busy={report.isPending}>
      {report.isSuccess ? (
        <p>{t('collection.reported')}</p>
      ) : (
        <div className="space-y-2">
          {REPORT_REASONS.map((r) => (
            <Button key={r} variant="secondary" className="w-full" disabled={report.isPending} onClick={() => report.mutate(r)}>
              {t(`collection.reasons.${r}`)}
            </Button>
          ))}
          {report.isError && <p className="text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
        </div>
      )}
    </Dialog>
  )
}
