import { useEffect, useRef } from 'react'
import { Button } from '../../shared/ui'
import { gardenBounds, paintGardenPlant, type GardenStage } from './art/garden'
import { canHarvestBed, coverBed, GARDEN, gardenAt, gardenKind, harvestBed, plantGarden, removeGarden, waterBed, winterRisk, COVER_PRICE } from './engine/garden'
import { levelOf, seasonOf } from './engine/sim'
import type { GameState, Outcome } from './engine/types'
import { Coin } from './Coin'
import { GARDEN_TEXT, GARDEN_UI as U, GARDEN_YIELD, T } from './texts'

type Act = (run: (s: GameState) => Outcome) => void

/** Рослина саду намальована (art/garden.ts) */
function GardenArt({ id, stage, frost, dead, className = '' }: { id: string; stage: GardenStage; frost?: boolean; dead?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const [x, y, w, h] = gardenBounds(id, stage)
    const scale = Math.min(cv.clientWidth / w, cv.clientHeight / h) * devicePixelRatio
    cv.width = cv.clientWidth * devicePixelRatio
    cv.height = cv.clientHeight * devicePixelRatio
    const c = cv.getContext('2d')!
    c.setTransform(scale, 0, 0, scale, (cv.width - w * scale) / 2 - x * scale, cv.height - (y + h) * scale)
    paintGardenPlant(c, id, stage, 0, { frost, dead })
  }, [id, stage, frost, dead])
  return <canvas ref={ref} className={className} aria-hidden />
}

/** Грядка в саду: що посадити, а коли росте — полити, накрити, зібрати */
export function BedWindow({ game, bed, act }: { game: GameState; bed: number; act: Act }) {
  const g = gardenAt(game, bed)
  const level = levelOf(game.xp)
  if (!g)
    return (
      <div>
        <p className="mb-3 text-sm text-sand-700">{U.hint}</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {GARDEN.map((k) => {
            const locked = level < k.level
            const text = GARDEN_TEXT[k.id]
            const risk = winterRisk(k)
            return (
              <li key={k.id} className={`flex flex-col rounded-2xl border-2 border-sand-200 bg-sand-50 p-2.5 ${locked ? 'opacity-60' : ''}`}>
                <div className="flex gap-3">
                  <GardenArt id={k.id} stage="adult" className="h-24 w-20 shrink-0" />
                  <div className="min-w-0 flex-1 text-sm leading-snug">
                    <p className="text-base leading-tight font-bold">{text.name}</p>
                    <p className="text-xs text-sand-700 italic">{k.latin}</p>
                    <p className="mt-1">{text.fact}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-snug text-sand-700">
                  {U.winter[risk]} · {U.frost} {k.hardy} °C · {U.gives}: {GARDEN_YIELD[k.yield.what]} {U.every(k.yield.every)}
                </p>
                <div className="mt-auto pt-2">
                  {locked ? (
                    <p className="rounded-xl bg-sand-200 px-3 py-2 text-center text-sm font-bold text-sand-700">{U.fromLevel(k.level)}</p>
                  ) : (
                    <Button className="w-full" disabled={game.coins < k.price || risk === 'tender' && seasonOf(game.day) === 'winter'} onClick={() => act((s) => plantGarden(s, bed, k.id))}>
                      {U.plant} <Coin value={k.price} />
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    )

  const k = gardenKind(g.id)!
  const text = GARDEN_TEXT[g.id]
  const winter = seasonOf(game.day) === 'winter' || seasonOf(game.day) === 'autumn'
  return (
    <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
      <GardenArt id={g.id} stage={g.stage} frost={g.covered} dead={g.dead} className="mx-auto h-56 w-48" />
      <div className="space-y-3">
        <div>
          <p className="font-display text-xl leading-tight font-extrabold">{text.name}</p>
          <p className="text-sm text-sand-700 italic">{k.latin}</p>
          <p className="mt-1 text-sm font-bold">
            {g.dead ? U.dead : g.stage === 'adult' ? U.adult : `${U.grows}: ${Math.round(g.grow * 100)}%`} · {T.health} {Math.round(g.health)}%
            {g.covered && ` · ${U.covered}`}
          </p>
          <p className="mt-1 text-sm leading-snug">{text.fact}</p>
          <p className="mt-1 text-xs text-sand-700">
            {U.winter[winterRisk(k)]} · {U.frost} {k.hardy} °C · {U.waterNeed[k.water]}
          </p>
        </div>
        {g.dead ? (
          <Button className="w-full" onClick={() => act((s) => removeGarden(s, bed))}>
            {U.clear}
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {canHarvestBed(game, g) && (
              <Button variant="accent" className="col-span-2" onClick={() => act((s) => harvestBed(s, bed))}>
                {U.harvest}: {GARDEN_YIELD[k.yield.what]}
              </Button>
            )}
            <Button variant="secondary" onClick={() => act((s) => waterBed(s, bed))}>
              {U.water}
            </Button>
            {winter && !g.covered && (
              <Button variant="secondary" onClick={() => act((s) => coverBed(s, bed, true))}>
                {U.cover} <Coin value={COVER_PRICE} />
              </Button>
            )}
            {g.covered && (
              <Button variant="secondary" onClick={() => act((s) => coverBed(s, bed, false))}>
                {U.uncover}
              </Button>
            )}
            <Button variant="secondary" onClick={() => act((s) => removeGarden(s, bed))}>
              {U.remove}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
