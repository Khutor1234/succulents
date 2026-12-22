import { useEffect, useRef } from 'react'
import { Button } from '../../shared/ui'
import { greenhouseScene } from './art/greenhouse'
import { buyShelf, expand, greenhouseLevelInfo, shelfCount, nextSize, roomOf, shelfPrice, SIZES } from './engine/actions'
import { levelOf, seasonOf } from './engine/sim'
import type { GameState, Outcome } from './engine/types'
import { Coin } from './Coin'
import { GREENHOUSE_LEVEL as GL, T } from './texts'

const G = T.grow

/** Розширити теплицю: якою вона стане, скільки полиць уміститься й скільки коштує */
export function GrowWindow({ game, act, onDone }: { game: GameState; act: (run: (s: GameState) => Outcome) => Outcome | null; onDone: () => void }) {
  const next = nextSize(game)
  const level = levelOf(game.xp)
  const free = roomOf(game) - shelfCount(game)
  const info = greenhouseLevelInfo(game)
  const ready = next && level >= next.level
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_16rem]">
      <Preview game={game} size={next?.size ?? game.size} />
      <div className="space-y-4">
        {/* Рівень теплиці: що більша, то м'якше переживає спеку й холод */}
        <p className="rounded-2xl bg-brand-50 p-3 text-sm leading-snug">
          <strong className="block text-brand-700">{GL.title}: {GL.level(info.level, info.max)}</strong>
          {GL.buffer(info.buffer)}
        </p>
        {next ? (
          <>
            <p className="leading-snug">
              <strong className="block font-display text-xl">{G.names[next.size - 1]}</strong>
              {G.room}: {roomOf(game)} → {next.room}
            </p>
            {ready ? (
              <Button className="w-full" disabled={game.coins < next.price} onClick={() => act(expand)?.ok && onDone()}>
                {G.go} <Coin value={next.price} />
              </Button>
            ) : (
              <p className="font-bold">
                {G.fromLevel} {next.level}
              </p>
            )}
            {ready && game.coins < next.price && (
              <p className="text-sm font-bold text-sunset-600">
                {T.problems.short} {next.price - game.coins}
              </p>
            )}
          </>
        ) : (
          <p className="font-bold">{G.max}</p>
        )}
        {free > 0 && (
          <div className="space-y-2 border-t-2 border-sand-200 pt-4">
            <p className="text-sm leading-snug">
              {G.free}: {free}
            </p>
            <Button variant="secondary" className="w-full" disabled={game.coins < shelfPrice(game)} onClick={() => act(buyShelf)?.ok && onDone()}>
              {T.market.newShelf} <Coin value={shelfPrice(game)} />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Справжній малюнок більшої теплиці з вашими полицями */
function Preview({ game, size }: { game: GameState; size: GameState['size'] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { shelves, devices, day } = game
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    const scene = greenhouseScene({ season: seasonOf(day), night: document.documentElement.dataset.theme === 'dark', shelves, devices, size }, SIZES[size - 1].room)
    const k = (c.canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)) / scene.w
    c.canvas.width = Math.round(scene.w * k)
    c.canvas.height = Math.round(scene.h * k)
    c.scale(k, k)
    scene.back(c)
    for (const p of [...scene.props].sort((a, b) => a.base - b.base)) {
      c.save()
      p.paint(c, 0)
      c.restore()
    }
  }, [shelves, devices, day, size])
  return <canvas ref={ref} aria-hidden className="max-h-[38svh] md:max-h-[52svh] w-full rounded-2xl object-cover object-top" />
}
