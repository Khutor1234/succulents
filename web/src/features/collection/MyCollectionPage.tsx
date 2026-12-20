import { Copy, Eye, Globe, Lock, Plus, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRemembered } from '../../app/remember'
import { DesertScene } from '../../shared/desert'
import { ICON } from '../../shared/icon'
import { CollectionSkeleton } from '../../shared/Skeleton'
import { Button, Input, PageTitle, Textarea } from '../../shared/ui'
import { BackToAccount } from '../account/AccountPage'
import { Fold } from '../account/Fold'
import { useAuth } from '../auth/authStore'
import { MAX_PLANTS, useCollection, useSaveProfile, type CollectionPlant, type CollectionProfile } from './api'
import { PlantForm } from './PlantForm'
import { PlantGrid } from './PlantGrid'

/** Кабінет → «Моя колекція»: рослини з виконаних замовлень додаються самі, свої — кнопкою; хто бачить — вирішує власник */
export function MyCollectionPage() {
  const { t } = useTranslation()
  const uid = useAuth((s) => s.user?.uid)
  const { data, isPending, isError } = useCollection(uid)
  const known = useRemembered('myPlants', data?.plants.length)
  const [open, setOpen] = useState<CollectionPlant | 'new' | null>(null)

  return (
    <div>
      <BackToAccount />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 [&>h1]:mb-0">
        <PageTitle>{t('collection.mine')}</PageTitle>
        <Button onClick={() => setOpen('new')} disabled={!!data && data.plants.length >= MAX_PLANTS}>
          <Plus {...ICON} />
          {t('collection.add')}
        </Button>
      </div>

      {isError && <p className="mb-4 text-red-700">{t('errors.loading')}</p>}
      {data?.profile.blocked && <p className="mb-4 rounded-2xl bg-sunset-100 p-4 font-bold text-sunset-700">{t('collection.blockedMine')}</p>}

      <div className="mb-5">
        <Visibility profile={data?.profile} />
      </div>

      {isPending && known !== 0 && <CollectionSkeleton count={Math.min(known ?? 8, 8)} />}
      {data?.plants.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-sand-300 px-6 py-10 text-center">
          <DesertScene main="barrel" />
          <p className="mt-4 font-bold">{t('collection.empty')}</p>
          <p className="mx-auto mt-1 max-w-md text-sand-700">{t('collection.emptyHint')}</p>
        </div>
      )}
      {!!data?.plants.length && <PlantGrid plants={data.plants} onOpen={setOpen} />}

      <Link to="/collections" className="mt-6 inline-flex min-h-11 items-center gap-2 font-bold text-brand-600 hover:underline">
        <Users {...ICON} />
        {t('collection.others')}
      </Link>

      {open && uid && <PlantForm uid={uid} plant={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** Згорнутий блок «Хто бачить колекцію» */
function Visibility({ profile }: { profile?: CollectionProfile }) {
  const { t } = useTranslation()
  return (
    <Fold
      icon={profile?.public ? <Globe {...ICON} /> : <Lock {...ICON} />}
      title={t('collection.who')}
      hint={!profile ? '\u00a0' : profile.public ? t('collection.publicShort') : t('collection.privateShort')}
    >
      {/* key: форма створюється заново вже з даними */}
      <VisibilityForm key={profile ? JSON.stringify([profile.public, profile.name, profile.about]) : ''} profile={profile} />
    </Fold>
  )
}

/** Приватна чи відкрита; у відкритої — ім'я для інших і кілька слів про себе */
function VisibilityForm({ profile }: { profile?: CollectionProfile }) {
  const { t } = useTranslation()
  const user = useAuth((s) => s.user)
  const save = useSaveProfile(user?.uid ?? '')
  const [isPublic, setPublic] = useState(profile?.public ?? false)
  // Як у коментарях блогу — лише ім'я з акаунта, без прізвища; людина може змінити
  const [name, setName] = useState(profile?.name || user?.displayName?.split(' ')[0] || '')
  const [about, setAbout] = useState(profile?.about ?? '')
  const [copied, setCopied] = useState(false)
  const link = `/collections/${user?.uid}`

  function submit(e: FormEvent) {
    e.preventDefault()
    if (profile) save.mutate({ public: isPublic, blocked: profile.blocked, name: name.trim(), about: about.trim() })
  }
  const option = (value: boolean, Icon: typeof Lock, title: string, text: string) => (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 has-focus-visible:ring-4 has-focus-visible:ring-brand-500/30 ${isPublic === value ? 'border-brand-600 bg-brand-100' : 'border-sand-200 hover:border-sand-400'}`}
    >
      <input type="radio" name="visibility" checked={isPublic === value} onChange={() => setPublic(value)} className="sr-only" />
      <Icon size={20} strokeWidth={2.25} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-sand-700">{text}</span>
      </span>
    </label>
  )

  return (
    <form onSubmit={submit}>
      <fieldset disabled={!profile || save.isPending} className="relative space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {option(false, Lock, t('collection.private'), t('collection.privateText'))}
          {option(true, Globe, t('collection.public'), t('collection.publicText'))}
        </div>
        {isPublic && (
          <>
            <Input label={t('collection.ownerName')} value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} />
            <Textarea label={t('collection.about')} rows={2} maxLength={300} value={about} onChange={(e) => setAbout(e.target.value)} />
          </>
        )}
        {save.isError && <p className="text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" disabled={isPublic && !name.trim()}>
            {save.isPending ? t('admin.saving') : t('admin.save')}
          </Button>
          {profile?.public && (
            <>
              <Link to={link} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline">
                <Eye {...ICON} />
                {t('collection.preview')}
              </Link>
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(location.origin + link).then(() => setCopied(true))}
                className="inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline"
              >
                <Copy {...ICON} />
                {copied ? t('collection.copied') : t('collection.copyLink')}
              </button>
            </>
          )}
        </div>
      </fieldset>
    </form>
  )
}
