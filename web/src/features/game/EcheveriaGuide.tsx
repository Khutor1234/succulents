import { ArrowLeft, Check, LockKeyhole, Search } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import data from './data/echeverias.json'
import { colourOf } from './engine/colour'
import { shopPlantByName, SHOP_PLANTS } from './engine/plants'
import { rarityOfPrice } from './engine/rarity'
import { levelOf } from './engine/sim'
import type { GameState } from './engine/types'
import { isOpen, unlockLevel } from './engine/unlock'
import { CARE, GROUPS } from './guideEcheveria'
import type { GamePlant } from './look'
import { PlantArt } from './PlantArt'
import { RarityBadge } from './Rarity'
import { LEAF_NAME, T } from './texts'
import { seedOf } from './view'

interface Card {
  text?: string
  habitat?: string
  breeder?: string
  aliases?: string[]
  /** Звідки звичайна версія форми */
  base?: { origin?: string; parents?: string[]; habitat?: string; breeder?: string }
}
const CARDS = data as Record<string, Card>
const E = T.echeverias
const ALL = SHOP_PLANTS.filter((p) => p.genus === 'Echeveria').sort((a, b) => a.name.replace(/'/g, '').localeCompare(b.name.replace(/'/g, '')))
const plain = (s: string) => s.toLowerCase().replace(/['’‘"]/g, '')
const SEARCH = new Map(ALL.map((p) => [p.id, plain([p.name, ...(CARDS[p.id]?.aliases ?? []), ...p.parents].join(' '))]))
const short = (name: string) => name.replace(/^Echeveria /, '')

/** Довідник ехеверій: як доглядати, які бувають і картка кожної з магазину. Вантажиться, лише коли відкрили */
export default function EcheveriaGuide({ game }: { game: GameState }) {
  const [group, setGroup] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const level = levelOf(game.xp)
  const chosen = GROUPS.find((g) => g.id === group)
  const list = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean)
    return ALL.filter((p) => (!chosen || chosen.test(p)) && words.every((w) => SEARCH.get(p.id)!.includes(w)))
  }, [chosen, query])
  const shown = ALL.find((p) => p.id === openId)
  /** Де був список: після «Усі ехеверії» — на те саме місце */
  const place = useRef(0)
  const scroller = () => top.current?.closest('.overflow-y-auto')
  const show = (id: string | null) => {
    if (!openId) place.current = scroller()?.scrollTop ?? 0
    setOpenId(id)
  }
  useLayoutEffect(() => {
    const el = scroller()
    if (el) el.scrollTop = openId ? 0 : place.current
  }, [openId])

  if (shown)
    return (
      <div ref={top}>
        <button type="button" onClick={() => show(null)} className="mb-3 flex min-h-11 items-center gap-2 rounded-xl px-2 font-bold text-brand-600 hover:bg-sand-200">
          <ArrowLeft size={18} strokeWidth={2.5} aria-hidden />
          {E.all}
        </button>
        <PlantPage p={shown} game={game} level={level} onOpen={show} />
      </div>
    )
  return (
    <div ref={top}>
      <details className="group mb-4 rounded-2xl border-2 border-sand-200 bg-sand-50">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 font-bold">{E.care}</summary>
        <ul className="grid gap-x-6 gap-y-4 px-4 pt-1 pb-4 md:grid-cols-2">
          {CARE.map((x) => (
            <li key={x.title} className="text-sm leading-snug">
              <h3 className="text-base font-bold">{x.title}</h3>
              {x.text} <SourceLink {...x} />
            </li>
          ))}
        </ul>
      </details>

      <div className="relative mb-3">
        <Search size={18} strokeWidth={2.5} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sand-700" aria-hidden />
        <input type="search" aria-label={E.search} placeholder={E.search} value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-sand-300 bg-sand-50 pr-3 pl-10 text-base" />
      </div>
      <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap">
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={g.id === group} onClick={() => setGroup(g.id === group ? null : g.id)} className={`min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold ${g.id === group ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 hover:bg-sand-300'}`}>
            {g.name}
          </button>
        ))}
      </div>
      {chosen && (
        <p className="mb-4 rounded-2xl bg-brand-50 p-4 text-sm leading-snug">
          {chosen.text} {chosen.url && <SourceLink source={chosen.source!} url={chosen.url} />}
        </p>
      )}
      <p className="mb-2 text-sm text-sand-700">
        {E.found}: {list.length}
      </p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {list.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => show(p.id)} className="flex h-full w-full flex-col rounded-2xl border-2 border-sand-200 bg-sand-50 p-2 text-left text-sm leading-tight font-bold hover:border-brand-500">
              <LazyArt p={p} />
              <span className="mt-1.5 flex-1">{short(p.name)}</span>
              <Status p={p} game={game} level={level} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const SourceLink = ({ source, url }: { source: string; url: string }) => (
  <a href={url} target="_blank" rel="noreferrer" className="font-bold text-brand-600 hover:underline">
    {source}
  </a>
)

function Status({ p, game, level }: { p: GamePlant; game: GameState; level: number }) {
  if (game.album.includes(p.id))
    return (
      <span className="mt-1 flex items-center gap-1 text-xs text-brand-600">
        <Check size={14} strokeWidth={3} aria-hidden />
        {E.inAlbum}
      </span>
    )
  if (isOpen(game, level, p.id)) return null
  return (
    <span className="mt-1 flex items-center gap-1 text-xs font-medium text-sand-700">
      <LockKeyhole size={13} strokeWidth={2.5} aria-hidden />
      {E.fromLevel} {unlockLevel(p.id)}
    </span>
  )
}

/** Малюнок — лише коли картка близько до екрана: усіх двісті одразу не малюємо */
function LazyArt({ p }: { p: GamePlant }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' })
    watch.observe(ref.current!)
    return () => watch.disconnect()
  }, [])
  return (
    <span ref={ref} className="mx-auto block aspect-[6/7] w-28 max-w-full">
      {near && <PlantArt look={p.look} seed={seedOf(p.id)} pot="terracotta" className="w-full" />}
    </span>
  )
}

/** Картка однієї ехеверії: фото й малюнок, звідки вона, який має вигляд, хто від неї пішов */
function PlantPage({ p, game, level, onOpen }: { p: GamePlant; game: GameState; level: number; onOpen: (id: string) => void }) {
  const { t } = useTranslation()
  const colour = (hex: string) => t(`traits.colorNames.${colourOf(hex)}`).toLowerCase()
  const card = CARDS[p.id] ?? {}
  const { look: l } = p
  const habitat = card.habitat || card.base?.habitat
  const breeder = card.breeder || card.base?.breeder
  const family = ALL.filter((x) => x.parents.includes(p.name))
  const groups = GROUPS.filter((g) => g.id !== 'natural' && g.test(p))
  const features = [
    LEAF_NAME[l.leaf][0].toUpperCase() + LEAF_NAME[l.leaf].slice(1),
    `${E.colour}: ${colour(l.color)}`,
    l.edgeWidth > 0 && colourOf(l.edge) !== colourOf(l.color) && `${E.edge}: ${colour(l.edge)}`,
    `${E.sun}: ${colour(l.stress)}`,
    l.clumping && E.clumping,
  ].filter((x) => typeof x === 'string')
  return (
    <article className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-4 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="grid shrink-0 grid-cols-2 gap-3 self-start sm:w-64 sm:grid-cols-1">
          <img src={p.photo} alt={p.name} className="aspect-square w-full rounded-2xl bg-sand-200 object-cover" />
          <div className="flex items-center rounded-2xl bg-sand-100 p-3">
            <PlantArt look={l} seed={seedOf(p.id)} pot="terracotta" rarity={rarityOfPrice(p.price)} className="mx-auto w-full max-w-44" />
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-4 leading-relaxed">
          <div>
            <h3 className="font-display text-2xl leading-tight font-extrabold text-brand-600">{p.name}</h3>
            {card.aliases && (
              <p className="text-sm text-sand-700">
                {E.aliases}: {card.aliases.join(', ')}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <RarityBadge rarity={rarityOfPrice(p.price)} />
              <Status p={p} game={game} level={level} />
            </div>
          </div>
          {card.text && <p>{card.text}</p>}
          <ul className="flex flex-wrap gap-1.5 text-sm">
            {features.map((x) => (
              <li key={x} className="rounded-lg bg-sand-200 px-2.5 py-1">
                {x}
              </li>
            ))}
          </ul>
          <dl className="space-y-3 text-sm">
            <Fact title={E.origin}>
              {p.origin === 'natural' ? E.natural : p.parents.length ? (
                <>
                  {p.origin === 'hybrid' ? (p.parents.length > 1 ? E.hybrid : E.hybridOf) : E.cultivar}
                  <Names names={p.parents} onOpen={onOpen} />
                </>
              ) : p.origin === 'hybrid' ? E.hybridUnknown : E.cultivarUnknown}
            </Fact>
            {p.origin !== 'natural' && !!card.base?.parents?.length && (
              <Fact title={`${E.parentsOf} ${p.parents[0] ?? ''}`}>
                <Names names={card.base.parents} onOpen={onOpen} />
              </Fact>
            )}
            {habitat && <Fact title={E.habitat}>{habitat}</Fact>}
            {breeder && <Fact title={E.breeder}>{breeder}</Fact>}
            {family.length > 0 && (
              <Fact title={E.family}>
                <Names names={family.map((x) => x.name)} onOpen={onOpen} />
              </Fact>
            )}
          </dl>
          {groups.map((g) => (
            <p key={g.id} className="rounded-2xl bg-brand-50 p-3 text-sm leading-snug">
              <strong>{g.name}.</strong> {g.text} {g.url && <SourceLink source={g.source!} url={g.url} />}
            </p>
          ))}
          <Link to={`/product/${p.slug}`} className="inline-flex min-h-11 items-center font-bold text-brand-600 hover:underline">
            {E.toShop}
          </Link>
        </div>
      </div>
    </article>
  )
}

const Fact = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <dt className="font-bold">{title}</dt>
    <dd>{children}</dd>
  </div>
)
/** Імена рослин: ті, що є в довіднику, відкриваються */
const Names = ({ names, onOpen }: { names: string[]; onOpen: (id: string) => void }) => (
  <span className="mt-1 flex flex-wrap gap-1.5">
    {names.map((name) => {
      const known = shopPlantByName(name)
      return known?.genus === 'Echeveria' ? (
        <button key={name} type="button" onClick={() => onOpen(known.id)} className="min-h-9 rounded-lg border-2 border-brand-500 px-2.5 text-left font-bold text-brand-600 hover:bg-brand-50">
          {name}
        </button>
      ) : (
        <span key={name} className="flex min-h-9 items-center rounded-lg border-2 border-dashed border-sand-300 px-2.5">
          {name}
        </span>
      )
    })}
  </span>
)
