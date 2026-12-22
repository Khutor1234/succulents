import { Check, Mail } from 'lucide-react'
import { Button } from '../../shared/ui'
import { decorOf } from './engine/decor'
import { claimStory, storyState } from './engine/story'
import type { GameState, Outcome } from './engine/types'
import { Gift } from './Hud'
import { STORY, STORY_STEP, STORY_UI as U } from './texts'

/**
 * Листи бабусі Ганни (сюжет, engine/story.ts): лист розділу, що зробити, і подарунок.
 * Відкривається зі скриньки на подвір'ї, щоденника в бібліотеці й кнопки «Листи».
 */
export function StoryWindow({ game, act }: { game: GameState; act: (run: (s: GameState) => Outcome) => void }) {
  const v = storyState(game)
  if (v.finished || !v.chapter) return <p className="rounded-2xl bg-sand-50 p-4 leading-relaxed">{U.finished}</p>
  const text = STORY[v.chapter.id]
  const gift = v.chapter.reward.decor && decorOf(v.chapter.reward.decor)
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Сам лист — як папір */}
      <article className="relative rounded-3xl border-2 border-sand-300 bg-sand-50 p-5 shadow-sm sm:p-7">
        <p className="mb-1 flex items-center gap-2 text-sm text-sand-700">
          <Mail size={16} strokeWidth={2.25} aria-hidden />
          {U.chapter} {v.index + 1} {U.of} {v.total}
        </p>
        <h3 className="mb-3 font-display text-2xl leading-tight font-extrabold text-brand-600">{text.title}</h3>
        {v.locked ? (
          <p className="font-bold">
            {U.locked} {v.chapter.level}
          </p>
        ) : (
          <p className="font-serif text-lg leading-relaxed italic">{text.letter}</p>
        )}
        {!v.locked && <p className="mt-3 text-right font-bold text-sand-700">— {U.from}</p>}
      </article>

      {!v.locked && (
        <section className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-4">
          <h4 className="mb-2 font-bold">{U.steps}</h4>
          <ul className="space-y-2">
            {v.steps.map((s) => (
              <li key={s.key} className="flex items-center gap-3">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${s.done ? 'border-brand-600 bg-brand-600 text-sand-50' : 'border-sand-300'}`}>
                  {s.done && <Check size={16} strokeWidth={3} aria-hidden />}
                </span>
                <span className={`min-w-0 flex-1 leading-tight ${s.done ? 'text-sand-700 line-through' : ''}`}>{STORY_STEP[s.key] ?? s.key}</span>
                {s.need > 1 && (
                  <span className="shrink-0 text-sm font-bold tabular-nums">
                    {Math.min(s.have, s.need)} / {s.need}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t-2 border-sand-200 pt-3">
            <span className="text-sm text-sand-700">{U.reward}:</span>
            <Gift reward={v.chapter.reward} size={22} />
            {gift && (
              <span className="text-sm font-bold">
                + {U.decorGift}: {gift.name}
              </span>
            )}
            {v.ready && (
              <Button variant="accent" className="ml-auto" onClick={() => act(claimStory)}>
                {U.claim}
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

/** Чи чекає лист на гравця: для значка на кнопці */
export const storyReady = (game: GameState) => storyState(game).ready
