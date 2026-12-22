import { Copy, Eye, Globe, Lock, Pencil, Plus, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useRemembered } from '../../app/remember'
import { DesertScene } from '../../shared/desert'
import { ICON } from '../../shared/icon'
import { Bone, CollectionSkeleton } from '../../shared/Skeleton'
import { Button, Input, Textarea } from '../../shared/ui'
import { BackToAccount } from '../account/AccountPage'
import { useAuth } from '../auth/authStore'
import { MAX_PLANTS, useCollection, useSaveProfile, type CollectionPlant, type CollectionProfile, type ProfileInput } from './api'
import { Dialog } from './Dialog'
import { PlantForm } from './PlantForm'
import { PlantGrid } from './PlantGrid'
import { DunePanel, ProfileHeader } from './Profile'

/** Кабінет → «Моя колекція»: шапка-профіль як в Instagram, рослини з виконаних замовлень додаються самі, свої — кнопкою; хто бачить — вирішує власник */
export function MyCollectionPage() {
  const { t } = useTranslation()
  const uid = useAuth((s) => s.user?.uid)
  const { data, isPending, isError } = useCollection(uid)
  const known = useRemembered('myPlants', data?.plants.length)
  const [open, setOpen] = useState<CollectionPlant | 'new' | null>(null)
  const [editing, setEditing] = useState(false)
  const profile = data?.profile

  return (
    <div className="space-y-6">
      <div className="-mb-2">
        <BackToAccount />
      </div>
      {isError && <p className="text-red-700">{t('errors.loading')}</p>}
      {profile?.blocked && <p className="rounded-2xl bg-sunset-100 p-4 font-bold text-sunset-700">{t('collection.blockedMine')}</p>}

      {profile ? (
        <ProfileHeader
          profile={profile}
          plants={data.plants}
          name={profile.name || t('collection.mine')}
          actions={
            <>
              <Button onClick={() => setOpen('new')} disabled={data.plants.length >= MAX_PLANTS}>
                <Plus {...ICON} />
                {t('collection.add')}
              </Button>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <Pencil {...ICON} />
                {t('collection.editProfile')}
              </Button>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-sand-700">
                {profile.public ? <Globe size={16} strokeWidth={2.25} aria-hidden /> : <Lock size={16} strokeWidth={2.25} aria-hidden />}
                {profile.public ? t('collection.publicShort') : t('collection.privateShort')}
              </span>
            </>
          }
        />
      ) : (
        <DunePanel>
          <h1 className="sr-only">{t('collection.mine')}</h1>
          <div className="flex items-center gap-4 sm:gap-6">
            <Bone className="h-20 w-20 shrink-0 rounded-full sm:h-28 sm:w-28" />
            <div className="flex-1 space-y-2">
              <Bone className="h-8 w-48 max-w-full rounded-full" />
              <Bone className="h-10 w-56 max-w-full rounded-xl" />
            </div>
          </div>
          <Bone className="mt-4 h-11 w-64 max-w-full rounded-xl" />
        </DunePanel>
      )}

      {isPending && known !== 0 && <CollectionSkeleton count={Math.min(known ?? 8, 8)} />}
      {data?.plants.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-sand-300 px-6 py-10 text-center">
          <DesertScene main="barrel" />
          <p className="mt-4 font-bold">{t('collection.empty')}</p>
          <p className="mx-auto mt-1 max-w-md text-sand-700">{t('collection.emptyHint')}</p>
        </div>
      )}
      {!!data?.plants.length && <PlantGrid plants={data.plants} onOpen={setOpen} />}

      <Link to="/collections" className="inline-flex min-h-11 items-center gap-2 font-bold text-brand-600 hover:underline">
        <Users {...ICON} />
        {t('collection.others')}
      </Link>

      {open && uid && <PlantForm uid={uid} plant={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
      {editing && profile && <ProfileDialog profile={profile} onClose={() => setEditing(false)} />}
    </div>
  )
}

/** Нікнейм — латиницею, малими, цифри, крапка й _ (як в Instagram) */
const cleanNick = (v: string) =>
  v
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 30)

const thisMonth = () => new Date().toISOString().slice(0, 7)

/** «Редагувати профіль»: ім'я, нікнейм, з якого часу, місто, улюблені рослини, кілька слів; і хто бачить колекцію */
function ProfileDialog({ profile, onClose }: { profile: CollectionProfile; onClose: () => void }) {
  const { t } = useTranslation()
  const user = useAuth((s) => s.user)
  const save = useSaveProfile(profile.uid)
  // Як у коментарях блогу — спершу лише ім'я з акаунта, без прізвища; людина може змінити
  const [form, setForm] = useState<ProfileInput>({ ...profile, name: profile.name || user?.displayName?.split(' ')[0] || '' })
  const [copied, setCopied] = useState(false)
  const set = (patch: Partial<ProfileInput>) => setForm((f) => ({ ...f, ...patch }))
  const link = `/collections/${profile.uid}`

  function submit(e: FormEvent) {
    e.preventDefault()
    const trim = (s: string) => s.trim()
    save.mutate(
      { ...form, name: trim(form.name), about: trim(form.about), city: trim(form.city), favorite: trim(form.favorite), blocked: profile.blocked },
      { onSuccess: onClose },
    )
  }
  const option = (value: boolean, Icon: typeof Lock, title: string, text: string) => (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 has-focus-visible:ring-4 has-focus-visible:ring-brand-500/30 ${form.public === value ? 'border-brand-600 bg-brand-100' : 'border-sand-200 hover:border-sand-400'}`}
    >
      <input type="radio" name="visibility" checked={form.public === value} onChange={() => set({ public: value })} className="sr-only" />
      <Icon size={20} strokeWidth={2.25} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-sand-700">{text}</span>
      </span>
    </label>
  )

  return (
    <Dialog title={t('collection.profile')} onClose={onClose} busy={save.isPending}>
      <form onSubmit={submit}>
        <fieldset disabled={save.isPending} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('collection.ownerName')} value={form.name} maxLength={40} required={form.public} onChange={(e) => set({ name: e.target.value })} />
            <div>
              <Input
                label={t('collection.nick')}
                value={form.nick ? `@${form.nick}` : ''}
                placeholder="@"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => set({ nick: cleanNick(e.target.value) })}
              />
              <p className="mt-1 text-xs text-sand-700">{t('collection.nickHint')}</p>
            </div>
            <Input label={t('collection.started')} type="month" max={thisMonth()} value={form.started} onChange={(e) => set({ started: e.target.value })} />
            <Input label={t('collection.city')} value={form.city} maxLength={40} onChange={(e) => set({ city: e.target.value })} />
          </div>
          <Input
            label={t('collection.favorite')}
            value={form.favorite}
            maxLength={60}
            placeholder={t('collection.favoritePlaceholder')}
            onChange={(e) => set({ favorite: e.target.value })}
          />
          <Textarea
            label={t('collection.about')}
            rows={3}
            maxLength={300}
            value={form.about}
            placeholder={t('collection.aboutHint')}
            onChange={(e) => set({ about: e.target.value })}
          />
          <p className="text-sm text-sand-700">{t('collection.optional')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {option(false, Lock, t('collection.private'), t('collection.privateText'))}
            {option(true, Globe, t('collection.public'), t('collection.publicText'))}
          </div>
          {save.isError && <p className="text-sm font-bold text-red-700">{t('admin.saveError')}</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button type="submit" disabled={form.public && !form.name.trim()}>
              {save.isPending ? t('admin.saving') : t('admin.save')}
            </Button>
            {profile.public && (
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
    </Dialog>
  )
}
