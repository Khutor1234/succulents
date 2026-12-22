import { ArrowLeftRight, Droplet, ExternalLink, Flame, HeartPulse, Leaf, Scissors, Shovel, Sprout, Sun, Trash2, TrendingUp, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../../shared/ui'
import type { Action } from './art/people'
import type { ItemId } from './art/items'
import {
  behead, broodReady, canLeaf, canPollen, canSell, canTrim, cleanKnife, COMPOST_FEED, discard, feed, feedCompost, fits, harvest, ill, inspect, podsReady, pollenFrom, repot, SOIL_RECIPE,
  takeLeaf, takePollen, takePup, thirsty, trim, water,
} from './engine/actions'
import type { BuyId, Fix } from './engine/advice'
import { WET } from './engine/biology'
import { shopPlant } from './engine/plants'
import { rarityOf } from './engine/rarity'
import { dryIn, lightAt } from './engine/sim'
import { POTS, SOILS, SUPPLIES, type GameState, type Plant, type PotId, type SoilId } from './engine/types'
import { sellPrice } from './engine/value'
import { Coin } from './Coin'
import { PlantArt } from './PlantArt'
import { ItemArt } from './Picture'
import type { Work } from './Play'
import { Problems } from './Problems'
import { RARITY_COLOR, RarityBadge, rarityTint } from './Rarity'
import { buyName, personName, POT_NAME, SOIL_NAME, STAGE_NAME, SUPPLY_NAME, T, wishText } from './texts'
import { conditionOf, leavesWord, lightWord, seedOf, soilWord } from './view'

const ICON = { size: 18, strokeWidth: 2.25, 'aria-hidden': true } as const
const BIG = { size: 30, strokeWidth: 1.9, 'aria-hidden': true } as const
const SMALL = { size: 14, strokeWidth: 2.5, 'aria-hidden': true } as const

/** Стан одним поглядом: значок, назва, слово й шкала */
function Meter({ icon, label, word, value, tone }: { icon: ReactNode; label: string; word: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl bg-sand-100 p-2.5">
      <p className="flex items-center gap-1.5 text-xs text-sand-700">
        {icon}
        {label}
      </p>
      <p className="text-sm leading-tight font-bold">{word}</p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand-200">
        <div className={`h-full rounded-full transition-[width] duration-500 ${tone}`} style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }} />
      </div>
    </div>
  )
}

/** Дія: малюнок, під ним назва. strong — саме зараз на часі */
function Do({ art, icon, label, note, strong, onClick }: { art?: ItemId; icon?: ReactNode; label: string; note?: string | number; strong?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex min-h-22 flex-col items-center justify-start rounded-2xl px-1 pt-2 pb-2 text-center text-[13px] leading-tight font-bold shadow-sm transition active:scale-95 ${strong ? 'bg-brand-600 text-sand-50 ring-2 ring-brand-600 ring-offset-2 ring-offset-sand-50 hover:bg-brand-700' : 'bg-sand-100 hover:bg-sand-200'}`}
    >
      <span className={`mb-1.5 flex h-12 w-12 items-center justify-center rounded-full transition-transform group-hover:scale-110 ${strong ? 'bg-sand-50/90 text-brand-700' : 'bg-sand-50 text-brand-700'}`}>{art ? <ItemArt id={art} size={42} /> : icon}</span>
      {label}
      {note !== undefined && <span className={`absolute top-1 right-1 rounded-full px-1.5 text-xs leading-5 ${strong ? 'bg-sand-50 text-brand-600' : 'bg-sand-200'}`}>{note}</span>}
    </button>
  )
}

/** Одне речення: що з поливом зараз */
function status(s: GameState, p: Plant): string {
  const S = T.status
  if (p.dead) return S.dead
  if (s.day < p.callusUntil) return S.callus.replace('{n}', String(p.callusUntil - s.day))
  if (thirsty(s, p)) return S.thirsty
  if (p.soil > WET) return S.wet
  return p.soil >= 0.05 ? S.damp.replace('{n}', String(dryIn(s, p))) : S.full
}

interface Props {
  game: GameState
  plant: Plant
  act: Work
  onClose: () => void
  onMove: () => void
  /** Віднести в крамницю: на прилавок чи до дошки замовлень */
  onShop: (section: 'counter' | 'orders') => void
  onChoose: () => void
  /** Відсадити всіх, у кого той самий шкідник, на окрему полицю */
  onIsolate: () => void
  onFix: (fix: Fix) => void
  onBuy: (items: BuyId[]) => void
}

/** Картка рослини: хто це й наскільки рідкісна, що їй треба зараз, що можна зробити, стан і ціна */
export function PlantPanel({ game, plant: p, act, onClose, onMove, onShop, onChoose, onIsolate, onFix, onBuy }: Props) {
  const [repotting, setRepotting] = useState(false)
  const shop = shopPlant(p.breed.shopId)
  const rarity = rarityOf(p.breed)
  const orders = fits(game, p)
  const light = lightAt(game, p.shelf)
  const cutting = p.stage === 'cutting' && game.day < p.callusUntil
  const grown = p.stage === 'young' || p.stage === 'adult'
  const rooted = p.stage !== 'leaf' && p.stage !== 'cutting'
  const tags = [
    STAGE_NAME[p.stage],
    p.bloomUntil > game.day && T.blooming,
    p.pods && !podsReady(game, p) && `${T.podsIn} ${p.pods.readyDay - game.day}`,
    p.fed > 0 && T.fed,
  ].filter((x) => !!x)
  const on = (run: Parameters<Work>[0], action: Action) => () => act(run, action)

  return (
    <section aria-label={p.breed.name} className="min-h-0 overflow-y-auto overscroll-contain rounded-t-3xl border-4 bg-sand-50 [scrollbar-width:thin] lg:rounded-3xl" style={{ borderColor: RARITY_COLOR[rarity] }}>
      <header className="relative flex items-center gap-3 overflow-hidden rounded-t-[20px] p-3" style={{ background: `linear-gradient(160deg, ${rarityTint(rarity, 42)}, ${rarityTint(rarity, 10)})` }}>
        <div className="relative w-24 shrink-0 sm:w-32">
          <span className="absolute inset-x-1 top-3 aspect-square rounded-full bg-sand-50/70" aria-hidden />
          <PlantArt look={p.breed.look} condition={conditionOf(game, p)} seed={seedOf(p.id)} pot={p.pot} rarity={rarity} className="relative w-full" />
        </div>
        <div className="min-w-0 flex-1 pr-7">
          <RarityBadge rarity={rarity} />
          <h2 className="mt-1.5 font-display text-xl leading-tight font-extrabold break-words">{p.breed.name}</h2>
          <p className="mt-1 text-sm leading-snug">{tags.join(' · ')}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={T.close} className="absolute top-1.5 right-1.5 flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand-50/60">
          <X {...ICON} />
        </button>
      </header>

      <div className="p-3 pt-0">
        <p className={`mt-3 rounded-xl px-3 py-2 text-sm leading-snug font-bold ${thirsty(game, p) || p.dead ? 'bg-sunset-100 text-sunset-600' : 'bg-brand-50 text-brand-600'}`}>{status(game, p)}</p>

        {p.dead ? (
          <Button className="mt-3 w-full" onClick={on((s) => discard(s, p.id), 'care')}>
            <Trash2 {...ICON} />
            {T.discard}
          </Button>
        ) : (
          <>
            <Problems game={game} plant={p} onFix={onFix} onIsolate={onIsolate} />

            {orders.map((o) => (
              <Button key={o.id} variant="accent" className="mt-3 w-full justify-between! px-3!" onClick={() => onShop('orders')}>
                <span className="text-left text-sm leading-tight">
                  {T.carryOrder}: {personName(o.who)}, {wishText(o.wish)}
                </span>
                <Coin value={o.reward + sellPrice(game, p)} plus />
              </Button>
            ))}

            <h3 className="mt-4 mb-1.5 text-xs font-bold tracking-wide text-sand-700 uppercase">{T.careGroup}</h3>
            <div className="grid grid-cols-3 gap-2">
              {broodReady(p) && <Do strong icon={<Sprout {...BIG} />} label={T.chooseSeedlings} onClick={onChoose} />}
              {podsReady(game, p) && <Do strong icon={<Sprout {...BIG} />} label={T.harvest} onClick={on((s) => harvest(s, p.id), 'cut')} />}
              <Do strong={thirsty(game, p)} art="rinse" label={T.water} onClick={on((s) => water(s, p.id), 'water')} />
              {canPollen(game, p) && <Do strong={game.devices.includes('brush')} art="pollen" label={T.takePollen} note={`+${pollenFrom(p)}`} onClick={on((s) => takePollen(s, p.id), 'care')} />}
              {canTrim(game, p) && <Do icon={<Leaf {...BIG} />} label={T.trimAct} onClick={on((s) => trim(s, p.id), 'care')} />}
              {rooted &&
                (game.compost >= COMPOST_FEED ? (
                  <Do art="compost" label={T.feed} note={`−${COMPOST_FEED}`} onClick={on((s) => feedCompost(s, p.id), 'feed')} />
                ) : (
                  <Do art="fertilizer" label={T.feed} note={game.supplies.fertilizer ?? 0} onClick={on((s) => feed(s, p.id), 'feed')} />
                ))}
              {grown && <Do art="potTerracotta" label={T.repot} onClick={() => setRepotting(!repotting)} />}
              {game.devices.includes('loupe') && <Do art="loupe" label={T.inspect} onClick={on((s) => inspect(s, p.id), 'look')} />}
              <Do icon={<ArrowLeftRight {...BIG} />} label={T.move} onClick={onMove} />
            </div>
            {(canLeaf(game, p) || grown || p.pups > 0) && <h3 className="mt-4 mb-1.5 text-xs font-bold tracking-wide text-sand-700 uppercase">{T.propGroup}</h3>}
            <div className="grid grid-cols-3 gap-2">
              {canLeaf(game, p) && <Do icon={<Sprout {...BIG} />} label={T.leaf} onClick={on((s) => takeLeaf(s, p.id), 'cut')} />}
              {grown && p.growth >= (p.stage === 'young' ? 0.5 : 0) && <Do icon={<Scissors {...BIG} />} label={T.behead} onClick={on((s) => behead(s, p.id), 'cut')} />}
              {p.pups > 0 && <Do icon={<Sprout {...BIG} />} label={T.pup} note={p.pups} onClick={on((s) => takePup(s, p.id), 'cut')} />}
            </div>

            {repotting && (
              <RepotMenu
                game={game}
                plant={p}
                onDone={(soil, pot) => {
                  act((s) => repot(s, p.id, soil, pot), 'repot')
                  setRepotting(false)
                }}
                onBuy={onBuy}
              />
            )}

            {grown && !game.knifeClean && (
              <button type="button" onClick={on(cleanKnife, 'care')} className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl bg-sunset-100 px-3 text-left text-sm leading-tight">
                <Flame {...ICON} className="shrink-0 text-sunset-600" />
                <span>
                  <strong>{T.knifeDirty}.</strong> {T.cleanKnife} ({SUPPLY_NAME.alcohol.name.toLowerCase()}: {game.supplies.alcohol ?? 0})
                </span>
              </button>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Meter icon={<HeartPulse {...SMALL} />} label={T.health} word={`${Math.round(p.health)}%`} value={p.health / 100} tone={p.health < 50 ? 'bg-red-700' : 'bg-brand-500'} />
              <Meter icon={<Droplet {...SMALL} />} label={T.leaves} word={leavesWord(p.hydration)} value={p.hydration} tone={p.hydration < 0.35 ? 'bg-sunset-600' : 'bg-brand-500'} />
              <Meter icon={<Shovel {...SMALL} />} label={T.soil} word={game.devices.includes('moisture') ? `${soilWord(p.soil)}, ${Math.round(p.soil * 100)}%` : soilWord(p.soil)} value={p.soil} tone="bg-[#3f8fb8]" />
              <Meter icon={<Sun {...SMALL} />} label={T.light} word={lightWord(light)} value={light} tone="bg-[#e0a526]" />
              <div className="col-span-2">
                <Meter icon={<TrendingUp {...SMALL} />} label={T.growth} word={`${Math.round(p.growth * 100)}%`} value={p.growth} tone="bg-sunset-500" />
              </div>
            </div>

            <details className="mt-2 text-sm">
              <summary className="flex min-h-11 cursor-pointer items-center font-bold">{T.details}</summary>
              <dl className="space-y-1 leading-snug">
                {p.breed.parents && <Fact name={T.parents}>{p.breed.parents.join(' × ')}</Fact>}
                <Fact name={T.soil}>{SOIL_NAME[p.soilType].name}</Fact>
                <Fact name={T.potIs}>{POT_NAME[p.pot].name}</Fact>
                <Fact name={T.age}>{game.day - p.bornDay}</Fact>
              </dl>
              {shop && (
                <Link to={`/product/${shop.slug}`} className="inline-flex min-h-11 items-center gap-1 font-bold text-brand-600 hover:underline">
                  {T.inShop}
                  <ExternalLink size={14} strokeWidth={2.5} aria-hidden />
                </Link>
              )}
            </details>

            {canSell(p) &&
              (ill(p) ? (
                <p className="mt-1 rounded-xl bg-sand-200 px-3 py-2.5 text-sm font-bold">{T.sickNoSale}</p>
              ) : (
                <Button variant="secondary" className="mt-1 w-full justify-between!" onClick={() => onShop('counter')}>
                  {T.carrySell}
                  <Coin value={sellPrice(game, p)} plus />
                </Button>
              ))}
            {(p.stage === 'leaf' || cutting) && (
              <button type="button" onClick={on((s) => discard(s, p.id), 'care')} className="mt-1 min-h-11 w-full rounded-xl text-sm font-bold text-sand-700 hover:bg-sand-200">
                {T.discard}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex gap-2">
    <dt className="text-sand-700">{name}:</dt>
    <dd className="font-medium">{children}</dd>
  </div>
)

/** Вибір ґрунту й горщика; чого бракує — видно одразу */
function RepotMenu({ game, plant, onDone, onBuy }: { game: GameState; plant: Plant; onDone: (soil: SoilId, pot: PotId) => void; onBuy: (items: BuyId[]) => void }) {
  const [soil, setSoil] = useState<SoilId>(plant.soilType === 'mineral' ? 'mineral' : 'mix')
  const [pot, setPot] = useState<PotId>(plant.pot)
  const need = SUPPLIES.filter((i) => SOIL_RECIPE[soil].includes(i) || (pot !== plant.pot && ((pot === 'terracotta' && i === 'potTerracotta') || (pot === 'ceramic' && i === 'potCeramic'))))
  const missing = need.filter((i) => !game.supplies[i])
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
      <ul className="mt-2 flex flex-wrap gap-2">
        {need.map((i) => (
          <li key={i} className={`flex items-center gap-1.5 rounded-xl pr-2 text-xs leading-tight font-bold ${missing.includes(i) ? 'bg-sunset-100 text-sunset-600' : 'bg-sand-200'}`}>
            <ItemArt id={i} size={36} />
            {SUPPLY_NAME[i].name}: {game.supplies[i] ?? 0}
          </li>
        ))}
      </ul>
      <Button className="mt-2 w-full" onClick={() => (missing.length ? onBuy(missing) : onDone(soil, pot))}>
        {missing.length ? `${T.problems.buy}: ${missing.map(buyName).join(', ')}` : T.repot}
      </Button>
    </div>
  )
}
