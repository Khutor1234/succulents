import { Check } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { parsePromo, PROMO_DEFAULTS, type PromoSettings } from '../../lib/promo'
import { ICON } from '../../shared/icon'
import { LevelBadge } from '../account/LevelBadge'
import { useAllProducts } from './api'
import { bundlePlants, usePromoQuery, useSavePromo } from '../cart/promo'
import { SETTINGS_CARD, SettingsField } from './SettingsField'

/** Умови магазину: замовлення, бонуси, знижки, рівні покупців (settings/shop) — розділ «Налаштування», під реквізитами */
export function PromoEditor() {
  const { data, isPlaceholderData, isError } = usePromoQuery()
  const loading = (isPlaceholderData || !data) && !isError
  if (!data && isError) return null
  // Поки вантажиться — та сама форма з числами з минулого разу, але змінювати ще не можна (inert)
  return (
    <div inert={loading}>
      <Form key={loading ? 'loading' : 'ready'} saved={data ?? PROMO_DEFAULTS} />
    </div>
  )
}

const num = (s: string) => Number(s.replace(',', '.').replace(/\s/g, '')) || 0

type Key = Exclude<keyof PromoSettings, 'levels' | 'startName'>
/** Поля групами, по два-три в кожній — щоб картки стояли рівно; uah — сума в гривнях (у базі копійки) */
const GROUPS: { id: string; fields: { key: Key; uah?: boolean }[] }[] = [
  { id: 'order', fields: [{ key: 'minOrder', uah: true }, { key: 'freeShipFrom', uah: true }] },
  { id: 'bonus', fields: [{ key: 'bonusPercent' }, { key: 'maxBonusPay' }, { key: 'welcomeBonus', uah: true }] },
  { id: 'discounts', fields: [{ key: 'bundlePercent' }, { key: 'bundleShare' }, { key: 'maxBenefit' }] },
]
const FIELDS = GROUPS.flatMap((g) => g.fields)

type Texts = Record<string, string>
const toTexts = (s: PromoSettings): Texts => ({
  startName: s.startName,
  ...Object.fromEntries(FIELDS.map((f) => [f.key, String(f.uah ? s[f.key] / 100 : s[f.key])])),
  ...Object.fromEntries(s.levels.flatMap((l, i) => [[`name${i}`, l.name], [`from${i}`, String(l.from / 100)], [`percent${i}`, String(l.percent)]])),
})

function Form({ saved }: { saved: PromoSettings }) {
  const { t } = useTranslation()
  const save = useSavePromo()
  const { data: products } = useAllProducts()
  const [texts, setTexts] = useState(() => toTexts(saved))
  // Порожнє поле — лишаємо, як було (щоб випадково не вимкнути)
  const value = (key: string, old: number, uah?: boolean) => (texts[key].trim() ? num(texts[key]) * (uah ? 100 : 1) : old)
  const next = parsePromo({
    ...Object.fromEntries(FIELDS.map((f) => [f.key, value(f.key, saved[f.key], f.uah)])),
    startName: texts.startName.trim() || saved.startName,
    levels: saved.levels.map((l, i) => ({ name: texts[`name${i}`].trim() || l.name, from: value(`from${i}`, l.from, true), percent: value(`percent${i}`, l.percent) })),
  })
  const changed = JSON.stringify(next) !== JSON.stringify(parsePromo({ ...saved }))
  // Більша сума має давати більшу знижку — інакше покупець, піднявшись на рівень, втратить
  const on = next.levels.filter((l) => l.from > 0 && l.percent > 0)
  const mixed = on.some((l, i) => i > 0 && (l.from <= on[i - 1].from || l.percent < on[i - 1].percent))
  // Скільки рослин справді матимуть набір: є не в кожного роду
  const sets = products && bundlePlants(products.filter((p) => p.isActive && p.forSale !== false), next.bundleShare)
  const field = (key: string, label: string, unit?: string, hint?: ReactNode) => (
    <SettingsField
      label={label}
      unit={unit}
      hint={hint}
      inputMode={unit ? 'decimal' : 'text'}
      maxLength={unit ? undefined : 24}
      value={texts[key]}
      onChange={(e) => {
        const text = e.target.value
        setTexts((old) => ({ ...old, [key]: text }))
        save.reset()
      }}
    />
  )
  return (
    <section>
      <h2 className="font-display text-xl font-extrabold text-brand-600">{t('promoAdmin.title')}</h2>
      <p className="mt-0.5 text-sm text-sand-700">{t('promoAdmin.hint')}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        {GROUPS.map((g) => (
          <fieldset key={g.id} className={SETTINGS_CARD}>
            <legend className="sr-only">{t(`promoAdmin.groups.${g.id}`)}</legend>
            <p className="font-display text-lg font-extrabold text-brand-600" aria-hidden>
              {t(`promoAdmin.groups.${g.id}`)}
            </p>
            {g.fields.map((f) => (
              <div key={f.key}>{field(f.key, t(`promoAdmin.${f.key}`), f.uah ? t('promoAdmin.uah') : '%', f.key === 'bundleShare' && sets ? t('promoAdmin.bundleShareNow', { count: sets.ids.size, all: sets.plants }) : t(`promoAdmin.${f.key}Hint`))}</div>
            ))}
          </fieldset>
        ))}
      </div>

      <h2 className="mt-6 font-display text-xl font-extrabold text-brand-600">{t('promoAdmin.levels')}</h2>
      <p className="mt-0.5 text-sm text-sand-700">{t('promoAdmin.levelsHint')}</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <fieldset className={SETTINGS_CARD}>
          <legend className="sr-only">{t('promoAdmin.levelStart')}</legend>
          <p className="flex h-9 items-center justify-between font-display text-lg font-extrabold text-brand-600" aria-hidden>
            {t('promoAdmin.levelStart')}
            <LevelBadge i={0} className="h-10 w-10" />
          </p>
          {field('startName', t('promoAdmin.levelName'))}
          <p className="text-sm text-sand-700">{t('promoAdmin.levelStartHint')}</p>
        </fieldset>
        {saved.levels.map((_, i) => {
          return (
            <fieldset key={i} className={SETTINGS_CARD}>
              <legend className="sr-only">{t('promoAdmin.level', { n: i + 1 })}</legend>
              <p className="flex h-9 items-center justify-between font-display text-lg font-extrabold text-brand-600" aria-hidden>
                {t('promoAdmin.level', { n: i + 1 })}
                <LevelBadge i={i + 1} className="h-10 w-10" />
              </p>
              {field(`name${i}`, t('promoAdmin.levelName'))}
              {field(`from${i}`, t('promoAdmin.levelFrom'), t('promoAdmin.uah'))}
              {field(`percent${i}`, t('promoAdmin.levelPercent'), '%')}
            </fieldset>
          )
        })}
      </div>
      {mixed && <p className="mt-3 rounded-xl bg-sunset-100 px-4 py-2.5 text-sm text-sunset-700">{t('promoAdmin.levelsMixed')}</p>}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            // Показуємо те, що справді збереглось (напр. 80% → 50%, більше не дозволяємо)
            save.mutate(next, { onSuccess: () => setTexts(toTexts(next)) })
          }
          disabled={save.isPending || !changed}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 font-bold text-sand-50 hover:bg-brand-700 disabled:opacity-50"
        >
          <Check {...ICON} />
          {t('promoAdmin.save')}
        </button>
        {save.isSuccess && <span className="font-bold text-brand-600">{t('promoAdmin.saved')}</span>}
        {save.isError && <span className="font-bold text-red-700">{t('admin.saveError')}</span>}
      </div>
    </section>
  )
}
