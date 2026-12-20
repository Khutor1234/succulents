import { ArrowLeftRight, Bug, Droplet, ExternalLink, Flame, Leaf, Scissors, Search, Shovel, Sprout, Trash2, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../../shared/ui'
import {
  behead, broodReady, canLeaf, canSell, cleanKnife, discard, feed, fits, fulfil, harvest, inspect, podsReady, repot, sell, SOIL_RECIPE, takeLeaf,
  takePup, thirsty, treat, water, type Cure,
} from './engine/actions'
import { shopPlant } from './engine/plants'
import { POTS, SOILS, SUPPLIES, type GameState, type Outcome, type Plant, type PotId, type SoilId } from './engine/types'
import { sellPrice } from './engine/value'
import { Coin } from './Coin'
import { PlantArt } from './PlantArt'
import { cureName, PEST_TEXT, personName, POT_NAME, SOIL_NAME, STAGE_NAME, SUPPLY_NAME, T, TROUBLE_TEXT, wishText } from './texts'
import { conditionOf, leavesWord, seedOf, soilWord } from './view'

const ICON = { size: 18, strokeWidth: 2.25, 'aria-hidden': true } as const
const CURES: Cure[] = ['rinse', 'pickOff', 'alcohol', 'soap', 'systemic', 'acaricide', 'bti', 'slugBait', 'fungicide', 'predators']

/** Смужка стану: назва, слово й шкала */
function Meter({ label, word, value, tone }: { label: string; word: string; value: number; tone: string }) {
  return (
    <div>
      <div className="flex justify-between gap-2 text-sm">
        <span className="text-sand-700">{label}</span>
        <strong>{word}</strong>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand-200">
        <div className={`h-full rounded-full transition-[width] duration-500 ${tone}`} style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
    </div>
  )
}

function Action({ icon, label, onClick, strong, note }: { icon: ReactNode; label: string; onClick: () => void; strong?: boolean; note?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm leading-tight font-bold transition-colors ${strong ? 'bg-brand-600 text-sand-50 hover:bg-brand-700' : 'bg-sand-200 hover:bg-sand-300'}`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0">
        {label}
        {note && <span className="block text-xs font-medium opacity-80">{note}</span>}
      </span>
    </button>
  )
}

interface Props {
  game: GameState
  plant: Plant
  act: (run: (s: GameState) => Outcome) => void
  onClose: () => void
  onMove: () => void
  onChoose: () => void
}

/** Картка вибраної рослини: стан словами, що не так і чому, і все, що з нею можна зробити */
export function PlantPanel({ game, plant: p, act, onClose, onMove, onChoose }: Props) {
  const [open, setOpen] = useState<'repot' | 'treat' | null>(null)
  const shop = shopPlant(p.breed.shopId)
  const orders = fits(game, p)
  const moisture = game.devices.includes('moisture')
  const cutting = p.stage === 'cutting' && game.day < p.callusUntil
  const troubles = [
    p.pest?.seen && PEST_TEXT[p.pest.id],
    p.rot > 0.12 && TROUBLE_TEXT.rot,
    p.stretch > 0.2 && TROUBLE_TEXT.stretch,
    p.burn > 0.1 && TROUBLE_TEXT.burn,
  ].filter((x) => !!x)
  const tags = [
    STAGE_NAME[p.stage],
    cutting && `${T.callus} ${p.callusUntil - game.day}`,
    p.bloomUntil > game.day && T.blooming,
    p.pods && !podsReady(game, p) && `${T.podsIn} ${p.pods.readyDay - game.day}`,
    p.fed > 0 && T.fed,
    p.pups > 0 && `${T.pups}: ${p.pups}`,
  ].filter((x) => !!x)
  const grown = p.stage === 'young' || p.stage === 'adult'

  return (
    <section aria-label={p.breed.name} className="rounded-t-3xl border-2 border-sand-200 bg-sand-50 p-4 lg:rounded-3xl">
      <div className="flex items-start gap-3">
        <PlantArt look={p.breed.look} condition={conditionOf(game, p)} seed={seedOf(p.id)} pot={p.pot} className="w-24 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg leading-tight font-extrabold text-brand-600">{p.breed.name}</h2>
          <p className="mt-1 text-sm text-sand-700">{tags.join(' · ')}</p>
          {p.breed.parents && (
            <p className="mt-1 text-sm text-sand-700">
              {T.parents}: {p.breed.parents.join(' × ')}
            </p>
          )}
          {shop && (
            <Link to={`/product/${shop.slug}`} className="mt-1 inline-flex min-h-8 items-center gap-1 text-sm font-bold text-brand-600 hover:underline">
              {T.inShop}
              <ExternalLink size={14} strokeWidth={2.5} aria-hidden />
            </Link>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label={T.close} className="-mt-1 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-sand-200">
          <X {...ICON} />
        </button>
      </div>

      {p.dead ? (
        <Button className="mt-4 w-full" onClick={() => act((s) => discard(s, p.id))}>
          <Trash2 {...ICON} />
          {T.discard}
        </Button>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <Meter label={T.soil} word={moisture ? `${Math.round(p.soil * 100)}%` : soilWord(p.soil)} value={p.soil} tone={p.soil > 0.45 ? 'bg-[#2f7fa8]' : 'bg-[#7fb3cc]'} />
            <Meter label={T.leaves} word={leavesWord(p.hydration)} value={p.hydration} tone={p.hydration < 0.35 ? 'bg-sunset-600' : 'bg-brand-500'} />
            <Meter label={T.health} word={`${Math.round(p.health)}%`} value={p.health / 100} tone={p.health < 50 ? 'bg-red-700' : 'bg-brand-500'} />
            <Meter label={T.growth} word={`${Math.round(p.growth * 100)}%`} value={p.growth} tone="bg-sunset-500" />
          </div>

          {troubles.map((x) => (
            <div key={x.name} className="mt-3 rounded-2xl bg-sunset-100 p-3 text-sm leading-snug">
              <strong>{x.name}.</strong> {x.why} <span className="font-bold">{x.cure}</span>
            </div>
          ))}

          {orders.map((o) => (
            <Button key={o.id} variant="accent" className="mt-3 w-full" onClick={() => act((s) => fulfil(s, o.id, p.id))}>
              <span className="text-left text-sm leading-tight">
                {T.giveOrder}: {personName(o.who)}, {wishText(o.wish)}
              </span>
              <Coin value={o.reward + sellPrice(game, p)} plus />
            </Button>
          ))}

          <div className="mt-3 grid grid-cols-2 gap-2">
            {broodReady(p) && <Action strong icon={<Sprout {...ICON} />} label={T.chooseSeedlings} onClick={onChoose} />}
            {podsReady(game, p) && <Action strong icon={<Sprout {...ICON} />} label={T.harvest} onClick={() => act((s) => harvest(s, p.id))} />}
            <Action strong={thirsty(game, p)} icon={<Droplet {...ICON} />} label={T.water} onClick={() => act((s) => water(s, p.id))} />
            {p.stage !== 'leaf' && p.stage !== 'cutting' && (
              <Action icon={<Sprout {...ICON} />} label={T.feed} note={`${T.market.have}: ${game.supplies.fertilizer ?? 0}`} onClick={() => act((s) => feed(s, p.id))} />
            )}
            {grown && <Action icon={<Shovel {...ICON} />} label={T.repot} note={SOIL_NAME[p.soilType].name} onClick={() => setOpen(open === 'repot' ? null : 'repot')} />}
            <Action strong={!!p.pest?.seen} icon={<Bug {...ICON} />} label={T.treat} onClick={() => setOpen(open === 'treat' ? null : 'treat')} />
            {game.devices.includes('loupe') && <Action icon={<Search {...ICON} />} label={T.inspect} onClick={() => act((s) => inspect(s, p.id))} />}
            {canLeaf(game, p) && <Action icon={<Leaf {...ICON} />} label={T.leaf} onClick={() => act((s) => takeLeaf(s, p.id))} />}
            {grown && p.growth >= (p.stage === 'young' ? 0.5 : 0) && <Action icon={<Scissors {...ICON} />} label={T.behead} onClick={() => act((s) => behead(s, p.id))} />}
            {p.pups > 0 && <Action icon={<Scissors {...ICON} />} label={T.pup} onClick={() => act((s) => takePup(s, p.id))} />}
            <Action icon={<ArrowLeftRight {...ICON} />} label={T.move} onClick={onMove} />
          </div>

          {open === 'repot' && <RepotMenu game={game} plant={p} onDone={(soil, pot) => { act((s) => repot(s, p.id, soil, pot)); setOpen(null) }} />}
          {open === 'treat' && (
            <div className="mt-3 rounded-2xl border-2 border-sand-200 p-2">
              {CURES.filter((c) => c === 'rinse' || c === 'pickOff' || (game.supplies[c] ?? 0) > 0).map((c) => (
                <button key={c} type="button" onClick={() => act((s) => treat(s, p.id, c))} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-sm hover:bg-sand-200">
                  <strong>{cureName(c)}</strong>
                  {c !== 'rinse' && c !== 'pickOff' && <span className="text-sand-700">{game.supplies[c]}</span>}
                </button>
              ))}
            </div>
          )}

          {grown && (
            <p className="mt-3 flex min-h-11 items-center justify-between gap-2 text-sm">
              <span className={game.knifeClean ? 'text-sand-700' : 'font-bold text-sunset-600'}>{game.knifeClean ? T.knifeClean : T.knifeDirty}</span>
              {!game.knifeClean && (
                <button type="button" onClick={() => act(cleanKnife)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-bold text-brand-600 hover:bg-sand-200">
                  <Flame {...ICON} />
                  {T.cleanKnife}
                  {` (${SUPPLY_NAME.alcohol.name.toLowerCase()}: ${game.supplies.alcohol ?? 0})`}
                </button>
              )}
            </p>
          )}

          {canSell(p) && (
            <Button variant="secondary" className="mt-2 w-full justify-between" onClick={() => act((s) => sell(s, p.id))}>
              {T.sell}
              <Coin value={sellPrice(game, p)} plus />
            </Button>
          )}
          {(p.stage === 'leaf' || cutting) && (
            <button type="button" onClick={() => act((s) => discard(s, p.id))} className="mt-2 min-h-11 w-full rounded-xl text-sm font-bold text-sand-700 hover:bg-sand-200">
              {T.discard}
            </button>
          )}
        </>
      )}
    </section>
  )
}

/** Вибір ґрунту й горщика; чого бракує — видно одразу */
function RepotMenu({ game, plant, onDone }: { game: GameState; plant: Plant; onDone: (soil: SoilId, pot: PotId) => void }) {
  const [soil, setSoil] = useState<SoilId>(plant.soilType === 'mineral' ? 'mineral' : 'mix')
  const [pot, setPot] = useState<PotId>(plant.pot)
  const need = SUPPLIES.filter((i) => SOIL_RECIPE[soil].includes(i) || (pot !== plant.pot && ((pot === 'terracotta' && i === 'potTerracotta') || (pot === 'ceramic' && i === 'potCeramic'))))
  const option = (active: boolean) => `min-h-11 rounded-xl border-2 px-3 py-2 text-left text-sm leading-tight ${active ? 'border-brand-600 bg-brand-100' : 'border-sand-200 hover:border-brand-500'}`
  return (
    <div className="mt-3 rounded-2xl border-2 border-sand-200 p-3">
      <div className="grid gap-2">
        {SOILS.map((id) => (
          <button key={id} type="button" aria-pressed={soil === id} onClick={() => setSoil(id)} className={option(soil === id)}>
            <strong>{SOIL_NAME[id].name}</strong>
            <span className="block text-xs text-sand-700">{SOIL_NAME[id].hint}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {POTS.map((id) => (
          <button key={id} type="button" aria-pressed={pot === id} title={POT_NAME[id].hint} onClick={() => setPot(id)} className={option(pot === id) + ' font-bold'}>
            {POT_NAME[id].name}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-sand-700">{need.map((i) => `${SUPPLY_NAME[i].name} (${game.supplies[i] ?? 0})`).join(', ')}</p>
      <Button className="mt-2 w-full" onClick={() => onDone(soil, pot)}>
        {T.repot}
      </Button>
    </div>
  )
}
