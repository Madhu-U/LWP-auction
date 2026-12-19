import { useState } from 'react'
import { Check, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import {
  departments,
  newGame,
  resetAuction,
  eventGame,
  startingTeamNames,
  type Game,
  type Player,
} from './auction.ts'

const lists = (queue: Player[]) =>
  departments.map((_, i) =>
    queue
      .filter((p) => p.dept === i)
      .map((p) => p.name)
      .join('\n'),
  )
export function Setup({
  game,
  isHost,
  save,
  cancel,
}: {
  game: Game
  isHost: boolean
  save: (g: Game) => void
  cancel: () => void
}) {
  const [teams, setTeams] = useState(game.teams)
  const [groups, setGroups] = useState(() => lists(game.queue))
  const [fresh, setFresh] = useState(false)
  const [error, setError] = useState('')
  const queue = groups.flatMap((str, dept) =>
    str
      .split(/[,\n]/)
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({ name, dept })),
  )
  const replaceRoster = (players: Player[]) => {
    setFresh(true)
    setGroups(lists(players))
    setError('')
  }
  const progress = game.history.length > 0 || game.phase !== 'ready'
  const last = teams.length - 1
  const canRemoveLast =
    teams.length > startingTeamNames.length &&
    !game.history.some((player) => player.bid?.team === last) &&
    !game.bids.some((bid) => bid.team === last)
  function submit(reset = false) {
    const cleaned = teams.map((t) => ({
      name: t.name.trim(),
      captain: t.captain.trim(),
    }))
    if (cleaned.some((t) => !t.name || !t.captain))
      return setError('Enter a name for every team and captain.')
    if (new Set(cleaned.map((t) => t.name.toLowerCase())).size !== teams.length)
      return setError('Choose a different name for each team.')
    if (!queue.length && (fresh || !game.history.length))
      return setError('Add at least one player to a department.')
    if (queue.some((p) => p.name.length > 64))
      return setError(
        'Keep player names under 65 characters. Use a new line for each player.',
      )
    const updated = { ...game, teams: cleaned, queue }
    if (reset) {
      const next = resetAuction(updated)
      if (
        confirm(
          `Reset the ${isHost ? 'live' : 'practice'} auction? This saves your setup, clears all bids and results, returns all ${next.queue.length} players to the queue and restores 1,000 points per team. This cannot be undone.`,
        )
      )
        save(next)
      return
    }
    const active = game.phase === 'live' || game.phase === 'opening'
    if (
      !fresh &&
      active &&
      (game.queue[0].dept !== queue[0]?.dept ||
        game.queue[0].name !== queue[0]?.name)
    )
      return setError(
        'Keep the current player first, or restart this bid before editing them.',
      )
    if (
      fresh &&
      progress &&
      !confirm('Erase all bids and results and start a new auction?')
    )
      return
    save(fresh ? newGame(cleaned, queue) : updated)
  }
  return (
    <form
      className="setup"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="modalHead">
        <h2 id="dialogTitle">Auction setup</h2>
        <button type="button" aria-label="Close" onClick={cancel}>
          <X />
        </button>
      </div>
      <div className="scroll">
        <div className="setupHeading">
          <h3>Teams and captains ({teams.length})</h3>
          <button
            type="button"
            disabled={!progress || fresh}
            onClick={() => submit(true)}
          >
            <RotateCcw /> Reset auction
          </button>
        </div>
        <p>
          Each team starts with 1,000 Christmas Points. Remove captains from the
          player list if they won’t be auctioned.
        </p>
        <div className="fields">
          <strong>Team name</strong>
          <strong>Captain</strong>
          {teams.map((t, i) =>
            (['name', 'captain'] as const).map((key) => (
              <input
                key={i + key}
                required
                autoFocus={i >= game.teams.length && key === 'name'}
                placeholder={key === 'name' ? 'Team name' : 'Captain name'}
                maxLength={32}
                aria-label={`${key === 'name' ? 'Team' : 'Captain'} ${i + 1}`}
                value={t[key]}
                onChange={(e) =>
                  setTeams(
                    teams.map((old, j) =>
                      i === j ? { ...t, [key]: e.target.value } : old,
                    ),
                  )
                }
              />
            )),
          )}
        </div>
        <div className="teamActions">
          <button
            className="outline"
            type="button"
            onClick={() => {
              setTeams([...teams, { name: '', captain: '' }])
              setError('')
            }}
          >
            <Plus /> Add team
          </button>
          {canRemoveLast && (
            <button
              type="button"
              onClick={() => {
                setTeams(teams.slice(0, -1))
                setError('')
              }}
            >
              <Trash2 /> Remove last team
            </button>
          )}
        </div>
        <h3>
          {!fresh && progress ? 'Remaining players' : 'Players'} ({queue.length}
          )
        </h3>
        <p>
          Paste names in auction order, one per line or separated by commas.
          Leave empty departments blank.
        </p>
        {!fresh && progress && (
          <p>
            Save setup keeps results and budgets. Reset auction puts sold and
            unsold players back in the queue and restores all team budgets.
          </p>
        )}
        <div className="fields groups">
          {departments.map((d, i) => (
            <label key={d}>
              {d} ({queue.filter((p) => p.dept === i).length})
              <textarea
                aria-label={d}
                value={groups[i]}
                rows={5}
                onChange={(e) =>
                  setGroups(
                    groups.map((s, j) => (j === i ? e.target.value : s)),
                  )
                }
              />
            </label>
          ))}
        </div>
        <div className="reset">
          <button type="button" onClick={() => replaceRoster([])}>
            <Trash2 size={16} />
            Clear player list
          </button>
          <button
            type="button"
            onClick={() => replaceRoster(eventGame().queue)}
          >
            <RotateCcw size={16} />
            Restore event roster
          </button>
        </div>
      </div>
      <div className="modalFoot">
        {error ? (
          <span role="alert">{error}</span>
        ) : fresh && progress ? (
          <span>Saving will reset all results.</span>
        ) : null}
        <button type="button" onClick={cancel}>
          Cancel
        </button>
        <button className="primary" type="submit">
          <Check size={17} />
          {fresh && progress ? 'Start new auction' : 'Save setup'}
        </button>
      </div>
    </form>
  )
}
