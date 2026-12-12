import type { PlantOrigin } from '../../lib/types'
import { splitAliases } from './productSchema'

/**
 * Рядок перевірки рослини з довідкових сайтів — так його читають «Виправлення» (походження, ареал, селекціонер).
 * Самі перевірки зберігає «Завдання Claude» (claudeTask.ts) в `originChecks`: cells — клітинки цих колонок:
 * назва, правильна назва, походження, батько 1, батько 2, ареал, селекціонер, інші назви, джерело, примітка, опис.
 */

export const ORIGIN_WORDS: Record<PlantOrigin, string> = { natural: 'природний вид', hybrid: 'гібрид', cultivar: 'відбір або мутація' }

export function parseOrigin(text: string): PlantOrigin | null | undefined {
  const s = text.trim().toLowerCase()
  if (!s) return undefined
  if (s.includes('природ') || s.includes('natural') || s.includes('species')) return 'natural'
  if (s.includes('відбір') || s.includes('мутац') || s.includes('cultivar') || s.includes('sport')) return 'cultivar'
  if (s.includes('гібрид') || s.includes('hybrid')) return 'hybrid'
  // «не знайдено», «?» — про рослину нічого не відомо
  return null
}

export interface CheckRow {
  /** Документ перевірки в базі (originChecks) — щоб її можна було видалити */
  checkId?: string
  name: string
  /** Як правильно записати назву (порожньо — і так правильно) */
  fixedName: string
  /** null — не знайдено інформації; undefined — колонка порожня */
  origin: PlantOrigin | null | undefined
  parents: string[]
  habitat: string
  breeder: string
  /** Інші назви, під якими рослину знають (синоніми, торгові назви) */
  aliases: string[]
  source: string
  note: string
  /** Запропонований опис рослини (порожньо — не пропонується) */
  description: string
}

/** Рядок перевірки з клітинок таблиці (так він і зберігається в базі — originChecks). */
export function rowFromCells([name, fixedName = '', origin = '', p1 = '', p2 = '', habitat = '', breeder = '', aliases = '', source = '', note = '', description = '']: string[]): CheckRow {
  return {
    name,
    fixedName,
    origin: parseOrigin(origin),
    parents: [p1, p2].filter(Boolean),
    habitat,
    breeder,
    aliases: splitAliases(aliases),
    source,
    note,
    description,
  }
}
