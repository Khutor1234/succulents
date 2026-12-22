import { blooming, canSell, ill, isHospital, SOIL_RECIPE, SUPPLY_SHOP, thirsty, treatWait, type Cure } from './actions'
import { problems } from './advice'
import { CURED, PEST_INFO, TREAT_EVERY, WET } from './biology'
import { atRisk } from './quarantine'
import { dryIn, levelOf } from './sim'
import type { GameState, PestId, Plant } from './types'
import { demandBonus, saleQuote } from './value'
import { litresFor, soilState, waterLeft, type SoilState } from './water'

/**
 * План лікування для екрана (прохання власниці: «зрозуміліше, скільки і чим»): що за біда, скільки її лишилось,
 * чим лікувати, скільки разів і через скільки днів, чого не робити й що зробити просто зараз.
 * Кожна правильна обробка зменшує шкідника на силу засобу; до наступної (TREAT_EVERY) нових не більшає.
 */
export interface CureOption {
  how: Cure | 'repot'
  /** Наскільки зменшує за раз, 0…1 */
  power: number
  /** Є вдома (або нічого не треба: вода, руки) */
  have: boolean
  /** Нічого не коштує (вода з бочки, руки) */
  free: boolean
  /** Ще не продається: з якого рівня */
  locked?: number
  /** Скільки коштує пакунок, якщо треба купити */
  price: number
  /** Скільки обробок ще треба (оцінка) */
  times: number
  /** Через скільки днів повторювати */
  every: number
  /** Скільки днів чекати, щоб повторити цей засіб (0 — можна зараз) */
  wait: number
  /** Ключ примітки в CURE_NOTE (texts.ts) */
  note?: 'farina' | 'water' | 'systemic' | 'soil'
}
/** Чого не робити: ключі AVOID у texts.ts */
export type AvoidKey = 'water' | 'waterRot' | 'feed' | 'neighbours' | 'soapFarina'
export type NextStep =
  | { do: 'treat' | 'buy'; how: Cure | 'repot' }
  | { do: 'wait'; days: number; how: Cure | 'repot' }
  | { do: 'dry'; days: number }
  | { do: 'repot' | 'behead' | 'inspect' | 'none' }
export interface CurePlan {
  /** pest — шкідник чи хвороба; rot — гниль від води; hidden — слабшає без видимої причини; none — здорова */
  kind: 'pest' | 'rot' | 'hidden' | 'none'
  pest: PestId | null
  /** Скільки біди зараз, 0…1 (для гнилі — p.rot) */
  level: number
  /** Скільки вже подолано від моменту, коли помітили, 0…1 */
  progress: number
  /** up — більшає щодня, paused — після обробки не росте, down — щойно оброблено */
  trend: 'up' | 'paused' | 'down'
  /** До якого рівня треба довести: нижче — вилікувано */
  goal: number
  cures: CureOption[]
  avoid: AvoidKey[]
  next: NextStep
  /** У лікарні (нікого не заразить) */
  isolated: boolean
  /** Скільки здорових стоять поруч і можуть заразитись */
  risk: number
  /** Варто відсадити (поруч здорові, а є лікарня чи її вже можна купити) */
  isolate: boolean
}

const timesFor = (level: number, power: number) => (power <= 0 ? 99 : Math.max(1, Math.ceil(Math.log(CURED / Math.max(level, CURED * 1.01)) / Math.log(1 - power))))
const WET_LOVERS: PestId[] = ['fungusGnat', 'botrytis', 'slug']
const SAP_SUCKERS: PestId[] = ['aphid', 'mealybug', 'whitefly', 'scale']

export function curePlan(s: GameState, p: Plant): CurePlan {
  const isolated = isHospital(s, p.shelf)
  const risk = isolated ? 0 : atRisk(s, p).length
  const level = levelOf(s.xp)
  const base = { isolated, risk, goal: CURED, isolate: risk > 0 && !!p.pest?.seen }
  if (p.pest?.seen) {
    const pest = p.pest
    const info = PEST_INFO[pest.id]
    const cures: CureOption[] = Object.entries(info.cure).map(([key, power = 0]) => {
      const how = key as Cure | 'repot'
      const free = how === 'rinse' || how === 'pickOff'
      const supply = how === 'repot' || free ? null : SUPPLY_SHOP[how as keyof typeof SUPPLY_SHOP]
      const have = how === 'repot' ? SOIL_RECIPE.mix.every((x) => (s.supplies[x] ?? 0) > 0) : free ? how !== 'rinse' || waterLeft(s) >= 0.5 : (s.supplies[how as keyof typeof s.supplies] ?? 0) > 0
      const note: CureOption['note'] = how === 'soap' && p.breed.look.farina >= 2 ? 'farina' : how === 'rinse' ? 'water' : how === 'systemic' ? 'systemic' : how === 'repot' ? 'soil' : undefined
      return {
        how, power, have, free, price: supply?.price ?? 0, times: timesFor(pest.level, power), every: TREAT_EVERY[how],
        wait: how === 'repot' ? (pest.last === 'repot' ? treatWait(s, p) : 0) : treatWait(s, p),
        ...(supply && supply.level > level && { locked: supply.level }), ...(note && { note }),
      }
    })
    const score = (c: CureOption) => c.power + (c.have ? 0.3 : 0) - (c.locked ? 2 : 0) - (c.wait ? 1 : 0)
    cures.sort((a, b) => score(b) - score(a))
    const avoid: AvoidKey[] = []
    if (WET_LOVERS.includes(pest.id) || pest.id === 'rootMealybug') avoid.push('water')
    if (SAP_SUCKERS.includes(pest.id)) avoid.push('feed')
    if (p.breed.look.farina >= 2 && info.cure.soap) avoid.push('soapFarina')
    if (risk) avoid.push('neighbours')
    const ready = cures.find((c) => !c.locked && c.have && !c.wait)
    const buy = cures.find((c) => !c.locked && !c.have && !c.wait)
    const soonest = cures.filter((c) => !c.locked).sort((a, b) => a.wait - b.wait)[0]
    // Спершу те, що є вдома; немає — купити найдієвіше; усе щойно використано — чекати
    const next: NextStep = ready ? { do: 'treat', how: ready.how } : buy ? { do: 'buy', how: buy.how } : soonest ? { do: 'wait', days: soonest.wait, how: soonest.how } : { do: 'none' }
    const treatedToday = pest.treated === s.day
    return {
      ...base, kind: 'pest', pest: pest.id, level: pest.level,
      progress: pest.first ? Math.max(0, Math.min(1, 1 - (pest.level - CURED) / Math.max(1e-6, pest.first - CURED))) : 0,
      trend: treatedToday ? 'down' : pest.next !== undefined && s.day < pest.next ? 'paused' : 'up',
      cures, avoid, next,
    }
  }
  if (p.rot > 0.12 && p.stage !== 'leaf') {
    const avoid: AvoidKey[] = ['waterRot']
    // Ледь почалась і ґрунт сухий — мине сама; запущена — пересадити, а гниле стебло — зрізати верхівку
    const dry = p.soil <= WET && p.soggyDays === 0
    const next: NextStep = p.rot < 0.35 && dry ? { do: 'dry', days: Math.ceil((p.rot - 0.12) / 0.01) } : p.rot < 0.45 ? { do: 'repot' } : { do: 'behead' }
    return { ...base, kind: 'rot', pest: null, level: p.rot, progress: 0, trend: p.rot > 0.35 || !dry ? 'up' : 'down', goal: 0.12, cures: [], avoid, next }
  }
  if (!p.dead && (p.stage === 'young' || p.stage === 'adult') && p.health < 55 && p.hydration > 0.35)
    return { ...base, kind: 'hidden', pest: null, level: 0, progress: 0, trend: 'up', cures: [], avoid: [], next: { do: 'inspect' } }
  return { ...base, kind: 'none', pest: null, level: 0, progress: 0, trend: 'paused', cures: [], avoid: [], next: { do: 'none' } }
}

/**
 * Коротко про рослину — для списку й сортування в теплиці.
 * verdict поливу: water — час, wait — ще волого, full — сухо, але в листі є запас, callus — зріз підсихає, rot — не поливати.
 */
export interface PlantStatus {
  soil: SoilState
  water: 'water' | 'wait' | 'full' | 'callus' | 'rot'
  /** Скільки води піде на полив, л */
  litres: number
  /** Через скільки днів ґрунт висохне */
  dryIn: number
  pest: PestId | null
  pestLevel: number
  rot: number
  health: number
  ill: boolean
  /** Можна продати зараз */
  sellable: boolean
  /** Доросла, підросла й здорова — найкращий час продати */
  ready: boolean
  value: number
  /** Сьогодні на неї попит (+%) */
  demand: number
  problems: number
  blooming: boolean
  isolated: boolean
}
export function plantStatus(s: GameState, p: Plant): PlantStatus {
  const sickNow = ill(p)
  const water: PlantStatus['water'] =
    p.rot > 0.12 && p.stage !== 'leaf' ? 'rot' : s.day < p.callusUntil ? 'callus' : thirsty(s, p) ? 'water' : p.soil < 0.05 ? 'full' : 'wait'
  return {
    soil: soilState(p), water, litres: litresFor(p), dryIn: p.soil < 0.05 ? 0 : dryIn(s, p),
    pest: p.pest?.seen ? p.pest.id : null, pestLevel: p.pest?.seen ? p.pest.level : 0, rot: p.rot, health: Math.round(p.health), ill: sickNow,
    sellable: canSell(p) && !sickNow, ready: p.stage === 'adult' && p.growth >= 0.5 && !sickNow && p.stretch < 0.4,
    value: canSell(p) ? saleQuote(s, p).price : 0, demand: Math.round(demandBonus(s, p) * 100), problems: problems(s, p).length,
    blooming: blooming(s, p), isolated: isHospital(s, p.shelf),
  }
}
