import { DIFFICULTIES } from '../game/bot'
import type { DifficultyStats, StatsSnapshot } from './types'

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
  return DIFFICULTIES.map(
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
