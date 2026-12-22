import { ListChecks, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Action } from './art/people'
import type { Spot } from './art/scene'
import { BreedingTab, SeedlingPicker } from './BreedingTab'
import { drawWater } from './engine/actions'
import { canHarvestBed } from './engine/garden'
import { behead, canTrim, cleanKnife, discard, harvest, inspect, move, repot, takePollen, thirsty, treat, trim, water, waterAll, type Cure } from './engine/actions'
import { owned, placeWants, priceOf, problems, tasks, type BuyId, type Fix, type Task } from './engine/advice'
import { quarantine } from './engine/quarantine'
import type { GameState, Outcome, PestId, Plant, Tone } from './engine/types'
import { FACTS } from './facts'
import { DAY_MS, useGame } from './gameStore'
import { GoalsWindow } from './GoalsWindow'
import { GrowWindow } from './GrowWindow'
import { GuideTab, type GuideTabId } from './GuideTab'
import { Clock, SideButtons, TopBar } from './Hud'
import { MARKET, MarketWindow, sectionOf, type MarketSection } from './MarketTab'
import { artOf, ItemArt } from './Picture'
import { PlantPanel } from './PlantPanel'
import { TaskLine } from './Problems'
import { Portrait } from './Portrait'
import { RatingWindow } from './RatingWindow'
import { LabelWindow, LevelUp, WalletWindow } from './SmallWindows'
import { MAP_POINTS, MiniMap } from './MiniMap'
import { levelOf } from './engine/sim'
import { StoryWindow } from './StoryWindow'
import { BedWindow } from './BedWindow'
import { PlantsWindow } from './PlantsWindow'
import { DecorWindow } from './DecorWindow'
import { buyName, fixName, say, T } from './texts'
import { plantPainter, plantSpot, sceneKey, sceneOf, thingsOf, type Place } from './world/places'
import { Stage, type Spark, type Tap } from './world/stage'

type Window = { kind: 'market'; section: MarketSection } | { kind: 'guide'; tab?: GuideTabId } | { kind: 'breeding' | 'tasks' | 'story' | 'decor' | 'plants' | 'goals' | 'rating' | 'wallet' | 'grow' } | { kind: 'label'; shelf: number } | { kind: 'bed'; bed: number } | { kind: 'tray'; id: string }
/** По що пішли в крамницю і що зробити потім */
interface Errand {
  plantId: string | null
  items: BuyId[]
  fix?: Fix
}
export type Work = (run: (s: GameState) => Outcome, action?: Action) => void

/** Темна тема сайту — у грі вечір */
const watchTheme = (changed: () => void) => {
  const o = new MutationObserver(changed)
  o.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => o.disconnect()
}
const isNight = () => document.documentElement.dataset.theme === 'dark'

const EXIT: Record<Place, string> = { greenhouse: 'exit', shop: 'exit', library: 'exit', lab: 'exit', expo: 'exit', yard: '' }
const SPARK: Partial<Record<Action, Spark>> = { water: 'drop', cut: 'leaf', feed: 'leaf', spray: 'drop', repot: 'leaf' }
/** Скільки секунд триває робота: один повний рух — 0,8 с */
const LASTS: Partial<Record<Action, number>> = { water: 1.6, repot: 2.4, feed: 1.6, spray: 1.6, look: 1.6, care: 1.6, cut: 0.8 }
/** Чим лікуємо, так героїня й рухається: бризкає, сипле, поливає чи протирає */
const cureMove = (c: Cure): Action => (c === 'rinse' || c === 'bti' ? 'water' : c === 'slugBait' || c === 'predators' ? 'feed' : c === 'alcohol' || c === 'pickOff' ? 'care' : 'spray')
/** Що додалось чи зменшилось — злітає над рослиною */
function gained(a: GameState, b: GameState): string[] {
  const list: [number, string][] = [[b.coins - a.coins, 'монет'], [b.compost - a.compost, 'компост'], [b.pollen - a.pollen, 'пилок'], [Math.max(0, b.xp - a.xp), 'досвід']]
  return list.filter(([n]) => n).map(([n, name]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${name}`)
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Світ гри: полотно з героїнею, а поверх — монети, картка рослини й вікна крамниці */
export function Play({ game }: { game: GameState }) {
  const { act, speed, setSpeed, tick, message, dismiss, saveFailed, level, closeLevel } = useGame()
  const night = useSyncExternalStore(watchTheme, isNight)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage>(null)
  /** Кожне нове прохання скасовує попереднє: «іди туди» перериває «полий усіх» */
  const turn = useRef(0)
  const [place, setPlace] = useState<Place>('greenhouse')
  const [fade, setFade] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [carried, setCarried] = useState<string | null>(null)
  /** Щойно куплені: героїня несе їх додому, на столі з'являться, коли донесе */
  const [bringing, setBringing] = useState<string[]>([])
  const [open, setOpen] = useState<Window | null>(null)
  const [errand, setErrand] = useState<Errand | null>(null)
  const [busy, setBusy] = useState(false)
  const placeRef = useRef<Place>('greenhouse')
  const now = () => useGame.getState().game!

  const plant = game.plants.find((p) => p.id === selected)
  const inHands = game.plants.find((p) => p.id === (carried ?? bringing[0]))
  const todo = useMemo(() => tasks(game), [game])

  // ---------- Сцена ----------
  useEffect(() => {
    const s = new Stage(canvas.current!)
    stage.current = s
    const scene = sceneOf('greenhouse', useGame.getState().game!, isNight())
    s.setScene(scene, { x: scene.w / 2, y: 372, dir: 'down' })
    return () => {
      turn.current++
      s.destroy()
      stage.current = null
    }
  }, [])
  const key = sceneKey(place, game, night)
  const shown = useRef(key)
  useEffect(() => {
    if (shown.current === key) return
    shown.current = key
    stage.current?.setScene(sceneOf(placeRef.current, useGame.getState().game!, night))
  }, [key, night])
  const things = useMemo(
    () => (place === 'greenhouse' ? thingsOf(game, new Set([...(carried ? [carried] : []), ...bringing]), selected, !!carried) : null),
    [place, game, carried, bringing, selected],
  )
  useEffect(() => stage.current?.setThings(things ?? { props: [], spots: [], marks: [], targets: [] }), [things])
  // Рослина підросла (листок → паросток → молода → доросла) — хвиля світла й зірочки
  const stages = useRef(new Map<string, string>())
  useEffect(() => {
    const s = stage.current
    const order = ['leaf', 'seedling', 'cutting', 'young', 'adult']
    for (const p of game.plants) {
      const was = stages.current.get(p.id)
      if (s && place === 'greenhouse' && was && order.indexOf(p.stage) > order.indexOf(was)) {
        const { area } = plantSpot(p)
        s.ring(area[0] + 48, area[1] + 104, '#ffd36b')
        s.burst('star', area[0] + 48, area[1] + 50, 12)
      }
      stages.current.set(p.id, p.stage)
    }
  }, [game.plants, place])
  useEffect(() => stage.current?.carry(inHands ? plantPainter(game, inHands, 0.78) : null), [inHands, game])
  useEffect(() => {
    if (stage.current) stage.current.locked = !!open
  }, [open])
  // Картка рослини чи кнопки внизу закривають частину екрана — камера зсувається, щоб рослину й вихід було видно
  useLayoutEffect(() => {
    const s = stage.current
    const el = sheet.current
    if (!s) return
    const wide = window.innerWidth >= 1024
    s.inset = { right: el && wide ? el.offsetWidth + 16 : 0, bottom: el && !wide ? el.offsetHeight : (bar.current?.offsetHeight ?? (wide ? 84 : 150)) }
  }, [plant, open, place, inHands, todo])

  // Час іде, лише поки відкрита сама гра без вікон: роздивлятись можна спокійно
  useEffect(() => {
    if (open || level || speed === 0) return
    const timer = setInterval(() => !document.hidden && tick(), DAY_MS / speed)
    return () => clearInterval(timer)
  }, [open, level, speed, tick])

  // ---------- Що робить героїня ----------
  const begin = () => {
    stage.current!.hurry = 1
    return ++turn.current
  }
  const alive = (t: number) => t === turn.current

  const enter = async (next: Place, spot: string) => {
    setFade(true)
    await pause(220)
    const s = stage.current
    if (!s) return
    const scene = sceneOf(next, now(), isNight())
    const at = scene.spots.find((x) => x.id === spot)!.stand
    placeRef.current = next
    shown.current = sceneKey(next, now(), isNight())
    s.setScene(scene, { ...at, dir: next === 'yard' ? 'down' : 'up' })
    setPlace(next)
    setSelected(null)
    await pause(60)
    setFade(false)
  }
  /** Дійти до місця, хоч би й через подвір'я */
  const travel = async (t: number, to: Place) => {
    const s = stage.current!
    while (placeRef.current !== to) {
      const from = placeRef.current
      const doorId = from === 'yard' ? to : EXIT[from]
      const door = sceneOf(from, now(), isNight()).spots.find((x) => x.id === doorId)!
      if (!(await s.walk(door.stand, true)) || !alive(t)) return false
      await enter(from === 'yard' ? to : 'yard', from === 'yard' ? EXIT[to] : from)
      if (!alive(t)) return false
    }
    return true
  }
  /** Донести куплені рослини на їхні місця */
  const unpack = async (t: number) => {
    const s = stage.current!
    for (const id of bringingRef.current) {
      const p = now().plants.find((x) => x.id === id)
      if (p && !(await s.walk(plantSpot(p).stand, true))) break
      if (p) {
        const { area } = plantSpot(p)
        s.burst('star', area[0] + 48, area[1] + 50)
        s.ring(area[0] + 48, area[1] + 104)
      }
      setBringing((list) => list.filter((x) => x !== id))
      if (!alive(t)) break
    }
    setBringing([])
  }
  const bringingRef = useRef(bringing)
  useEffect(() => {
    bringingRef.current = bringing
  }, [bringing])

  const goTo = async (to: Place, spotId?: string) => {
    setOpen(null)
    setSelected(null)
    const t = begin()
    if (!(await travel(t, to))) return
    const spot = spotId && sceneOf(to, now(), isNight()).spots.find((x) => x.id === spotId)
    if (spot) {
      if (!(await stage.current!.walk(spot.stand, true)) || !alive(t)) return
      if (spotId === 'well') act(drawWater)
      else if (spotId.startsWith('bed:')) setOpen({ kind: 'bed', bed: Number(spotId.slice(4)) })
      else setOpen(spotId === 'work' ? { kind: 'breeding' } : { kind: 'market', section: spotId as MarketSection })
    } else if (to === 'greenhouse') await unpack(t)
  }

  /** Героїня працює, рослина здригається, а що змінилось — злітає над нею */
  const perform = async (p: Plant, run: (s: GameState) => Outcome, action: Action, seconds = LASTS[action] ?? 1.2, quiet = false) => {
    const s = stage.current!
    const { area } = plantSpot(p)
    const x = area[0] + 48
    const kind = SPARK[action]
    const half = setTimeout(() => {
      s.wobble(area)
      if (kind) s.burst(kind, x, area[1] + (kind === 'drop' ? 30 : 60), 8)
    }, seconds * 500)
    if (!(await s.perform(action, seconds))) {
      clearTimeout(half)
      return null
    }
    const before = now()
    const result = act(run, quiet)
    if (!result) return null
    gained(before, result.state).forEach((text) => s.float(text, x, area[1] + 20))
    if (result.ok && result.tone !== 'bad') {
      s.burst(result.tone === 'wow' ? 'heart' : 'star', x, area[1] + 40, result.tone === 'wow' ? 16 : 6)
      s.ring(x, area[1] + 104, result.tone === 'wow' ? '#ffc24a' : kind === 'drop' ? '#7cc4ff' : '#9ee07f')
    }
    return result
  }
  /** Підійти й зробити */
  const workOn = async (id: string | null, run: (s: GameState) => Outcome, action: Action = 'care') => {
    const s = stage.current!
    const p = now().plants.find((x) => x.id === id)
    // Не вийде (нічим, зарано…) — одразу кажемо чому, без зайвих рухів
    if (!p || !run(now()).ok) return void act(run)
    const t = begin()
    const spot = plantSpot(p)
    setBusy(true)
    const near = Math.hypot(s.hero.x - spot.stand.x, s.hero.y - spot.stand.y) < 6
    if ((near || (await s.walk(spot.stand, true))) && alive(t)) {
      s.hero.dir = spot.stand.dir
      await perform(p, run, action)
    }
    setBusy(false)
  }

  const work: Work = (run, action) => void workOn(selected, run, action)

  /** Обійти всіх, кому час (полити чи прибрати сухе листя): щоразу до найближчої */
  const goRound = async (action: 'water' | 'care') => {
    const [test, run] = action === 'water' ? [thirsty, water] : [canTrim, trim]
    setOpen(null)
    setSelected(null)
    const t = begin()
    const list = () => now().plants.filter((p) => test(now(), p))
    if (!list().length) return void (action === 'water' && act(waterAll))
    if (!(await travel(t, 'greenhouse'))) return
    const s = stage.current!
    if (bringingRef.current.length) setBringing([])
    if (carried) setCarried(null)
    let count = 0
    for (let left = list(); left.length && alive(t); left = list()) {
      const far = (x: (typeof left)[number]) => Math.hypot(plantSpot(x).stand.x - s.hero.x, (plantSpot(x).stand.y - s.hero.y) * 1.5)
      const p = left.reduce((a, b) => (far(b) < far(a) ? b : a))
      const spot = plantSpot(p)
      s.hurry = 1.7
      if (!(await s.walk(spot.stand, true)) || !(await perform(p, (g) => run(g, p.id), action, 0.8, action === 'water'))) break
      count++
    }
    if (count) {
      if (action === 'water') tell('good', `waterAll:${count}`)
      if (alive(t)) void s.perform('cheer', 1)
    }
  }
  const tell = useGame((s) => s.tell)
  /** Перенести хворих по одній на окрему полицю, щоб не заразили сусідів */
  const isolate = async (pest?: PestId) => {
    setSelected(null)
    const t = begin()
    const plan = quarantine(now(), pest)
    if (!plan.length) return tell('bad', 'quarantineNone')
    if (!(await travel(t, 'greenhouse'))) return
    const s = stage.current!
    setBringing([])
    let count = 0
    for (const { id, shelf, slot } of plan) {
      const p = now().plants.find((x) => x.id === id)
      if (!p) continue
      s.hurry = 1.5
      if (!(await s.walk(plantSpot(p).stand, true)) || !alive(t)) break
      setCarried(id)
      const to = plantSpot({ ...p, shelf, slot })
      if (!(await s.walk(to.stand, true)) || !alive(t)) break
      act((g) => move(g, id, shelf, slot), true)
      setCarried(null)
      s.burst('star', to.area[0] + 48, to.area[1] + 60, 6)
      count++
    }
    setCarried(null)
    if (count) tell('good', `quarantine:${count}`)
  }

  const putDown = async (shelf: number, slot: number, spot: Spot) => {
    const id = carried
    if (!id) return
    const t = begin()
    if (!(await stage.current!.walk(spot.stand, true)) || !alive(t)) return
    act((s) => move(s, id, shelf, slot))
    setCarried(null)
    stage.current!.burst('star', spot.area[0] + 48, spot.area[1] + 60, 6)
  }
  /** Взяти рослину в руки: переставити чи віднести в крамницю */
  const pickUp = async (to?: MarketSection, id = selected) => {
    const p = now().plants.find((x) => x.id === id)
    if (!p) return
    const t = begin()
    if (!(await travel(t, 'greenhouse')) || !(await stage.current!.walk(plantSpot(p).stand, true)) || !alive(t)) return
    setSelected(null)
    setCarried(id)
    if (to) await visit(t, to)
  }
  const visit = async (t: number, section: MarketSection) => {
    if (!(await travel(t, 'shop'))) return
    const spot = sceneOf('shop', now(), isNight()).spots.find((x) => x.id === section)
    if (spot && (await stage.current!.walk(spot.stand, true)) && alive(t)) setOpen({ kind: 'market', section })
  }

  // ---------- Від проблеми — просто до розв'язання ----------
  /** Піти в крамницю по потрібне: вікно відкриється на цьому товарі */
  const shopFor = async (e: Errand) => {
    setOpen(null)
    setSelected(null)
    setErrand(e)
    const t = begin()
    stage.current!.hurry = 2
    await visit(t, sectionOf(e.items[0]))
  }
  const applyFix = async (id: string, f: Fix) => {
    if (f.need.length) return shopFor({ plantId: id, items: f.need, fix: f })
    const { cure } = f
    if (f.do === 'treat' && cure) return workOn(id, (s) => treat(s, id, cure), cureMove(cure))
    if (f.do === 'repot') return workOn(id, (s) => repot(s, id, 'mix', s.plants.find((p) => p.id === id)!.pot), 'repot')
    if (f.do === 'inspect') return workOn(id, (s) => inspect(s, id), 'look')
    if (f.do === 'move') return pickUp(undefined, id)
    if (f.do !== 'behead') return
    return workOn(
      id,
      (s) => {
        if (s.knifeClean || s.devices.includes('stand')) return behead(s, id)
        const clean = cleanKnife(s)
        return clean.ok ? behead(clean.state, id) : clean
      },
      'cut',
    )
  }
  /** Підійти до рослини й відкрити її картку */
  const approach = async (id: string) => {
    setOpen(null)
    const t = begin()
    stage.current!.hurry = 2
    if (!(await travel(t, 'greenhouse'))) return false
    setBringing([])
    const p = now().plants.find((x) => x.id === id)
    if (!p) return false
    setSelected(id)
    return (await stage.current!.walk(plantSpot(p).stand, true)) && alive(t)
  }
  /** Усе куплено — назад до рослини й одразу зробити те, по що ходили */
  const finishErrand = async () => {
    const e = errand
    setErrand(null)
    if (!e?.plantId || !(await approach(e.plantId))) return
    const p = now().plants.find((x) => x.id === e.plantId)
    const f = p && e.fix && problems(now(), p).flatMap((x) => x.fixes).find((x) => x.do === e.fix!.do && x.cure === e.fix!.cure)
    if (f && !f.need.length && f.do !== 'lamp' && f.do !== 'equip') await applyFix(e.plantId, f)
  }
  const runTask = (task: Task) => {
    setOpen(null)
    if (task.kind === 'problem') return void approach(task.plant.id)
    if (task.kind === 'water' || task.kind === 'trim') return void goRound(task.kind === 'water' ? 'water' : 'care')
    if (task.kind === 'pollen') return void approach(task.plant.id).then((ok) => ok && workOn(task.plant.id, (s) => takePollen(s, task.plant.id)))
    if (task.kind === 'order') return void pickUp('orders', task.plant.id)
    if (task.kind === 'seedlings') return void approach(task.plant.id).then((ok) => ok && setOpen({ kind: 'tray', id: task.plant.id }))
    if (task.kind === 'harvest') return void approach(task.plant.id).then((ok) => ok && workOn(task.plant.id, (s) => harvest(s, task.plant.id), 'cut'))
    if (task.kind === 'discard') return void approach(task.plant.id).then((ok) => ok && workOn(task.plant.id, (s) => discard(s, task.plant.id)))
    if (task.kind === 'grow') return setSpeed(4)
    if (task.kind === 'well') return void goTo('yard', 'well')
    if (task.kind === 'garden') return void goTo('yard', `bed:${(now().garden ?? []).find((g) => canHarvestBed(now(), g))?.bed ?? 0}`)
    if (task.kind === 'sow' || task.kind === 'cross') return void goTo('greenhouse', 'work')
    void goTo('shop', task.kind === 'sell' ? 'counter' : 'plants')
  }

  const onSpot = async (spot: Spot) => {
    const here = placeRef.current
    if (spot.id === 'water') return goRound('water')
    if (spot.id.startsWith('label:')) return setOpen({ kind: 'label', shelf: Number(spot.id.slice(6)) })
    if (spot.id.startsWith('slot:')) {
      const [, shelf, slot] = spot.id.split(':').map(Number)
      return putDown(shelf, slot, spot)
    }
    const target = now().plants.find((p) => p.id === spot.id)
    // З рослиною в руках натиснули на іншу — міняємо їх місцями
    if (target && carried) return putDown(target.shelf, target.slot, spot)
    if (target) setSelected(target.id)
    const t = begin()
    const s = stage.current!
    const gate = MAP_POINTS.find((x) => x.id === spot.id)
    if (here === 'yard' && gate && levelOf(now().xp) < gate.level) return void act((s) => ({ state: s, tone: 'info', text: `placeLocked:${gate.level}`, ok: false }))
    if (here === 'yard' && (spot.id === 'greenhouse' || spot.id === 'shop' || spot.id === 'library' || spot.id === 'lab' || spot.id === 'expo')) {
      if ((await travel(t, spot.id)) && spot.id === 'greenhouse') await unpack(t)
      return
    }
    if (spot.id === 'exit') return void (await travel(t, 'yard'))
    if (!target) setSelected(null)
    if (!(await s.walk(spot.stand, true)) || !alive(t) || target) return
    if (spot.id === 'work' || spot.id === 'cross' || spot.id === 'seeds') setOpen({ kind: 'breeding' })
    else if (spot.id === 'notes') setOpen({ kind: 'guide', tab: 'album' })
    else if (spot.id === 'microscope') setOpen({ kind: 'guide', tab: 'problems' })
    else if (spot.id === 'judge') setOpen({ kind: 'rating' })
    else if (spot.id === 'ribbons') setOpen({ kind: 'goals' })
    else if (spot.id.startsWith('stand:')) setOpen({ kind: 'plants' })
    else if (spot.id === 'grow' || spot.id.startsWith('place:')) setOpen({ kind: 'grow' })
    else if (spot.id === 'guide') setOpen({ kind: 'guide', tab: 'problems' })
    else if (spot.id === 'echeverias') setOpen({ kind: 'guide', tab: 'echeverias' })
    else if (spot.id === 'album') setOpen({ kind: 'guide', tab: 'album' })
    else if (spot.id === 'board') setOpen({ kind: 'goals' })
    else if (spot.id === 'story' || spot.id === 'mailbox') setOpen({ kind: 'story' })
    else if (spot.id === 'bench') tell('info', FACTS[Math.floor(Math.random() * FACTS.length)].text)
    else if (spot.id === 'well') {
      s.burst('drop', spot.area[0] + spot.area[2] / 2, spot.area[1] + spot.area[3] / 2)
      act(drawWater)
    } else if (spot.id.startsWith('bed:')) setOpen({ kind: 'bed', bed: Number(spot.id.slice(4)) })
    else if (spot.id in MARKET) setOpen({ kind: 'market', section: spot.id as MarketSection })
  }
  const onTap = (tap: Tap) => {
    if (fade || open) return
    if ('spot' in tap) return void onSpot(tap.spot)
    begin()
    setSelected(null)
    stage.current!.mark(tap)
    void stage.current!.walk(tap)
  }
  // Сцена живе довше за один показ — щоразу даємо їй свіжу відповідь на натискання
  useEffect(() => {
    if (stage.current) stage.current.onTap = onTap
  })

  const buy: (run: (s: GameState) => Outcome) => Outcome | null = (run) => {
    const before = new Set(now().plants.map((p) => p.id))
    const result = act(run)
    const fresh = now().plants.find((p) => !before.has(p.id))
    if (result?.ok && fresh && placeRef.current === 'shop') setBringing((list) => [...list, fresh.id])
    if (carried && !now().plants.some((p) => p.id === carried)) setCarried(null)
    return result
  }
  const closeWindow = useCallback(() => {
    setOpen(null)
    setErrand(null)
  }, [])
  /** Чогось бракує — кнопка просто в повідомленні */
  const toastAction = (text: string) => {
    const item = text === 'noSpace' || text === 'noRoom' ? placeWants(game)[0] : text.startsWith('need:') ? (text.slice(5) as BuyId) : null
    if (item && !errand) return { label: `${T.problems.buy}: ${buyName(item)}`, run: () => void shopFor({ plantId: selected, items: item === 'grow' ? ['grow', 'shelf'] : [item] }) }
    if (text === 'noWater' || text.startsWith('waterAllShort')) return { label: T.map.go.well, run: () => void goTo('yard', 'well') }
    if (text === 'noCoins') return { label: T.problems.sellOne, run: () => setOpen({ kind: 'market', section: 'counter' }) }
    return undefined
  }
  /** Відкрити вікно з будь-якого місця: героїня зупиняється */
  const show = (w: Window) => {
    begin()
    stage.current?.cancel()
    setOpen(w)
  }
  const tray = open?.kind === 'tray' ? game.plants.find((p) => p.id === open.id) : undefined
  const spots = place === 'greenhouse' ? (things?.spots ?? []) : []

  return (
    <div className="relative -mx-4 -mt-6 h-[calc(100svh-var(--header-h,4.5rem)-var(--nav,3.9rem)-env(safe-area-inset-bottom))] min-h-100 overflow-hidden bg-[#2c3b33] select-none md:mx-0 md:mt-0 md:h-[calc(100svh-var(--header-h,4.5rem)-3rem)] md:rounded-3xl md:border-4 md:border-[#8a9c86] dark:md:border-[#4d5a4c]">
      <canvas ref={canvas} className="mt-14 block h-[calc(100%-3.5rem)] w-full touch-manipulation" aria-hidden />
      <div className={`pointer-events-none absolute inset-0 bg-[#1d1714] transition-opacity duration-200 ${fade ? 'opacity-100' : 'opacity-0'}`} aria-hidden />

      {/* Те саме, що й на малюнку, — кнопками: для клавіатури й читалок з екрана */}
      <nav aria-label={T.walkTo} className="sr-only">
        {[...sceneOfSpots(place, game, night), ...spots].map((s) => (
          <button key={s.id} type="button" onClick={() => void onSpot(s)}>
            {s.label}
          </button>
        ))}
      </nav>

      <TopBar game={game} onWallet={() => show({ kind: 'wallet' })} />
      <div className="pointer-events-none absolute inset-x-0 top-14 flex items-start justify-between gap-2 p-2 sm:p-3">
        <Clock game={game} speed={speed} onChange={setSpeed} />
        <div className="relative flex flex-col items-end gap-1.5">
          <SideButtons game={game} onOpen={(kind) => (kind === 'decor' ? setOpen({ kind: 'market', section: 'decor' }) : show({ kind }))} />
          <MiniMap place={place} level={levelOf(game.xp)} onGo={(to) => (levelOf(game.xp) >= (MAP_POINTS.find((x) => x.to === to)?.level ?? 1) ? void goTo(to) : undefined)} />
        </div>
      </div>

      {!plant && !open && (
        <div ref={bar} className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-center gap-2 p-3">
          {inHands && (
            <p className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border-2 border-sand-300 bg-sand-50/95 py-1 pr-1 pl-4 text-sm leading-tight">
              <span>
                {T.inHands}: <strong>{inHands.breed.name}</strong>
                {place === 'greenhouse' && carried && <span className="block text-sand-700">{T.moveHint}</span>}
              </span>
              {carried && (
                <button type="button" onClick={() => setCarried(null)} className="min-h-11 shrink-0 rounded-xl px-3 font-bold text-brand-600 hover:bg-sand-200">
                  {T.putBack}
                </button>
              )}
            </p>
          )}
          {!inHands && todo[0] && (
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-sunset-500 bg-sand-50/95 p-2 shadow-md">
              <TaskLine task={todo[0]} onGo={() => runTask(todo[0])} />
            </div>
          )}
          {todo.length > 1 && (
            <Pill onClick={() => show({ kind: 'tasks' })} icon={<ListChecks size={18} strokeWidth={2.25} aria-hidden />}>
              {T.problems.all}: {todo.length}
            </Pill>
          )}
        </div>
      )}

      {plant && !open && (
        // На телефоні — аркуш знизу, на комп'ютері — картка збоку
        <div ref={sheet} className="absolute inset-x-0 bottom-0 z-10 flex max-h-[58%] flex-col overflow-hidden rounded-t-3xl shadow-[0_-8px_30px_rgb(0_0_0/0.25)] lg:inset-x-auto lg:top-34 lg:right-3 lg:bottom-auto lg:max-h-[calc(100%-9.5rem)] lg:w-96 lg:rounded-3xl">
          <fieldset disabled={busy} className="contents">
            <PlantPanel
              key={plant.id}
              game={game}
              plant={plant}
              act={work}
              onClose={() => setSelected(null)}
              onMove={() => void pickUp()}
              onShop={(section) => void pickUp(section)}
              onFix={(f) => void applyFix(plant.id, f)}
              onBuy={(items) => void shopFor({ plantId: plant.id, items })}
              onIsolate={() => void isolate(plant.pest?.id)}
              onChoose={() => setOpen({ kind: 'tray', id: plant.id })}
            />
          </fieldset>
        </div>
      )}

      {open && (
        <WindowFrame title={open.kind === 'market' ? MARKET[open.section] : open.kind === 'tray' ? T.chooseSeedlings : T.tabs[open.kind]} keeper={open.kind === 'market'} onClose={closeWindow}>
          {open.kind === 'market' && (
            <>
              {errand && <ErrandCard game={game} errand={errand} onSell={() => setOpen({ kind: 'market', section: 'counter' })} onBack={() => void finishErrand()} />}
              <MarketWindow key={open.section} section={open.section} game={game} act={buy} carried={carried} focus={errand?.items.filter((x) => !owned(game, x)) ?? []} onHeal={(id) => { setCarried(null); void approach(id) }} onSection={(section) => setOpen({ kind: 'market', section })} />
            </>
          )}
          {open.kind === 'breeding' && <BreedingTab game={game} act={act} onChoose={(id) => setOpen({ kind: 'tray', id })} onBuyBrush={() => void shopFor({ plantId: null, items: ['brush'] })} />}
          {open.kind === 'guide' && <GuideTab game={game} start={open.tab} />}
          {open.kind === 'grow' && <GrowWindow game={game} act={act} onDone={closeWindow} />}
          {open.kind === 'goals' && <GoalsWindow game={game} act={act} />}
          {open.kind === 'story' && <StoryWindow game={game} act={act} />}
          {open.kind === 'bed' && <BedWindow game={game} bed={open.bed} act={act} />}
          {open.kind === 'plants' && <PlantsWindow game={game} onGo={(id) => { setOpen(null); void approach(id) }} />}
          {open.kind === 'decor' && <DecorWindow game={game} act={act} />}
          {open.kind === 'rating' && <RatingWindow game={game} />}
          {open.kind === 'wallet' && <WalletWindow game={game} act={act} />}
          {open.kind === 'label' && <LabelWindow game={game} shelf={open.shelf} act={act} onDone={closeWindow} />}
          {open.kind === 'tasks' && (
            <ul className="space-y-2">
              {todo.map((task, i) => (
                <li key={i} className="rounded-2xl border-2 border-sand-200 bg-sand-50 p-2">
                  <TaskLine task={task} onGo={() => runTask(task)} />
                </li>
              ))}
            </ul>
          )}
          {tray && <SeedlingPicker game={game} tray={tray} act={act} onDone={closeWindow} />}
        </WindowFrame>
      )}

      {level && <LevelUp level={level} onClose={closeLevel} />}
      {saveFailed && !open && <p className="absolute bottom-0 left-0 z-10 rounded-tr-xl bg-sunset-100 px-3 py-1 text-xs text-sunset-600">{T.saveError}</p>}
      {message && <Toast
        aside={!!plant && !open}
          key={message.id}
          tone={message.tone}
          text={say(message.text)}
          onClose={dismiss}
          action={toastAction(message.text)}
        />}
    </div>
  )
}

const sceneOfSpots = (place: Place, game: GameState, night: boolean) => sceneOf(place, game, night).spots

function Pill({ icon, strong, onClick, children }: { icon: ReactNode; strong?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pointer-events-auto flex min-h-12 items-center gap-2 rounded-2xl border-2 px-4 text-sm font-bold shadow-md max-sm:gap-1.5 max-sm:px-2.5 ${strong ? 'border-brand-700 bg-brand-600 text-sand-50 hover:bg-brand-700' : 'border-sand-300 bg-sand-50/95 hover:bg-sand-200'}`}
    >
      {icon}
      <span>{children}</span>
    </button>
  )
}

/** Вікно поверх гри: крамниця, робочий стіл, довідник, щоденник */
function WindowFrame({ title, keeper, onClose, children }: { title: string; keeper: boolean; onClose: () => void; children: ReactNode }) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div role="dialog" aria-label={title} className="absolute inset-x-0 top-14 bottom-0 z-20 flex animate-page-in justify-center bg-[#1d1714]/55 select-text sm:p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`flex max-h-full w-full max-w-4xl flex-col self-center overflow-hidden border-sand-300 bg-sand-100 max-sm:h-full sm:rounded-3xl sm:border-4 ${keeper ? 'h-full' : ''}`}>
        <div className="flex items-center gap-3 border-b-2 border-sand-200 bg-sand-50 py-2 pr-2 pl-4">
          {keeper && <Portrait who="keeper" size={48} />}
          <h2 className="min-w-0 flex-1 font-display text-xl leading-tight font-extrabold text-brand-600">{title}</h2>
          <button ref={close} type="button" onClick={onClose} aria-label={T.close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-sand-200">
            <X size={20} strokeWidth={2.5} aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain [scrollbar-width:thin] p-3 sm:p-5">{children}</div>
      </div>
    </div>
  )
}

/** По що прийшли в крамницю; усе куплено — кнопка назад до рослини */
function ErrandCard({ game, errand, onSell, onBack }: { game: GameState; errand: Errand; onSell: () => void; onBack: () => void }) {
  const left = errand.items.filter((x) => !owned(game, x))
  const plant = game.plants.find((p) => p.id === errand.plantId)
  const short = left.reduce((n, x) => n + priceOf(game, x), 0) - game.coins
  const P = T.problems
  return (
    <div className={`sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 p-2 pr-3 shadow-md ${left.length ? 'border-sunset-500 bg-sand-50' : 'border-brand-500 bg-brand-50'}`}>
      <ItemArt id={artOf(left[0] ?? errand.items[0])} size={56} />
      <p className="min-w-0 flex-1 basis-40 text-sm leading-tight">
        <strong className="block">{left.length ? `${P.errand}: ${left.map(buyName).join(', ')}` : P.ready}</strong>
        {plant && <span className="text-sand-700">{errand.fix ? fixName(errand.fix) + ', ' : ''}{P.errandFor} {plant.breed.name}</span>}
        {short > 0 && <span className="block font-bold text-sunset-600">{P.short} {short}</span>}
      </p>
      {short > 0 ? <ErrandButton onClick={onSell}>{P.sellOne}</ErrandButton> : !left.length && plant && <ErrandButton onClick={onBack}>{errand.fix && errand.fix.do !== 'lamp' && errand.fix.do !== 'equip' ? P.back : P.backOnly}</ErrandButton>}
    </div>
  )
}
const ErrandButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="min-h-12 rounded-xl bg-brand-600 px-4 text-sm font-bold text-sand-50 hover:bg-brand-700">
    {children}
  </button>
)

const TONE: Record<Tone, string> = {
  good: 'border-brand-500 bg-brand-50',
  bad: 'border-red-700 bg-sunset-100',
  info: 'border-sand-300 bg-sand-50',
  wow: 'border-sunset-500 bg-sunset-100',
}
/** Відповідь гри: що сталося й чому (зникає сама; важливіше — довше) */
function Toast({ tone, text, aside, onClose, action }: { tone: Tone; aside: boolean; text: string; onClose: () => void; action?: { label: string; run: () => void } }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500 + text.length * 45)
    return () => clearTimeout(timer)
  }, [text, onClose])
  return (
    <div role="status" className={`pointer-events-none absolute inset-x-0 top-31 z-30 flex justify-center px-3 sm:top-33 ${aside ? 'lg:right-96' : ''}`}>
      <div className={`pointer-events-auto flex w-full max-w-lg items-start gap-2 rounded-2xl border-2 py-1 pr-1 pl-4 text-sm leading-snug shadow-lg ${TONE[tone]}`}>
        <div className="flex-1 self-center py-1">
          {text}
          {action && (
            <button type="button" onClick={() => { onClose(); action.run() }} className="my-1 block min-h-11 rounded-xl bg-brand-600 px-4 font-bold text-sand-50 hover:bg-brand-700">
              {action.label}
            </button>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label={T.close} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-sand-200">
          <X size={16} strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  )
}
