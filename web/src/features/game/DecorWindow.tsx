import { Check, Lock } from 'lucide-react'
import { Button } from '../../shared/ui'
import { buyDecor, hasDecor } from './engine/actions'
import { DECOR, type DecorPlace } from './engine/decor'
import { levelOf } from './engine/sim'
import type { GameState, Outcome } from './engine/types'
import { Coin } from './Coin'
import { DECOR_UI as U } from './texts'

/** Прикраси для крамниці, теплиці й подвір'я: відкриваються з рівнем, купуються за монети (engine/decor.ts) */
export function DecorWindow({ game, act }: { game: GameState; act: (run: (s: GameState) => Outcome) => void }) {
  const level = levelOf(game.xp)
  const places: DecorPlace[] = ['shop', 'greenhouse', 'yard']
  return (
    <div className="space-y-6">
      <p className="text-sm text-sand-700">{U.hint}</p>
      {places.map((place) => (
        <section key={place}>
          <h3 className="mb-2 font-display text-xl font-extrabold text-brand-600">{U.places[place]}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {DECOR.filter((d) => d.place === place).map((d) => {
              const mine = hasDecor(game, d.id)
              const open = level >= d.level
              return (
                <li key={d.id} className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 p-2.5 pl-4 ${mine ? 'border-brand-500 bg-brand-50' : 'border-sand-200 bg-sand-50'}`}>
                  <span className={`min-w-0 flex-1 leading-tight ${open || mine ? 'font-bold' : 'text-sand-700'}`}>{d.name}</span>
                  {mine ? (
                    <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-brand-700">
                      <Check size={16} strokeWidth={3} aria-hidden />
                      {U.owned}
                    </span>
                  ) : open ? (
                    <Button className="shrink-0 px-3!" disabled={game.coins < d.price} onClick={() => act((s) => buyDecor(s, d.id))}>
                      <Coin value={d.price} />
                    </Button>
                  ) : (
                    <span className="flex shrink-0 items-center gap-1 text-sm text-sand-700">
                      <Lock size={14} strokeWidth={2.25} aria-hidden />
                      {U.fromLevel} {d.level}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
