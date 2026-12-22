import type { PestId, PotId, Season, SoilId, SupplyId } from './types'

/**
 * Біологія гри в числах. Джерела — docs/game/research-*.md; де справжнього числа немає, там спрощення для гри
 * (теж позначено в тих файлах). Дні — ігрові.
 */
export const YEAR = 360
export const SEASON_DAYS = 90

/** Температура в теплиці без приладів, °C */
export const TEMPERATURE: Record<Season, number> = { spring: 19, summer: 30, autumn: 15, winter: 5 }
export const HEATER_MIN = 11
export const FAN_COOLING = 4
/** Нижче — мерзне, вище — рослина завмирає */
export const COLD = 4.5
export const HOT = 29

/** Природне світло 0…1 і скільки його дістається полицям: верхня — найсвітліша */
export const DAYLIGHT: Record<Season, number> = { spring: 0.8, summer: 1, autumn: 0.6, winter: 0.34 }
export const shelfLight = (shelf: number) => Math.max(0.55, 1 - shelf * 0.13)
export const LAMP_LIGHT = [0, 0.3, 0.5] as const
export const LIGHT_LOW = 0.48
export const LIGHT_GOOD = 0.65
export const LIGHT_BURN = 0.95
/** Скільки днів рослина звикає до яскравого місця */
export const ACCLIMATE = 10

/** Скільки води ґрунт втрачає за день (при 20 °C) */
export const DRYING: Record<SoilId, number> = { universal: 0.055, mix: 0.105, mineral: 0.15 }
export const POT_DRYING: Record<PotId, number> = { plastic: 1, ceramic: 1, terracotta: 1.35 }
/** Ґрунт мокрий, поки вологість вища за це; стільки днів мокрого корені терплять */
export const WET = 0.45
export const SOGGY_LIMIT = 7

/** Частка листків, що дають нову рослину */
export const LEAF_SUCCESS: Record<string, number> = {
  Echeveria: 0.65, Graptopetalum: 0.9, Graptoveria: 0.8, Graptosedum: 0.87, Pachyphytum: 0.75, Pachyveria: 0.72, Sedeveria: 0.78,
  Sedum: 0.85, Crassula: 0.8, Kalanchoe: 0.8, Portulacaria: 0.2, Cotyledon: 0.1, Sinocrassula: 0.8, Senecio: 0.3,
  Aeonium: 0.05, Agave: 0, Haworthia: 0.3, Dudleya: 0, Corpuscularia: 0, Graptophytum: 0.82, Pachysedum: 0.8,
}
/** Великі хвилясті ехеверії листком майже не розмножуються */
export const RUFFLED_LEAF = 0.15
export const leafOdds = (genus: string, ruffle: number) => Math.min(LEAF_SUCCESS[genus] ?? 0.5, ruffle >= 2 ? RUFFLED_LEAF : 1)
/** Листок варієгатної: більшість — звичайні, частина — зовсім без зеленого (гинуть), зрідка — варієгатна */
export const LEAF_VARIEGATED = { variegated: 0.1, albino: 0.15 }
/** Дітка чи верхівка варієгатної: майже завжди така сама, інколи «зеленіє» */
export const REVERT = { pup: 0.2, cutting: 0.05 }
/** Світла частина будь-якої рослини з'являється сама дуже рідко */
export const SPORT = 0.004
export const SEED_ODDS = { variegatedMother: 0.25, albinoFromVariegated: 0.2, sport: 0.006, crest: 0.004 }
export const COLD_VARIEGATED = ['#f4ecc4', '#f2dc84', '#f7d9d4', '#f6f3e4'] as const
/** Брудний ніж заносить гниль */
export const DIRTY_KNIFE_ROT = 0.3

/** Скільки днів триває кожна стадія за добрих умов */
export const STAGE_DAYS = { leaf: 45, seedling: 60, cutting: 24, young: 70, adult: 120 } as const
export const CALLUS_DAYS = 5
export const PODS_DAYS = 45
/** Запилення вдається не щоразу */
export const POLLINATION = 0.6
/**
 * Скільки днів зібраний пилок ще годиться (у холодильнику). Для ехеверій досліджень немає; охолоджений пилок
 * кукурудзи жив 6–7 днів проти 3 при кімнатній температурі (Communications Biology, 2025:
 * https://link.springer.com/10.1038/s42003-025-07864-9), садівники пишуть про тижні. Беремо обережно — тиждень.
 */
export const POLLEN_KEEP = 7
export const BLOOM_DAYS = 22

/** Близькі роди, що схрещуються між собою. Немає в списку — у грі не схрещується. */
export const GENUS_GROUP: Record<string, string> = {
  Echeveria: 'E', Graptopetalum: 'E', Graptoveria: 'E', Pachyphytum: 'E', Pachyveria: 'E', Sedeveria: 'E', Sedum: 'E', Graptosedum: 'E',
  Graptophytum: 'E', Pachysedum: 'E',
  Crassula: 'C', Kalanchoe: 'K', Aeonium: 'A', Cotyledon: 'Co',
}

export interface PestInfo {
  /** Наскільки швидко розмножується за день */
  speed: number
  /** Шкода здоров'ю за день на повному рівні */
  harm: number
  /** Коли любить з'являтись */
  likes: (c: { season: Season; temp: number; wet: boolean; fan: boolean; bloom: boolean }) => number
  /** Який засіб на скільки зменшує (0…1) за одну обробку */
  cure: Partial<Record<SupplyId | 'rinse' | 'repot' | 'pickOff', number>>
  /** Видно одразу чи лише з лупою / при пересадці */
  hidden?: 'roots' | 'tiny'
  /** Переходить на сусідів */
  spreads: number
}

export const PEST_INFO: Record<PestId, PestInfo> = {
  mealybug: { speed: 0.04, harm: 2.2, likes: (c) => (c.temp > 18 ? 1.4 : 0.7), cure: { alcohol: 0.6, soap: 0.5, systemic: 0.85, predators: 0.7 }, spreads: 0.05 },
  rootMealybug: { speed: 0.03, harm: 2, likes: (c) => (c.wet ? 0.4 : 0.9), cure: { systemic: 0.85, repot: 0.7 }, hidden: 'roots', spreads: 0.02 },
  aphid: { speed: 0.07, harm: 1.6, likes: (c) => (c.bloom ? 2.5 : 0.2), cure: { rinse: 0.6, soap: 0.8, systemic: 0.9, alcohol: 0.5 }, spreads: 0.06 },
  spiderMite: { speed: 0.07, harm: 2.6, likes: (c) => (c.temp > 25 && !c.wet ? 2 : 0.2), cure: { acaricide: 0.9, soap: 0.5, rinse: 0.35, predators: 0.8 }, hidden: 'tiny', spreads: 0.06 },
  scale: { speed: 0.025, harm: 1.8, likes: () => 0.5, cure: { pickOff: 0.55, alcohol: 0.4, soap: 0.3, systemic: 0.6 }, spreads: 0.03 },
  thrips: { speed: 0.05, harm: 1.8, likes: (c) => (c.season === 'summer' ? 1 : 0.4), cure: { systemic: 0.5, soap: 0.35 }, hidden: 'tiny', spreads: 0.05 },
  fungusGnat: { speed: 0.05, harm: 0.8, likes: (c) => (c.wet ? 2.2 : 0), cure: { bti: 0.85 }, spreads: 0.05 },
  slug: { speed: 0.02, harm: 2.4, likes: (c) => (c.wet && c.temp < 22 ? 0.8 : 0.1), cure: { pickOff: 0.9, slugBait: 0.9 }, spreads: 0.04 },
  whitefly: { speed: 0.05, harm: 1.2, likes: (c) => (c.temp > 22 && !c.fan ? 0.5 : 0.1), cure: { soap: 0.5, systemic: 0.8 }, spreads: 0.06 },
  weevil: { speed: 0.03, harm: 3, likes: (c) => (c.season === 'autumn' ? 0.5 : 0.1), cure: { repot: 0.8 }, hidden: 'roots', spreads: 0.01 },
  mildew: { speed: 0.045, harm: 1.6, likes: (c) => (!c.fan && c.temp < 24 ? 0.8 : 0.1), cure: { fungicide: 0.85 }, spreads: 0.05 },
  botrytis: { speed: 0.06, harm: 2.4, likes: (c) => (!c.fan && c.wet && c.temp < 18 ? 1.6 : 0), cure: { fungicide: 0.75, pickOff: 0.4 }, spreads: 0.05 },
}

/** Чим лікують: засіб із крамниці, змити водою, зняти вручну (пересадка — окрема дія) */
export type CureId = SupplyId | 'rinse' | 'pickOff'
/**
 * Через скільки днів повторювати обробку. Контактні засоби (мило, спирт, вода, руки) не мають залишкової дії й не
 * беруть яєць, тож повторюють, коли виведуться нові — раз на 4–7 днів (UConn IPM, «Insecticidal soaps»:
 * https://ipm.cahnr.uconn.edu/?p=13109; UC IPM, «Less toxic insecticides»: https://ipm.ucanr.edu/home-and-landscape/less-toxic-insecticides/;
 * червець — спирт ваткою й повтор, хвору відставити окремо: Iowa State, https://yardandgarden.extension.iastate.edu/article/2022/03/houseplant-pests-mealybugs). Кліщів — повтор за тиждень, бо яйця переживають
 * обробку (UC IPM, «Spider mites»: https://ipm.ucanr.edu/PMG/PESTNOTES/pn7405.html). Bti — кілька разів раз на ~5 днів
 * (UC IPM, «Fungus gnats»: https://ipm.ucanr.edu/PMG/PESTNOTES/pn7448.html). Системний засіб діє тижнями.
 * Сірка від борошнистої роси — раз на 7–14 днів (UC IPM, «Powdery mildew on ornamentals»: https://ipm.ucanr.edu/PMG/PESTNOTES/pn7493.html).
 * У грі: до цього дня шкідників не більшає (лишились яйця), той самий засіб раніше — марно.
 */
export const TREAT_EVERY: Record<CureId | 'repot', number> = {
  alcohol: 6, soap: 6, rinse: 3, pickOff: 3, acaricide: 7, bti: 5, slugBait: 7, fungicide: 7, systemic: 21, predators: 14, repot: 14,
  peat: 0, pumice: 0, perlite: 0, zeolite: 0, potTerracotta: 0, potCeramic: 0, fertilizer: 0,
}
/** Нижче — шкідника вже немає */
export const CURED = 0.06

/** Нічна температура надворі (подвір'я, сад), °C — помірний клімат України, середні мінімуми сезону; щодня ± кілька градусів */
export const OUTDOOR_LOW: Record<Season, number> = { spring: 4, summer: 14, autumn: 4, winter: -5 }
/** Шанс дощу (узимку — снігу) за день і скільки літрів збирає ринва з даху теплиці в бочку */
export const RAIN: Record<Season, number> = { spring: 0.28, summer: 0.16, autumn: 0.3, winter: 0.22 }
export const RAIN_LITRES = [1, 4] as const
