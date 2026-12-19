import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

/** Згорнутий блок кабінету: іконка, назва й один рядок суті; натиснули — розкривається. Те, що потрібно зрідка, не розтягує сторінку */
export function Fold({ icon, title, hint, children }: { icon: ReactNode; title: string; hint: string; children: ReactNode }) {
  return (
    <details className="group rounded-[28px] border-2 border-sand-200 bg-sand-50">
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-[26px] p-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">{icon}</span>
        <span className="min-w-0 flex-1">
          <h2 className="font-display text-xl leading-snug font-extrabold text-brand-600">{title}</h2>
          <span className="block text-sm text-sand-700">{hint}</span>
        </span>
        <ChevronDown size={22} strokeWidth={2.25} className="shrink-0 text-sand-700 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-4 pt-1 pb-5 sm:px-5">{children}</div>
    </details>
  )
}
