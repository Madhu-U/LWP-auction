import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from '../src/auction.ts'
import { readBackup } from '../src/backup.ts'
import { rosterGame } from './fixture.mjs'

const encode = (game) => JSON.stringify({ format: 'lwp-auction-v2', game })

test('restoring a running auction applies an elapsed deadline only once', () => {
  const active = act(rosterGame(), { type: 'start' }, 0)
  const game = act(active, { type: 'bid', team: 3, price: 60 }, 2000)
  const restored = readBackup(encode(game), 41000)
  assert.equal(restored.phase, 'sold')
  assert.equal(restored.history.length, 1)
  assert.equal(restored.history[0].bid.team, 3)
  assert.deepEqual(readBackup(encode(restored), 51000), restored)
})

test('a paused auction keeps its exact remaining time in a backup', () => {
  const game = act(
    act(rosterGame(), { type: 'start' }, 0),
    { type: 'pause' },
    5300,
  )
  assert.deepEqual(readBackup(encode(game), 123456), game)
})

test('reject incompatible files and invalid teams, bids and players', () => {
  assert.throws(() => readBackup('{"game":{}}', 0))
  const game = rosterGame()
  assert.throws(() => readBackup(encode({ ...game, teams: [] }), 0))
  assert.throws(() =>
    readBackup(encode({ ...game, queue: [{ name: 'x', dept: 999 }] }), 0),
  )
  assert.throws(() =>
    readBackup(encode({ ...game, bids: [{ team: 8, price: 20 }] }), 0),
  )
  assert.throws(() => readBackup(encode({ ...game, phase: 'sold' }), 0))
  assert.throws(() =>
    readBackup(
      JSON.stringify({
        format: 'lwp-auction-v1',
        departments: game.departments,
        game,
      }),
      0,
    ),
  )
  const { departments, ...noDepartments } = game
  assert.throws(() => readBackup(encode(noDepartments), 0))
  assert.throws(() => readBackup(encode({ ...game, departments: [] }), 0))
  assert.throws(() =>
    readBackup(
      encode({
        ...game,
        departments: [...departments.slice(0, 7), 'production'],
      }),
      0,
    ),
  )
  assert.throws(() =>
    readBackup(encode({ ...game, departments: departments.slice(0, 7) }), 0),
  )
})

test('renamed and added departments survive a backup', () => {
  const game = rosterGame()
  game.departments = ['Stagecraft', ...game.departments.slice(1), 'Guests']
  game.queue.push({ name: 'Guest One', dept: 8 })
  const sold = act(
    act(game, { type: 'start' }, 0),
    { type: 'bid', team: 2, price: 150 },
    100,
  )
  assert.deepEqual(readBackup(encode(sold), 200), sold)
})

test('backup validation follows the number of teams for live bids and results', () => {
  const game = rosterGame()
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
