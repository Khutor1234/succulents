import { Check } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import type { ItemId } from './art/items'
import type { PestArtId } from './art/pests'
import { SHOP_PLANTS } from './engine/plants'
import { RARITIES, rank, rarityOfPrice } from './engine/rarity'
import { DEVICES, PESTS, SUPPLIES, type GameState } from './engine/types'
import { levelOf } from './engine/sim'
import { isOpen, LAST_UNLOCK, opensAt } from './engine/unlock'
import { FACTS } from './facts'
import { ItemArt, PestArt } from './Picture'
import { PlantArt } from './PlantArt'
import { RARITY_COLOR, RarityBadge } from './Rarity'
import { DEVICE_NAME, PEST_TEXT, say, SUPPLY_NAME, T, TROUBLE_TEXT, type ProblemText } from './texts'

const EcheveriaGuide = lazy(() => import('./EcheveriaGuide'))
const G = T.guide
const PROBLEMS: [string, ProblemText][] = [...Object.entries(TROUBLE_TEXT), ...PESTS.map((id): [string, ProblemText] => [id, PEST_TEXT[id]])]
type Tab = keyof typeof G.tabs

/** Довідник: хвороби й шкідники, товари, альбом, цікаве з джерелами й щоденник — усе з малюнками */
export type GuideTabId = Tab

export function GuideTab({ game, start = 'echeverias' }: { game: GameState; start?: Tab }) {
  const [tab, setTab] = useState<Tab>(start)
  return (
    <>
      <nav aria-label={T.tabs.guide} className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {(Object.keys(G.tabs) as Tab[]).map((id) => (
          <button key={id} type="button" aria-current={id === tab} onClick={() => setTab(id)} className={`min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold ${id === tab ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 hover:bg-sand-300'}`}>
            {G.tabs[id]}
          </button>
        ))}
      </nav>
      {tab === 'echeverias' && (
        <Suspense fallback={<div className="min-h-96" />}>
          <EcheveriaGuide game={game} />
        </Suspense>
      )}
      {tab === 'problems' && <Illnesses met={game.met} />}
      {tab === 'items' && <Items />}
      {tab === 'album' && <Album game={game} />}
      {tab === 'facts' && <Facts />}
      {tab === 'diary' && <Diary game={game} />}
    </>
  )
}

function Illnesses({ met }: { met: string[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {PROBLEMS.map(([id, x]) => (
        <li key={id} className="flex gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-3 text-sm leading-snug">
          <PestArt id={id as PestArtId} size={112} className="max-sm:-ml-1" />
          <div className="min-w-0 space-y-1">
            <h3 className="text-base leading-tight font-bold">{x.name}</h3>
            {met.includes(id) && (
              <p className="flex items-center gap-1 text-xs font-bold text-brand-600">
                <Check size={14} strokeWidth={3} aria-hidden />
                {G.seen}
              </p>
            )}
            <p>
              <strong>{G.signs}:</strong> {x.signs}
            </p>
            <p>
              <strong>{G.why}:</strong> {x.why}
            </p>
            <p>
              <strong>{G.cure}:</strong> {x.cure}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

interface Thing {
  id: ItemId
  name: string
  hint: string
}
const ITEMS: Thing[] = [
  ...SUPPLIES.map((id) => ({ id, ...SUPPLY_NAME[id] })),
  ...DEVICES.map((id) => ({ id, ...DEVICE_NAME[id] })),
  { id: 'compost', name: T.compost, hint: T.wallet.compost },
  { id: 'pollen', name: T.pollen, hint: T.wallet.pollen },
]
const Items = () => (
  <ul className="grid gap-2 md:grid-cols-2">
    {ITEMS.map((x) => (
      <li key={x.id} className="flex items-center gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-2.5 text-sm leading-snug">
        <ItemArt id={x.id} size={84} />
        <p>
          <strong className="block text-base leading-tight">{x.name}</strong>
          {x.hint}
        </p>
      </li>
    ))}
  </ul>
)

function Album({ game }: { game: GameState }) {
  const level = levelOf(game.xp)
  const next = opensAt(level + 1).filter((p) => !game.album.includes(p.id))
  const album = SHOP_PLANTS.filter((p) => game.album.includes(p.id)).sort((a, b) => rank(rarityOfPrice(b.price)) - rank(rarityOfPrice(a.price)))
  return (
    <>
      <p className="mb-3 font-bold">
        {album.length} / {SHOP_PLANTS.length}. <span className="font-medium text-sand-700">{G.albumHint}</span>
      </p>
      <p className="mb-3 text-sm">
        {G.open}: <strong>{SHOP_PLANTS.filter((p) => isOpen(game, level, p.id)).length}</strong> / {SHOP_PLANTS.length}
      </p>
      <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {RARITIES.map((r) => (
          <li key={r} className="flex items-center gap-1.5">
            <RarityBadge rarity={r} />
            <span className="font-bold tabular-nums">
              {album.filter((p) => rarityOfPrice(p.price) === r).length} / {SHOP_PLANTS.filter((p) => rarityOfPrice(p.price) === r).length}
            </span>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
        {album.map((p) => (
          <li key={p.id}>
            <Link to={`/product/${p.slug}`} className="group block text-xs leading-tight font-bold">
              <img src={p.photo} alt="" loading="lazy" className="mb-1 aspect-square w-full rounded-2xl border-4 bg-sand-200 object-cover" style={{ borderColor: RARITY_COLOR[rarityOfPrice(p.price)] }} />
              <span className="group-hover:underline">{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {level < LAST_UNLOCK && next.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 font-bold">
            {G.nextLevel} {level + 1}: {next.length}
          </h3>
          {/* Лише тіні: хто саме — побачите на новому рівні */}
          <div className="flex flex-wrap gap-2" aria-hidden>
            {next.slice(0, 12).map((p) => (
              <span key={p.id} className="rounded-2xl bg-sand-200 p-2">
                <PlantArt look={p.look} pot="plastic" className="w-16 opacity-35 brightness-0 dark:invert" />
              </span>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

const Facts = () => (
  <ul className="grid gap-2 md:grid-cols-2">
    {FACTS.map((f) => (
      <li key={f.text} className="rounded-2xl bg-brand-50 p-4 text-sm leading-snug">
        {f.text}{' '}
        <a href={f.url} target="_blank" rel="noreferrer" className="font-bold text-brand-600 hover:underline">
          {f.source}
        </a>
      </li>
    ))}
  </ul>
)

function Diary({ game }: { game: GameState }) {
  if (game.log.length === 0) return <p className="text-sand-700">{T.diaryEmpty}</p>
  return (
    <ul className="space-y-2 leading-snug">
      {game.log.slice(0, 30).map((e, i) => (
        <li key={`${e.day}${i}`}>
          <span className="text-sand-700">
            {T.day} {e.day + 1}:
          </span>{' '}
          {say(e.text)}
        </li>
      ))}
    </ul>
  )
}
