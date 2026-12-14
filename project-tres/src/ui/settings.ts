import { DEFAULT_DIFFICULTY, DIFFICULTIES, type Difficulty } from '../game/bot'

export interface Settings {
  difficulty: Difficulty
  soundEnabled: boolean
}

export const SETTINGS_STORAGE_KEY = 'tres.settings.v1'
export const DEFAULT_SETTINGS: Settings = { difficulty: DEFAULT_DIFFICULTY, soundEnabled: true }

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Leicht',
  medium: 'Mittel',
  hard: 'Schwer',
}

/** localStorage can be missing or throw (privacy mode, blocked storage); settings are optional. */
function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function isDifficulty(value: unknown): value is Difficulty {
  return DIFFICULTIES.includes(value as Difficulty)
}

/** Reads stored settings, falling back to defaults for anything missing or invalid. */
export function loadSettings(storage: Storage | null = getStorage()): Settings {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(SETTINGS_STORAGE_KEY) ?? 'null')
    const stored = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
    return {
      difficulty: isDifficulty(stored.difficulty) ? stored.difficulty : DEFAULT_SETTINGS.difficulty,
      soundEnabled:
        typeof stored.soundEnabled === 'boolean'
          ? stored.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: Settings, storage: Storage | null = getStorage()): void {
  try {
    storage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage full or blocked: the game works without remembered settings.
  }
}
