import { Check } from 'lucide-react'
import { Fragment } from 'react'
import { Button } from '../../shared/ui'
import { SHOP_PLANTS } from './engine/plants'
import { PlantArt } from './PlantArt'
import { Portrait } from './Portrait'
import { T } from './texts'

const pickBy = (test: (p: (typeof SHOP_PLANTS)[number]) => boolean) => SHOP_PLANTS.find(test)
const SAMPLES = [
  pickBy((p) => p.look.farina >= 2 && p.look.variegation === 'none' && p.look.growth === 'rosette'),
  pickBy((p) => p.look.variegation === 'margin' && p.look.growth === 'rosette'),
].filter((p) => !!p)

/** Перше знайомство з грою */
export function Intro({ onStart }: { onStart: () => void }) {
  return (
    <section className="mx-auto max-w-2xl rounded-3xl border-2 border-sand-200 bg-sand-50 p-6 text-center sm:p-9">
      <div className="mx-auto flex max-w-sm items-end justify-center">
        {SAMPLES.map((p, i) => (
          <Fragment key={p.id}>
            {i === 1 && <Portrait who="hero" size={132} className="mx-1" />}
            <PlantArt look={p.look} seed={i + 3} pot={i === 1 ? 'ceramic' : 'terracotta'} className="w-1/4" />
          </Fragment>
        ))}
      </div>
      <h1 className="mt-4 font-display text-3xl font-extrabold text-brand-600">{T.introTitle}</h1>
      <p className="mt-3 leading-relaxed">{T.intro}</p>
      <ul className="mx-auto mt-5 max-w-md space-y-2 text-left">
        {T.introPoints.map((x) => (
          <li key={x} className="flex gap-2">
            <Check size={20} strokeWidth={2.5} className="mt-0.5 shrink-0 text-brand-500" aria-hidden />
            {x}
          </li>
        ))}
      </ul>
      <Button className="mt-6 w-full sm:w-auto sm:px-10" onClick={onStart}>
        {T.start}
      </Button>
    </section>
  )
}
