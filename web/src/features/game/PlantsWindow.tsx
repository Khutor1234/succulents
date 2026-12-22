import { Bug, Droplet, HeartPulse, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { canSell, ill, thirsty } from './engine/actions'
import { RARITIES, rarityOf } from './engine/rarity'
import type { GameState, Plant } from './engine/types'
import { sellPrice } from './engine/value'
import { Coin } from './Coin'
import { PlantArt } from './PlantArt'
import { RarityBadge } from './Rarity'
import { PEST_TEXT, STAGE_NAME, T } from './texts'
import { conditionOf, seedOf } from './view'

/**
 * «Що в теплиці» (прохання власниці 22.12.2026): усі рослини списком — сортувати, відібрати тих, кому потрібна допомога,
 * і одразу підійти до рослини.
 */
const SORTS = {
  help: 'Спершу ті, кому потрібна допомога',
  shelf: 'За полицями',
  name: 'За назвою',
  rarity: 'Спершу рідкісні',
  price: 'Спершу дорожчі',
} as const
type Sort = keyof typeof SORTS
const SHOW = { all: 'Усі', help: 'Потрібна допомога', sale: 'Можна продати' } as const
type Show = keyof typeof SHOW

const needsHelp = (s: GameState, p: Plant) => !p.dead && (thirsty(s, p) || ill(p))
const rank = (p: Plant) => RARITIES.indexOf(rarityOf(p.breed))

export function PlantsWindow({ game, onGo }: { game: GameState; onGo: (id: string) => void }) {
  const [sort, setSort] = useState<Sort>('help')
  const [show, setShow] = useState<Show>('all')
  const list = useMemo(() => {
    const all = game.plants.filter((p) => (show === 'help' ? needsHelp(game, p) : show === 'sale' ? canSell(p) && !ill(p) : true))
    const by: Record<Sort, (a: Plant, b: Plant) => number> = {
      help: (a, b) => Number(needsHelp(game, b)) - Number(needsHelp(game, a)) || a.shelf - b.shelf || a.slot - b.slot,
      shelf: (a, b) => a.shelf - b.shelf || a.slot - b.slot,
      name: (a, b) => a.breed.name.localeCompare(b.breed.name),
      rarity: (a, b) => rank(b) - rank(a) || a.breed.name.localeCompare(b.breed.name),
      price: (a, b) => sellPrice(game, b) - sellPrice(game, a),
    }
    return all.toSorted(by[sort])
  }, [game, sort, show])
  const help = game.plants.filter((p) => needsHelp(game, p)).length

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {(Object.keys(SHOW) as Show[]).map((id) => (
          <button key={id} type="button" aria-pressed={id === show} onClick={() => setShow(id)} className={`min-h-10 rounded-xl px-3 text-sm font-bold ${id === show ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 hover:bg-sand-300'}`}>
            {SHOW[id]}
            {id === 'help' && help > 0 && <span className="ml-1.5 rounded-full bg-sunset-500 px-1.5 text-xs text-sand-50">{help}</span>}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span className="sr-only">Сортування</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-10 rounded-xl border-2 border-sand-300 bg-sand-50 px-2 text-base font-bold md:text-sm">
            {(Object.keys(SORTS) as Sort[]).map((id) => (
              <option key={id} value={id}>
                {SORTS[id]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {list.length === 0 && <p className="text-sand-700">{show === 'help' ? 'Усі рослини в порядку.' : 'Тут поки порожньо.'}</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((p) => {
          const dry = !p.dead && thirsty(game, p)
          const pest = p.pest?.seen ? PEST_TEXT[p.pest.id].name : null
          const sick = !p.dead && !pest && ill(p)
          return (
            <li key={p.id}>
              <button type="button" onClick={() => onGo(p.id)} className="flex w-full items-center gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-2 pr-3 text-left hover:border-brand-500 hover:bg-brand-50">
                <PlantArt look={p.breed.look} condition={conditionOf(game, p)} seed={seedOf(p.id)} pot={p.pot} rarity={rarityOf(p.breed)} className="w-16 shrink-0" />
                <span className="min-w-0 flex-1 text-sm leading-tight">
                  <strong className="block text-base">{p.breed.name}</strong>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <RarityBadge rarity={rarityOf(p.breed)} />
                    <span className="text-sand-700">
                      {STAGE_NAME[p.stage]} · {T.shelf} {p.shelf + 1}
                    </span>
                  </span>
                  <span className="mt-1 flex flex-wrap gap-1.5 font-bold">
                    {p.dead && <span className="text-sand-700">Засохла</span>}
                    {dry && (
                      <span className="flex items-center gap-0.5 text-sky-700">
                        <Droplet size={14} strokeWidth={2.5} aria-hidden />
                        Хоче пити
                      </span>
                    )}
                    {pest && (
                      <span className="flex items-center gap-0.5 text-sunset-600">
                        <Bug size={14} strokeWidth={2.5} aria-hidden />
                        {pest}
                      </span>
                    )}
                    {sick && (
                      <span className="flex items-center gap-0.5 text-sunset-600">
                        <HeartPulse size={14} strokeWidth={2.5} aria-hidden />
                        Нездужає
                      </span>
                    )}
                    {p.breed.sport && (
                      <span className="flex items-center gap-0.5 text-violet-700">
                        <Sparkles size={14} strokeWidth={2.5} aria-hidden />
                        Мутація
                      </span>
                    )}
                  </span>
                </span>
                {canSell(p) && !p.dead && <Coin value={sellPrice(game, p)} />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
