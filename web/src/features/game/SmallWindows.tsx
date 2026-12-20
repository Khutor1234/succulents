import { useState, type FormEvent } from 'react'
import { Button, Input } from '../../shared/ui'
import { useIsSeller } from '../auth/authStore'
import { DEVICE_SHOP, LABEL_MAX, labelShelf, SUPPLY_SHOP, topUp } from './engine/actions'
import { levelGift } from './engine/goals'
import { DEVICES, SUPPLIES, type GameState, type Outcome } from './engine/types'
import { Gift } from './Hud'
import { ItemArt } from './Picture'
import { buyName, T } from './texts'

type Act = (run: (s: GameState) => Outcome) => void

/** Запаси: що це, звідки береться й на що йде. Продавець може поповнити собі рахунок */
export function WalletWindow({ game, act }: { game: GameState; act: Act }) {
  const seller = useIsSeller()
  const W = T.wallet
  return (
    <ul className="space-y-2">
      {([['coin', game.coins, T.coins, W.coins], ['compost', game.compost, T.compost, W.compost], ['pollen', game.pollen, T.pollen, W.pollen]] as const).map(([id, value, name, text]) => (
        <li key={id} className="flex items-center gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-3">
          <ItemArt id={id} size={72} />
          <p className="leading-snug">
            <strong className="block text-lg">
              {name[0].toUpperCase() + name.slice(1)}: {value}
            </strong>
            {text}
          </p>
        </li>
      ))}
      {seller && (
        <li className="rounded-2xl border-2 border-dashed border-sunset-500 p-3">
          <Button variant="accent" className="w-full" onClick={() => act(topUp)}>
            {W.topUp}
          </Button>
          <p className="mt-2 text-sm text-sand-700">{W.topUpHint}</p>
        </li>
      )}
    </ul>
  )
}

/** Підпис на табличці полиці: готова підказка або свій */
export function LabelWindow({ game, shelf, act, onDone }: { game: GameState; shelf: number; act: Act; onDone: () => void }) {
  const [text, setText] = useState(game.shelves[shelf].label ?? '')
  const save = (label: string) => {
    act((s) => labelShelf(s, shelf, label))
    onDone()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save(text)
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {T.labels.ideas.map((x) => (
          <button key={x} type="button" onClick={() => save(x)} className="min-h-11 rounded-xl bg-sand-200 px-4 font-bold hover:bg-sand-300">
            {x}
          </button>
        ))}
      </div>
      <Input label={`${T.shelf} ${shelf + 1}`} value={text} maxLength={LABEL_MAX} onChange={(e) => setText(e.target.value)} />
      <p className="text-sm text-sand-700">{T.labels.hint}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{T.rating.save}</Button>
        {game.shelves[shelf].label && (
          <Button type="button" variant="secondary" onClick={() => save('')}>
            {T.labels.clear}
          </Button>
        )}
      </div>
    </form>
  )
}

/** Новий рівень: подарунок і що нового відкрилось у крамниці */
export function LevelUp({ level, onClose }: { level: number; onClose: () => void }) {
  const L = T.levelUp
  const fresh = [...SUPPLIES.filter((id) => SUPPLY_SHOP[id].level === level), ...DEVICES.filter((id) => DEVICE_SHOP[id].level === level)]
  return (
    <div role="dialog" aria-label={`${L.title}: ${level}`} className="absolute inset-0 z-50 flex items-center justify-center bg-[#1d1714]/55 p-4 select-text">
      <div className="w-full max-w-sm rounded-3xl border-4 border-sunset-500 bg-sand-50 p-5 text-center">
        <p className="font-bold">{L.title}</p>
        <p className="font-display text-6xl leading-none font-extrabold text-sunset-600">{level}</p>
        <p className="mt-4 mb-1 text-sm text-sand-700">{L.gift}</p>
        <div className="flex justify-center text-lg">
          <Gift reward={levelGift(level)} size={34} />
        </div>
        {fresh.length > 0 && (
          <>
            <p className="mt-4 mb-1 text-sm text-sand-700">{L.opens}</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {fresh.map((id) => (
                <li key={id} className="flex w-24 flex-col items-center text-xs leading-tight font-bold">
                  <ItemArt id={id} size={56} />
                  {buyName(id)}
                </li>
              ))}
            </ul>
          </>
        )}
        <Button autoFocus className="mt-5 w-full" onClick={onClose}>
          {L.thanks}
        </Button>
      </div>
    </div>
  )
}
