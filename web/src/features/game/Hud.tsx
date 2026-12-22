import { capacityOf, waterLeft } from './engine/water'
import { ChevronsRight, Droplet, Mail, Palette, Sprout, Pause, Play as PlayIcon, Target, Trophy } from 'lucide-react'
import { storyState } from './engine/story'
import type { ReactNode } from 'react'
import { usePop } from '../../shared/usePop'
import type { ItemId } from './art/items'
import { readyCount } from './engine/goals'
import { levelOf, seasonOf, xpFor } from './engine/sim'
import type { GameState, Reward } from './engine/types'
import { SPEEDS, type Speed } from './gameStore'
import { ItemArt } from './Picture'
import { SEASON_NAME, T, WATER_UI } from './texts'

/** Запас із малюнком: монети, компост, пилок */
export function Stock({ id, value, name, plus, size = 26 }: { id: ItemId; value: number; name: string; plus?: boolean; size?: number }) {
  const pop = usePop(value)
  return (
    <span className="inline-flex items-center gap-0.5 font-extrabold tabular-nums" title={name}>
      <ItemArt id={id} size={size} />
      <span className={pop}>
        {plus && '+'}
        {value}
      </span>
      <span className="sr-only"> {name}</span>
    </span>
  )
}
export const Gift = ({ reward, size }: { reward: Reward; size?: number }) => (
  <span className="flex flex-wrap items-center gap-x-2.5 text-sm">
    {!!reward.coins && <Stock id="coin" value={reward.coins} name={T.coins} plus size={size} />}
    {!!reward.compost && <Stock id="compost" value={reward.compost} name={T.compost} plus size={size} />}
    {!!reward.pollen && <Stock id="pollen" value={reward.pollen} name={T.pollen} plus size={size} />}
  </span>
)

/** Рівень у кружечку: обідок показує, скільки лишилось до наступного */
function LevelRing({ xp }: { xp: number }) {
  const level = levelOf(xp)
  const part = (xp - xpFor(level)) / (xpFor(level + 1) - xpFor(level))
  return (
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0" role="img" aria-label={`${T.level} ${level}`}>
        <circle cx="22" cy="22" r="18" className="fill-brand-600 stroke-sand-300" strokeWidth="5" />
        <circle cx="22" cy="22" r="18" fill="none" className="stroke-sunset-500" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${part * 113} 113`} transform="rotate(-90 22 22)" />
        <text x="22" y="28" textAnchor="middle" className="fill-sand-50 font-display text-lg font-extrabold">
          {level}
        </text>
      </svg>
      <span className="hidden text-xs leading-tight text-sand-700 md:block">
        {T.level}
        <strong className="block text-ink tabular-nums">
          {xp - xpFor(level)} / {xpFor(level + 1) - xpFor(level)}
        </strong>
      </span>
    </span>
  )
}

/** Скільки води в бочці: закінчиться — по воду до криниці */
function WaterGauge({ game }: { game: GameState }) {
  const have = waterLeft(game)
  const cap = capacityOf(game)
  const part = Math.max(0, Math.min(1, have / cap))
  const low = part < 0.2
  return (
    <span className="flex items-center gap-1.5" title={`${WATER_UI.barrel}: ${WATER_UI.litres(have, cap)}`}>
      <Droplet size={20} strokeWidth={2.25} className={low ? 'text-sunset-600' : 'text-sky-600'} aria-hidden />
      <span className="flex flex-col">
        <span className={`text-xs font-extrabold tabular-nums ${low ? 'text-sunset-600' : ''}`}>{Math.round(have)} / {cap} л</span>
        <span className="mt-0.5 h-1.5 w-12 overflow-hidden rounded-full bg-sand-200 sm:w-16">
          <span className={`block h-full rounded-full transition-[width] duration-500 ${low ? 'bg-sunset-500' : 'bg-sky-500'}`} style={{ width: `${part * 100}%` }} />
        </span>
      </span>
      <span className="sr-only">{WATER_UI.barrel}</span>
    </span>
  )
}

/** Завжди вгорі, і над вікнами теж: рівень, вода, монети, компост, пилок */
export function TopBar({ game, onWallet }: { game: GameState; onWallet: () => void }) {
  return (
    <div className="absolute inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-1 border-b-2 border-sand-300 bg-sand-50 px-2 sm:px-4">
      <div className="flex items-center gap-2 sm:gap-4">
        <LevelRing xp={game.xp} />
        <WaterGauge game={game} />
      </div>
      <button type="button" onClick={onWallet} aria-label={T.tabs.wallet} className="flex min-h-11 items-center gap-2 rounded-xl px-1.5 text-sm hover:bg-sand-200 sm:gap-4 sm:px-3 sm:text-base">
        <Stock id="coin" value={game.coins} name={T.coins} />
        <Stock id="compost" value={game.compost} name={T.compost} />
        <Stock id="pollen" value={game.pollen} name={T.pollen} />
      </button>
    </div>
  )
}

const SPEED_UI: Record<Speed, { label: string; Icon: typeof PlayIcon }> = {
  0: { label: T.pause, Icon: Pause },
  1: { label: T.play, Icon: PlayIcon },
  4: { label: T.fast, Icon: ChevronsRight },
}
export function Clock({ game, speed, onChange }: { game: GameState; speed: Speed; onChange: (s: Speed) => void }) {
  return (
    <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-sand-300 bg-sand-50/95 p-1 pr-3">
      <div className="flex rounded-xl bg-sand-200 p-0.5">
        {SPEEDS.map((s) => {
          const { label, Icon } = SPEED_UI[s]
          return (
            <button key={s} type="button" aria-label={label} title={label} aria-pressed={speed === s} onClick={() => onChange(s)} className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${speed === s ? 'bg-brand-600 text-sand-50' : 'text-sand-700 hover:text-ink'}`}>
              <Icon size={17} strokeWidth={2.5} aria-hidden />
            </button>
          )
        })}
      </div>
      <p className="text-xs leading-tight sm:text-sm">
        <strong className="block">{SEASON_NAME[seasonOf(game.day)]}</strong>
        <span className="text-sand-700">
          {T.day} {game.day + 1}
        </span>
      </p>
    </div>
  )
}

type Side = 'plants' | 'goals' | 'story' | 'decor' | 'rating'
export function SideButtons({ game, onOpen }: { game: GameState; onOpen: (kind: Side) => void }) {
  const ready = readyCount(game)
  const button = (kind: Side, icon: ReactNode, badge = 0) => (
    <button type="button" onClick={() => onOpen(kind)} aria-label={T.tabs[kind]} className="pointer-events-auto relative flex h-12 w-12 items-center justify-center gap-2 rounded-2xl border-2 border-sand-300 bg-sand-50/95 text-sm font-bold hover:bg-sand-200 xl:w-auto xl:px-3.5">
      {icon}
      <span className="hidden xl:inline">{T.tabs[kind]}</span>
      {badge > 0 && <span className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-sunset-600 px-1 text-xs text-sand-50">{badge}</span>}
    </button>
  )
  const icon = { size: 20, strokeWidth: 2.25, 'aria-hidden': true } as const
  return (
    <div className="flex gap-1.5 max-sm:flex-col">
      {button('goals', <Target {...icon} />, ready)}
      {button('plants', <Sprout {...icon} />)}
      {button('story', <Mail {...icon} />, storyState(game).ready ? 1 : 0)}
      {button('decor', <Palette {...icon} />)}
      {button('rating', <Trophy {...icon} />)}
    </div>
  )
}
