import { Lock } from 'lucide-react'
import { Link } from 'react-router'
import { SHOP_PLANTS } from './engine/plants'
import { PESTS, type GameState } from './engine/types'
import { FACTS } from './facts'
import { PEST_TEXT, T, TROUBLE_TEXT, type ProblemText } from './texts'

const G = T.guide
const PROBLEMS: [string, ProblemText][] = [...Object.entries(TROUBLE_TEXT), ...PESTS.map((id): [string, ProblemText] => [id, PEST_TEXT[id]])]

/** Довідник: альбом рослин магазину, хвороби й шкідники (відкриваються, коли трапились) і цікаві факти з джерелами */
export function GuideTab({ game }: { game: GameState }) {
  const album = SHOP_PLANTS.filter((p) => game.album.includes(p.id))
  const title = 'mb-1 font-display text-xl font-extrabold text-brand-600'
  return (
    <div className="space-y-8">
      <section>
        <h2 className={title}>{G.problems}</h2>
        <ul className="mt-2 grid gap-2 md:grid-cols-2">
          {PROBLEMS.map(([id, x]) =>
            game.met.includes(id) ? (
              <li key={id} className="rounded-2xl border-2 border-sand-200 bg-sand-50 p-4 text-sm leading-snug">
                <h3 className="mb-1 text-base font-bold">{x.name}</h3>
                <p>
                  <strong>{G.signs}:</strong> {x.signs}
                </p>
                <p>
                  <strong>{G.why}:</strong> {x.why}
                </p>
                <p>
                  <strong>{G.cure}:</strong> {x.cure}
                </p>
              </li>
            ) : (
              <li key={id} className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-sand-300 p-4 text-sm text-sand-700">
                <Lock size={16} strokeWidth={2.25} aria-hidden />
                {x.name} · {G.unknown.toLowerCase()}
              </li>
            ),
          )}
        </ul>
      </section>

      <section>
        <h2 className={title}>{G.facts}</h2>
        <ul className="mt-2 grid gap-2 md:grid-cols-2">
          {FACTS.map((f) => (
            <li key={f.text} className="rounded-2xl bg-brand-50 p-4 text-sm leading-snug">
              {f.text}{' '}
              <a href={f.url} target="_blank" rel="noreferrer" className="font-bold text-brand-600 hover:underline">
                {f.source}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className={title}>
          {G.album}: {album.length} / {SHOP_PLANTS.length}
        </h2>
        <p className="text-sm text-sand-700">{G.albumHint}</p>
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {album.map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.slug}`} className="group block text-xs leading-tight font-bold">
                <img src={p.photo} alt="" loading="lazy" className="mb-1 aspect-square w-full rounded-2xl bg-sand-200 object-cover" />
                <span className="group-hover:underline">{p.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
