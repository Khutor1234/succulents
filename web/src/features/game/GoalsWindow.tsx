import { Button } from '../../shared/ui'
import type { ItemId } from './art/items'
import { canSwapQuest, claim, openGoals, swapQuest } from './engine/goals'
import type { Counted, GameState, Outcome, Reward } from './engine/types'
import { Gift } from './Hud'
import { ItemArt } from './Picture'
import { GOAL_NAME, QUEST_NAME, QUEST_UI, T } from './texts'

const G = T.goals
const ART: Record<Counted, ItemId> = {
  water: 'rinse', trim: 'compost', feed: 'fertilizer', sold: 'coin', leaf: 'potTerracotta', repot: 'peat', grown: 'lamp1', planted: 'box', orders: 'box', cured: 'alcohol', pollen: 'pollen', crossed: 'brush', pup: 'potTerracotta', sown: 'box', rooted: 'potTerracotta',
}
const GOAL_ART: Record<string, ItemId> = { album: 'box', rare: 'pollen', epic: 'pollen', legendary: 'pollen', cured: 'alcohol', pests: 'loupe', cultivars: 'brush', orders: 'coin', trim: 'compost', shelves: 'shelf', mutants: 'brush', size: 'shelf' }

function Row({ art, name, have, need, reward, onClaim, onSwap }: { art: ItemId; name: string; have: number; need: number; reward: Reward; onClaim: () => void; onSwap?: () => void }) {
  const ready = have >= need
  return (
    <li className={`flex items-center gap-3 rounded-2xl border-2 p-2.5 pr-3 ${ready ? 'border-sunset-500 bg-sunset-100' : 'border-sand-200 bg-sand-50'}`}>
      <ItemArt id={art} size={60} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2 leading-tight">
          <strong>{name}</strong>
          <span className="shrink-0 text-sm font-bold tabular-nums">
            {Math.min(have, need)} / {need}
          </span>
        </p>
        <div className="my-1.5 h-2 overflow-hidden rounded-full bg-sand-200">
          <div className={`h-full rounded-full ${ready ? 'bg-sunset-500' : 'bg-brand-500'}`} style={{ width: `${Math.min(1, have / need) * 100}%` }} />
        </div>
        <Gift reward={reward} size={22} />
      </div>
      {ready && (
        <Button variant="accent" className="shrink-0 px-3!" onClick={onClaim}>
          {G.claim}
        </Button>
      )}
      {!ready && onSwap && (
        <button type="button" onClick={onSwap} title={QUEST_UI.swapHint} className="min-h-11 shrink-0 rounded-xl px-2 text-sm font-bold text-brand-600 hover:bg-sand-200">
          {QUEST_UI.swap}
        </button>
      )}
    </li>
  )
}

/** Завдання й досягнення: що зробити й що за це дадуть */
export function GoalsWindow({ game, act }: { game: GameState; act: (run: (s: GameState) => Outcome) => void }) {
  const goals = openGoals(game)
  const title = 'font-display text-xl font-extrabold text-brand-600'
  return (
    <div className="space-y-7">
      <section>
        <h3 className={title}>{G.now}</h3>
        <p className="mb-2 text-sm text-sand-700">{G.nowHint}</p>
        <ul className="grid gap-2 md:grid-cols-2">
          {game.quests.map((q) => (
            <Row key={q.id} art={ART[q.kind]} name={QUEST_NAME[q.kind]} have={q.have} need={q.need} reward={q.reward} onClaim={() => act((s) => claim(s, q.id))} onSwap={canSwapQuest(game) ? () => act((s) => swapQuest(s, q.id)) : undefined} />
          ))}
        </ul>
      </section>
      <section>
        <h3 className={`${title} mb-2`}>{G.big}</h3>
        <ul className="grid gap-2 md:grid-cols-2">
          {goals.map((g) => {
            const row = g.id.split(':')[0]
            return <Row key={g.id} art={GOAL_ART[row]} name={GOAL_NAME[row]} have={g.have(game)} need={g.need} reward={g.reward} onClaim={() => act((s) => claim(s, g.id))} />
          })}
        </ul>
      </section>
    </div>
  )
}
