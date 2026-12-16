import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { card, filler, makeState } from '../game/testUtils'
import { CHOICE_THINK_MS } from '../pacing/botThinkTime'
import { DEFAULT_PACING, NO_FLIGHTS } from '../pacing/pacing'
import { DEFAULT_SETTINGS } from '../ui/settings'
import { GameScreen } from './GameScreen'

const renderGame = (state = makeState([[], filler(3), filler(3)]), pacing = NO_FLIGHTS) =>
  render(
    <GameScreen
      botCount={state.players.length - 1}
      settings={{ ...DEFAULT_SETTINGS, soundEnabled: false }}
      onSettingsChange={() => {}}
      onExit={() => {}}
      initialState={state}
      pacing={pacing}
    />,
  )

const topCardLabel = () =>
  screen.getByRole('img', { name: /Oberste Karte/ }).getAttribute('aria-label')

/** Longest a bot may think; waiting this long guarantees its move. */
const BOT_TURN_DELAY_MS = CHOICE_THINK_MS.max

afterEach(() => vi.useRealTimers())

describe('start screen', () => {
  it('starts a round with the chosen number of bots and 7 cards in hand', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: '3 Bots' }))
    await user.click(screen.getByRole('button', { name: 'Spiel starten' }))
    expect(
      within(screen.getByRole('list', { name: 'Gegner' })).getAllByRole('listitem'),
    ).toHaveLength(3)
    expect(screen.getByRole('list', { name: 'Deine Hand: 7 Karten' })).toBeInTheDocument()
  })

  it('shows the rules overlay', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Wie spielt man?' }))
    expect(screen.getByRole('heading', { name: 'Wie spielt man?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Verstanden' }))
    expect(screen.queryByRole('heading', { name: 'Wie spielt man?' })).not.toBeInTheDocument()
  })
})

describe('playing cards', () => {
  it('plays a fitting card and disables non-fitting ones', async () => {
    const user = userEvent.setup()
    renderGame(makeState([[card('red', 'number', 7), card('blue', 'number', 2)], filler(3)]))
    expect(screen.getByRole('button', { name: 'Indigo 2, passt nicht' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Koralle 7' }))
    expect(topCardLabel()).toBe('Oberste Karte: Koralle 7')
    expect(screen.getByText('Bot 1 ist dran …')).toBeInTheDocument()
  })

  it('asks for a colour when playing a wild card', async () => {
    const user = userEvent.setup()
    renderGame(makeState([[card('wild', 'wild'), card('blue', 'number', 2)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Farbwahl' }))
    await user.click(screen.getByRole('button', { name: /Petrol/ }))
    expect(screen.getByText(/Farbe: Petrol/)).toBeInTheDocument()
    expect(screen.getByText('Du legst Farbwahl und wählt Petrol.')).toBeInTheDocument()
  })

  it('offers only stacking or taking the penalty while a penalty is open', async () => {
    const user = userEvent.setup()
    const state = makeState([[card('red', 'number', 5), card('green', 'draw-two')], filler(3)], {
      discardPile: [card('red', 'draw-two')],
      pendingPenalty: 2,
    })
    renderGame(state)
    expect(screen.getByRole('button', { name: 'Koralle 5, passt nicht' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Petrol Zieh zwei' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Karte ziehen' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Strafe aufnehmen (2 Karten)' }))
    expect(screen.getByRole('list', { name: 'Deine Hand: 4 Karten' })).toBeInTheDocument()
  })

  it('lets the player keep a fitting drawn card', async () => {
    const user = userEvent.setup()
    const drawn = card('red', 'number', 1)
    renderGame(makeState([[card('blue', 'number', 2)], filler(3)], { drawPile: [drawn] }))
    await user.click(screen.getByRole('button', { name: 'Karte ziehen' }))
    expect(screen.getByRole('button', { name: 'Koralle 1, gerade gezogen' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Behalten' }))
    expect(screen.getByText('Bot 1 ist dran …')).toBeInTheDocument()
  })
})

describe('bots and round end', () => {
  it('lets the bot move after a delay and announces the winner', async () => {
    vi.useFakeTimers()
    const lastBotCard = card('red', 'number', 3)
    renderGame(makeState([filler(3), [lastBotCard]], { currentPlayerIndex: 1 }))
    expect(screen.getByText('Bot 1 ist dran …')).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(BOT_TURN_DELAY_MS))
    expect(screen.getByRole('heading', { name: 'Bot 1 gewinnt diese Runde.' })).toBeInTheDocument()
  })

  it('pauses bots while the rules are open', async () => {
    vi.useFakeTimers()
    renderGame(makeState([filler(3), [card('red', 'number', 3)]], { currentPlayerIndex: 1 }))
    act(() => screen.getByRole('button', { name: 'Wie spielt man?' }).click())
    await act(() => vi.advanceTimersByTimeAsync(BOT_TURN_DELAY_MS * 3))
    expect(screen.queryByText('Bot 1 gewinnt diese Runde.')).not.toBeInTheDocument()
  })

  it('starts a fresh round from the winner dialog', async () => {
    const user = userEvent.setup()
    renderGame(makeState([[card('red', 'number', 9)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Koralle 9' }))
    expect(screen.getByRole('heading', { name: 'Du hast gewonnen!' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Neue Runde' }))
    expect(screen.getByRole('list', { name: 'Deine Hand: 7 Karten' })).toBeInTheDocument()
  })
})

describe('"Tres!" call', () => {
  it('shows the call button after the second-to-last card and avoids the penalty', async () => {
    const user = userEvent.setup()
    renderGame(makeState([[card('red', 'number', 7), card('blue', 'number', 2)], filler(3)]))
    await user.click(screen.getByRole('button', { name: 'Koralle 7' }))
    const tresButton = screen.getByRole('button', { name: 'Tres!' })
    expect(tresButton).toHaveFocus()
    await user.click(tresButton)
    expect(screen.queryByRole('button', { name: 'Tres!' })).not.toBeInTheDocument()
    expect(screen.getByText(/Du rufst „Tres!“/)).toBeInTheDocument()
  })

  it('draws 2 penalty cards when the call is missed before the bot moves', async () => {
    vi.useFakeTimers()
    renderGame(makeState([[card('red', 'number', 7), card('blue', 'number', 2)], filler(3)]))
    act(() => screen.getByRole('button', { name: 'Koralle 7' }).click())
    await act(() => vi.advanceTimersByTimeAsync(BOT_TURN_DELAY_MS))
    expect(screen.getByRole('list', { name: 'Deine Hand: 3 Karten' })).toBeInTheDocument()
    expect(screen.getByText(/Du hast „Tres!“ vergessen und ziehst 2 Karten/)).toBeInTheDocument()
  })
})

describe('special card tooltips', () => {
  it('describes special cards for assistive technology', () => {
    renderGame(makeState([[card('red', 'skip'), card('blue', 'number', 2)], filler(3)]))
    expect(screen.getByRole('button', { name: 'Koralle Aussetzen' })).toHaveAccessibleDescription(
      'Der oder die Nächste setzt aus.',
    )
  })
})

describe('"Tres!" without time pressure', () => {
  it('can be called before playing the second-to-last card', async () => {
    vi.useFakeTimers()
    renderGame(makeState([[card('red', 'number', 7), card('blue', 'number', 2)], filler(3)]))
    act(() => screen.getByRole('button', { name: 'Tres!' }).click())
    expect(screen.getByRole('button', { name: 'Tres! gerufen ✓' })).toBeDisabled()
    act(() => screen.getByRole('button', { name: 'Koralle 7' }).click())
    await act(() => vi.advanceTimersByTimeAsync(BOT_TURN_DELAY_MS))
    expect(screen.getByRole('list', { name: 'Deine Hand: 1 Karte' })).toBeInTheDocument()
  })
})

describe('settings on the start screen', () => {
  afterEach(() => localStorage.clear())

  it('remembers difficulty and sound between visits', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    expect(screen.getByRole('radio', { name: 'Mittel' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'Schwer' }))
    await user.click(screen.getByRole('button', { name: /Sound an/ }))
    unmount()
    render(<App />)
    expect(screen.getByRole('radio', { name: 'Schwer' })).toBeChecked()
    expect(screen.getByRole('button', { name: /Sound aus/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await user.click(screen.getByRole('button', { name: 'Spiel starten' }))
    expect(screen.getByText('Bots: Schwer')).toBeInTheDocument()
  })
})

describe('card flights', () => {
  it('locks the hand while the cards are dealt', async () => {
    vi.useFakeTimers()
    renderGame(makeState([[card('red', 'number', 7)], filler(3)]), DEFAULT_PACING)
    expect(screen.getByRole('button', { name: 'Koralle 7, passt nicht' })).toBeDisabled()
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(screen.getByRole('button', { name: 'Koralle 7' })).toBeEnabled()
  })

  it('announces the winner only after the last card has landed', async () => {
    vi.useFakeTimers()
    renderGame(makeState([[card('red', 'number', 9)], filler(3)], { events: [] }), DEFAULT_PACING)
    act(() => screen.getByRole('button', { name: 'Koralle 9' }).click())
    expect(screen.queryByRole('heading', { name: 'Du hast gewonnen!' })).not.toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(DEFAULT_PACING.flightMs))
    expect(screen.getByRole('heading', { name: 'Du hast gewonnen!' })).toBeInTheDocument()
  })
})

describe('whose turn it is', () => {
  it('lets the draw pile glow only when you have to draw', () => {
    const { container, unmount } = renderGame(makeState([[card('blue', 'number', 2)], filler(3)]))
    expect(container.querySelector('.table__draw--highlighted')).toBeInTheDocument()
    unmount()
    const fitting = renderGame(makeState([[card('red', 'number', 2)], filler(3)]))
    expect(fitting.container.querySelector('.table__draw--highlighted')).not.toBeInTheDocument()
  })
})
