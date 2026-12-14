import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, loadSettings, saveSettings, SETTINGS_STORAGE_KEY } from './settings'

afterEach(() => localStorage.clear())

describe('settings', () => {
  it('falls back to defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })

  it('round-trips stored settings', () => {
    saveSettings({ difficulty: 'hard', soundEnabled: false })
    expect(loadSettings()).toEqual({ difficulty: 'hard', soundEnabled: false })
  })

  it('ignores invalid or broken data', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, '{"difficulty":"godlike","soundEnabled":"yes"}')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    localStorage.setItem(SETTINGS_STORAGE_KEY, 'not json')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })

  it('works without storage', () => {
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(() => saveSettings(DEFAULT_SETTINGS, null)).not.toThrow()
  })
})
