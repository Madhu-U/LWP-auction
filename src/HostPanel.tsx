import { useState } from 'react'
import { Cloud, Download, LogOut, X } from 'lucide-react'
import { Host, signIn } from './cloud'
import { downloadBackup, readBackup } from './backup'
import type { Game } from './auction'

type Props = {
  host: Host | null
  game: Game
  close: () => void
  switchHost: (host: Host | null) => void
  restore: (game: Game) => void
}
export function HostPanel({ host, game, close, switchHost, restore }: Props) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const login = !host || host.status === 'Sign in again'
  async function run(action: () => Promise<void>) {
    setMessage('')
    setBusy(true)
    try {
      await action()
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'Check the connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="modalHead">
        <h2 id="dialogTitle">{login ? 'Host sign in' : 'Host controls'}</h2>
        <button aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      <div className="scroll hostPanel">
        {message && <p role="alert">{message}</p>}
        {login ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const code = String(new FormData(e.currentTarget).get('code'))
              void run(async () => {
                const id = await signIn(code)
                if (host) {
                  await host.flush()
                  close()
                } else switchHost(await new Host(id).open())
              })
            }}
          >
            <p>
              {host
                ? 'Sign in again to upload this device’s pending changes.'
                : 'Open the private auction or resume it on this device. Practice changes stay separate.'}
            </p>
            <label>
              Host code
              <input
                name="code"
                type="password"
                required
                autoComplete="current-password"
                spellCheck={false}
              />
            </label>
            <button className="primary" disabled={busy}>
              <Cloud />
              {busy ? 'Connecting…' : 'Sign in'}
            </button>
          </form>
        ) : host.status === 'Conflict' ? (
          <>
            <h3>Another session saved changes</h3>
            <p>
              Cloud saving has stopped to protect both copies. Close the other
              host tab before continuing. Download a backup of this copy before
              loading the cloud version.
            </p>
            <button
              className="outline"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  if (
                    confirm(
                      'Replace this device’s auction with the latest cloud save?',
                    )
                  )
                    restore(await host.useCloud())
                })
              }
            >
              Load cloud version
            </button>
          </>
        ) : (
          <>
            <p>
              {host.status === 'Synced'
                ? 'All changes are saved to Supabase. To switch devices, sign out here and enter the same host code on the next device.'
                : 'Keep this tab open until the auction is synced. You can keep bidding during a connection drop.'}
            </p>
            <button
              className="outline"
              disabled={busy || host.status !== 'Synced' || host.pending > 0}
              onClick={() =>
                void run(async () => {
                  await host.signOut()
                  switchHost(null)
                })
              }
            >
              <LogOut />
              Sign out
            </button>
          </>
        )}
        <h3>Full auction backup</h3>
        <p>
          Save teams, budgets, bids and results to a private file. Restoring a
          file replaces the current auction. Running timers keep their original
          deadlines.
        </p>
        <div className="actions">
          <button className="outline" onClick={() => downloadBackup(game)}>
            <Download />
            Download backup
          </button>
          {(host === null || host.status === 'Synced') && (
            <label className="upload">
              Restore backup
              <input
                type="file"
                accept=".json"
                aria-label="Restore backup"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  void run(async () => {
                    let restored: Game
                    try {
                      restored = readBackup(await file.text(), Date.now())
                    } catch {
                      throw new Error('Select a valid LWP auction backup file.')
                    }
                    if (
                      confirm(
                        'Replace the ' +
                          (host ? 'live' : 'practice') +
                          ' auction with this backup of ' +
                          restored.history.length +
                          ' results and ' +
                          restored.queue.length +
                          ' remaining players?',
                      )
                    )
                      restore(restored)
                  })
                }}
              />
            </label>
          )}
        </div>
      </div>
    </>
  )
}
