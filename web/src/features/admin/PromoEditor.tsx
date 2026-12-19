import { Check } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GrowingLoader } from '../../shared/desert'
import { parsePromo, type PromoSettings } from '../../lib/promo'
import { ICON } from '../../shared/icon'
import { usePromoQuery, useSavePromo } from '../cart/promo'

/** Знижки в кошику й на набір, поріг безкоштовної доставки (settings/shop) — «Інструменти → Налаштування», поруч із реквізитами */
export function PromoEditor() {
  const { data, isPlaceholderData, isError } = usePromoQuery()
  if (isPlaceholderData && !isError) return <GrowingLoader small />
  if (!data || isPlaceholderData) return null
  return <Form saved={data} />
}

const num = (s: string) => Number(s.replace(',', '.').replace(/\s/g, '')) || 0

function Form({ saved }: { saved: PromoSettings }) {
  const { t } = useTranslation()
  const save = useSavePromo()
  const [upsell, setUpsell] = useState(String(saved.upsellPercent))
  const [bundle, setBundle] = useState(String(saved.bundlePercent))
  const [free, setFree] = useState(String(saved.freeShipFrom / 100))
  const next = parsePromo({ upsellPercent: num(upsell), bundlePercent: num(bundle), freeShipFrom: num(free) * 100 })
  const changed = (Object.keys(next) as (keyof PromoSettings)[]).some((k) => next[k] !== saved[k])
  const fields = [
    { label: t('promoAdmin.upsell'), value: upsell, set: setUpsell },
    { label: t('promoAdmin.bundle'), value: bundle, set: setBundle },
    { label: t('promoAdmin.freeShip'), value: free, set: setFree, hint: t('promoAdmin.freeShipHint') },
  ]
  return (
    <section className="mb-5 rounded-2xl border-2 border-sand-200 p-4 text-sm">
      <h2 className="font-bold">🏷️ {t('promoAdmin.title')}</h2>
      <p className="mt-2 text-sand-700">{t('promoAdmin.hint')}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {fields.map((f) => (
          <label key={f.label} className="block">
            <span className="font-bold">{f.label}</span>
            <input
              type="text"
              inputMode="decimal"
              value={f.value}
              onChange={(e) => {
                f.set(e.target.value)
                save.reset()
              }}
              className="mt-1 w-full rounded-xl border-2 border-sand-200 bg-sand-50 px-3 py-2 text-base focus:border-brand-500 focus:outline-none"
            />
            {f.hint && <span className="mt-1 block text-xs text-sand-700">{f.hint}</span>}
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            save.mutate(next, {
              // Показуємо те, що справді збереглось (напр. 80% → 50%, більше не дозволяємо)
              onSuccess: () => {
                setUpsell(String(next.upsellPercent))
                setBundle(String(next.bundlePercent))
                setFree(String(next.freeShipFrom / 100))
              },
            })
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
