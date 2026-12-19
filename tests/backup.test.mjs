import assert from 'node:assert/strict'
import test from 'node:test'
import { act, departments, eventGame } from '../src/auction.ts'
import { readBackup } from '../src/backup.ts'

const encode = (game) =>
  JSON.stringify({ format: 'lwp-auction-v1', departments, game })

test('restoring a running auction applies an elapsed deadline only once', () => {
  const active = act(eventGame(), { type: 'start' }, 0)
  const game = act(active, { type: 'bid', team: 3, price: 60 }, 2000)
  const restored = readBackup(encode(game), 41000)
  assert.equal(restored.phase, 'sold')
  assert.equal(restored.history.length, 1)
  assert.equal(restored.history[0].bid.team, 3)
  assert.deepEqual(readBackup(encode(restored), 51000), restored)
})

test('a paused auction keeps its exact remaining time in a backup', () => {
  const game = act(
    act(eventGame(), { type: 'start' }, 0),
    { type: 'pause' },
    5300,
  )
  assert.deepEqual(readBackup(encode(game), 123456), game)
})

test('reject incompatible files and invalid teams, bids and players', () => {
  assert.throws(() => readBackup('{"game":{}}', 0))
  const game = eventGame()
  assert.throws(() => readBackup(encode({ ...game, teams: [] }), 0))
  assert.throws(() =>
    readBackup(encode({ ...game, queue: [{ name: 'x', dept: 999 }] }), 0),
  )
  assert.throws(() =>
    readBackup(encode({ ...game, bids: [{ team: 8, price: 20 }] }), 0),
  )
  assert.throws(() => readBackup(encode({ ...game, phase: 'sold' }), 0))
})

test('backup validation follows the number of teams for live bids and results', () => {
  const game = eventGame()
  game.teams.push({ name: 'Ice Caps', captain: 'Seventh Captain' })
  const active = act(game, { type: 'start' }, 0)
  const bidding = act(active, { type: 'bid', team: 6, price: 70 }, 500)
  const sold = act(bidding, { type: 'close' }, 1000)
  for (const state of [bidding, sold]) {
    assert.deepEqual(readBackup(encode(state), 1200), state)
    assert.throws(() =>
      readBackup(encode({ ...state, teams: game.teams.slice(0, -1) }), 1200),
    )
  }
})
