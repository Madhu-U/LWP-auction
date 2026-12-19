import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Cloud,
  LockKeyhole,
  Gavel,
  Users,
  History,
  Settings2,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronDown,
  Play,
  Pause,
  SkipForward,
  Timer,
  Coins,
  Undo2,
  RotateCcw,
  BookOpen,
  X,
  Download,
  ArrowRight,
  ArrowUpToLine,
  ListOrdered,
  Check,
  Trophy,
  CircleHelp,
  CheckCircle2,
} from 'lucide-react'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource-variable/fraunces/index.css'
import { Tree, Winter } from './Art'
import { Host, lastHost } from './cloud'
import { HostPanel } from './HostPanel'
import { Setup } from './Setup'
import { teamWorkbook } from './teamWorkbook'
import {
  act,
  advance,
  maximum,
  minimum,
  step,
  nextPrice,
  opening,
  live,
  eventGame,
  startingTeamNames,
  standings,
  type Game,
  type Action,
} from './auction'
import './style.css'
import santa from '@lobehub/fluent-emoji-3d/assets/1f385.webp'
import deer from '@lobehub/fluent-emoji-3d/assets/1f98c.webp'
import snow from '@lobehub/fluent-emoji-3d/assets/26c4.webp'
import bell from '@lobehub/fluent-emoji-3d/assets/1f514.webp'
import cookie from '@lobehub/fluent-emoji-3d/assets/1f36a.webp'
import star from '@lobehub/fluent-emoji-3d/assets/1f31f.webp'
import gift from '@lobehub/fluent-emoji-3d/assets/1f381.webp'
import tree from '@lobehub/fluent-emoji-3d/assets/1f384.webp'
import sled from '@lobehub/fluent-emoji-3d/assets/1f6f7.webp'
import snowflake from '@lobehub/fluent-emoji-3d/assets/2744-fe0f.webp'
const icons = [
  santa,
  deer,
  snow,
  bell,
  cookie,
  star,
  gift,
  tree,
  sled,
  snowflake,
]
const bidKeys = '1234567890'
const storageKey = 'lwp.auction.v3'
const pages = [
  ['Auction', Gavel],
  ['Teams', Users],
  ['History', History],
] as const
type Page = (typeof pages)[number][0]
type Modal = 'Host' | 'Auction setup' | 'Player queue' | 'Auction rules' | null
const fmt = (n: number) => n.toLocaleString('en-US')
const count = (n: number) => (n === 1 ? '1 player' : n + ' players')
function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) return advance(JSON.parse(saved), Date.now())
  } catch {}
  return eventGame()
}
let context: AudioContext | undefined
function tone(freq: number, duration = 0.12, delay = 0) {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
    const osc = context.createOscillator(),
      amp = context.createGain(),
      t = context.currentTime + delay
    osc.frequency.value = freq
    amp.gain.setValueAtTime(0.12, t)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(amp).connect(context.destination)
    osc.start(t)
    osc.stop(t + duration)
  } catch {}
}
function exportResults(g: Game) {
  const rows = [
    ['Player', 'Department', 'Team', 'Captain', 'Points'],
    ...g.history.map(({ name, dept, bid }) => [
      name,
      g.departments[dept],
      bid ? g.teams[bid.team].name : 'Unsold',
      bid ? g.teams[bid.team].captain : '',
      bid ? String(bid.price) : '',
    ]),
  ]
  const data = rows
    .map((row) =>
      row
        .map(
          (field) =>
            '"' +
            (/^[=+@-]/.test(field) ? "'" : '') +
            field.replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob(['\ufeff', data], { type: 'text/csv;charset=utf-8' }),
  )
  link.download = 'LWP-auction-results.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
async function exportTeams(game: Game) {
  try {
    await teamWorkbook(game).toFile('LWP-auction-teams.xlsx')
  } catch {
    alert(
      'Could not create the Excel file. Try again or export the CSV from History.',
    )
  }
}
function Badge({ i }: { i: number }) {
  return (
    <span className={'badge team' + i}>
      {icons[i] ? <img alt="" src={icons[i]} /> : i + 1}
    </span>
  )
}
function App({
  host,
  switchHost,
  initialNotice,
}: {
  host: Host | null
  switchHost: (host: Host | null) => void
  initialNotice: string
}) {
  const [g, setGame] = useState(() =>
    host ? advance(host.game, Date.now()) : load(),
  )
  const [, refresh] = useState(0)
  const [notice, setNotice] = useState(initialNotice)
  const conflict = host?.status === 'Conflict'
  useEffect(() => {
    if (!host) return
    host.onChange = () => refresh((n) => n + 1)
    const online = () => void host.flush()
    const leaving = (e: BeforeUnloadEvent) => {
      if (host.localError || host.pending) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('online', online)
    window.addEventListener('beforeunload', leaving)
    return () => {
      host.stop()
      window.removeEventListener('online', online)
      window.removeEventListener('beforeunload', leaving)
    }
  }, [host])
  const [now, setNow] = useState(Date.now)
  const [page, setPage] = useState<Page>('Auction')
  const [modal, setModal] = useState<Modal>(null)
  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem('lwp.sound') !== 'off'
    } catch {
      return true
    }
  })
  const [full, setFull] = useState(false)
  const [error, setError] = useState(false)
  const [requested, setRequested] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const prevPhase = useRef(g.phase)
  const active = g.phase === 'opening' || g.phase === 'live',
    paused = active && g.deadline === null
  const ready = g.phase === 'ready',
    result = !active && !ready,
    finished = ready && !g.queue.length,
    empty = finished && !g.history.length,
    done = finished && !empty
  const player = result ? g.history.at(-1) : g.queue[0]
  const teams = standings(g)
  const expanded = teams.length > startingTeamNames.length
  const leader = g.bids.at(-1)
  const price =
    g.phase === 'opening' ? Math.max(requested, nextPrice(g)) : nextPrice(g)
  const seconds = Math.ceil(
    Math.max(0, g.deadline === null ? g.remaining : g.deadline - now) / 1000,
  )
  const unsold = g.history.filter((p) => !p.bid).length
  const bidLabel = expanded ? `Bid ${price}` : `Bid ${price} pts`
  const available = teams.some((t) => !t.reason)
  const send = (action: Action) => {
    const time = Date.now()
    setNow(time)
    setGame((prev) => act(prev, action, time))
    setRequested(0)
    if (sound && ['start', 'resume', 'bid'].includes(action.type))
      tone(action.type === 'bid' ? 760 : 520)
  }
  const pause = () => {
    if (g.deadline !== null) send({ type: 'pause' })
  }
  const show = (m: Modal) => {
    pause()
    setModal(m)
  }
  const navigate = (p: Page) => {
    if (p !== page) {
      pause()
      setPage(p)
    }
  }
  const undoResult = () => {
    if (
      confirm(
        'Undo the last result and put ' +
          g.history.at(-1)?.name +
          ' back on the block?',
      )
    ) {
      send({ type: 'undoResult' })
      setPage('Auction')
    }
  }
  const retry = () => {
    send({ type: 'retry' })
    setPage('Auction')
  }
  const bid = (team: number) => send({ type: 'bid', team, price })
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      alert(
        'Fullscreen is unavailable here. Open the auction in a browser window to use fullscreen.',
      )
    }
  }
  useEffect(() => {
    if (host) host.save(g)
    else
      try {
        localStorage.setItem(storageKey, JSON.stringify(g))
        setError(false)
      } catch {
        setError(true)
      }
    if (sound && g.phase !== prevPhase.current) {
      if (g.phase === 'sold') {
        tone(660, 0.4)
        tone(830, 0.4, 0.11)
        tone(990, 0.65, 0.22)
      }
      if (g.phase === 'unsold') tone(280, 0.5)
      if (g.phase === 'live') tone(880, 0.32)
    }
    prevPhase.current = g.phase
  }, [g, sound, host])
  useEffect(() => {
    if (!g.deadline) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow((prev) =>
        Math.ceil((g.deadline! - prev) / 1000) ===
        Math.ceil((g.deadline! - t) / 1000)
          ? prev
          : t,
      )
      if (t >= g.deadline!) setGame((prev) => advance(prev, t))
    }, 90)
    return () => clearInterval(timer)
  }, [g.deadline])
  useEffect(() => {
    if (modal) dialog.current?.showModal()
    else dialog.current?.close()
  }, [modal])
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  const canBid = (i: number) =>
    active &&
    !paused &&
    !teams[i].reason &&
    teams[i].left >= price &&
    i !== leader?.team
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        conflict ||
        modal ||
        page !== 'Auction' ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        e.target instanceof HTMLSelectElement
      )
        return
      const i = bidKeys.indexOf(e.key)
      if (i >= 0 && i < teams.length && canBid(i)) bid(i)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const round = player
    ? new Set(g.history.filter((p) => p.dept < player.dept).map((p) => p.dept))
        .size + 1
    : 0
  const status = g.phase === 'sold' ? 'Sold' : 'Unsold'
  const queueIndex = g.history.length + (result ? 0 : 1)
  const historyActions = (
    <div className="actions">
      {unsold > 0 && (
        <button onClick={retry} disabled={active}>
          <RotateCcw />
          Retry unsold ({unsold})
        </button>
      )}
      {!!g.history.length && (
        <>
          <button onClick={undoResult} disabled={active}>
            <Undo2 />
            Undo last
          </button>
          <button className="outline" onClick={() => exportResults(g)}>
            <Download />
            Export CSV
          </button>
        </>
      )}
    </div>
  )
  return (
    <>
      <header>
        <div className="shell bar">
          <div className="brand">
            <Tree />
            LWP Christmas Auction
          </div>
          <nav aria-label="Auction views">
            {pages.map(([title, Icon]) => (
              <button
                key={title}
                aria-current={page === title ? 'page' : undefined}
                onClick={() => navigate(title)}
              >
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              className="icon"
              aria-label="Auction rules"
              title="Auction rules"
              onClick={() => show('Auction rules')}
            >
              <CircleHelp />
            </button>
            <button
              className="icon"
              aria-label={sound ? 'Mute sound' : 'Enable sound'}
              title={sound ? 'Mute sound' : 'Enable sound'}
              onClick={() => {
                setSound(!sound)
                try {
                  localStorage.setItem('lwp.sound', sound ? 'off' : 'on')
                } catch {}
                if (!sound) tone(650)
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            {document.fullscreenEnabled && (
              <button
                className="icon full"
                title={full ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
                onClick={fullscreen}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
            <button
              className="outline"
              disabled={conflict}
              onClick={() => show('Auction setup')}
            >
              <Settings2 />
              Setup
            </button>
          </div>
        </div>
      </header>
      <main className={active ? 'shell bidding' : 'shell'} id="main">
        <div className="sessionBar">
          <span
            aria-live="polite"
            className={
              host && host.status !== 'Synced' && host.status !== 'Saving'
                ? 'attention'
                : ''
            }
          >
            {host ? (
              <>
                <Cloud />
                Host · {host.status}
              </>
            ) : (
              <>Practice · Local only</>
            )}
          </span>
          <button
            onClick={() => {
              setNotice('')
              show('Host')
            }}
          >
            <LockKeyhole />
            {host ? 'Host controls' : 'Host sign in'}
          </button>
        </div>
        {notice && <p role="alert">{notice}</p>}
        {(error || host?.localError) && (
          <p role="alert">
            Device storage unavailable. Keep this window open and download a
            backup before closing.
          </p>
        )}
        {conflict && (
          <p role="alert">
            Another session saved changes. Open Host controls to resolve the
            conflict before bidding.
          </p>
        )}
        {host?.status === 'Sign in again' && (
          <p role="alert">
            Open Host controls to sign in again. Changes are waiting on this
            device.
          </p>
        )}
        <div inert={conflict}>
          {page === 'Auction' ? (
            <>
              <section className="stage hero" data-enter="">
                <div className="sky">
                  <Winter />
                  <div
                    className="center"
                    key={`${queueIndex}-${player?.name}`}
                    aria-live="polite"
                  >
                    <div className="kicker">
                      <span />
                      {done
                        ? 'All rounds complete'
                        : empty
                          ? 'Setup needed'
                          : result
                            ? status
                            : `Round ${round}`}
                      <span />
                    </div>
                    <h1
                      className={(player?.name.length ?? 0) > 22 ? 'long' : ''}
                    >
                      {done
                        ? 'Auction complete'
                        : empty
                          ? 'No players yet'
                          : player!.name}
                    </h1>
                    {result ? (
                      <div className="outcome">
                        {leader ? (
                          <>
                            <Trophy />
                            {teams[leader.team].name} · {leader.price} pts
                          </>
                        ) : (
                          'No winning bid'
                        )}
                      </div>
                    ) : done ? (
                      <div className="outcome">
                        {count(g.history.length - unsold)} sold · {unsold}{' '}
                        unsold
                      </div>
                    ) : empty ? (
                      <div className="outcome">
                        Add players to each department in Setup.
                      </div>
                    ) : leader ? (
                      <div className="outcome">
                        <Trophy />
                        {teams[leader.team].name} leads at {leader.price} pts
                      </div>
                    ) : (
                      <button
                        className="queueButton"
                        onClick={() => show('Player queue')}
                      >
                        <ListOrdered />
                        Player {queueIndex} of{' '}
                        {g.history.length + g.queue.length}
                        <ChevronDown />
                      </button>
                    )}
                  </div>
                </div>
                {done ? (
                  <div className="tray end">
                    {historyActions}
                    <button
                      className="primary"
                      onClick={() => navigate('Teams')}
                    >
                      View teams
                      <ArrowRight />
                    </button>
                  </div>
                ) : empty ? (
                  <div className="tray solo">
                    <div className="buttons">
                      <button
                        className="primary"
                        disabled={conflict}
                        onClick={() => show('Auction setup')}
                      >
                        <Settings2 />
                        Open Setup
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="tray">
                    <div className="stat">
                      <span className="coin">
                        <Coins />
                      </span>
                      <div>
                        <small>
                          {leader
                            ? result
                              ? 'Winning bid'
                              : 'Current bid'
                            : 'Opening bid'}
                        </small>
                        <div className="amount">
                          {leader?.price ?? minimum} <span>pts</span>
                        </div>
                      </div>
                    </div>
                    <div
                      className={
                        'stat clock' + (active && seconds <= 5 ? ' urgent' : '')
                      }
                    >
                      <div
                        className="ring"
                        style={{
                          background: `conic-gradient(currentColor ${(100 * seconds * 1000) / (g.phase === 'live' ? live : opening)}%,#e5e8e3 0)`,
                        }}
                      >
                        <span>
                          <Timer />
                        </span>
                      </div>
                      <div>
                        <small>
                          {result
                            ? 'Round timer'
                            : paused
                              ? 'Paused'
                              : g.phase === 'live'
                                ? 'Live bidding'
                                : 'Initial bids'}
                        </small>
                        <div className="amount">
                          00:{String(seconds).padStart(2, '0')}
                        </div>
                      </div>
                    </div>
                    <div className="buttons">
                      {ready ? (
                        <>
                          <button
                            className="primary"
                            disabled={!available}
                            onClick={() => send({ type: 'start' })}
                          >
                            <Play fill="currentColor" />
                            Start bidding
                          </button>
                          <button
                            className="outline"
                            onClick={() => send({ type: 'skip' })}
                          >
                            <SkipForward />
                            Skip<span className="wide"> player</span>
                          </button>
                        </>
                      ) : active ? (
                        <>
                          <button
                            className="primary"
                            onClick={() =>
                              send({ type: paused ? 'resume' : 'pause' })
                            }
                          >
                            {paused ? (
                              <>
                                <Play />
                                Resume
                              </>
                            ) : (
                              <>
                                <Pause />
                                Pause
                              </>
                            )}
                          </button>
                          {leader ? (
                            <button
                              className="outline"
                              onClick={() => send({ type: 'close' })}
                            >
                              <Gavel />
                              Sell now
                            </button>
                          ) : (
                            <button
                              className="outline"
                              onClick={() => send({ type: 'restart' })}
                            >
                              <RotateCcw />
                              Restart
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <button
                            className="primary"
                            onClick={() => send({ type: 'next' })}
                          >
                            {g.queue.length ? 'Next player' : 'Finish auction'}
                            <ArrowRight />
                          </button>
                          <button className="outline" onClick={undoResult}>
                            <Undo2 />
                            Undo
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </section>
              <div className="heading">
                <h2>Teams ({teams.length})</h2>
                {active ? (
                  <div className="bidTools">
                    <button
                      disabled={!leader}
                      onClick={() => send({ type: 'undoBid' })}
                    >
                      <Undo2 />
                      Undo bid
                    </button>
                    {g.phase === 'opening' ? (
                      <label>
                        Bid amount{' '}
                        <select
                          value={price}
                          onChange={(e) => {
                            setRequested(+e.target.value)
                            e.currentTarget.blur()
                          }}
                        >
                          {Array.from(
                            { length: (maximum - nextPrice(g)) / step + 1 },
                            (_, i) => nextPrice(g) + step * i,
                          ).map((n) => (
                            <option key={n} value={n}>
                              {n} pts
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <b>Next bid {price} pts</b>
                    )}
                  </div>
                ) : (
                  <div className="limits">
                    <span>
                      Min <b>20</b>
                    </span>
                    <i />
                    <span>
                      Step <b>+10</b>
                    </span>
                    <i />
                    <span>
                      Max <b>150</b>
                    </span>
                  </div>
                )}
              </div>
              {ready && !finished && !available && (
                <p role="alert">
                  No team can afford the minimum bid. Skip this player to
                  continue.
                </p>
              )}
              <div className={expanded ? 'cards expanded' : 'cards'}>
                {teams.map((t, i) => {
                  const winning = leader?.team === i
                  const enabled = canBid(i)
                  const label = winning
                    ? result
                      ? 'Won'
                      : 'Leading'
                    : t.reason ||
                      (t.left < price
                        ? 'Insufficient points'
                        : paused
                          ? 'Paused'
                          : bidLabel)
                  return (
                    <button
                      key={i}
                      className={
                        'team ' +
                        (winning ? 'leading' : '') +
                        (enabled ? ' enabled' : '')
                      }
                      onClick={() => (active ? bid(i) : navigate('Teams'))}
                      disabled={active && !enabled}
                    >
                      <span className="teamTop">
                        <Badge i={i} />
                        <span className="identity">
                          <strong>{t.name}</strong>
                          <small>{t.captain}</small>
                        </span>
                        {active ? (
                          <span className="bid">
                            {winning && <Check />}
                            {label}
                            {enabled && bidKeys[i] && <kbd>{bidKeys[i]}</kbd>}
                          </span>
                        ) : (
                          <span
                            className="players"
                            aria-label={count(t.players.length)}
                          >
                            <Users />
                            {t.players.length}
                          </span>
                        )}
                      </span>
                      <span className="balance">
                        <span>
                          <Coins />
                          {fmt(t.left)} <small>pts</small>
                        </span>
                        <span className="meter">
                          <span style={{ width: t.left / 10 + '%' }} />
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="foot">
                <span>
                  <CheckCircle2 />
                  {error || host?.localError
                    ? 'Storage unavailable'
                    : 'Saved on this device'}
                </span>
                <button onClick={() => show('Auction rules')}>
                  <BookOpen />
                  Auction rules
                </button>
              </div>
            </>
          ) : page === 'Teams' ? (
            <>
              <div className="heading">
                <h1>Team rosters</h1>
                <div className="actions">
                  {done && (
                    <button
                      className="primary"
                      onClick={() => void exportTeams(g)}
                    >
                      <Download />
                      Export Excel
                    </button>
                  )}
                  <button
                    className="outline"
                    onClick={() => navigate('Auction')}
                  >
                    <Gavel />
                    Back to auction
                  </button>
                </div>
              </div>
              <div className="rosters">
                {teams.map((t, i) => (
                  <article className="team" key={i}>
                    <div className="teamTop">
                      <Badge i={i} />
                      <div className="identity">
                        <strong>{t.name}</strong>
                        <small>{t.captain}</small>
                      </div>
                    </div>
                    <div className="row">
                      <strong>{count(t.players.length)}</strong>
                      <b>{fmt(t.left)} pts left</b>
                    </div>
                    {t.players.map((p, j) => (
                      <div className="row" key={j}>
                        <span>
                          {p.name}
                          <small>{g.departments[p.dept]}</small>
                        </span>
                        <b>{p.bid!.price} pts</b>
                      </div>
                    ))}
                  </article>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="heading">
                <h1>Auction history</h1>
                {historyActions}
              </div>
              {!g.history.length ? (
                <article className="empty">
                  <History size={36} />
                  <h2>No results yet</h2>
                  <p>Sold and unsold players will appear here.</p>
                  <button
                    className="outline"
                    onClick={() => navigate('Auction')}
                  >
                    Back to auction
                  </button>
                </article>
              ) : (
                <article className="history">
                  {g.history
                    .slice()
                    .reverse()
                    .map((p, i) => (
                      <div className="row" key={i}>
                        <span>
                          {p.name}
                          <small>{g.departments[p.dept]}</small>
                        </span>
                        <strong>
                          {p.bid ? teams[p.bid.team].name : 'Unsold'}
                        </strong>
                        <b>{p.bid ? p.bid.price + ' pts' : '—'}</b>
                      </div>
                    ))}
                </article>
              )}
            </>
          )}
        </div>
      </main>
      <dialog
        aria-labelledby="dialogTitle"
        ref={dialog}
        onCancel={() => setModal(null)}
      >
        {modal === 'Host' ? (
          <HostPanel
            host={host}
            game={g}
            switchHost={switchHost}
            close={() => setModal(null)}
            restore={(game) => {
              setGame(game)
              setNow(Date.now())
              setRequested(0)
              setPage('Auction')
              setModal(null)
            }}
          />
        ) : modal === 'Auction setup' ? (
          <Setup
            game={g}
            isHost={!!host}
            save={(next) => {
              setGame(next)
              setModal(null)
              setPage('Auction')
            }}
            cancel={() => setModal(null)}
          />
        ) : modal ? (
          <>
            <div className="modalHead">
              <h2 id="dialogTitle">{modal}</h2>
              <button aria-label="Close" onClick={() => setModal(null)}>
                <X />
              </button>
            </div>
            <div className="scroll">
              {modal === 'Player queue' ? (
                <>
                  {ready && (
                    <p className="queueHint">
                      Bring up any player left in this department before bidding
                      starts.
                    </p>
                  )}
                  {g.queue.map((p, i) => (
                    <div className="row" key={i}>
                      <span>
                        {g.history.length + i + 1}. {p.name}
                        <small>{g.departments[p.dept]}</small>
                      </span>
                      {!i ? (
                        <b>Current</b>
                      ) : (
                        ready &&
                        p.dept === g.queue[0].dept && (
                          <button
                            className="outline"
                            aria-label={'Bring up ' + p.name}
                            onClick={() => {
                              send({ type: 'pick', index: i })
                              setModal(null)
                            }}
                          >
                            <ArrowUpToLine />
                            Bring up
                          </button>
                        )
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <h3>1,000 points per team</h3>
                  <p>
                    Use Setup to add teams, name captains, and edit departments
                    and players. New teams start with the full budget, even
                    mid-auction.
                  </p>
                  <h3>{opening / 1000} seconds for opening bids</h3>
                  <p>
                    Captains write down their bids. Select the highest eligible
                    amount from 20 to 150 in steps of 10, then tap that team or
                    press its displayed key. Keys 1–9 select the first nine
                    teams and 0 selects team ten. Tap later teams to bid. For a
                    tie, the host chooses which bid to record first.
                  </p>
                  <h3>{live / 1000} seconds for live bidding</h3>
                  <p>
                    The timer switches automatically. Select a different team to
                    raise by 10. With no opening bid, the first bid is 20. The
                    highest bid wins at time’s up or immediately at 150. Use
                    Sell now to close early by agreement.
                  </p>
                  <h3>Balance each department</h3>
                  <p>
                    Only teams with the fewest players from this department and
                    at least 20 points can bid. If a department has fewer
                    players than teams, teams left out get first pick in the
                    next department.
                  </p>
                  <h3>Choose who goes next</h3>
                  <p>
                    Departments go in the order set in Setup. Before bidding
                    starts, tap the player count to bring up anyone left in the
                    current department.
                  </p>
                  <h3>Corrections and breaks</h3>
                  <p>
                    Pause to check the bids. Opening another view pauses the
                    timer. Undo bid removes the latest bid. History lets you
                    undo the last result, retry unsold players including skips,
                    and export results.
                  </p>
                </>
              )}
            </div>
          </>
        ) : null}
      </dialog>
    </>
  )
}
function Root() {
  const [host, setHost] = useState<Host | null>(null)
  const [loading, setLoading] = useState(() => !!lastHost())
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const id = lastHost()
    if (!id) return
    async function resume(user: string) {
      try {
        setHost(await new Host(user).open())
      } catch {
        setNotice(
          'Could not resume the live auction. Reconnect and use Host sign in.',
        )
      } finally {
        setLoading(false)
      }
    }
    void resume(id)
  }, [])
  if (loading) return <main className="shell">Restoring the host auction…</main>
  return (
    <App
      key={host?.id ?? 'practice'}
      host={host}
      switchHost={(next) => {
        setNotice('')
        setHost(next)
      }}
      initialNotice={notice}
    />
  )
}
createRoot(document.getElementById('root')!).render(<Root />)
if (
  import.meta.env.PROD &&
  location.protocol === 'https:' &&
  'serviceWorker' in navigator
) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
}
