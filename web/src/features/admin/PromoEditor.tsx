import { Check } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormSkeleton } from '../../shared/Skeleton'
import { parsePromo, type PromoSettings } from '../../lib/promo'
import { ICON } from '../../shared/icon'
import { usePromoQuery, useSavePromo } from '../cart/promo'

/** Умови магазину: мінімальне замовлення, доставка, бонуси, знижки (settings/shop) — «Інструменти → Налаштування», поруч із реквізитами */
export function PromoEditor() {
  const { data, isPlaceholderData, isError } = usePromoQuery()
  if (isPlaceholderData && !isError) return <FormSkeleton sections={1} />
  if (!data || isPlaceholderData) return null
  return <Form saved={data} />
}

const num = (s: string) => Number(s.replace(',', '.').replace(/\s/g, '')) || 0

/** Поля групами; uah — сума в гривнях (у базі копійки) */
const GROUPS: { id: 'order' | 'bonus' | 'discounts' | 'limit'; fields: { key: keyof PromoSettings; label: string; hint?: string; uah?: boolean }[] }[] = [
  {
    id: 'order',
    fields: [
      { key: 'minOrder', label: 'promoAdmin.minOrder', uah: true },
      { key: 'freeShipFrom', label: 'promoAdmin.freeShip', hint: 'promoAdmin.freeShipHint', uah: true },
    ],
  },
  {
    id: 'bonus',
    fields: [
      { key: 'bonusPercent', label: 'promoAdmin.bonusPercent', hint: 'promoAdmin.bonusPercentHint' },
      { key: 'welcomeBonus', label: 'promoAdmin.welcomeBonus', hint: 'promoAdmin.welcomeBonusHint', uah: true },
    ],
  },
  {
    id: 'discounts',
    fields: [
      { key: 'upsellPercent', label: 'promoAdmin.upsell' },
      { key: 'upsellMax', label: 'promoAdmin.upsellMax' },
      { key: 'bundlePercent', label: 'promoAdmin.bundle' },
    ],
  },
  { id: 'limit', fields: [{ key: 'maxBenefit', label: 'promoAdmin.maxBenefit', hint: 'promoAdmin.maxBenefitHint' }] },
]
const FIELDS = GROUPS.flatMap((g) => g.fields)
type Texts = Record<keyof PromoSettings, string>
const toTexts = (s: PromoSettings) => Object.fromEntries(FIELDS.map((f) => [f.key, String(f.uah ? s[f.key] / 100 : s[f.key])])) as Texts

function Form({ saved }: { saved: PromoSettings }) {
  const { t } = useTranslation()
  const save = useSavePromo()
  const [texts, setTexts] = useState(() => toTexts(saved))
  const next = parsePromo(
    // Порожнє поле — лишаємо, як було (щоб випадково не вимкнути)
    Object.fromEntries(FIELDS.map((f) => [f.key, texts[f.key].trim() ? num(texts[f.key]) * (f.uah ? 100 : 1) : saved[f.key]])),
  )
  const changed = FIELDS.some((f) => next[f.key] !== saved[f.key])
  return (
    <section className="mb-5 rounded-2xl border-2 border-sand-200 p-4 text-sm">
      <h2 className="font-bold">🏷️ {t('promoAdmin.title')}</h2>
      <p className="mt-2 text-sand-700">{t('promoAdmin.hint')}</p>
      {GROUPS.map((g) => (
        <fieldset key={g.id} className="mt-4">
          <legend className="font-display text-lg font-extrabold text-brand-600">{t(`promoAdmin.groups.${g.id}`)}</legend>
          <div className="mt-1.5 grid gap-3 sm:grid-cols-3">
            {g.fields.map((f) => (
              <label key={f.key} className="block">
                <span className="font-bold">{t(f.label)}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={texts[f.key]}
                  onChange={(e) => {
                    const value = e.target.value
                    setTexts((old) => ({ ...old, [f.key]: value }))
                    save.reset()
                  }}
                  className="mt-1 w-full rounded-xl border-2 border-sand-200 bg-sand-50 px-3 py-2 text-base focus:border-brand-500 focus:outline-none"
                />
                {f.hint && <span className="mt-1 block text-xs text-sand-700">{t(f.hint)}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            // Показуємо те, що справді збереглось (напр. 80% → 50%, більше не дозволяємо)
            save.mutate(next, { onSuccess: () => setTexts(toTexts(next)) })
          }
          disabled={save.isPending || !changed}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-sand-50 hover:bg-brand-700 disabled:opacity-50"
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
