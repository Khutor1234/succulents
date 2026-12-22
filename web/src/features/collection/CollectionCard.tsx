import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Aloe, BarrelCactus, Cactus, Palm, Sprout } from '../../shared/desert'
import type { CollectionSummary } from './api'
import { PlantPhoto } from './PlantGrid'

const PLANTS = [Cactus, Aloe, BarrelCactus, Palm, Sprout]
const GROUNDS = ['bg-brand-100', 'bg-sunset-100', 'bg-lavender-100', 'bg-sand-300']

/** «Портрет» власника колекції: рослина з нашої пустелі в кружечку. Яка саме — за його кодом, тож завжди та сама */
export function OwnerAvatar({ uid, className = '' }: { uid: string; className?: string }) {
  const n = [...uid].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7)
  const Plant = PLANTS[n % PLANTS.length]
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${GROUNDS[n % GROUNDS.length]} ${className}`} aria-hidden>
      <Plant stroke={4} className="h-3/5 w-3/5" />
    </span>
  )
}

/** Фото колекції: одна рослина велика, дві поруч менші; на останній — скільки ще. Рослин мало — фото ширші, без порожніх клітинок */
function Mosaic({ plants, count }: Pick<CollectionSummary, 'plants' | 'count'>) {
  const shown = plants.slice(0, 3)
  const photo = 'h-full min-h-0 w-full min-w-0'
  return (
    <span className="grid aspect-3/2 grid-cols-3 grid-rows-2 gap-1 overflow-hidden bg-sand-200">
      {shown.map((p, i) => (
        <span
          key={p.id}
          className={`relative min-h-0 min-w-0 ${
            i === 0 ? `row-span-2 ${shown.length === 1 ? 'col-span-3' : 'col-span-2'}` : shown.length === 2 ? 'row-span-2' : ''
          }`}
        >
          <PlantPhoto plant={p} className={photo} />
          {i === 2 && count > 3 && (
            <span className="absolute right-2 bottom-2 rounded-full bg-sand-50 px-2.5 py-0.5 text-sm font-extrabold text-ink" aria-hidden>
              +{count - 3}
            </span>
          )}
        </span>
      ))}
    </span>
  )
}

/** Картка колекції в каталозі: фото рослин, під ними — чия вона */
export function CollectionCard({ collection: c }: { collection: CollectionSummary }) {
  const { t } = useTranslation()
  return (
    <Link
      to={`/collections/${c.uid}`}
      className="flex h-full flex-col overflow-hidden rounded-3xl border-2 border-sand-200 bg-sand-50 transition-colors hover:border-brand-500"
    >
      <Mosaic plants={c.plants} count={c.count} />
      <span className="flex flex-1 gap-3 px-4 pb-4">
        <OwnerAvatar uid={c.uid} className="relative -mt-5 h-16 w-16 border-4 border-sand-50" />
        <span className="min-w-0 flex-1 pt-2.5">
          <span className="block font-display text-xl leading-tight font-extrabold break-words text-brand-700">{c.name}</span>
          <span className="block text-sm font-bold break-words text-sand-700">
            {[c.nick && `@${c.nick}`, t('collection.count', { count: c.count }), c.city].filter(Boolean).join(' · ')}
          </span>
          {c.about && <span className="mt-1.5 line-clamp-2 text-sm break-words">{c.about}</span>}
        </span>
      </span>
    </Link>
  )
}
