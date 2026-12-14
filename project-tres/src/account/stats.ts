import { DIFFICULTIES } from '../game/bot'
import { DIFFICULTY_LABELS } from '../ui/settings'
import type { DifficultyStats, StatsCategory, StatsSnapshot } from './types'

export const STATS_CATEGORIES: readonly StatsCategory[] = [...DIFFICULTIES, 'multiplayer']

export const STATS_CATEGORY_LABELS: Record<StatsCategory, string> = {
  ...DIFFICULTY_LABELS,
  multiplayer: 'Mehrspieler',
}

export interface StatsRow {
  label: string
  played: number
  won: number
  /** Win rate in whole percent; null when nothing was played yet. */
  winRate: number | null
}

export function winRate(played: number, won: number): number | null {
  return played === 0 ? null : Math.round((won / played) * 100)
}

/** Fills in difficulties without games so the table always shows all three levels. */
export function completeStats(rows: DifficultyStats[]): DifficultyStats[] {
  return STATS_CATEGORIES.map(
    (difficulty) =>
      rows.find((row) => row.difficulty === difficulty) ?? { difficulty, played: 0, won: 0 },
  )
}

export function totalStats(snapshot: StatsSnapshot): { played: number; won: number } {
  return snapshot.perDifficulty.reduce(
    (sum, row) => ({ played: sum.played + row.played, won: sum.won + row.won }),
    { played: 0, won: 0 },
  )
}
