import {
  advance,
  budget,
  maximum,
  minimum,
  startingTeamNames,
  step,
  type Game,
  type Player,
  type Bid,
  type Team,
} from './auction.ts'

export function downloadBackup(game: Game) {
  const link = document.createElement('a')
  const blob = new Blob([JSON.stringify({ format: 'lwp-auction-v2', game })], {
    type: 'application/json',
  })
  link.href = URL.createObjectURL(blob)
  link.download =
    'auction-' +
    new Date().toISOString().slice(0, 19).replaceAll(':', '-') +
    '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

function validName(v: unknown) {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= 64
}
function validPlayer(p: Player, departmentCount: number) {
  return (
    validName(p.name) &&
    Number.isInteger(p.dept) &&
    p.dept >= 0 &&
    p.dept < departmentCount
  )
}
function validBid(b: Bid, teamCount: number) {
  return (
    Number.isInteger(b.team) &&
    b.team >= 0 &&
    b.team < teamCount &&
    Number.isInteger(b.price) &&
    b.price >= minimum &&
    b.price <= maximum &&
    b.price % step === 0
  )
}
export function readBackup(text: string, now: number): Game {
  const source = JSON.parse(text)
  const g: Game = source.game
  const fail = () => {
    throw new Error('Invalid auction backup')
  }
  if (source.format !== 'lwp-auction-v2') fail()
  if (
    !Array.isArray(g.departments) ||
    !g.departments.length ||
    !g.departments.every(validName) ||
    new Set(g.departments.map((d) => d.trim().toLowerCase())).size !==
      g.departments.length
  )
    fail()
  const validDept = (p: Player) => validPlayer(p, g.departments.length)
  if (
    !Array.isArray(g.teams) ||
    g.teams.length < startingTeamNames.length ||
    !g.teams.every((t: Team) => validName(t.name) && validName(t.captain))
  )
    fail()
  if (
    !Array.isArray(g.queue) ||
    !g.queue.every(validDept) ||
    !Array.isArray(g.history) ||
    !g.history.every(
      (p) =>
        validDept(p) &&
        (p.bid === undefined || validBid(p.bid, g.teams.length)),
    )
  )
    fail()
  if (
    !Array.isArray(g.bids) ||
    !g.bids.every((bid) => validBid(bid, g.teams.length)) ||
    !['ready', 'opening', 'live', 'sold', 'unsold'].includes(g.phase)
  )
    fail()
  const active = g.phase === 'opening' || g.phase === 'live'
  if (
    !Number.isFinite(g.remaining) ||
    g.remaining < 0 ||
    g.remaining > 30000 ||
    (g.deadline !== null && (!active || !Number.isSafeInteger(g.deadline)))
  )
    fail()
  if (
    (active && !g.queue.length) ||
    (!active && g.phase !== 'ready' && !g.history.length)
  )
    fail()
  const balances = g.teams.map(() => budget)
  for (const p of g.history) if (p.bid) balances[p.bid.team] -= p.bid.price
  if (
    balances.some((n) => n < 0) ||
    (active && g.bids.some((b) => balances[b.team] < b.price))
  )
    fail()
  return advance(g, now)
}
