import { useEffect, useState, type FormEvent } from 'react'
import { Button, Input } from '../../shared/ui'
import { Skeleton, Bone } from '../../shared/Skeleton'
import { useAuth, useIsSeller } from '../auth/authStore'
import { scoreOf } from './engine/goals'
import type { GameState } from './engine/types'
import { useGame } from './gameStore'
import { blockRank, cleanNick, leaveRank, loadRanks, NICK, placeOf, saveRank, type Rank } from './ranking'
import { T } from './texts'

const R = T.rating
const MEDAL = ['#d9a21b', '#9aa3a8', '#b57a45']

/** Рейтинг гравців і нікнейм: поки його немає, гравця в рейтингу не видно */
export function RatingWindow({ game }: { game: GameState }) {
  const uid = useAuth((s) => s.user!.uid)
  const seller = useIsSeller()
  const { setNick } = useGame()
  const [list, setList] = useState<Rank[] | 'error' | null>(null)
  const [place, setPlace] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const score = scoreOf(game)

  const { nick } = game
  useEffect(() => {
    let live = true
    const run = async () => {
      // Спершу — свіжі власні очки, потім список
      if (nick) await saveRank(uid, useGame.getState().game!)
      const ranks = await loadRanks()
      const inTop = ranks.some((r) => r.uid === uid)
      const mine = nick && !inTop ? await placeOf(scoreOf(useGame.getState().game!)) : null
      if (!live) return
      setList(ranks)
      setPlace(mine)
    }
    run().catch(() => live && setList('error'))
    return () => {
      live = false
    }
  }, [uid, nick])

  const block = (r: Rank) => {
    void blockRank(r.uid, !r.blocked)
    setList((l) => (Array.isArray(l) ? l.map((x) => (x.uid === r.uid ? { ...x, blocked: !r.blocked } : x)) : l))
  }
  const rows = Array.isArray(list) ? list.filter((r) => seller || !r.blocked) : []
  const counted = rows.filter((r) => !r.seller && !r.blocked)

  return (
    <div className="space-y-4">
      {!nick || editing ? (
        <NickForm
          value={nick ?? ''}
          onSave={(value) => {
            setNick(value)
            setEditing(false)
          }}
          onLeave={nick ? () => { setNick(undefined); setEditing(false); void leaveRank(uid) } : undefined}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-brand-500 bg-brand-50 p-3">
          <p>
            <strong className="block text-lg leading-tight">{nick}</strong>
            {R.points}: <strong>{score}</strong>
          </p>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {R.change}
          </Button>
        </div>
      )}
      <p className="text-sm text-sand-700">{R.hint}</p>

      {list === null ? (
        <Skeleton className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-16 rounded-2xl" />
          ))}
        </Skeleton>
      ) : list === 'error' ? (
        <p className="font-bold text-sunset-600">{R.error}</p>
      ) : rows.length === 0 ? (
        <p className="text-sand-700">{R.empty}</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((r) => {
            const at = counted.indexOf(r)
            return (
              <li key={r.uid} className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 px-3 py-2 ${r.uid === uid ? 'border-brand-500 bg-brand-50' : 'border-sand-200 bg-sand-50'} ${r.blocked ? 'opacity-60' : ''}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display font-extrabold text-white" style={{ background: at < 0 ? '#2e5b45' : (MEDAL[at] ?? '#7c6f62') }}>
                  {at < 0 ? '–' : at + 1}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <strong className="block truncate">
                    {r.nick}
                    {r.uid === uid && <span className="font-medium text-sand-700"> · {R.you}</span>}
                    {r.seller && r.uid !== uid && <span className="font-medium text-sand-700"> · {R.owner}</span>}
                  </strong>
                  <span className="text-sm text-sand-700">
                    {T.level} {r.level} · {R.album} {r.album} · {R.bred} {r.bred}
                  </span>
                </span>
                <strong className="text-lg tabular-nums">{r.score}</strong>
                {seller && r.uid !== uid && (
                  <button type="button" onClick={() => block(r)} className="min-h-11 rounded-xl px-2 text-sm font-bold text-sunset-600 hover:bg-sand-200">
                    {r.blocked ? R.show : R.hide}
                  </button>
                )}
              </li>
            )
          })}
          {place && (
            <li className="flex items-center gap-3 rounded-2xl border-2 border-brand-500 bg-brand-50 px-3 py-2">
              <span className="min-w-10 text-center font-display font-extrabold">{place}</span>
              <strong className="min-w-0 flex-1 truncate">{nick}</strong>
              <strong className="text-lg tabular-nums">{score}</strong>
            </li>
          )}
        </ol>
      )}
    </div>
  )
}

function NickForm({ value, onSave, onLeave }: { value: string; onSave: (nick: string) => void; onLeave?: () => void }) {
  const [text, setText] = useState(value)
  const [wrong, setWrong] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const nick = cleanNick(text)
    if (nick.length < NICK.min) return setWrong(true)
    onSave(nick)
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border-2 border-sunset-500 bg-sand-50 p-3">
      <Input label={R.nick} value={text} maxLength={NICK.max} autoComplete="off" onChange={(e) => { setText(e.target.value); setWrong(false) }} error={wrong ? R.short : undefined} />
      <p className="my-2 text-sm text-sand-700">{R.nickHint}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{R.save}</Button>
        {onLeave && (
          <Button type="button" variant="secondary" onClick={onLeave}>
            {R.leave}
          </Button>
        )}
      </div>
    </form>
  )
}
