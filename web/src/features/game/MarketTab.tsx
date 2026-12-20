import { Check, Gift, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '../../shared/ui'
import { BOX_ODDS, BOX_PRICE, buyDevice, buyLamp, buyLot, buyShelf, buySupply, DEVICE_SHOP, fits, LAMP_PRICE, MAX_SHELVES, openBox, shelfPrice, SUPPLY_SHOP } from './engine/actions'
import { shopPlant } from './engine/plants'
import { levelOf } from './engine/sim'
import { DEVICES, type GameState, type Outcome, type SupplyId } from './engine/types'
import { Coin } from './Coin'
import { PlantArt } from './PlantArt'
import { BOX_NAME, DEVICE_NAME, LAMP_NAME, personName, SUPPLY_NAME, T, wishText } from './texts'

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
function Row({ name, hint, have, price, locked, owned, coins, onBuy }: { name: string; hint: string; have?: string; price: number; locked?: number; owned?: boolean; coins: number; onBuy: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-3">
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
        <Button variant="secondary" className="shrink-0 px-3!" disabled={coins < price} onClick={onBuy} aria-label={`${name}: ${price} ${T.coins}`}>
          <Coin value={price} />
        </Button>
      )}
    </li>
  )
}

export function MarketTab({ game, act }: { game: GameState; act: (run: (s: GameState) => Outcome) => void }) {
  const level = levelOf(game.xp)
  const lock = (need: number) => (level < need ? need : undefined)
  const list = 'grid gap-2 md:grid-cols-2'
  const supplies = (ids: SupplyId[]) => (
    <ul className={list}>
      {ids.map((id) => (
        <Row
          key={id}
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

  return (
    <div className="space-y-7">
      <Block title={M.orders}>
        {game.orders.length === 0 ? (
          <p className="text-sand-700">{M.noOrders}</p>
        ) : (
          <>
            <ul className="grid gap-2 sm:grid-cols-3">
              {game.orders.map((o) => {
                const ready = game.plants.some((p) => fits(game, p).includes(o))
                return (
                  <li key={o.id} className={`rounded-2xl border-2 p-3 ${ready ? 'border-brand-500 bg-brand-50' : 'border-sand-200 bg-sand-50'}`}>
                    <p className="font-bold">{personName(o.who)}</p>
                    <p className="text-sm leading-snug">
                      {M.wants} <strong>{wishText(o.wish)}</strong>
                    </p>
                    <p className="mt-1.5 flex items-center justify-between gap-2 text-sm text-sand-700">
                      <Coin value={o.reward} plus className="text-ink" />
                      {ready ? <strong className="text-brand-600">{M.fits}</strong> : `${M.daysLeft} ${o.until - game.day}`}
                    </p>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-sm text-sand-700">{M.ordersHint}</p>
          </>
        )}
      </Block>

      <Block title={M.plants}>
        <p className="mb-2 flex items-center gap-1.5 text-sm">
          <TrendingUp size={16} strokeWidth={2.5} className="text-sunset-600" aria-hidden />
          {M.trend} <strong>{wishText(game.trend)}</strong>
        </p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {game.lots.map((l) => {
            const p = shopPlant(l.shopId)
            if (!p) return null
            return (
              <li key={l.shopId} className="flex flex-col rounded-2xl border-2 border-sand-200 bg-sand-50 p-2.5">
                <PlantArt look={p.look} className="mx-auto w-24" title={p.name} />
                <p className="mt-1 text-sm leading-tight font-bold">{p.name}</p>
                {l.risky && <p className="mt-1 text-xs leading-tight text-sunset-600">{M.risky}</p>}
                <Button variant={l.sold ? 'secondary' : 'sand'} className="mt-auto w-full translate-y-0.5 px-2!" disabled={l.sold || game.coins < l.price} onClick={() => act((s) => buyLot(s, l.shopId))}>
                  {l.sold ? M.sold : <Coin value={l.price} />}
                </Button>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-sunset-200 bg-sunset-100 p-4">
          <Gift size={30} strokeWidth={2} className="text-sunset-600" aria-hidden />
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-bold">{M.box}</p>
            <p className="text-sm leading-snug">
              {M.boxHint} {BOX_ODDS.map((o) => `${BOX_NAME[o.id]} — ${Math.round(o.p * 100)}%`).join(', ')}.
            </p>
          </div>
          <Button variant="accent" disabled={game.coins < BOX_PRICE} onClick={() => act(openBox)}>
            {M.open} <Coin value={BOX_PRICE} />
          </Button>
        </div>
      </Block>

      <Block title={M.place}>
        <ul className={list}>
          {game.shelves.length < MAX_SHELVES && <Row name={M.newShelf} hint={M.newShelfHint} price={shelfPrice(game)} coins={game.coins} onBuy={() => act(buyShelf)} />}
          {game.shelves.map((shelf, i) =>
            shelf.lamp < 2 ? (
              <Row key={i} name={`${M.lampFor} ${i + 1}`} hint={`${LAMP_NAME[shelf.lamp]} → ${LAMP_NAME[shelf.lamp + 1].toLowerCase()}`} price={LAMP_PRICE[shelf.lamp + 1]} coins={game.coins} onBuy={() => act((s) => buyLamp(s, i))} />
            ) : null,
          )}
        </ul>
      </Block>
      <Block title={M.soil}>{supplies(SOIL)}</Block>
      <Block title={M.cures}>{supplies(CURES)}</Block>
      <Block title={M.devices}>
        <ul className={list}>
          {DEVICES.map((id) => (
            <Row key={id} name={DEVICE_NAME[id].name} hint={DEVICE_NAME[id].hint} price={DEVICE_SHOP[id].price} owned={game.devices.includes(id)} locked={lock(DEVICE_SHOP[id].level)} coins={game.coins} onBuy={() => act((s) => buyDevice(s, id))} />
          ))}
        </ul>
      </Block>
    </div>
  )
}
