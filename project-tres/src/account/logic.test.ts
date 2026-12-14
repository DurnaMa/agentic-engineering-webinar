import { describe, expect, it } from 'vitest'
import { MemoryAccountService } from './memoryAccountService'
import { completeStats, totalStats, winRate } from './stats'
import { validateDisplayName, validateEmail, validatePassword } from './validation'

describe('validation', () => {
  it('requires a plausible e-mail address', () => {
    expect(validateEmail('kim@example.org')).toBeNull()
    expect(validateEmail('kim@example')).not.toBeNull()
  })

  it('requires at least 8 password characters', () => {
    expect(validatePassword('1234567')).not.toBeNull()
    expect(validatePassword('12345678')).toBeNull()
  })

  it('allows 3–20 letters, digits or underscores as display name', () => {
    expect(validateDisplayName('Kim_42')).toBeNull()
    expect(validateDisplayName('ab')).not.toBeNull()
    expect(validateDisplayName('a'.repeat(21))).not.toBeNull()
    expect(validateDisplayName('Kim Lee')).not.toBeNull()
  })
})

describe('stats helpers', () => {
  it('rounds the win rate and has none without games', () => {
    expect(winRate(3, 2)).toBe(67)
    expect(winRate(0, 0)).toBeNull()
  })

  it('always lists all difficulties and sums them up', () => {
    const perDifficulty = completeStats([{ difficulty: 'hard', played: 4, won: 1 }])
    expect(perDifficulty.map((row) => row.difficulty)).toEqual([
      'easy',
      'medium',
      'hard',
      'multiplayer',
    ])
    expect(totalStats({ perDifficulty, currentStreak: 0, bestStreak: 0 })).toEqual({
      played: 4,
      won: 1,
    })
  })
})

describe('MemoryAccountService', () => {
  const signedUp = async () => {
    const service = new MemoryAccountService()
    await service.signUp({ email: 'kim@example.org', password: 'geheim123', displayName: 'Kim' })
    return service
  }

  it('counts rounds per difficulty and tracks win streaks', async () => {
    const service = await signedUp()
    await service.recordResult({ difficulty: 'easy', won: true })
    await service.recordResult({ difficulty: 'hard', won: true })
    await service.recordResult({ difficulty: 'hard', won: false })
    await service.recordResult({ difficulty: 'hard', won: true })
    const stats = await service.loadStats()
    expect(stats.perDifficulty).toEqual([
      { difficulty: 'easy', played: 1, won: 1 },
      { difficulty: 'medium', played: 0, won: 0 },
      { difficulty: 'hard', played: 3, won: 2 },
      { difficulty: 'multiplayer', played: 0, won: 0 },
    ])
    expect(stats).toMatchObject({ currentStreak: 1, bestStreak: 2 })
  })

  it('rejects taken display names regardless of case', async () => {
    const service = await signedUp()
    await expect(
      service.signUp({ email: 'other@example.org', password: 'geheim123', displayName: 'kim' }),
    ).rejects.toMatchObject({ code: 'display-name-taken' })
  })

  it('needs a confirmed e-mail when confirmation is required', async () => {
    const service = new MemoryAccountService(true)
    const input = { email: 'kim@example.org', password: 'geheim123', displayName: 'Kim' }
    expect(await service.signUp(input)).toBe('confirmation-required')
    await expect(service.signIn(input.email, input.password)).rejects.toMatchObject({
      code: 'email-not-confirmed',
    })
    service.confirmEmail(input.email)
    await service.signIn(input.email, input.password)
    expect(await service.getCurrentProfile()).toMatchObject({ displayName: 'Kim' })
  })
})
