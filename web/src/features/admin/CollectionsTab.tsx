import { useQuery } from '@tanstack/react-query'
import { Check, Eye, EyeOff, Flag, Globe, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRemembered } from '../../app/remember'
import { ICON } from '../../shared/icon'
import { RowsSkeleton } from '../../shared/Skeleton'
import { useAllCollections, useBlockCollection, useCloseReports } from '../collection/api'
import { Cover } from '../collection/CollectionPages'
import { LevelTag, useCustomerLevels } from './customerLevels'
import { listCustomers } from './customersApi'

/** «Покупці» → «Колекції»: усі колекції (і приватні), спершу ті, на які є скарги */
export function CollectionsTab() {
  const { t } = useTranslation()
  const { data, isPending, isError } = useAllCollections()
  // Той самий список, що на вкладці «Покупці», — щоб знати, чия колекція
  const customers = useQuery({ queryKey: ['admin', 'customers'], queryFn: async () => (await listCustomers()).data.customers, staleTime: 60 * 1000 })
  const { of: levelOf } = useCustomerLevels()
  const block = useBlockCollection()
  const close = useCloseReports()
  const reportsOf = (uid: string) => data?.reports.filter((r) => r.uid === uid) ?? []
  const rows = data?.collections
    .map((c) => ({ ...c, reports: reportsOf(c.uid) }))
    .filter((c) => c.count > 0 || c.public || c.reports.length > 0)
    .sort((a, b) => Number(b.reports.length > 0) - Number(a.reports.length > 0))
  const known = useRemembered('collections', rows?.length)

  if (isError) return <p className="text-red-700">{t('errors.loading')}</p>
  if (isPending) return known === 0 ? null : <RowsSkeleton boxed count={Math.min(known ?? 3, 6)} />
  if (!rows?.length) return <p className="rounded-2xl bg-sand-100 p-4 text-sand-700">{t('admin.collections.empty')}</p>
  return (
    <section className="space-y-3">
      {(block.isError || close.isError) && <p className="font-bold text-red-700">{t('admin.saveError')}</p>}
      {rows.map((c) => {
        const person = customers.data?.find((x) => x.uid === c.uid)
        const name = person?.fullName || person?.displayName || person?.email || c.name || '—'
        const State = c.blocked ? EyeOff : c.public ? Globe : Lock
        return (
          <article key={c.uid} className={`rounded-3xl border-2 bg-sand-50 p-3 ${c.reports.length ? 'border-sunset-600' : 'border-sand-200'}`}>
            <div className="flex items-center gap-3">
              <Cover plants={c.plants} className="w-20 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-bold break-words">
                  {name}
                  {!person?.isSeller && <LevelTag level={levelOf(c.uid)} />}
                </p>
                <p className="flex flex-wrap items-center gap-x-3 text-sm text-sand-700">
                  {t('collection.count', { count: c.count })}
                  <span className="inline-flex items-center gap-1">
                    <State size={15} strokeWidth={2.25} aria-hidden />
                    {c.blocked ? t('admin.collections.blocked') : c.public ? t('collection.public') : t('collection.private')}
                  </span>
                </p>
                <div className="flex flex-wrap gap-x-5">
                  <Link to={`/collections/${c.uid}`} state={{ customer: name }} className="inline-flex min-h-10 items-center text-sm font-bold text-brand-600 hover:underline">
                    {t('admin.collections.view')}
                  </Link>
                  {(c.public || c.blocked) && (
                    <button
                      type="button"
                      disabled={block.isPending}
                      onClick={() => block.mutate({ uid: c.uid, blocked: !c.blocked })}
                      className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-sand-700 hover:underline"
                    >
                      {c.blocked ? <Eye {...ICON} /> : <EyeOff {...ICON} />}
                      {c.blocked ? t('collection.unblock') : t('collection.block')}
                    </button>
                  )}
                </div>
              </div>
            </div>
            {c.reports.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-sunset-100 px-3 py-1.5 text-sm text-sunset-700">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Flag size={16} strokeWidth={2.25} aria-hidden />
                  {t('admin.collections.reports', { count: c.reports.length })}:{' '}
                  {[...new Set(c.reports.map((r) => t(`collection.reasons.${r.reason}`).toLocaleLowerCase('uk')))].join(', ')}
                </span>
                <button
                  type="button"
                  disabled={close.isPending}
                  onClick={() => close.mutate(c.reports.map((r) => r.id))}
                  className="inline-flex min-h-10 items-center gap-1.5 font-bold hover:underline"
                >
                  <Check size={16} strokeWidth={2.5} aria-hidden />
                  {t('admin.collections.reviewed')}
                </button>
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}
