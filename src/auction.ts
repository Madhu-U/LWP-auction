export const defaultDepartments = [
  'Production',
  'Decor',
  'Design',
  'Accounts & Admin',
  'Client Servicing & Social Media',
  'Others 1',
  'Others 2',
  'Others 3',
]
export const startingTeamNames = [
  'Sleigh Riders',
  'Reindeer Rebels',
  'Snow Squad',
  'Jingle Bells',
  'Cookie Crew',
  'North Stars',
]
export const budget = 1000,
  minimum = 20,
  step = 10,
  maximum = 150
export const opening = 10000,
  live = 15000
export type Team = { name: string; captain: string }
export type Player = { name: string; dept: number }
export type Bid = { team: number; price: number }
export type Result = Player & { bid?: Bid }
export type Game = {
  teams: Team[]
  departments: string[]
  queue: Player[]
  history: Result[]
  bids: Bid[]
  phase: 'ready' | 'opening' | 'live' | 'sold' | 'unsold'
  remaining: number
  deadline: number | null
}
export function newGame(
  teams: Team[],
  queue: Player[],
  departments: string[],
): Game {
  return {
    teams,
    departments,
    queue,
    history: [],
    bids: [],
    phase: 'ready',
    remaining: opening,
    deadline: null,
  }
}
export function resetAuction(g: Game) {
  const players = [...g.history, ...g.queue]
    .map(({ name, dept }) => ({ name, dept }))
    .sort((a, b) => a.dept - b.dept)
  return newGame(g.teams, players, g.departments)
}
export function eventGame() {
  const teams = startingTeamNames.map((name, i) => ({
    name,
    captain: `Captain ${i + 1}`,
  }))
  return newGame(teams, [], [...defaultDepartments])
}
export function standings(g: Game) {
  const dept = g.queue[0]?.dept
  const previous = Math.max(
    -1,
    ...g.history.map((p) => p.dept).filter((d) => d < dept),
  )
  const lastRound = g.history.filter((p) => p.dept === previous)
  const teams = g.teams.map((team, i) => {
    const players = g.history.filter((p) => p.bid?.team === i)
    const left = budget - players.reduce((n, p) => n + p.bid!.price, 0)
    return {
      ...team,
      players,
      left,
      count: players.filter((p) => p.dept === dept).length,
      priority:
        lastRound.length > 0 &&
        lastRound.length < g.teams.length &&
        !players.some((p) => p.dept === previous),
    }
  })
  const lowest = Math.min(
    ...teams.filter((t) => t.left >= minimum).map((t) => t.count),
  )
  const priority =
    lowest === 0 &&
    teams.some((t) => t.priority && !t.count && t.left >= minimum)
  return teams.map((t) => ({
    ...t,
    reason:
      t.left < minimum
        ? 'Out of points'
        : t.count > lowest
          ? 'Sitting out'
          : priority && !t.priority
            ? 'Waiting for first picks'
            : '',
  }))
}
export function nextPrice(g: Game) {
  return (g.bids.at(-1)?.price ?? minimum - step) + step
}
function finish(g: Game): Game {
  const bid = g.bids.at(-1)
  return {
    ...g,
    history: [...g.history, { ...g.queue[0], bid }],
    queue: g.queue.slice(1),
    phase: bid ? 'sold' : 'unsold',
    remaining: 0,
    deadline: null,
  }
}
export function advance(g: Game, now: number): Game {
  if (g.phase === 'live' && g.remaining > live) {
    g = {
      ...g,
      remaining: live,
      deadline: g.deadline === null ? null : Math.min(g.deadline, now + live),
    }
  }
  if (g.deadline === null || now < g.deadline) return g
  if (g.phase === 'opening' && now < g.deadline + live)
    return { ...g, phase: 'live', deadline: g.deadline + live, remaining: live }
  return finish(g)
}
export type Action =
  | { type: 'bid'; team: number; price: number }
  | { type: 'pick'; index: number }
  | {
      type:
        | 'start'
        | 'pause'
        | 'resume'
        | 'undoBid'
        | 'close'
        | 'next'
        | 'skip'
        | 'undoResult'
        | 'retry'
        | 'restart'
    }
export function act(state: Game, a: Action, now: number): Game {
  const g = advance(state, now)
  if (g !== state && g.phase !== 'live') return g
  const active = g.phase === 'opening' || g.phase === 'live'
  const ready = g.phase === 'ready'
  switch (a.type) {
    case 'start':
      return ready && g.queue.length
        ? { ...g, phase: 'opening', deadline: now + opening }
        : g
    case 'resume':
      return active && g.deadline === null
        ? { ...g, deadline: now + g.remaining }
        : g
    case 'pause':
      return active && g.deadline !== null
        ? { ...g, remaining: g.deadline - now, deadline: null }
        : g
    case 'restart':
      return active
        ? { ...g, phase: 'ready', deadline: null, remaining: opening, bids: [] }
        : g
    case 'undoBid':
      return active ? { ...g, bids: g.bids.slice(0, -1) } : g
    case 'bid': {
      if (!active || g.deadline === null) return g
      const team = standings(g)[a.team]
      if (
        !team ||
        team.reason ||
        a.team === g.bids.at(-1)?.team ||
        !Number.isInteger(a.price) ||
        a.price % step ||
        a.price < nextPrice(g) ||
        a.price > maximum ||
        a.price > team.left
      )
        return g
      if (g.phase === 'live' && a.price !== nextPrice(g)) return g
      const updated = {
        ...g,
        bids: [...g.bids, { team: a.team, price: a.price }],
      }
      return a.price === maximum ? finish(updated) : updated
    }
    case 'close':
      return active && g.bids.length ? finish(g) : g
    case 'skip':
      return ready && g.queue.length ? finish(g) : g
    case 'pick': {
      const chosen = g.queue[a.index]
      if (!ready || !a.index || !chosen || chosen.dept !== g.queue[0].dept)
        return g
      return {
        ...g,
        queue: [chosen, ...g.queue.filter((_, i) => i !== a.index)],
      }
    }
    case 'next':
      return !active && !ready
        ? { ...g, bids: [], phase: 'ready', remaining: opening }
        : g
    case 'undoResult': {
      const last = g.history.at(-1)
      if (active || !last) return g
      return {
        ...g,
        history: g.history.slice(0, -1),
        queue: [{ name: last.name, dept: last.dept }, ...g.queue],
        bids: [],
        phase: 'ready',
        remaining: opening,
      }
    }
    case 'retry': {
      if (active || !g.history.some((p) => !p.bid)) return g
      const unplaced = g.history
        .filter((p) => !p.bid)
        .map(({ name, dept }) => ({ name, dept }))
      return {
        ...g,
        history: g.history.filter((p) => p.bid),
        queue: [...unplaced, ...g.queue].sort((a, b) => a.dept - b.dept),
        bids: [],
        phase: 'ready',
        remaining: opening,
      }
    }
  }
}
