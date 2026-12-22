import { Heart, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Aloe, BarrelCactus, Cactus, SunMoon } from '../../shared/desert'
import type { CollectionPlant, CollectionProfile } from './api'
import { OwnerAvatar } from './CollectionCard'

/** Пісочна картка з дюною вгорі сторінки колекції; праворуч на ширшому екрані — кактуси й сонце */
export const DunePanel = ({ children }: { children: ReactNode }) => (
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

/** Рід — перше слово назви латиною («×Graptoveria» теж) */
const genusOf = (name: string) => name.trim().replace(/^[×x]\s?(?=[A-Z])/, '').match(/^[A-Z][a-z]+/)?.[0]

/** Рік, з якого колекція: як вписав власник, інакше — найдавніша рослина */
function sinceYear(profile: CollectionProfile, plants: CollectionPlant[]) {
  if (profile.started) return profile.started.slice(0, 4)
  const years = plants.map((p) => p.acquired?.slice(0, 4) || (p.createdAt ? String(p.createdAt.toDate().getFullYear()) : '')).filter(Boolean)
  return years.sort()[0]
}

/**
 * Шапка колекції — як профіль в Instagram, на мінімалках: рослинка-«портрет», ім'я й @нікнейм, три числа
 * (рослин, родів, з якого року), місто, улюблені рослини й кілька слів. `actions` — кнопки під нею (своя колекція, продавець)
 */
export function ProfileHeader({
  profile,
  plants,
  name,
  actions,
}: {
  profile: CollectionProfile
  plants: CollectionPlant[]
  name: string
  actions?: ReactNode
}) {
  const { t } = useTranslation()
  const genera = new Set(plants.map((p) => genusOf(p.name)).filter(Boolean)).size
  const since = sinceYear(profile, plants)
  const stats = [
    { value: plants.length, label: t('collection.stats.plants', { count: plants.length }) },
    ...(genera ? [{ value: genera, label: t('collection.stats.genera', { count: genera }) }] : []),
    ...(since ? [{ value: since, label: t('collection.stats.since') }] : []),
  ]
  return (
    <DunePanel>
      <div className="flex items-center gap-3 sm:gap-6">
        <OwnerAvatar uid={profile.uid} className="h-16 w-16 border-4 border-sand-50 min-[375px]:h-20 min-[375px]:w-20 sm:h-28 sm:w-28" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl leading-tight font-extrabold break-words text-brand-700 sm:text-4xl">{name}</h1>
          {profile.nick && <p className="font-bold break-words text-sand-700">@{profile.nick}</p>}
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 sm:gap-x-7">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="text-sm leading-tight text-sand-700">{s.label}</dt>
                <dd className="font-display text-xl leading-tight font-extrabold text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {(profile.city || profile.favorite || profile.about) && (
        <div className="mt-4 max-w-2xl space-y-1.5">
          {(profile.city || profile.favorite) && (
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold text-sand-700">
              {profile.city && (
                <span className="inline-flex items-center gap-1.5 break-words">
                  <MapPin size={16} strokeWidth={2.25} className="shrink-0" aria-hidden />
                  {profile.city}
                </span>
              )}
              {profile.favorite && (
                <span className="inline-flex items-center gap-1.5 break-words">
                  <Heart size={16} strokeWidth={2.25} className="shrink-0" aria-hidden />
                  {t('collection.favoriteShort', { plants: profile.favorite })}
                </span>
              )}
            </p>
          )}
          {profile.about && <p className="break-words whitespace-pre-line">{profile.about}</p>}
        </div>
      )}
      {actions && <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">{actions}</div>}
    </DunePanel>
  )
}
