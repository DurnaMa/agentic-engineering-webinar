// @vitest-environment node
import type { IncomingMessage } from 'node:http'
import { describe, expect, it } from 'vitest'
import { card, filler, makeState } from '../../src/game/testUtils'
import { Admission, clientIp, MAX_CONNECTIONS_PER_IP, tokenExpiry } from './admission'
import { cardsNeededForNextAction, secureShuffle, topUpDrawPile } from './secureDeck'

describe('secure deck', () => {
  it('shuffles without losing or duplicating cards', () => {
    const items = Array.from({ length: 108 }, (_, index) => index)
    const shuffled = secureShuffle(items)
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items)
    expect(shuffled).not.toEqual(items)
  })

  it('refills the draw pile from the discard pile before it can run empty', () => {
    const discard = [
      card('red', 'number', 1),
      card('blue', 'number', 2),
      card('green', 'number', 3),
    ]
    const state = makeState([filler(2), filler(2)], { drawPile: [], discardPile: discard })
    const next = topUpDrawPile(state)
    expect(next.discardPile).toEqual([discard[2]])
    expect(next.drawPile).toHaveLength(2)
    expect(next.drawPile.map((c) => c.id).sort()).toEqual([discard[0].id, discard[1].id].sort())
  })

  it('leaves a big enough draw pile alone', () => {
    const state = makeState([filler(2), filler(2)])
    expect(state.drawPile.length).toBeGreaterThanOrEqual(cardsNeededForNextAction(state))
    expect(topUpDrawPile(state)).toBe(state)
  })
})

const request = (remoteAddress: string, forwarded?: string) =>
  ({
    socket: { remoteAddress },
    headers: forwarded ? { 'x-forwarded-for': forwarded } : {},
  }) as unknown as IncomingMessage

describe('admission', () => {
  it('limits connections per IP and frees slots again', () => {
    const admission = new Admission()
    for (let i = 0; i < MAX_CONNECTIONS_PER_IP; i++) expect(admission.admit('1.2.3.4')).toBe(true)
    expect(admission.admit('1.2.3.4')).toBe(false)
    expect(admission.admit('5.6.7.8')).toBe(true)
    admission.release('1.2.3.4', false)
    expect(admission.admit('1.2.3.4')).toBe(true)
  })

  it('trusts X-Forwarded-For only behind our own proxy', () => {
    expect(clientIp(request('10.0.0.2', '9.9.9.9, 1.2.3.4'), false)).toBe('10.0.0.2')
    expect(clientIp(request('10.0.0.2', '9.9.9.9, 1.2.3.4'), true)).toBe('1.2.3.4')
  })

  it('reads the expiry of a token', () => {
    const payload = Buffer.from(JSON.stringify({ exp: 1_900_000_000 })).toString('base64url')
    expect(tokenExpiry(`header.${payload}.signature`)).toBe(1_900_000_000_000)
    expect(tokenExpiry('garbage')).toBeNull()
  })
})
