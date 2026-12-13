import type { ReactNode } from 'react'

/** Іконки категорій: прості лінії кольору тексту, без заливок (власниця любить мінімалізм) */
const icon = (body: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden>
    {body}
  </svg>
)

const PLANTS = icon(<path d="M12 20C8 16 8 8 12 3c4 5 4 13 0 17ZM12 20c-5 0-9-4-9-10 2 0 4 .7 5.5 2M12 20c5 0 9-4 9-10-2 0-4 .7-5.5 2" />)
const TOOLS = icon(<path d="M12 3v9M9.5 3h5M7 12h10v3c0 3-2 5-5 6-3-1-5-3-5-6Z" />)
const POTS = icon(<path d="M4 5h16v4H4ZM6 9l1.5 11h9L18 9" />)
const SOIL = icon(<path d="M3 20h18M5 20c1-5 4-7 7-7s6 2 7 7M12 13V6M12 8c0-2.5 1.5-4 4-4 0 2.5-1.5 4-4 4Z" />)
const FERTILIZER = icon(<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11ZM12 17a3 3 0 0 0 3-3" />)
const PEST_CONTROL = icon(<path d="M12 3c2.5 2 5 3 8 3 0 8-2.5 12.5-8 15-5.5-2.5-8-7-8-15 3 0 5.5-1 8-3ZM8.5 12l2.5 2.5 4.5-5" />)
const OTHER = icon(<path d="M10 21V5a2 2 0 0 1 4 0v16M14 14h2a3 3 0 0 0 3-3V9M10 16H8a3 3 0 0 1-3-3v-2" />)

// Шукаємо за назвою й id: продавець може перейменувати категорію чи додати свою (незнайома — кактус)
const ICONS: [RegExp, ReactNode][] = [
  [/шкідник|хвороб|захист|pest|insect/i, PEST_CONTROL],
  [/добрив|підживл|fertili/i, FERTILIZER],
  [/ґрунт|грунт|субстрат|суміш|soil|substrate/i, SOIL],
  [/горщ|кашпо|\bpots?\b/i, POTS],
  [/інструмент|tool/i, TOOLS],
  [/рослин|сукулент|plant/i, PLANTS],
]

export function CategoryIcon({ id, name }: { id: string; name: string }) {
  return (ICONS.find(([re]) => re.test(name)) ?? ICONS.find(([re]) => re.test(id)))?.[1] ?? OTHER
}
