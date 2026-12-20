import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/** Вікно поверх сторінки: закривається хрестиком, Esc або натисканням повз. `busy` — поки зберігаємо, не закривати */
export function Dialog({ title, onClose, busy, children }: { title: string; onClose: () => void; busy?: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        // Esc у вкладеному вікні (обрізання фото) і «Скасувати» у виборі файлу сюди не стосуються
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        if (!busy) onClose()
      }}
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(100vw-1.5rem,560px)] overflow-y-auto overscroll-contain rounded-3xl bg-sand-50 p-0 text-ink shadow-2xl backdrop:bg-ink/60 dark:backdrop:bg-black/85"
    >
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-start gap-3">
          <h2 className="min-w-0 flex-1 pt-1.5 font-display text-xl leading-snug font-extrabold break-words text-brand-600">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t('collection.close')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand-200 hover:bg-sand-300 disabled:opacity-40"
          >
            <X size={18} strokeWidth={2.5} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
