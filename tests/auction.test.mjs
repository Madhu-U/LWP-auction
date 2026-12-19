import test from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  advance,
  eventGame,
  standings,
  newGame,
  resetAuction,
} from '../src/auction.ts'
import { rosterGame } from './fixture.mjs'

const start = (g) => act(g, { type: 'start' }, 0)
const bid = (g, team, price, t = 1) => act(g, { type: 'bid', team, price }, t)
const next = (g) => act(g, { type: 'next' }, 100)
const sell = (g, i) => next(bid(start(g), i, 150))
test('10 seconds for opening bids, then exactly 15 seconds to raise in tens', () => {
  let g = start(rosterGame())
  for (const invalid of [0, 15, 25, 160, Infinity])
    assert.equal(bid(g, 0, invalid), g)
  g = bid(g, 0, 80, 9999)
  assert.equal(bid(g, 0, 90, 9999), g)
  g = advance(g, 10000)
  assert.equal(g.phase, 'live')
  assert.equal(bid(g, 1, 110, 10001), g)
  g = bid(g, 1, 90, 24999)
  assert.equal(g.phase, 'live')
  g = bid(g, 2, 100, 25000)
  assert.equal(g.phase, 'sold')
  assert.deepEqual(g.history[0].bid, { team: 1, price: 90 })
  assert.equal(standings(g)[1].left, 910)
  assert.equal(advance(g, 50000), g)
})
test('pause, reload, undo and resume preserve remaining time', () => {
  let g = act(bid(start(rosterGame()), 0, 50), { type: 'pause' }, 9200)
  assert.equal(bid(g, 1, 60), g)
  g = act(JSON.parse(JSON.stringify(g)), { type: 'undoBid' }, 50000)
  assert.equal(g.bids.length, 0)
  g = act(g, { type: 'resume' }, 60000)
  assert.equal(advance(g, 60799).phase, 'opening')
  assert.equal(advance(g, 60800).phase, 'live')
  assert.equal(advance(g, 75800).phase, 'unsold')
})
test('cap closes immediately, undo restores player and points', () => {
  let g = bid(start(rosterGame()), 4, 150)
  assert.equal(g.phase, 'sold')
  assert.equal(standings(g)[4].left, 850)
  assert.deepEqual(act(g, { type: 'undoResult' }, 100), rosterGame())
})
test('sit out until counts equal, then allow all six again', () => {
  let g = sell(rosterGame(), 0)
  assert.equal(standings(g)[0].reason, 'Sitting out')
  assert.equal(bid(start(g), 0, 20).bids.length, 0)
  for (let i = 1; i < 6; i++) g = sell(g, i)
  assert.ok(standings(g).every((t) => !t.reason))
})
test('first picks for teams left out of a short department', () => {
  const g = rosterGame()
  let s = newGame(
    g.teams,
    [...g.queue.slice(0, 2), ...g.queue.slice(8, 14)],
    g.departments,
  )
  s = sell(sell(s, 0), 1)
  for (let i = 2; i < 6; i++) {
    assert.equal(standings(s)[0].reason, 'Waiting for first picks')
    s = sell(s, i)
  }
  assert.equal(standings(s)[0].reason, '')
  assert.equal(standings(s)[1].reason, '')
})
test('budget cap and exhausted teams do not deadlock the department', () => {
  const g = rosterGame()
  g.history = Array.from({ length: 7 }, (_, i) => ({
    name: 'Player ' + i,
    dept: 0,
    bid: { team: 2, price: i === 6 ? 80 : 150 },
  }))
  g.queue = g.queue.filter((p) => p.dept === 1)
  const s = start(g)
  assert.equal(bid(s, 2, 30), s)
  let t = next(advance(bid(s, 2, 20), 25000))
  assert.equal(standings(t)[2].left, 0)
  for (const i of [0, 1, 3, 4, 5]) t = sell(t, i)
  assert.equal(standings(t)[0].reason, '')
})
test('skip and no bids both go to unsold and can be retried', () => {
  let g = next(act(rosterGame(), { type: 'skip' }, 0))
  g = next(advance(start(g), 50000))
  assert.equal(g.history.length, 2)
  assert.deepEqual(act(g, { type: 'retry' }, 50000), rosterGame())
})
test('full event completes without double sales', () => {
  let g = rosterGame()
  while (g.queue.length) {
    const i = standings(g).findIndex((t) => !t.reason && t.left >= 20)
    assert.notEqual(i, -1)
    const previous = g.queue.length
    g = next(advance(bid(start(g), i, 20), 25000))
    assert.equal(g.queue.length, previous - 1)
  }
  assert.equal(g.history.length, 97)
  assert.equal(new Set(g.history.map((p) => p.name)).size, 97)
  assert.equal(
    standings(g).reduce((s, t) => s + t.left, 0),
    6000 - 97 * 20,
  )
})

test('the event starts with eight empty departments and six teams', () => {
  const { queue, history, teams, departments } = eventGame()
  assert.deepEqual(departments, [
    'Production',
    'Decor',
    'Design',
    'Accounts & Admin',
    'Client Servicing & Social Media',
    'Others 1',
    'Others 2',
    'Others 3',
  ])
  assert.deepEqual(queue, [])
  assert.deepEqual(history, [])
  assert.equal(teams.length, 6)
  assert.equal(start(eventGame()).phase, 'ready')
})

test('the host can bring up any player left in the current department before bidding', () => {
  const g = rosterGame()
  const picked = act(g, { type: 'pick', index: 3 }, 0)
  const names = g.queue.map((p) => p.name)
  assert.deepEqual(
    picked.queue.map((p) => p.name),
    [names[3], ...names.slice(0, 3), ...names.slice(4)],
  )
  for (const index of [0, 8, -1, 1.5, 200])
    assert.equal(act(g, { type: 'pick', index }, 0), g)
  const empty = eventGame()
  assert.equal(act(empty, { type: 'pick', index: 1 }, 0), empty)
  const running = start(g)
  assert.equal(act(running, { type: 'pick', index: 1 }, 1), running)
  const sold = bid(running, 0, 150)
  assert.equal(act(sold, { type: 'pick', index: 1 }, 1), sold)
  const after = sell(picked, 0)
  assert.equal(after.history[0].name, g.queue[3].name)
  assert.equal(after.queue[0].name, g.queue[0].name)
  assert.equal(standings(after)[0].reason, 'Sitting out')
})

test('an added team gets its own budget without shifting earlier sales', () => {
  const game = sell(rosterGame(), 2)
  game.teams.push({ name: 'Polar Bears', captain: 'Host Seven' })
  const before = standings(game)
  assert.equal(before[2].left, 850)
  assert.equal(before[6].left, 1000)
  const sold = sell(game, 6)
  assert.equal(standings(sold)[6].left, 850)
  assert.equal(standings(sold)[6].reason, 'Sitting out')
  assert.deepEqual(
    sold.history.map((p) => p.bid.team),
    [2, 6],
  )
  const undone = act(sold, { type: 'undoResult' }, 100)
  assert.deepEqual(standings(undone), before)
})

test('the seventh team gets first pick after a department of six', () => {
  const game = rosterGame()
  game.queue = [...game.queue.slice(0, 6), ...game.queue.slice(8, 15)]
  game.teams.push({ name: 'Polar Bears', captain: 'Host Seven' })
  let g = game
  for (let i = 0; i < 6; i++) g = sell(g, i)
  assert.ok(
    standings(g)
      .slice(0, 6)
      .every((team) => team.reason === 'Waiting for first picks'),
  )
  assert.equal(standings(g)[6].reason, '')
  g = sell(g, 6)
  assert.equal(standings(g)[6].reason, 'Sitting out')
  assert.ok(
    standings(g)
      .slice(0, 6)
      .every((team) => !team.reason),
  )
})

test('reset restores custom teams and players after sales, skips and a live bid', () => {
  const teams = [...eventGame().teams, { name: 'Ice', captain: 'Kim' }]
  const game = newGame(
    teams,
    [
      { name: 'Anna', dept: 0 },
      { name: 'Ben', dept: 0 },
      { name: 'Joe', dept: 1 },
    ],
    ['Stage', 'Lights'],
  )
  const sold = sell(game, 6)
  const skipped = next(act(sold, { type: 'skip' }, 0))
  const active = advance(bid(start(skipped), 0, 40), 10000)
  assert.equal(active.bids.length, 1)
  assert.deepEqual(resetAuction(active), game)
  const done = next(act(active, { type: 'close' }, 12000))
  assert.equal(done.queue.length, 0)
  assert.deepEqual(resetAuction(done), game)
  assert.deepEqual(resetAuction(act(done, { type: 'retry' }, 14000)), game)
})

test('older live saves cap the remaining time at 15 seconds without extending shorter bids', () => {
  const old = {
    ...rosterGame(),
    phase: 'live',
    remaining: 30000,
    deadline: 40000,
  }
  assert.equal(advance(old, 12000).deadline, 27000)
  assert.equal(advance(old, 35000).deadline, 40000)
  assert.equal(advance({ ...old, deadline: null }, 12000).remaining, 15000)
})
