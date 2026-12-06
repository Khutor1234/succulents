import { Baby, Scissors, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { KIND_TAGS, type KindTag } from '../lib/plants'
import type { Product } from '../lib/types'

/**
 * Живець і дітка (див. KIND_TAGS у lib/plants.ts): усе, що в них однакове, тільки іконка, колір і слова свої.
 * Класи Tailwind — повними рядками (не складати з частин), інакше Tailwind їх не побачить.
 */
export const KIND_ICONS: Record<KindTag, LucideIcon> = { cutting: Scissors, baby: Baby }

/** Позначена кнопка-іконка (зафарбована) і рамка при наведенні на непозначену */
export const KIND_ON: Record<KindTag, string> = {
  cutting: 'border-[#c2603a] bg-[#c2603a] text-sand-50 hover:opacity-90',
  baby: 'border-[#b8487a] bg-[#b8487a] text-sand-50 hover:opacity-90',
}
export const KIND_HOVER: Record<KindTag, string> = {
  cutting: 'hover:border-[#c2603a] hover:text-[#c2603a]',
  baby: 'hover:border-[#b8487a] hover:text-[#b8487a]',
}
/** Плашки на фото («✂ живець», «Фото живця») */
export const KIND_BG: Record<KindTag, string> = { cutting: 'bg-sunset-600', baby: 'bg-[#b8487a]' }
/** Примітка покупцю на сторінці товару й у кошику */
export const KIND_NOTE: Record<KindTag, { box: string; icon: string }> = {
  cutting: { box: 'border-sunset-500/40 bg-sunset-100/60', icon: 'text-sunset-600' },
  baby: { box: 'border-[#b8487a]/40 bg-[#f6d6e4]/60', icon: 'text-[#b8487a]' },
}

export const PHOTO_FIELD = { cutting: 'cuttingPhoto', baby: 'babyPhoto' } as const satisfies Record<KindTag, keyof Product>

/** Чи є в товарі окреме фото живця / дітки */
export const hasKindPhoto = (p: Pick<Product, 'tags' | 'cuttingPhoto' | 'babyPhoto'>) => kindsOf(p.tags).some((k) => !!p[PHOTO_FIELD[k]])

/** Фото для кошика: у живця / дітки з окремим фото — саме воно (покупець купує його), інакше головне */
export function cartPhoto(p: Pick<Product, 'tags' | 'images' | 'cuttingPhoto' | 'babyPhoto'>): string | undefined {
  const kind = kindsOf(p.tags).find((k) => p[PHOTO_FIELD[k]])
  return (kind && p[PHOTO_FIELD[kind]]) || p.images?.[0]
}

/** Які з позначок (живець, дітка) є в тегах */
export const kindsOf = (tags?: readonly string[]): KindTag[] => KIND_TAGS.filter((k) => tags?.includes(k))

/**
 * Назва на екрані з «(живець)» / «(дітка)» у дужках — щоб покупець ще раз побачив, що це не доросла рослина.
 * У базі назва без цього, і «скопіювати назву» копіює її без дужок.
 */
export function useMarkName() {
  const { t } = useTranslation()
  return (name: string, tags?: readonly string[]) => {
    const marks = kindsOf(tags).map((k) => t(`product.${k}Mark`))
    return marks.length ? `${name} (${marks.join(', ')})` : name
  }
}

/** Тег — це живець чи дітка (а не форма чи Hybrid) */
export const isKind = (tag: string): tag is KindTag => (KIND_TAGS as readonly string[]).includes(tag)
