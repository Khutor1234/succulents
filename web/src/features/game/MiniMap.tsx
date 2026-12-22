import { Map as MapIcon, X } from 'lucide-react'
import { useState } from 'react'
import { T } from './texts'
import type { Place } from './world/places'

/**
 * Маленька карта (прохання власниці 22.12.2026): подвір'я згори, будиночки місць і героїня там, де вона зараз.
 * Натиснули на місце — героїня йде туди. На комп'ютері карта видна завжди, на телефоні — кнопкою «Карта».
 * Малюнок — тонкі лінії одним кольором, як іконки сайту.
 */
/** Точки карти: місця й те, що відкривається з рівнем (прохання власниці 22.12.2026). to — куди йти; без to — ще будується */
interface Point { id: string; to?: Place; x: number; y: number; level: number; icon: string }
export const MAP_POINTS: Point[] = [
  { id: 'greenhouse', to: 'greenhouse', x: 34, y: 32, level: 1, icon: 'M18 40V26l12-9 12 9v14M22 40V29h16v11M30 17v23' },
  { id: 'shop', to: 'shop', x: 166, y: 32, level: 1, icon: 'M18 40V27h24v13M16 27l4-8h20l4 8M26 40v-7h8v7' },
  { id: 'yard', to: 'yard', x: 100, y: 70, level: 1, icon: 'M30 40V28M30 28c-6 0-9-4-9-9 5 0 9 3 9 9zM30 30c5 0 8-3 8-8-5 0-8 3-8 8M20 40h20' },
  { id: 'library', to: 'library', x: 100, y: 24, level: 2, icon: 'M20 40V22l10-5 10 5v18M24 40V27M30 40V27M36 40V27M18 40h24' },
  { id: 'garden', to: 'yard', x: 40, y: 96, level: 3, icon: 'M30 40V22M30 26l-7-5M30 30l7-6M30 34l-6-4M20 40h20' },
  { id: 'lab', to: 'lab', x: 160, y: 96, level: 6, icon: 'M26 18v9l-7 12h22l-7-12v-9M24 18h12M22 34h16' },
  { id: 'expo', to: 'expo', x: 100, y: 112, level: 9, icon: 'M18 40V26h24v14M15 26l15-9 15 9M24 40v-8M30 40v-8M36 40v-8' },
]
const LOCK = 'M24 31v-4a6 6 0 0 1 12 0v4M22 31h16v10H22z'

export function MiniMap({ place, level, onGo }: { place: Place; level: number; onGo: (to: Place) => void }) {
  const [open, setOpen] = useState(false)
  const go = (p: Point) => { setOpen(false); if (p.to && p.to !== place) onGo(p.to) }
  const map = (
    <svg viewBox="0 0 200 140" className="block w-full" role="group" aria-label={T.map.title}>
      {/* Стежки від подвір'я до місць */}
      <path d="M100 94 L34 46 M100 94 L166 46 M100 94 V38 M100 94 L40 110 M100 94 L160 110 M100 94 V112" className="fill-none stroke-sand-300" strokeWidth="2.5" strokeDasharray="3 4" strokeLinecap="round" />
      {MAP_POINTS.map((p) => {
        const here = p.to === place && (p.id !== 'garden')
        const locked = level < p.level
        const soon = !p.to
        const name = locked || soon ? `${T.map.names[p.id]}: ${locked ? `${T.map.fromLevel} ${p.level}` : T.map.soon}` : T.map.names[p.id]
        return (
          <g key={p.id} transform={`translate(${p.x - 30} ${p.y - 30})`} className={locked || soon ? '' : 'cursor-pointer'} role={locked || soon ? 'img' : 'button'} tabIndex={locked || soon ? undefined : 0} aria-label={name} aria-current={here || undefined}
            onClick={() => !locked && !soon && go(p)}
            onKeyDown={(e) => { if (!locked && !soon && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(p) } }}>
            <title>{name}</title>
            <circle cx="30" cy="30" r="17" className={here ? 'fill-brand-100 stroke-brand-600' : locked || soon ? 'fill-sand-100 stroke-sand-300' : 'fill-sand-50 stroke-sand-400 hover:fill-sand-200'} strokeWidth="2" strokeDasharray={locked ? '3 3' : undefined} />
            <path d={locked ? LOCK : p.icon} className={here ? 'fill-none stroke-brand-700' : locked || soon ? 'fill-none stroke-sand-400' : 'fill-none stroke-sand-700'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'translate(7.5px,6px) scale(0.75)' }} />
            {locked && <text x="30" y="58" textAnchor="middle" className="fill-sand-700 text-[10px] font-bold">{T.map.lv} {p.level}</text>}
            {here && <circle cx="43" cy="17" r="5" className="fill-sunset-500 stroke-sand-50" strokeWidth="2"><animate attributeName="r" values="4;6;4" dur="1.6s" repeatCount="indefinite" /></circle>}
          </g>
        )
      })}
    </svg>
  )
  return (
    <>
      {/* Комп'ютер: карта під кнопками */}
      <div className="pointer-events-auto hidden w-36 rounded-2xl border-2 border-sand-300 bg-sand-50/90 p-1 shadow-md md:block">
        {map}
      </div>
      {/* Телефон: кнопка, карта відкривається поверх */}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={T.map.title} className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-sand-300 bg-sand-50/95 shadow-md hover:bg-sand-200 md:hidden">
        {open ? <X size={20} strokeWidth={2.25} aria-hidden /> : <MapIcon size={20} strokeWidth={2.25} aria-hidden />}
      </button>
      {open && (
        <div className="pointer-events-auto absolute top-full right-0 mt-2 w-56 rounded-2xl border-2 border-sand-300 bg-sand-50 p-2 shadow-lg md:hidden">
          {map}
          <p className="text-center text-xs font-bold text-sand-700">{T.map.here[place]}</p>
        </div>
      )}
    </>
  )
}
