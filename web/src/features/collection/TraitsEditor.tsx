import { useTranslation } from 'react-i18next'
import { COLOR_IDS, GROWTHS, LEAF_SHAPES, MAX_COLORS, PLANT_COLORS, PLANT_FORMS, SURFACES, type PlantColor, type PlantTraits } from '../../lib/plantTraits'
import { Select } from '../../shared/ui'

/** Кружечок кольору */
const Swatch = ({ color }: { color: PlantColor }) => (
  <span aria-hidden className="inline-block h-4 w-4 shrink-0 rounded-full border border-ink/25" style={{ background: PLANT_COLORS[color] }} />
)

const chip = (on: boolean) =>
  `inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 px-3 text-sm font-bold transition-colors disabled:opacity-40 ${on ? 'border-brand-600 bg-brand-100 text-brand-700' : 'border-sand-200 hover:border-sand-400'}`

const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/** Особливості рослини — усе за бажанням. Ті самі позначки читає гра (lib/plantTraits.ts) */
export function TraitsEditor({ value, onChange }: { value: PlantTraits; onChange: (t: PlantTraits) => void }) {
  const { t } = useTranslation()
  const colors = value.colors ?? []
  const forms = value.forms ?? []
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t('traits.leaf')} value={value.leaf ?? ''} onChange={(e) => onChange({ ...value, leaf: LEAF_SHAPES.find((x) => x === e.target.value) })}>
          <option value="">{t('traits.unknown')}</option>
          {LEAF_SHAPES.map((x) => (
            <option key={x} value={x}>
              {t(`traits.leafs.${x}`)}
            </option>
          ))}
        </Select>
        <Select label={t('traits.growth')} value={value.growth ?? ''} onChange={(e) => onChange({ ...value, growth: GROWTHS.find((x) => x === e.target.value) })}>
          <option value="">{t('traits.unknown')}</option>
          {GROWTHS.map((x) => (
            <option key={x} value={x}>
              {t(`traits.growths.${x}`)}
            </option>
          ))}
        </Select>
        <Select label={t('traits.surface')} value={value.surface ?? ''} onChange={(e) => onChange({ ...value, surface: SURFACES.find((x) => x === e.target.value) })}>
          <option value="">{t('traits.unknown')}</option>
          {SURFACES.map((x) => (
            <option key={x} value={x}>
              {t(`traits.surfaces.${x}`)}
            </option>
          ))}
        </Select>
        <Select label={t('traits.edge')} value={value.edge ?? ''} onChange={(e) => onChange({ ...value, edge: COLOR_IDS.find((x) => x === e.target.value) })}>
          <option value="">{t('traits.edgeNone')}</option>
          {COLOR_IDS.map((x) => (
            <option key={x} value={x}>
              {t(`traits.colorNames.${x}`)}
            </option>
          ))}
        </Select>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-sand-700">{t('traits.colors', { count: MAX_COLORS })}</legend>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_IDS.map((c) => {
            const on = colors.includes(c)
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                disabled={!on && colors.length >= MAX_COLORS}
                onClick={() => onChange({ ...value, colors: toggle(colors, c) })}
                className={chip(on)}
              >
                <Swatch color={c} />
                {t(`traits.colorNames.${c}`)}
              </button>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-sand-700">{t('traits.forms')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {PLANT_FORMS.map((f) => (
            <button key={f} type="button" aria-pressed={forms.includes(f)} onClick={() => onChange({ ...value, forms: toggle(forms, f) })} className={chip(forms.includes(f))}>
              {f}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

/** Особливості плашками — у перегляді рослини; нічого не вказано — нічого й не показуємо */
export function TraitsList({ traits }: { traits: PlantTraits }) {
  const { t } = useTranslation()
  const lower = (s: string) => s.toLocaleLowerCase('uk')
  const texts = [
    traits.growth && `${t('traits.growth')}: ${lower(t(`traits.growths.${traits.growth}`))}`,
    traits.leaf && `${t('traits.leaf')}: ${lower(t(`traits.leafs.${traits.leaf}`))}`,
    traits.surface && `${t('traits.surface')}: ${lower(t(`traits.surfaces.${traits.surface}`))}`,
    ...(traits.forms ?? []),
  ].filter((x) => !!x)
  const item = 'inline-flex items-center gap-1.5 rounded-full bg-sand-200 px-3 py-1 text-sm font-medium'
  if (!texts.length && !traits.colors?.length && !traits.edge) return null
  return (
    <ul className="flex flex-wrap gap-1.5">
      {traits.colors?.map((c) => (
        <li key={c} className={item}>
          <Swatch color={c} />
          {t(`traits.colorNames.${c}`)}
        </li>
      ))}
      {traits.edge && (
        <li className={item}>
          <Swatch color={traits.edge} />
          {t('traits.edgeOf', { color: lower(t(`traits.colorNames.${traits.edge}`)) })}
        </li>
      )}
      {texts.map((x) => (
        <li key={x} className={item}>
          {x}
        </li>
      ))}
    </ul>
  )
}
