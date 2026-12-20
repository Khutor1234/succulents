import { Bug, Droplet, Flower2, Gift, Skull, Sprout } from 'lucide-react'
import type { ReactNode } from 'react'
import { blooming, broodReady, podsReady, thirsty } from './engine/actions'
import { climate, lightAt, seasonOf, SLOTS } from './engine/sim'
import type { GameState, Plant, Season } from './engine/types'
import { PlantArt } from './PlantArt'
import { conditionOf, lightWord, seedOf } from './view'
import { T } from './texts'

/** Небо за склом — за порою року; у темній темі — сутінки */
const SKY: Record<Season, string> = {
  spring: 'from-[#cfe9ee] to-[#eef3d9] dark:from-[#1d2f3a] dark:to-[#26352a]',
  summer: 'from-[#a9dcf0] to-[#fdeec2] dark:from-[#1b3142] dark:to-[#3a3220]',
  autumn: 'from-[#dfe0dc] to-[#f6dcb9] dark:from-[#2b2c30] dark:to-[#3d2d20]',
  winter: 'from-[#d5dfe8] to-[#f3f5f6] dark:from-[#1e2732] dark:to-[#2b333b]',
}

/** Скляний дах: рами, відблиски, а за склом — сонце */
function Roof({ season }: { season: Season }) {
  const sun = { spring: [250, 30], summer: [300, 22], autumn: [210, 40], winter: [170, 48] }[season]
  return (
    <div className="relative" aria-hidden>
      {/* Сонце окремо: дах розтягується на всю ширину, а воно лишається круглим */}
      <span className={`absolute h-7 w-7 -translate-x-1/2 rounded-full bg-[#ffd67a] sm:h-9 sm:w-9 dark:bg-[#f3ead0] ${season === 'winter' ? 'opacity-55' : ''}`} style={{ left: `${sun[0] / 4}%`, top: `${sun[1]}%` }} />
    <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="relative block h-16 w-full sm:h-24">
      <path d="M0 80V50L200 4 400 50V80Z" className="fill-white/35 dark:fill-white/5" />
      <path d="M40 80V41L70 34V80ZM240 80V13L262 18V80Z" className="fill-white/40 dark:fill-white/5" />
      <g className="stroke-[#8a9c86] dark:stroke-[#5d6b5c]" strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke">
        <path d="M0 50L200 4 400 50" strokeWidth="5" />
        <path d="M66 35V80M133 19V80M200 4V80M267 19V80M333 35V80" strokeWidth="2" />
        <path d="M0 78H400" strokeWidth="4" />
      </g>
    </svg>
    </div>
  )
}

/** Найважливіша позначка над рослиною */
function badge(s: GameState, p: Plant): { icon: ReactNode; label: string; tone: string } | null {
  const size = { size: 14, strokeWidth: 2.5, 'aria-hidden': true } as const
  if (p.dead) return { icon: <Skull {...size} />, label: T.dead, tone: 'bg-sand-700 text-sand-50' }
  if (p.pest?.seen) return { icon: <Bug {...size} />, label: T.treat, tone: 'bg-red-700 text-sand-50' }
  if (broodReady(p)) return { icon: <Gift {...size} />, label: T.chooseSeedlings, tone: 'bg-sunset-600 text-sand-50' }
  if (podsReady(s, p)) return { icon: <Sprout {...size} />, label: T.podsReady, tone: 'bg-sunset-600 text-sand-50' }
  if (thirsty(s, p)) return { icon: <Droplet {...size} />, label: T.thirsty, tone: 'bg-[#2f7fa8] text-white' }
  if (blooming(s, p)) return { icon: <Flower2 {...size} />, label: T.blooming, tone: 'bg-[#b8487a] text-white' }
  return null
}

interface Props {
  game: GameState
  selected: string | null
  moving: boolean
  onPick: (id: string) => void
  onPlace: (shelf: number, slot: number) => void
}

export function Greenhouse({ game, selected, moving, onPick, onPlace }: Props) {
  const season = seasonOf(game.day)
  const { temp } = climate(game)
  return (
    <section aria-label={T.title} className={`overflow-hidden rounded-3xl border-4 border-[#8a9c86] bg-linear-to-b dark:border-[#4d5a4c] ${SKY[season]}`}>
      <Roof season={season} />
      <div className="grid gap-x-4 gap-y-3 px-2 pt-1 pb-4 sm:px-4 xl:grid-cols-2">
        {game.shelves.map((shelf, i) => {
          const light = lightAt(game, i)
          return (
            <div key={i} className="relative">
              {/* Лампа під верхньою дошкою й світло від неї */}
              <div className="relative h-4">
                {shelf.lamp > 0 && (
                  <>
                    <div className={`absolute inset-x-[12%] top-0 rounded-b-lg bg-[#fff8dc] shadow-[0_0_14px_4px_rgb(255_232_160/0.8)] ${shelf.lamp === 2 ? 'h-2.5' : 'h-1.5'}`} />
                    <div className={`pointer-events-none absolute inset-x-[4%] top-1 h-28 bg-linear-to-b from-[#fff0b8] to-transparent [clip-path:polygon(10%_0,90%_0,100%_100%,0_100%)] ${shelf.lamp === 2 ? 'opacity-70' : 'opacity-45'}`} />
                  </>
                )}
              </div>
              <div className="relative grid grid-cols-4 items-end px-1">
                {Array.from({ length: SLOTS }, (_, slot) => {
                  const p = game.plants.find((x) => x.shelf === i && x.slot === slot)
                  if (!p)
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={!moving}
                        onClick={() => onPlace(i, slot)}
                        aria-label={`${T.shelf} ${i + 1}: ${T.empty}`}
                        className={`mx-1 mb-1 flex aspect-[6/7] items-end justify-center rounded-xl ${moving ? 'border-2 border-dashed border-brand-600 bg-sand-50/50' : ''}`}
                      >
                        {!moving && <span className="mb-1 h-1.5 w-1/2 rounded-full bg-black/10" />}
                      </button>
                    )
                  const mark = badge(game, p)
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={(e) => {
                        if (moving && p.id !== selected) return onPlace(i, slot)
                        // На телефоні картка відкривається знизу — підіймаємо полицю, щоб рослину було видно над нею
                        if (window.innerWidth < 1024) e.currentTarget.scrollIntoView({ block: 'start', behavior: 'smooth' })
                        onPick(p.id)
                      }}
                      aria-label={`${p.breed.name}${mark ? `. ${mark.label}` : ''}`}
                      aria-pressed={p.id === selected}
                      className={`relative scroll-mt-[calc(var(--header-h,4.5rem)+1rem)] rounded-xl transition-colors ${p.id === selected ? 'bg-sand-50/80 ring-2 ring-brand-600' : 'hover:bg-sand-50/50'}`}
                    >
                      <PlantArt look={p.breed.look} condition={conditionOf(game, p)} seed={seedOf(p.id)} pot={p.pot} className="block w-full" />
                      {mark && <span className={`absolute top-0.5 left-0.5 flex h-6 w-6 items-center justify-center rounded-full ${mark.tone}`}>{mark.icon}</span>}
                    </button>
                  )
                })}
              </div>
              {/* Дошка полиці: написано, скільки тут світла */}
              <div className="relative flex h-6 items-center justify-between rounded-md bg-linear-to-b from-[#b98a5a] to-[#946a41] px-2.5 text-[11px] font-bold text-[#fff6e8] shadow-[0_3px_0_#6f4d2d] dark:from-[#85623f] dark:to-[#65482c] dark:shadow-[0_3px_0_#452f1b]">
                <span>
                  {T.shelf} {i + 1}
                </span>
                <span>
                  {T.light}: {lightWord(light)}
                  {i === 0 && ` · ${Math.round(temp)} °C`}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
