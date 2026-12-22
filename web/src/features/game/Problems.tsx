import { ArrowLeftRight, Scissors } from 'lucide-react'
import { priceOf, problems, type Fix, type Problem, type ProblemId, type Task } from './engine/advice'
import { atRisk } from './engine/quarantine'
import { curePlan, type CurePlan } from './engine/cure'
import type { GameState, Plant } from './engine/types'
import { Coin } from './Coin'
import { fixArt, ItemArt, PestArt } from './Picture'
import { buyName, CURE_UI as C, cureName, fixName, PEST_TEXT, T, TROUBLE_TEXT, WEAK_TEXT, type ProblemText } from './texts'

const P = T.problems
export const problemText = (id: ProblemId): ProblemText => (id === 'weak' ? WEAK_TEXT : id in PEST_TEXT ? PEST_TEXT[id as keyof typeof PEST_TEXT] : TROUBLE_TEXT[id as keyof typeof TROUBLE_TEXT])
/** Для «слабшає без причини» окремого малюнка немає — лупа */
export const ProblemArt = ({ id, size }: { id: ProblemId; size: number }) => (id === 'weak' ? <ItemArt id="loupe" size={size} /> : <PestArt id={id} size={size} />)

/** Одна кнопка «що допоможе»: є вдома — одразу робимо, бракує — купити (веде до полиці з цим товаром) */
function FixButton({ game, fix, best, onFix }: { game: GameState; fix: Fix; best: boolean; onFix: () => void }) {
  const art = fixArt(fix)
  const missing = fix.need[0]
  const count = fix.cure && fix.cure !== 'rinse' && fix.cure !== 'pickOff' ? (game.supplies[fix.cure] ?? 0) : 0
  const works = fix.power ? P.power[fix.power >= 0.7 ? 0 : fix.power >= 0.5 ? 1 : 2] : ''
  const note = fix.locked ? `${T.market.fromLevel} ${fix.locked}` : missing ? `${P.buyIn}: ${fix.need.map(buyName).join(', ')}` : count ? `${T.market.have}: ${count}` : ''
  return (
    <button
      type="button"
      disabled={!!fix.locked}
      onClick={onFix}
      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 p-2 pr-3 text-left leading-tight disabled:opacity-60 ${best ? 'border-brand-700 bg-brand-600 text-sand-50 enabled:hover:bg-brand-700' : 'border-sand-300 bg-sand-50 enabled:hover:border-brand-500'}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f7eddb] text-[#3b2a24]">
        {art ? <ItemArt id={art} size={44} /> : fix.do === 'behead' ? <Scissors size={24} strokeWidth={2.25} aria-hidden /> : <ArrowLeftRight size={24} strokeWidth={2.25} aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block">{fixName(fix)}</strong>
        <span className="block text-xs opacity-85">{[works, note].filter(Boolean).join(' · ')}</span>
      </span>
      {missing && !fix.locked && (
        <span className="shrink-0 text-right text-sm font-bold">
          {P.buy} <Coin value={fix.need.reduce((n, id) => n + priceOf(game, id), 0)} />
        </span>
      )}
    </button>
  )
}

/** Скільки ще лікувати: смужка, чи більшає біди, що робити зараз і чого не робити (engine/cure.ts) */
function CureProgress({ plan }: { plan: CurePlan }) {
  const best = plan.cures.find((c) => c.power > 0 && !c.locked)
  const done = Math.max(0, Math.min(1, plan.progress))
  const n = plan.next
  const next =
    n.do === 'treat' ? C.next.treat(cureName(n.how)) : n.do === 'buy' ? C.next.buy(cureName(n.how)) : n.do === 'wait' ? C.next.wait(n.days, cureName(n.how)) : n.do === 'dry' ? C.next.dry(n.days) : C.next[n.do]
  const trend = plan.kind === 'rot' ? C.rotTrend[plan.trend] : C.trend[plan.trend]
  return (
    <div className="mt-3 rounded-xl bg-sand-50 p-2.5 text-sm leading-snug">
      <p className="flex items-baseline justify-between gap-2 font-bold">
        {C.title}
        <span className="text-xs font-medium text-sand-700">{Math.round(done * 100)}%</span>
      </p>
      <div className="my-1.5 h-2.5 overflow-hidden rounded-full bg-sand-200" title={C.goal}>
        <div className="h-full rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: `${done * 100}%` }} />
      </div>
      {trend && <p className={plan.trend === 'up' ? 'font-bold text-sunset-600' : 'text-brand-700'}>{trend}</p>}
      <p className="mt-1 font-bold">{next}</p>
      {best && best.times < 99 && plan.kind === 'pest' && (
        <p className="text-sand-700">
          {cureName(best.how)}: {C.times(best.times)}{best.times > 1 ? `, ${C.every(best.every)}` : ''}
        </p>
      )}
      {plan.avoid.length > 0 && (
        <ul className="mt-1.5 space-y-0.5 text-sunset-600">
          {plan.avoid.map((a) => (
            <li key={a}>✕ {C.avoid[a]}</li>
          ))}
        </ul>
      )}
      {plan.kind === 'pest' && <p className="mt-1.5 text-xs text-sand-700">{C.why}</p>}
    </div>
  )
}

/** Що з рослиною не так — і кнопки, які одразу це розв'язують */
export function Problems({ game, plant, onFix, onIsolate }: { game: GameState; plant: Plant; onFix: (fix: Fix) => void; onIsolate: () => void }) {
  const list = problems(game, plant)
  const risk = plant.pest?.seen ? atRisk(game, plant) : []
  const plan = curePlan(game, plant)
  return list.map(({ id, fixes }: Problem) => {
    const text = problemText(id)
    const isPest = id === plant.pest?.id
    return (
      <div key={id} className="mt-3 rounded-2xl border-2 border-sunset-500 bg-sunset-100 p-3">
        <div className="flex items-center gap-3">
          <ProblemArt id={id} size={84} />
          <div className="min-w-0 text-sm leading-snug">
            <strong className="block text-base leading-tight">{text.name}</strong>
            {text.why}
          </div>
        </div>
        {(isPest || (id === 'rot' && plan.kind === 'rot')) && <CureProgress plan={plan} />}
        <p className="mt-2 mb-1.5 font-bold">{P.help}</p>
        <div className="space-y-2">
          {fixes.slice(0, 2).map((f, i) => (
            <FixButton key={i} game={game} fix={f} best={i === 0 && !f.locked} onFix={() => onFix(f)} />
          ))}
        </div>
        {fixes.length > 2 && (
          <details className="mt-1">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">{P.more}</summary>
            <div className="space-y-2">
              {fixes.slice(2).map((f, i) => (
                <FixButton key={i} game={game} fix={f} best={false} onFix={() => onFix(f)} />
              ))}
            </div>
          </details>
        )}
        {isPest && risk.length > 0 && (
          <div className="mt-3 border-t-2 border-sunset-200 pt-3 text-sm leading-snug">
            {T.risk} <strong>{risk.map((x) => x.breed.name).join(', ')}</strong>.
            <button type="button" onClick={onIsolate} className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sunset-600 px-3 font-bold text-sand-50 hover:brightness-95">
              <ArrowLeftRight size={18} strokeWidth={2.25} aria-hidden />
              {T.isolate}
            </button>
          </div>
        )}
      </div>
    )
  })
}

/** Справа одним рядком: що сталося й кнопка, яка веде просто до розв'язання */
export function TaskLine({ task, onGo }: { task: Task; onGo: () => void }) {
  const text = P.tasks[task.kind]
  const plant = 'plant' in task ? task.plant : null
  const what = task.kind === 'problem' ? problemText(task.problem.id).name : task.kind === 'water' ? `${text.what}: ${task.count}` : text.what
  return (
    <div className="flex items-center gap-3">
      {task.kind === 'problem' ? <ProblemArt id={task.problem.id} size={52} /> : text.art && <ItemArt id={text.art} size={52} />}
      <p className="min-w-0 flex-1 text-sm leading-tight">
        <strong className="block">{what}</strong>
        {plant ? <span className="block truncate text-sand-700">{plant.breed.name}</span> : text.note && <span className="block text-sand-700">{text.note}</span>}
      </p>
      {text.go && (
        <button type="button" onClick={onGo} className="min-h-12 shrink-0 rounded-xl bg-brand-600 px-4 text-sm font-bold text-sand-50 hover:bg-brand-700">
          {text.go}
        </button>
      )}
    </div>
  )
}
