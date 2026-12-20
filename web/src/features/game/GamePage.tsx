import { BookOpen, ChevronsRight, Droplet, Flower2, Pause, Play, Sprout, Store, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { TabBar, useTab, type TabItem } from '../admin/TabBar'
import { useAuth } from '../auth/authStore'
import { Button } from '../../shared/ui'
import { GameSkeleton } from '../../shared/Skeleton'
import { move, thirsty, waterAll } from './engine/actions'
import { levelOf, seasonOf, xpFor } from './engine/sim'
import type { GameState, Tone } from './engine/types'
import { BreedingTab, SeedlingPicker } from './BreedingTab'
import { Coin } from './Coin'
import { DAY_MS, SPEEDS, useGame, type Speed } from './gameStore'
import { Greenhouse } from './Greenhouse'
import { GuideTab } from './GuideTab'
import { Intro } from './Intro'
import { MarketTab } from './MarketTab'
import { PlantPanel } from './PlantPanel'
import { say, SEASON_NAME, T } from './texts'

const TABS = ['greenhouse', 'market', 'breeding', 'guide'] as const
const TAB_ICON = { greenhouse: Sprout, market: Store, breeding: Flower2, guide: BookOpen }
const TONE: Record<Tone, string> = {
  good: 'border-brand-500 bg-brand-50',
  bad: 'border-red-700 bg-sunset-100',
  info: 'border-sand-300 bg-sand-50',
  wow: 'border-sunset-500 bg-sunset-100',
}

export function GamePage() {
  const uid = useAuth((s) => s.user?.uid)
  const { status, game, load, start } = useGame()
  useEffect(() => {
    if (uid) void load(uid)
  }, [uid, load])
  useLeaveSave()

  if (status === 'new') return <Intro onStart={start} />
  if (status === 'error')
    return (
      <div className="py-16 text-center">
        <p className="mb-4">{T.loadError}</p>
        <Button onClick={() => uid && void load(uid)}>{T.retry}</Button>
      </div>
    )
  if (!game || !uid) return <GameSkeleton />
  return <Game game={game} />
}

/** Пішли зі сторінки чи згорнули браузер — зберігаємо одразу */
function useLeaveSave() {
  const save = useGame((s) => s.save)
  useEffect(() => {
    const onHide = () => document.hidden && save(true)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      save(true)
    }
  }, [save])
}

function Game({ game }: { game: GameState }) {
  const [tab, setTab] = useTab(TABS)
  const [selected, setSelected] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)
  const [choosing, setChoosing] = useState<string | null>(null)
  const { act, speed, setSpeed, tick, message, dismiss, saveFailed } = useGame()
  const plant = game.plants.find((p) => p.id === selected)
  const tray = game.plants.find((p) => p.id === choosing)
  const thirst = game.plants.filter((p) => thirsty(game, p)).length

  // Час іде лише в самій теплиці: на ринку й у довіднику можна роздивлятись спокійно
  const running = tab === 'greenhouse' && !tray
  useEffect(() => {
    if (!running || speed === 0) return
    const timer = setInterval(() => !document.hidden && tick(), DAY_MS / speed)
    return () => clearInterval(timer)
  }, [running, speed, tick])

  const tabs: TabItem<(typeof TABS)[number]>[] = TABS.map((id) => ({ id, label: T.tabs[id], short: T.tabsShort[id], Icon: TAB_ICON[id] }))
  const close = () => {
    setSelected(null)
    setMoving(false)
  }

  return (
    <div className="space-y-3">
      <h1 className="sr-only">{T.title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <TabBar tabs={tabs} active={tab} onChange={(id) => { setTab(id); close(); setChoosing(null) }} label={T.title} />
        <Hud game={game} />
      </div>

      {tray ? (
        <SeedlingPicker game={game} tray={tray} act={act} onDone={() => setChoosing(null)} />
      ) : tab === 'market' ? (
        <MarketTab game={game} act={act} />
      ) : tab === 'breeding' ? (
        <BreedingTab game={game} act={act} onChoose={setChoosing} />
      ) : tab === 'guide' ? (
        <GuideTab game={game} />
      ) : (
        <div className={plant ? 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]' : ''}>
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SpeedButtons speed={speed} onChange={setSpeed} day={game.day} />
              {moving ? (
                <Button variant="secondary" onClick={() => setMoving(false)}>
                  {T.moveHint} · {T.cancel}
                </Button>
              ) : (
                <Button variant={thirst ? 'primary' : 'secondary'} onClick={() => act(waterAll)}>
                  <Droplet size={18} strokeWidth={2.25} aria-hidden />
                  <span className="sm:hidden">{T.water}</span>
                  <span className="hidden sm:inline">{T.waterAll}</span>
                  {thirst > 0 && ` (${thirst})`}
                </Button>
              )}
            </div>
            <Greenhouse
              game={game}
              selected={selected}
              moving={moving}
              onPick={(id) => setSelected(id === selected ? null : id)}
              onPlace={(shelf, slot) => {
                if (selected) act((s) => move(s, selected, shelf, slot))
                setMoving(false)
              }}
            />
            <Diary game={game} />
            {saveFailed && <p className="text-sm text-sunset-600">{T.saveError}</p>}
          </div>
          {plant && !moving && (
            // На телефоні — аркуш знизу над меню, на комп'ютері — картка збоку
            <div className="fixed inset-x-0 bottom-0 z-50 max-h-[55svh] overflow-y-auto overscroll-contain rounded-t-3xl pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgb(0_0_0/0.18)] lg:sticky lg:top-[calc(var(--header-h,5rem)+1rem)] lg:bottom-auto lg:z-0 lg:max-h-[calc(100svh-var(--header-h,5rem)-2rem)] lg:rounded-3xl lg:shadow-none">
              <PlantPanel key={plant.id} game={game} plant={plant} act={act} onClose={close} onMove={() => setMoving(true)} onChoose={() => setChoosing(plant.id)} />
            </div>
          )}
        </div>
      )}

      {message && <Toast key={message.id} tone={message.tone} text={say(message.text)} onClose={dismiss} />}
    </div>
  )
}

/** Монети й рівень */
function Hud({ game }: { game: GameState }) {
  const level = levelOf(game.xp)
  const from = xpFor(level)
  const part = (game.xp - from) / (xpFor(level + 1) - from)
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 text-sm font-bold">
        {T.level} {level}
        <span className="h-2 w-16 overflow-hidden rounded-full bg-sand-200" aria-hidden>
          <span className="block h-full rounded-full bg-sunset-500" style={{ width: `${part * 100}%` }} />
        </span>
      </div>
      <Coin value={game.coins} className="text-lg" />
    </div>
  )
}

const SPEED_UI: Record<Speed, { label: string; Icon: typeof Play }> = {
  0: { label: T.pause, Icon: Pause },
  1: { label: T.play, Icon: Play },
  4: { label: T.fast, Icon: ChevronsRight },
}
function SpeedButtons({ speed, onChange, day }: { speed: Speed; onChange: (s: Speed) => void; day: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex rounded-xl bg-sand-200 p-0.5">
        {SPEEDS.map((s) => {
          const { label, Icon } = SPEED_UI[s]
          return (
            <button key={s} type="button" aria-label={label} title={label} aria-pressed={speed === s} onClick={() => onChange(s)} className={`flex h-10 w-11 items-center justify-center rounded-[10px] ${speed === s ? 'bg-brand-600 text-sand-50' : 'text-sand-700 hover:text-ink'}`}>
              <Icon size={18} strokeWidth={2.5} aria-hidden />
            </button>
          )
        })}
      </div>
      <p className="text-sm leading-tight">
        <strong className="block">{SEASON_NAME[seasonOf(day)]}</strong>
        <span className="text-sand-700">
          {T.day} {day + 1}
        </span>
      </p>
    </div>
  )
}

function Diary({ game }: { game: GameState }) {
  return (
    <details className="rounded-2xl border-2 border-sand-200 bg-sand-50 px-4 py-1">
      <summary className="flex min-h-11 cursor-pointer items-center font-bold">{T.diary}</summary>
      {game.log.length === 0 ? (
        <p className="pb-3 text-sm text-sand-700">{T.diaryEmpty}</p>
      ) : (
        <ul className="space-y-1.5 pb-3 text-sm leading-snug">
          {game.log.slice(0, 20).map((e, i) => (
            <li key={`${e.day}${i}`}>
              <span className="text-sand-700">
                {T.day} {e.day + 1}:
              </span>{' '}
              {say(e.text)}
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}

/** Відповідь гри вгорі екрана: що сталося й чому (зникає сама; важливіше — довше) */
function Toast({ tone, text, onClose }: { tone: Tone; text: string; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500 + text.length * 45)
    return () => clearTimeout(timer)
  }, [text, onClose])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(var(--header-h,5rem)+0.5rem)] z-50 flex justify-center px-3">
      <div className={`pointer-events-auto flex w-full max-w-lg items-start gap-2 rounded-2xl border-2 py-2 pr-1 pl-4 text-sm leading-snug shadow-lg ${TONE[tone]}`}>
        <p className="flex-1 self-center py-1">{text}</p>
        <button type="button" onClick={onClose} aria-label={T.close} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-sand-200">
          <X size={16} strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  )
}
