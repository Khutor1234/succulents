import { useEffect } from 'react'
import { useAuth } from '../auth/authStore'
import { GameSkeleton } from '../../shared/Skeleton'
import { Button } from '../../shared/ui'
import { useGame } from './gameStore'
import { Intro } from './Intro'
import { Play } from './Play'
import { T } from './texts'

export function GamePage() {
  const uid = useAuth((s) => s.user?.uid)
  const { status, game, load, start } = useGame()
  useEffect(() => {
    if (uid) void load(uid)
  }, [uid, load])
  useLeaveSave()

  if (status === 'new') return <Intro onStart={start} />
  if (status === 'error')
    return (
      <div className="py-16 text-center">
        <p className="mb-4">{T.loadError}</p>
        <Button onClick={() => uid && void load(uid)}>{T.retry}</Button>
      </div>
    )
  if (!game || !uid) return <GameSkeleton />
  return (
    <>
      <h1 className="sr-only">{T.title}</h1>
      <Play game={game} />
    </>
  )
}

/** Пішли зі сторінки чи згорнули браузер — зберігаємо одразу */
function useLeaveSave() {
  const save = useGame((s) => s.save)
  useEffect(() => {
    const onHide = () => document.hidden && save(true)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      save(true)
    }
  }, [save])
}
