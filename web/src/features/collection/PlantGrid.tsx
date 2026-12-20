import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SmallImage, SucculentIcon } from '../../shared/ui'
import { plantImage, type CollectionPlant } from './api'

/** Фото рослини на всю клітинку; немає (або не відкрилось) — контур сукулента */
export function PlantPhoto({ plant, className = '' }: { plant: Pick<CollectionPlant, 'photo' | 'shopImage'>; className?: string }) {
  const src = plantImage(plant)
  const [failed, setFailed] = useState<string>()
  if (!src || failed === src)
    return (
      <span className={`flex items-center justify-center bg-sand-200 text-brand-600 ${className}`}>
        <SucculentIcon className="w-2/5" />
      </span>
    )
  return plant.photo ? (
    <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} className={`object-cover ${className}`} />
  ) : (
    <SmallImage src={src} alt="" className={`object-cover ${className}`} />
  )
}

/** Сітка рослин, як у соцмережі: два фото в ряд на телефоні, чотири на комп'ютері. Натиснули — картка рослини */
export function PlantGrid({ plants, onOpen }: { plants: CollectionPlant[]; onOpen: (p: CollectionPlant) => void }) {
  const { t } = useTranslation()
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {plants.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => onOpen(p)}
            className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 border-sand-200 bg-sand-50 text-left transition-colors hover:border-brand-500"
          >
            <PlantPhoto plant={p} className="aspect-square w-full" />
            <span className="w-full px-3 py-2.5 text-sm leading-snug font-bold break-words sm:px-4 sm:text-base">{p.name}</span>
            {p.qty > 1 && (
              <span className="absolute top-2.5 right-2.5 rounded-full bg-sand-50 px-2.5 py-0.5 text-sm font-bold">{t('collection.pcs', { count: p.qty })}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}
