import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, Input } from '../../shared/ui'
import { blooming, broodReady, fathersFor, freeSlot, keepSeedlings, pollinate, sow } from './engine/actions'
import { colourOf } from './engine/colour'
import { canCross, seedling } from './engine/genetics'
import { SLOTS } from './engine/sim'
import type { Breed, GameState, Outcome, Plant } from './engine/types'
import { Stock } from './Hud'
import { ItemArt } from './Picture'
import { PlantArt } from './PlantArt'
import { colourName, LEAF_NAME, T } from './texts'
import { seedOf } from './view'

const B = T.breeding
type Act = (run: (s: GameState) => Outcome) => Outcome | null

/** Особливості рослини словами: колір, форма листка, окантовка, наліт… */
function describe({ look: l }: Breed): string {
  return [
    colourName(colourOf(l.color)),
    LEAF_NAME[l.leaf],
    l.edgeWidth >= 2 && colourName(colourOf(l.edge)) !== colourName(colourOf(l.color)) && `окантовка ${colourName(colourOf(l.edge))}`,
    l.farina >= 2 && 'білий наліт',
    l.ruffle >= 2 && 'хвилясті краї',
    l.bumps >= 1 && 'горбики',
    l.fuzz >= 1 && 'пушок',
    l.variegation !== 'none' && 'варієгатна',
    l.crest && 'гребінчаста',
  ]
    .filter(Boolean)
    .join(', ')
}

function PickParent({ title, list, value, onPick }: { title: string; list: Plant[]; value: string; onPick: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{title}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {list.map((p) => (
          <button key={p.id} type="button" aria-pressed={value === p.id} onClick={() => onPick(p.id)} className={`rounded-2xl border-2 p-1.5 text-xs leading-tight font-bold ${value === p.id ? 'border-brand-600 bg-brand-100' : 'border-sand-200 bg-sand-50 hover:border-brand-500'}`}>
            <PlantArt look={p.breed.look} seed={seedOf(p.id)} pot={p.pot} condition={{ bloom: true }} className="mx-auto w-16" />
            {p.breed.name}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function BreedingTab({ game, act, onChoose, onBuyBrush }: { game: GameState; act: Act; onChoose: (id: string) => void; onBuyBrush: () => void }) {
  const flowers = game.plants.filter((p) => blooming(game, p))
  const [motherId, setMother] = useState('')
  const [fatherId, setFather] = useState('')
  const mother = flowers.find((p) => p.id === motherId)
  // Тато — квітуча рослина або та, з якої пилок зібрали не більш як тиждень тому
  const fathers = mother ? fathersFor(game, mother) : []
  const father = fathers.find((p) => p.id === fatherId)
  const ok = mother && father && canCross(mother.breed, father.breed)
  // Приклади — з окремим зерном: вони не підказують, що саме виросте
  const examples = useMemo(() => {
    if (!mother || !father || !canCross(mother.breed, father.breed)) return []
    const s = { rng: seedOf(mother.id + father.id) }
    return Array.from({ length: 4 }, () => seedling(s, mother.breed, father.breed))
  }, [mother, father])
  const pods = game.plants.filter((p) => p.pods && !p.dead)
  const trays = game.plants.filter((p) => p.stage === 'seedling' && !p.dead)

  return (
    <div className="space-y-7">
      <section className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-4 sm:p-5">
        <p className="mb-4 leading-snug">{B.how}</p>
        {!game.devices.includes('brush') ? (
          <div className="flex flex-wrap items-center gap-3">
            <ItemArt id="brush" size={72} />
            <p className="min-w-0 flex-1 basis-40 font-bold">{B.buyBrush}</p>
            <Button onClick={onBuyBrush}>{T.problems.buy}</Button>
          </div>
        ) : flowers.length < 2 ? (
          <p className="text-sand-700">{flowers.length ? B.oneBloom : B.noBloom}</p>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              <PickParent title={B.mother} list={flowers} value={motherId} onPick={setMother} />
              <PickParent title={B.father} list={mother ? fathers : flowers.filter((p) => p.id !== motherId)} value={fatherId} onPick={setFather} />
            </div>
            {mother && father && !ok && <p className="mt-4 font-bold text-sunset-600">{B.tooFar}</p>}
            {ok && (
              <div className="mt-5">
                <p className="mb-2 font-bold">{B.preview}</p>
                <div className="grid grid-cols-4 gap-2">
                  {examples.map((b, i) => (
                    <PlantArt key={i} look={b.look} seed={i + 1} className="mx-auto w-full max-w-28" title={describe(b)} />
                  ))}
                </div>
                <Button className="mt-3 w-full sm:w-auto" onClick={() => act((s) => pollinate(s, mother.id, father.id))}>
                  {B.cross}
                  <Stock id="pollen" value={1} name={T.pollen} />
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      {(pods.length > 0 || game.seeds.length > 0 || trays.length > 0) && (
        <ul className="grid gap-2 md:grid-cols-2">
          {pods.map((p) => (
            <li key={p.id} className="rounded-2xl border-2 border-sand-200 bg-sand-50 p-3 text-sm">
              <strong className="block text-base">{B.pods}</strong>
              {p.breed.name} × {p.pods!.father.name}
              <span className="block text-sand-700">{p.pods!.readyDay > game.day ? `${T.podsIn} ${p.pods!.readyDay - game.day}` : T.podsReady}</span>
            </li>
          ))}
          {game.seeds.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 rounded-2xl border-2 border-brand-500 bg-brand-50 p-3 text-sm">
              <span className="min-w-0">
                <strong className="block text-base">{B.seeds}</strong>
                {s.mother.name} × {s.father.name}
              </span>
              <Button onClick={() => act((g) => sow(g, s.id))}>{B.sow}</Button>
            </li>
          ))}
          {trays.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-3 text-sm">
              <span className="min-w-0">
                <strong className="block text-base">{broodReady(p) ? B.ready : B.trays}</strong>
                {p.breed.parents?.join(' × ')}
              </span>
              {broodReady(p) ? <Button onClick={() => onChoose(p.id)}>{T.chooseSeedlings}</Button> : <strong>{Math.round(p.growth * 100)}%</strong>}
            </li>
          ))}
        </ul>
      )}

      <section>
        <h2 className="mb-2 font-display text-xl font-extrabold text-brand-600">{B.cultivars}</h2>
        {game.cultivars.length === 0 ? (
          <p className="text-sand-700">{B.noCultivars}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {game.cultivars.map((c, i) => (
              <li key={`${c.name}${i}`} className="rounded-2xl border-2 border-sand-200 bg-sand-50 p-3 text-center text-sm">
                <PlantArt look={c.look} seed={seedOf(c.name)} pot="ceramic" className="mx-auto w-24" />
                <strong className="block leading-tight">{c.name}</strong>
                <span className="mt-1 block text-xs leading-tight text-sand-700">{c.parents.join(' × ')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Вибір сіянців: у кожного своя суміш ознак батьків; вибраним можна дати назву сорту */
export function SeedlingPicker({ game, tray, act, onDone }: { game: GameState; tray: Plant; act: Act; onDone: () => void }) {
  const [names, setNames] = useState<Record<number, string>>({})
  const chosen = Object.keys(names).map(Number)
  // Місце самого лотка теж звільниться
  const room = game.shelves.length * SLOTS - game.plants.length + 1
  const toggle = (i: number) => {
    if (i in names) setNames(Object.fromEntries(Object.entries(names).filter(([k]) => Number(k) !== i)))
    else if (chosen.length < room) setNames({ ...names, [i]: '' })
  }
  return (
    <section className="rounded-3xl border-2 border-brand-500 bg-sand-50 p-4 sm:p-6">
      <h2 className="font-display text-2xl font-extrabold text-brand-600">{B.pickTitle}</h2>
      <p className="mt-1 text-sm text-sand-700">{tray.breed.parents?.join(' × ')}</p>
      <p className="mt-2 leading-snug">
        {B.pickHint} <strong>{freeSlot(game) || room === 1 ? room : 1}</strong>
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {(tray.brood ?? []).map((b, i) => {
          const on = i in names
          return (
            <li key={i} className={`flex flex-col rounded-2xl border-2 p-3 ${on ? 'border-brand-600 bg-brand-50' : 'border-sand-200'}`}>
              <button type="button" aria-pressed={on} onClick={() => toggle(i)} className="relative flex-1 text-left text-sm leading-snug">
                <PlantArt look={b.look} seed={i + 1} className="mx-auto w-full max-w-36" />
                {describe(b)}
                {on && (
                  <span className="absolute top-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sand-50">
                    <Check size={16} strokeWidth={3} aria-hidden />
                  </span>
                )}
              </button>
              {on && <Input label={B.name} maxLength={40} value={names[i]} onChange={(e) => setNames({ ...names, [i]: e.target.value })} className="mt-2" />}
            </li>
          )
        })}
      </ul>
      <Button
        className="mt-4 w-full sm:w-auto"
        variant={chosen.length ? 'primary' : 'secondary'}
        onClick={() => {
          act((s) => keepSeedlings(s, tray.id, chosen.map((index) => ({ index, name: names[index] }))))
          onDone()
        }}
      >
        {chosen.length ? B.keep : B.keepNone}
      </Button>
    </section>
  )
}
