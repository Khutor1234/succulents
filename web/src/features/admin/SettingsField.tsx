import type { InputHTMLAttributes, ReactNode } from 'react'

/** Картка групи полів у «Налаштуваннях» */
export const SETTINGS_CARD = 'min-w-0 space-y-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-4'
/** Рамка поля — однакова в усіх полях «Налаштувань», і в реквізитів теж */
export const SETTINGS_BOX = 'flex min-h-12 items-center rounded-xl border-2 border-sand-200 bg-sand-100 focus-within:border-brand-500'

/** Поле «Налаштувань»: підпис, рамка з одиницею праворуч (грн, %) і дрібне пояснення. Пояснення завжди займає два рядки — щоб сусідні поля стояли рівно */
export function SettingsField({ label, unit, hint, ...input }: { label: string; unit?: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="block text-sm font-bold">{label}</span>
      <span className={`mt-1 ${SETTINGS_BOX}`}>
        <input type="text" {...input} className="w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-base focus:outline-none" />
        {unit && <span className="pr-3 text-sm font-bold text-sand-700">{unit}</span>}
      </span>
      {hint !== undefined && <span className="mt-1 block text-xs leading-4 text-sand-700 md:min-h-8">{hint}</span>}
    </label>
  )
}
