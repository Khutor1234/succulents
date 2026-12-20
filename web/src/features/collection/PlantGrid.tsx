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
            className="flex h-full w-full flex-col rounded-3xl border-2 border-sand-200 bg-sand-50 p-2 text-left transition-colors hover:border-brand-500"
          >
            <PlantPhoto plant={p} className="aspect-square w-full rounded-2xl" />
            <span className="w-full px-1.5 pt-2 pb-1 text-sm leading-snug font-bold break-words sm:text-base">
              {p.name}
              {p.qty > 1 && <span className="font-medium text-sand-700"> · {t('collection.pcs', { count: p.qty })}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
