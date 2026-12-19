import { ArchiveRestore, Sprout, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { RowsSkeleton } from '../../shared/Skeleton'
import { Button, SmallImage } from '../../shared/ui'
import { useAllProducts } from './api'
import { Hint } from './FormFixesPage'
import { useDeletedProducts, useForgetDeleted, useRecentlyGone, useRestoreProduct, type Deleted } from './trash'

/** «Інструменти → Видалені» (?tab=deleted): видалені за тиждень товари з кнопкою «Відновити». */
export function DeletedTab() {
  const { t } = useTranslation()
  const { data: trash = [], isLoading } = useDeletedProducts()
  const { data: products } = useAllProducts(true)
  const currentIds = useMemo(() => (products ? new Set(products.map((p) => p.id)) : null), [products])
  // Видалені за останню годину ще до появи цієї вкладки — з пам'яті бази
  const { data: gone = [] } = useRecentlyGone(currentIds)
  const inTrash = new Set(trash.map((d) => d.id))
  const all = [...trash, ...gone.filter((d) => !inTrash.has(d.id))].filter((d) => !currentIds?.has(d.id))

  return (
    <div>
      <Hint>{t('admin.trash.hint')}</Hint>
      {isLoading && <RowsSkeleton count={4} />}
      {!isLoading && all.length === 0 && <p className="text-sand-700">{t('admin.trash.empty')}</p>}
      <ul className="empty:hidden divide-y-2 divide-sand-200 rounded-3xl border-2 border-sand-200 bg-sand-50">
        {all.map((d) => (
          <Item key={d.id} item={d} />
        ))}
      </ul>
    </div>
  )
}

function Item({ item }: { item: Deleted }) {
  const { t } = useTranslation()
  const restore = useRestoreProduct()
  const forget = useForgetDeleted()
  const [done, setDone] = useState(false)
  const slug = String(item.product.slug ?? '')
  const price = Number(item.product.price ?? 0) / 100
  const when = item.deletedAt
    ? item.deletedAt.toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    : t('admin.trash.lastHour')

  return (
    <li className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
      {item.image ? (
        <SmallImage src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-sand-200 text-sand-700">
          <Sprout size={22} aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-bold break-words">{item.name || slug}</p>
        <p className="text-sm text-sand-700">
          {price > 0 && `${price} грн · `}
          {t('admin.trash.deletedAt', { when })}
        </p>
      </div>
      {done ? (
        <Link to={`/product/${slug}`} className="font-bold text-brand-600 underline">
          {t('admin.trash.restored')}
        </Link>
      ) : (
        <div className="flex w-full gap-2 sm:w-auto">
          <Button
            onClick={() => restore.mutate(item, { onSuccess: () => setDone(true) })}
            disabled={restore.isPending}
            className="flex-1 sm:flex-none"
          >
            <ArchiveRestore size={18} strokeWidth={2.25} aria-hidden />
            {t('admin.trash.restore')}
          </Button>
          {!item.fromHistory && (
            <button
              type="button"
              onClick={() => window.confirm(t('admin.trash.forgetConfirm', { name: item.name })) && forget.mutate(item.id)}
              aria-label={t('admin.trash.forget')}
              title={t('admin.trash.forget')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-sand-300 text-sand-700 hover:border-red-700 hover:text-red-700"
            >
              <X size={18} strokeWidth={2.4} aria-hidden />
            </button>
          )}
        </div>
      )}
      {restore.isError && <p className="w-full text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
    </li>
  )
}
