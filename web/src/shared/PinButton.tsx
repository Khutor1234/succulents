import { Pin } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * Шпилька «закріпити на головній» — одна для рослин і статей: закріплено — зелена й зафарбована, підказки однакові.
 * `rowClass` — вигляд кнопки в ряду іконок (список товарів, форма); без нього — кругла кнопка на фото.
 * `full` — місця немає (у статей їх 3): кнопка бліда, а натиснули — пояснення (на телефоні підказок при наведенні немає).
 */
export function PinButton({
  on,
  name,
  onToggle,
  pending,
  full,
  rowClass,
  className = '',
}: {
  on: boolean
  name: string
  onToggle: () => void
  pending?: boolean
  full?: string
  rowClass?: string
  className?: string
}) {
  const { t } = useTranslation()
  const blocked = !on && full ? full : ''
  const label = blocked || t(on ? 'admin.onHomeRemove' : 'admin.onHomeAdd', { name })
  return (
    <button
      type="button"
      onClick={(e) => {
        // Кнопка лежить на фото-посиланні — не відкриваємо товар чи статтю
        e.preventDefault()
        e.stopPropagation()
        if (blocked) window.alert(blocked)
        else onToggle()
      }}
      disabled={pending}
      aria-disabled={!!blocked}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={
        rowClass
          ? `${rowClass} ${on ? 'border-brand-600 bg-brand-600 text-sand-50 hover:bg-brand-700' : 'border-sand-300 text-sand-700 hover:border-brand-600'} ${className}`
          : `flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-110 active:scale-95 disabled:opacity-60 ${
              on ? 'bg-brand-600 text-sand-50' : blocked ? 'bg-sand-50/95 text-sand-400' : 'bg-sand-50/95 text-ink'
            } ${className}`
      }
    >
      <Pin size={18} strokeWidth={2.25} fill={on ? 'currentColor' : 'none'} aria-hidden />
    </button>
  )
}
