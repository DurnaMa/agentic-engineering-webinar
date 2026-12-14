import { describe, expect, it } from 'vitest'
import { parseClientMessage } from './protocol'

const parse = (value: unknown) => parseClientMessage(JSON.stringify(value))

describe('parseClientMessage', () => {
  it('accepts well-formed messages', () => {
    expect(parse({ type: 'join-table', code: ' abc234 ' })).toEqual({
      type: 'join-table',
      code: 'ABC234',
    })
    expect(
      parse({
        type: 'action',
        action: { type: 'PLAY_CARD', cardId: 'red-7-a', chosenColor: 'blue' },
      }),
    ).toEqual({
      type: 'action',
      action: { type: 'PLAY_CARD', cardId: 'red-7-a', chosenColor: 'blue' },
    })
  })

  it('drops extra fields such as a forged seat', () => {
    expect(parse({ type: 'action', action: { type: 'DRAW_CARD', playerIndex: 3 } })).toEqual({
      type: 'action',
      action: { type: 'DRAW_CARD' },
    })
  })

  it('rejects malformed or unknown input', () => {
    expect(parseClientMessage('not json')).toBeNull()
    expect(parse(['auth'])).toBeNull()
    expect(parse({ type: 'hack' })).toBeNull()
    expect(parse({ type: 'join-table', code: 'O0O0O0' })).toBeNull()
    expect(parse({ type: 'create-table', difficulty: 'insane' })).toBeNull()
    expect(
      parse({ type: 'action', action: { type: 'PLAY_CARD', cardId: 'x', chosenColor: 'wild' } }),
    ).toBeNull()
    expect(parse({ type: 'action', action: { type: 'NEW_ROUND' } })).toBeNull()
    expect(parse({ type: 'auth', token: '' })).toBeNull()
  })
})
