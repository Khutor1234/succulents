import { Check, HeartPulse, TrendingUp } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '../../shared/ui'
import { BOX_ODDS, BOX_PRICE, COMPOST_SOIL, compostToSoil, buyDevice, buyLamp, buyLot, buyShelf, buySupply, canSell, DEVICE_SHOP, expand, fits, fulfil, ill, LAMP_PRICE, nextSize, openBox, roomOf, sell, shelfPrice, SUPPLY_SHOP, swapPollen } from './engine/actions'
import { shopPlant } from './engine/plants'
import { lotOdds, RARITIES, rarityOf, rarityOfPrice, type Rarity } from './engine/rarity'
import { levelOf } from './engine/sim'
import { unlockLevel } from './engine/unlock'
import { sellPrice } from './engine/value'
import { DEVICES, type GameState, type Outcome, type Plant, type SupplyId } from './engine/types'
import { Coin } from './Coin'
import type { ItemId } from './art/items'
import type { BuyId } from './engine/advice'
import { ItemArt } from './Picture'
import { PlantArt } from './PlantArt'
import { Portrait } from './Portrait'
import { RARITY_COLOR, RarityBadge, rarityTint } from './Rarity'
import { Stock } from './Hud'
import { buyName, DEVICE_NAME, LAMP_NAME, personFace, personName, SUPPLY_NAME, T, wishText } from './texts'
import { conditionOf, seedOf } from './view'

const M = T.market
const SOIL: SupplyId[] = ['peat', 'pumice', 'perlite', 'zeolite', 'fertilizer', 'potTerracotta', 'potCeramic']
const CURES: SupplyId[] = ['alcohol', 'soap', 'systemic', 'acaricide', 'bti', 'slugBait', 'fungicide', 'predators']

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-display text-xl font-extrabold text-brand-600">{title}</h2>
      {children}
    </section>
  )
}

/** Рядок товару: назва, навіщо він, кнопка з ціною (або чому купити не можна) */
function Row({ art, focus, name, hint, have, price, locked, owned, coins, onBuy }: { art: ItemId; focus?: boolean; name: string; hint: string; have?: string; price: number; locked?: number; owned?: boolean; coins: number; onBuy: () => void }) {
  // По що прийшли — одразу на очах
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (focus) ref.current?.scrollIntoView({ block: 'center' })
  }, [focus])
  return (
    <li ref={ref} className={`flex items-center gap-3 rounded-2xl border-2 p-2 pr-3 ${focus ? 'border-sunset-500 bg-sunset-100 ring-4 ring-sunset-500/30' : 'border-sand-200 bg-sand-50'}`}>
      <ItemArt id={art} size={76} />
      <div className="min-w-0 flex-1">
        <p className="leading-tight font-bold">
          {name}
          {have && <span className="font-medium text-sand-700"> · {have}</span>}
        </p>
        <p className="mt-0.5 text-sm leading-snug text-sand-700">{hint}</p>
      </div>
      {owned ? (
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-brand-600">
          <Check size={16} strokeWidth={3} aria-hidden />
          {M.owned}
        </span>
      ) : locked ? (
        <span className="shrink-0 text-sm text-sand-700">
          {M.fromLevel} {locked}
        </span>
      ) : (
        <Button variant={focus ? 'primary' : 'secondary'} className="shrink-0 px-3!" disabled={coins < price} onClick={onBuy} aria-label={`${name}: ${price} ${T.coins}`}>
          <Coin value={price} />
        </Button>
      )}
    </li>
  )
}

type Act = (run: (s: GameState) => Outcome) => Outcome | null

/** Вікна крамниці — за полицями, до яких підходить героїня (id — як у місць сцени art/shop.ts) */
export const MARKET = { counter: M.counter, orders: M.orders, plants: M.plants, box: M.box, soil: M.soil, cures: M.cures, place: M.place } as const
export type MarketSection = keyof typeof MARKET
/** На якій полиці крамниці лежить товар */
export const sectionOf = (id: BuyId): MarketSection => (SOIL.includes(id as SupplyId) ? 'soil' : CURES.includes(id as SupplyId) ? 'cures' : 'place')

/** Рослина, яку можна продати чи віддати; та, що в руках, — перша */
const byHands = (carried: string | null) => (a: Plant, b: Plant) => Number(b.id === carried) - Number(a.id === carried)

function MyPlant({ game, plant: p, note, children }: { game: GameState; plant: Plant; note?: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-2 pr-3">
      <PlantArt look={p.breed.look} condition={conditionOf(game, p)} seed={seedOf(p.id)} pot={p.pot} className="w-16 shrink-0" />
      <p className="min-w-0 flex-1 text-sm leading-tight">
        <strong className="block">{p.breed.name}</strong>
        <RarityBadge rarity={rarityOf(p.breed)} className="my-1" />
        {note && <span className="block text-sand-700">{note}</span>}
      </p>
      {children}
    </li>
  )
}

function Counter({ game, act, carried, onHeal }: { game: GameState; act: Act; carried: string | null; onHeal: (id: string) => void }) {
  const list = game.plants.filter(canSell).sort((a, b) => byHands(carried)(a, b) || Number(ill(a)) - Number(ill(b)) || sellPrice(game, b) - sellPrice(game, a))
  return (
    <>
      <p className="mb-3 flex items-center gap-1.5 text-sm">
        <TrendingUp size={16} strokeWidth={2.5} className="text-sunset-600" aria-hidden />
        {M.trend} <strong>{wishText(game.trend)}</strong>
      </p>
      {list.length === 0 && <p className="text-sand-700">{M.nothingToSell}</p>}
      <ul className="grid gap-2 md:grid-cols-2">
        {list.map((p) => (
          <MyPlant key={p.id} game={game} plant={p} note={ill(p) ? T.sickNoSale : p.id === carried ? T.inHands : undefined}>
            {ill(p) ? (
              <Button variant="secondary" className="shrink-0 px-3!" onClick={() => onHeal(p.id)} aria-label={`${T.heal}: ${p.breed.name}`}>
                <HeartPulse size={18} strokeWidth={2.25} aria-hidden />
                {T.heal}
              </Button>
            ) : (
              <Button variant={p.id === carried ? 'primary' : 'secondary'} className="shrink-0 px-3!" onClick={() => act((s) => sell(s, p.id))} aria-label={`${T.sell}: ${p.breed.name}`}>
                <Coin value={sellPrice(game, p)} plus />
              </Button>
            )}
          </MyPlant>
        ))}
      </ul>
    </>
  )
}

function Orders({ game, act, carried }: { game: GameState; act: Act; carried: string | null }) {
  if (!game.orders.length) return <p className="text-sand-700">{M.noOrders}</p>
  return (
    <ul className="space-y-3">
      {game.orders.map((o) => {
        const ready = game.plants.filter((p) => fits(game, p).includes(o)).sort(byHands(carried))
        return (
          <li key={o.id} className={`flow-root rounded-2xl border-2 p-3 ${ready.length ? 'border-brand-500 bg-brand-50' : 'border-sand-200 bg-sand-50'}`}>
            <Portrait who={personFace(o.who)} size={56} className="float-left mr-3" />
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <strong>{personName(o.who)}</strong>
              <span className="text-sm text-sand-700">
                {M.daysLeft} {o.until - game.day}
              </span>
            </p>
            <p className="flex flex-wrap items-center justify-between gap-x-3 leading-snug">
              <span>
                {M.wants} <strong>{wishText(o.wish)}</strong>
              </span>
              <Coin value={o.reward} plus />
            </p>
            {ready.length > 0 && (
              <ul className="clear-both grid gap-2 pt-2 md:grid-cols-2">
                {ready.map((p) => (
                  <MyPlant key={p.id} game={game} plant={p} note={p.id === carried ? T.inHands : undefined}>
                    <Button className="shrink-0 px-3!" onClick={() => act((s) => fulfil(s, o.id, p.id))} aria-label={`${T.giveOrder}: ${p.breed.name}`}>
                      <Coin value={o.reward + sellPrice(game, p)} plus />
                    </Button>
                  </MyPlant>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

const percent = (n: number) => (n < 0.095 ? (n * 100).toFixed(1).replace('.', ',').replace(',0', '') : String(Math.round(n * 100)))
/** Шанси рідкісності — чесно й одним рядком */
const Odds = ({ odds }: { odds: Record<Rarity, number> }) => (
  <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm font-bold">
    {RARITIES.filter((r) => odds[r] > 0).map((r) => (
      <li key={r} className="flex items-center gap-1">
        <RarityBadge rarity={r} />
        {percent(odds[r])}%
      </li>
    ))}
  </ul>
)

/** Рослина тижня, яку можна лише виміняти на пилок */
function Swap({ game, act }: { game: GameState; act: Act }) {
  const p = shopPlant(game.swap?.shopId)
  if (!game.swap || !p) return null
  const { pollen, sold } = game.swap
  const rarity = rarityOfPrice(p.price)
  return (
    <section className="mb-4 flex flex-wrap items-center gap-3 rounded-3xl border-4 p-3" style={{ borderColor: RARITY_COLOR[rarity], background: rarityTint(rarity, 14) }}>
      <PlantArt look={p.look} className="w-28 shrink-0" title={p.name} />
      <div className="min-w-0 flex-1 basis-44">
        <p className="text-sm font-bold">{M.swap}</p>
        <p className="font-display text-lg leading-tight font-extrabold">{p.name}</p>
        <RarityBadge rarity={rarity} className="my-1" />
        <p className="text-sm leading-snug">{M.swapHint}</p>
      </div>
      <Button variant={sold ? 'secondary' : 'primary'} disabled={sold || game.pollen < pollen} onClick={() => act(swapPollen)}>
        {sold ? (
          M.sold
        ) : (
          <>
            {M.swapGo} <Stock id="pollen" value={pollen} name={T.pollen} />
          </>
        )}
      </Button>
    </section>
  )
}

interface MarketProps {
  section: MarketSection
  game: GameState
  act: Act
  carried: string | null
  focus: BuyId[]
  /** Хвору не продати — до неї й лікувати */
  onHeal: (id: string) => void
}
export function MarketWindow({ section, game, act, carried, focus, onHeal }: MarketProps) {
  const level = levelOf(game.xp)
  const next = nextSize(game)
  const lock = (need: number) => (level < need ? need : undefined)
  const list = 'grid gap-2 md:grid-cols-2'
  const supplies = (ids: SupplyId[]) => (
    <ul className={list}>
      {ids.toSorted((a, b) => Number(focus.includes(b)) - Number(focus.includes(a))).map((id) => (
        <Row
          key={id}
          art={id}
          focus={focus.includes(id)}
          name={`${SUPPLY_NAME[id].name} × ${SUPPLY_SHOP[id].count}`}
          hint={SUPPLY_NAME[id].hint}
          have={game.supplies[id] ? `${M.have}: ${game.supplies[id]}` : undefined}
          price={SUPPLY_SHOP[id].price}
          locked={lock(SUPPLY_SHOP[id].level)}
          coins={game.coins}
          onBuy={() => act((s) => buySupply(s, id))}
        />
      ))}
    </ul>
  )

  if (section === 'counter') return <Counter game={game} act={act} carried={carried} onHeal={onHeal} />
  if (section === 'orders') return <Orders game={game} act={act} carried={carried} />
  if (section === 'soil')
    return (
      <>
        <div className="mb-2 flex items-center gap-3 rounded-2xl border-2 border-brand-500 bg-brand-50 p-2 pr-3">
          <ItemArt id="compost" size={76} />
          <p className="min-w-0 flex-1 text-sm leading-snug">
            <strong className="block text-base leading-tight">{M.compostSoil}</strong>
            {M.compostSoilHint}
          </p>
          <Button variant="secondary" className="shrink-0 px-3!" disabled={game.compost < COMPOST_SOIL} onClick={() => act(compostToSoil)} aria-label={`${M.compostSoil}: ${COMPOST_SOIL}`}>
            <Stock id="compost" value={COMPOST_SOIL} name={T.compost} />
          </Button>
        </div>
        {supplies(SOIL)}
      </>
    )
  if (section === 'cures') return supplies(CURES)
  if (section === 'plants')
    return (
      <>
        <Swap game={game} act={act} />
        <p className="mb-2 flex items-center gap-1.5 text-sm">
          <TrendingUp size={16} strokeWidth={2.5} className="text-sunset-600" aria-hidden />
          {M.trend} <strong>{wishText(game.trend)}</strong>
        </p>
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {game.lots.map((l) => {
            const p = shopPlant(l.shopId)
            if (!p) return null
            return (
              <li key={l.shopId} className="flex flex-col rounded-2xl border-2 p-2.5" style={{ borderColor: RARITY_COLOR[rarityOfPrice(p.price)], background: rarityTint(rarityOfPrice(p.price), 10) }}>
                <PlantArt look={p.look} className="mx-auto w-24" title={p.name} />
                <RarityBadge rarity={rarityOfPrice(p.price)} className="mt-1 self-center" />
                {unlockLevel(p.id) === level && !game.album.includes(p.id) && <p className="mt-1 text-center text-xs font-bold text-sunset-600">{M.isNew}</p>}
                <p className="my-1.5 text-center text-sm leading-tight font-bold">{p.name}</p>
                {l.risky && <p className="mt-1 text-xs leading-tight text-sunset-600">{M.risky}</p>}
                <Button variant={l.sold ? 'secondary' : 'sand'} className="mt-auto w-full translate-y-0.5 px-2!" disabled={l.sold || game.coins < l.price} onClick={() => act((s) => buyLot(s, l.shopId))}>
                  {l.sold ? M.sold : <Coin value={l.price} />}
                </Button>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 mb-2 text-sm">
          <strong>{M.odds}.</strong> {M.oddsHint}
        </p>
        <Odds odds={lotOdds(level)} />
      </>
    )
  if (section === 'box')
    return (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-sunset-200 bg-sunset-100 p-4">
          <ItemArt id="box" size={96} />
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-bold">{M.box}</p>
            <p className="mb-2 text-sm leading-snug">{M.boxHint}</p>
            <Odds odds={BOX_ODDS} />
          </div>
          <Button variant="accent" disabled={game.coins < BOX_PRICE} onClick={() => act(openBox)}>
            {M.open} <Coin value={BOX_PRICE} />
          </Button>
        </div>
    )
  return (
    <div className="space-y-6">
        <ul className={list}>
          {game.shelves.length < roomOf(game) && <Row art="shelf" focus={focus.includes('shelf')} name={M.newShelf} hint={M.newShelfHint} price={shelfPrice(game)} coins={game.coins} onBuy={() => act(buyShelf)} />}
          {next && <Row art="shelf" focus={focus.includes('grow')} name={buyName('grow')} hint={game.shelves.length < roomOf(game) ? `${M.growHint}: ${roomOf(game)} → ${next.room}` : `${M.noRoomHint}. ${roomOf(game)} → ${next.room}`} price={next.price} locked={lock(next.level)} coins={game.coins} onBuy={() => act(expand)} />}
          {game.shelves.map((shelf, i) =>
            shelf.lamp < 2 ? (
              <Row key={i} art={shelf.lamp ? 'lamp2' : 'lamp1'} focus={focus.includes(`lamp:${i}`)} name={`${M.lampFor} ${i + 1}`} hint={`${LAMP_NAME[shelf.lamp]} → ${LAMP_NAME[shelf.lamp + 1].toLowerCase()}`} price={LAMP_PRICE[shelf.lamp + 1]} coins={game.coins} onBuy={() => act((s) => buyLamp(s, i))} />
            ) : null,
          )}
        </ul>
      <Block title={M.devices}>
        <ul className={list}>
          {DEVICES.map((id) => (
            <Row key={id} art={id} focus={focus.includes(id)} name={DEVICE_NAME[id].name} hint={DEVICE_NAME[id].hint} price={DEVICE_SHOP[id].price} owned={game.devices.includes(id)} locked={lock(DEVICE_SHOP[id].level)} coins={game.coins} onBuy={() => act((s) => buyDevice(s, id))} />
          ))}
        </ul>
      </Block>
    </div>
  )
}
