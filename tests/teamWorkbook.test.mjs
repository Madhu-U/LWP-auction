import assert from 'node:assert/strict'
import test from 'node:test'
import readXlsxFile from 'read-excel-file/node'
import { teamWorkbook } from '../src/teamWorkbook.ts'
import { rosterGame } from './fixture.mjs'

test('workbook accounts for the full roster and added teams with Excel-safe tabs', async () => {
  const game = rosterGame()
  game.departments[0] = 'Stage & Sets'
  game.teams.push({
    name: 'Ice / Snow? [North]: * Champions',
    captain: 'Captain Seven',
  })
  game.teams[0].name = 'Ice / Snow? [North]: * ChampionX'
  game.queue[0].name = '=1+1'
  game.history = game.queue.map((player, i) => ({
    ...player,
    bid: { team: i % game.teams.length, price: 30 },
  }))
  game.queue = []
  const [summary, ...tabs] = await readXlsxFile(
    Buffer.from(await teamWorkbook(game).toArrayBuffer()),
  )
  assert.equal(tabs.length, game.teams.length)
  assert.equal(new Set(tabs.map((tab) => tab.sheet)).size, tabs.length)
  assert.equal(
    summary.data.slice(3).reduce((sum, row) => sum + row[2], 0),
    97,
  )
  assert.deepEqual(tabs[0].data[3], ['=1+1', 'Stage & Sets', 30])
  for (const [index, tab] of tabs.entries()) {
    assert.ok(tab.sheet.length <= 31)
    assert.doesNotMatch(tab.sheet, /[\\/:?*\[\]]/)
    const { name, captain } = game.teams[index]
    const players = game.history.filter((p) => p.bid.team === index)
    const spent = players.length * 30
    assert.deepEqual(summary.data[index + 3], [
      name,
      captain,
      players.length,
      spent,
      1000 - spent,
    ])
    assert.equal(tab.data[0][0], name)
    assert.ok(tab.data[1][0].includes(captain))
    assert.deepEqual(
      tab.data.slice(3),
      players.map((p) => [p.name, game.departments[p.dept], 30]),
    )
  }
})
