import { act, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { GameScreen } from '../components/GameScreen'
import { NO_FLIGHTS } from '../pacing/pacing'
import { card, filler, makeState } from '../game/testUtils'
import type { GameState } from '../game/types'
import { DEFAULT_SETTINGS } from '../ui/settings'
import { AccountProvider } from './AccountProvider'
import { MemoryAccountService } from './memoryAccountService'

const KIM = { email: 'kim@example.org', password: 'geheim123', displayName: 'Kim' }

const signedInService = async () => {
  const service = new MemoryAccountService()
  await service.signUp(KIM)
  return service
}

const renderGame = (service: MemoryAccountService, state: GameState, onExit = () => {}) =>
  render(
    <AccountProvider service={service}>
      <GameScreen
        botCount={state.players.length - 1}
        settings={{ ...DEFAULT_SETTINGS, difficulty: 'hard', soundEnabled: false }}
        onSettingsChange={() => {}}
        onExit={onExit}
        initialState={state}
        pacing={NO_FLIGHTS}
      />
    </AccountProvider>,
  )

const fillSignUp = async (user: UserEvent, values = KIM) => {
  await user.click(screen.getByRole('button', { name: 'Anmelden' }))
  await user.click(screen.getByRole('button', { name: 'Noch kein Account? Registrieren' }))
  await user.type(screen.getByLabelText('E-Mail'), values.email)
  await user.type(screen.getByLabelText('Anzeigename'), values.displayName)
  await user.type(screen.getByLabelText('Passwort'), values.password)
  await user.click(screen.getByRole('button', { name: 'Account erstellen' }))
}

describe('account entry point', () => {
  it('is hidden when no account backend is configured', () => {
    render(<App accountService={null} />)
    expect(screen.queryByRole('button', { name: /Anmelden/ })).not.toBeInTheDocument()
  })

  it('registers with a display name and shows it afterwards', async () => {
    const user = userEvent.setup()
    render(<App accountService={new MemoryAccountService()} />)
    await fillSignUp(user)
    expect(await screen.findByRole('button', { name: 'Mein Konto: Kim' })).toBeInTheDocument()
  })

  it('shows the privacy notice when registering', async () => {
    const user = userEvent.setup()
    render(<App accountService={new MemoryAccountService()} />)
    await user.click(screen.getByRole('button', { name: 'Anmelden' }))
    await user.click(screen.getByRole('button', { name: 'Noch kein Account? Registrieren' }))
    expect(screen.getByText(/Datenschutz:/)).toHaveTextContent('EU (Frankfurt)')
  })

  it('validates the form before sending anything', async () => {
    const user = userEvent.setup()
    const service = new MemoryAccountService()
    const signUp = vi.spyOn(service, 'signUp')
    render(<App accountService={service} />)
    await fillSignUp(user, { ...KIM, password: 'kurz' })
    expect(screen.getByRole('alert')).toHaveTextContent('mindestens 8 Zeichen')
    expect(signUp).not.toHaveBeenCalled()
  })

  it('asks to confirm the e-mail when the backend requires it', async () => {
    const user = userEvent.setup()
    render(<App accountService={new MemoryAccountService(true)} />)
    await fillSignUp(user)
    expect(await screen.findByText(/Bitte bestätige deine E-Mail-Adresse/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Mein Konto/ })).not.toBeInTheDocument()
  })

  it('reports wrong credentials', async () => {
    const user = userEvent.setup()
    render(<App accountService={new MemoryAccountService()} />)
    await user.click(screen.getByRole('button', { name: 'Anmelden' }))
    await user.type(screen.getByLabelText('E-Mail'), KIM.email)
    await user.type(screen.getByLabelText('Passwort'), KIM.password)
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Anmelden' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-Mail oder Passwort ist falsch.')
  })

  it('asks for a new password after a reset link', async () => {
    const user = userEvent.setup()
    const service = await signedInService()
    await service.signOut()
    render(<App accountService={service} />)
    act(() => service.startPasswordRecovery(KIM.email))
    await user.type(await screen.findByLabelText('Neues Passwort'), 'neuesPasswort')
    await user.type(screen.getByLabelText('Passwort wiederholen'), 'neuesPasswort')
    await user.click(screen.getByRole('button', { name: 'Passwort speichern' }))
    expect(await screen.findByText('Dein Passwort wurde geändert.')).toBeInTheDocument()
  })
})

describe('statistics', () => {
  it('records a won round and shows it in "Mein Konto"', async () => {
    const user = userEvent.setup()
    const service = await signedInService()
    renderGame(service, makeState([[card('red', 'number', 9)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Koralle 9' }))
    const winnerDialog = screen.getByRole('dialog', { name: 'Du hast gewonnen!' })
    await user.click(within(winnerDialog).getByRole('button', { name: 'Zum Startbildschirm' }))
    expect(await service.loadStats()).toMatchObject({ currentStreak: 1, bestStreak: 1 })

    await user.click(await screen.findByRole('button', { name: 'Mein Konto: Kim' }))
    const hardRow = await screen.findByRole('row', { name: /Schwer/ })
    expect(hardRow).toHaveTextContent('Schwer110100 %')
  })

  it('counts leaving a started round as a loss', async () => {
    const user = userEvent.setup()
    const service = await signedInService()
    renderGame(
      service,
      makeState([[card('red', 'number', 7), card('blue', 'number', 2)], filler(3)]),
    )
    await user.click(screen.getByRole('button', { name: 'Koralle 7' }))
    await user.click(screen.getByRole('button', { name: 'Zum Startbildschirm' }))
    await user.click(await screen.findByRole('button', { name: 'Mein Konto: Kim' }))
    expect(await screen.findByRole('row', { name: /Schwer/ })).toHaveTextContent('Schwer1010 %')
    const stats = await service.loadStats()
    expect(stats.perDifficulty.find((row) => row.difficulty === 'hard')).toMatchObject({
      played: 1,
      won: 0,
    })
  })

  it('does not count leaving before the first own move', async () => {
    const user = userEvent.setup()
    const service = await signedInService()
    renderGame(service, makeState([[card('red', 'number', 7)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Zum Startbildschirm' }))
    const stats = await service.loadStats()
    expect(stats.perDifficulty.every((row) => row.played === 0)).toBe(true)
  })

  it('shows a notice when saving fails and keeps the game running', async () => {
    const user = userEvent.setup()
    const service = await signedInService()
    vi.spyOn(service, 'recordResult').mockRejectedValue(new Error('offline'))
    renderGame(service, makeState([[card('red', 'number', 9)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Koralle 9' }))
    expect(
      await screen.findByText('Statistik konnte nicht gespeichert werden.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Du hast gewonnen!' })).toBeInTheDocument()
  })

  it('does not record rounds of guests', async () => {
    const user = userEvent.setup()
    const service = new MemoryAccountService()
    const record = vi.spyOn(service, 'recordResult')
    renderGame(service, makeState([[card('red', 'number', 9)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Koralle 9' }))
    expect(record).not.toHaveBeenCalled()
  })
})

describe('account management', () => {
  it('signs out', async () => {
    const user = userEvent.setup()
    render(<App accountService={await signedInService()} />)
    await user.click(await screen.findByRole('button', { name: 'Mein Konto: Kim' }))
    await user.click(screen.getByRole('button', { name: 'Abmelden' }))
    expect(await screen.findByRole('button', { name: 'Anmelden' })).toBeInTheDocument()
  })

  it('deletes the account after a confirmation', async () => {
    const user = userEvent.setup()
    const service = await signedInService()
    render(<App accountService={service} />)
    await user.click(await screen.findByRole('button', { name: 'Mein Konto: Kim' }))
    await user.click(screen.getByRole('button', { name: 'Account löschen' }))
    await user.click(screen.getByRole('button', { name: 'Endgültig löschen' }))
    expect(
      await screen.findByText('Dein Account und alle Daten wurden gelöscht.'),
    ).toBeInTheDocument()
    await expect(service.signIn(KIM.email, KIM.password)).rejects.toMatchObject({
      code: 'invalid-credentials',
    })
  })
})
