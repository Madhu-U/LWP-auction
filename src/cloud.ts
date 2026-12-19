import { createClient } from '@supabase/supabase-js'
import { eventGame, type Game } from './auction'

const authKey = 'lwp.host.auth'
const email = 'lwp-host@auction.invalid'
const client = createClient(
  'https://ghnzyhezzuiiwbdbftll.supabase.co',
  'sb_publishable_7VXbPB_7oPbBrLTh2xblLA_rJo8pJNl',
  {
    auth: {
      storageKey: authKey,
      detectSessionInUrl: false,
      storage: {
        getItem: (key) => {
          try {
            return sessionStorage.getItem(key)
          } catch {
            return null
          }
        },
        setItem: (key, value) => sessionStorage.setItem(key, value),
        removeItem: (key) => sessionStorage.removeItem(key),
      },
    },
  },
)

type Snapshot = { revision: number; change_id: string; game: Game }
type Saved = { committed: Snapshot | null; pending: Snapshot[] }
export type Status =
  | 'Checking'
  | 'Saving'
  | 'Synced'
  | 'Offline'
  | 'Retrying'
  | 'Sign in again'
  | 'Conflict'

async function latest() {
  if (!navigator.onLine) throw new Error('Offline')
  const { data, error } = await client
    .from('auction_saves')
    .select('revision,change_id,game')
    .order('revision', { ascending: false })
    .limit(1)
    .abortSignal(AbortSignal.timeout(6000))
    .maybeSingle<Snapshot>()
    .retry(false)
  if (error) throw error
  return data
}

export async function signIn(code: string) {
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: code.trim(),
  })
  if (error || !data.user?.app_metadata.auction_host)
    throw new Error(
      error?.status === 400
        ? 'Invalid host code. Try again.'
        : 'Could not sign in. Check the connection and try again.',
    )
  return data.user.id
}

export function lastHost() {
  try {
    const session = JSON.parse(sessionStorage.getItem(authKey) ?? 'null')
    return session?.user?.app_metadata.auction_host
      ? (session.user.id as string)
      : null
  } catch {
    return null
  }
}

export class Host {
  private key: string
  private saved: Saved
  private disk: string | null
  private busy = false
  private stopped = false
  private timer?: number
  status: Status = 'Checking'
  localError = false
  onChange = () => {}
  constructor(readonly id: string) {
    this.key = 'lwp.host.save.' + id
    this.disk = localStorage.getItem(this.key)
    this.saved = this.disk
      ? JSON.parse(this.disk)
      : { committed: null, pending: [] }
  }
  get hasConflict() {
    return this.status === 'Conflict'
  }
  get current() {
    return this.saved.pending.at(-1) ?? this.saved.committed
  }
  get game() {
    return this.current?.game ?? eventGame()
  }
  get pending() {
    return this.saved.pending.length
  }
  private report(status: Status) {
    this.status = status
    this.onChange()
  }
  private persist() {
    try {
      if (localStorage.getItem(this.key) !== this.disk) {
        this.report('Conflict')
        return false
      }
      const next = JSON.stringify(this.saved)
      localStorage.setItem(this.key, next)
      this.disk = next
      this.localError = false
    } catch {
      this.localError = true
    }
    return true
  }
  private reconcile(remote: Snapshot | null) {
    if (!this.pending) {
      if ((remote?.revision ?? 0) < (this.saved.committed?.revision ?? 0))
        throw new Error('Missing cloud save')
      this.saved.committed = remote
    } else if (remote?.change_id !== this.saved.committed?.change_id) {
      // A reload can interrupt an upload after the database commits it.
      const acknowledged = this.saved.pending.findIndex(
        (s) => s.change_id === remote?.change_id,
      )
      if (acknowledged === -1) {
        this.report('Conflict')
        return
      }
      this.saved.committed = remote
      this.saved.pending.splice(0, acknowledged + 1)
    }
    if (this.persist()) this.report(this.pending ? 'Saving' : 'Synced')
  }
  async open() {
    try {
      this.reconcile(await latest())
    } catch {
      if (!this.current)
        throw new Error(
          'Could not load the auction. Reconnect and sign in again.',
        )
      this.report('Offline')
    }
    return this
  }
  save(game: Game) {
    if (this.stopped || this.hasConflict) return
    if (this.current?.game !== game) {
      this.saved.pending.push({
        revision: (this.current?.revision ?? 0) + 1,
        change_id: crypto.randomUUID(),
        game,
      })
      if (!this.persist()) return
    }
    if (this.pending || this.status === 'Offline') void this.flush()
  }
  async flush() {
    if (this.stopped || this.busy || this.hasConflict) return
    window.clearTimeout(this.timer)
    this.busy = true
    try {
      if (!navigator.onLine) throw new Error('Offline')
      if (lastHost() !== this.id) {
        this.report('Sign in again')
        return
      }
      this.report('Saving')
      if (!this.pending) {
        const remote = await latest()
        if (remote?.change_id !== this.saved.committed?.change_id) {
          this.report('Conflict')
          return
        }
      }
      while (this.pending && !this.stopped) {
        const batch = this.saved.pending.slice(0, 20)
        const { error, status } = await client
          .from('auction_saves')
          .insert(batch)
          .abortSignal(AbortSignal.timeout(8000))
        if (this.stopped) return
        if (error) {
          if (error.code === '23505') {
            this.reconcile(await latest())
            if (this.hasConflict) return
            if (this.saved.pending[0] === batch[0]) throw error
            continue
          }
          if (status === 401 || status === 403) {
            this.report('Sign in again')
            return
          }
          throw error
        }
        this.saved.committed = batch.at(-1)!
        this.saved.pending.splice(0, batch.length)
        if (!this.persist()) return
      }
      this.report('Synced')
    } catch {
      if (!this.stopped) {
        this.report(navigator.onLine ? 'Retrying' : 'Offline')
        this.timer = window.setTimeout(() => void this.flush(), 5000)
      }
    } finally {
      this.busy = false
    }
  }
  async useCloud() {
    const remote = await latest()
    if (!remote) throw new Error('No cloud snapshot was found.')
    this.disk = localStorage.getItem(this.key)
    this.saved = { committed: remote, pending: [] }
    this.persist()
    this.report('Synced')
    return remote.game
  }
  stop() {
    this.stopped = true
    window.clearTimeout(this.timer)
  }
  async signOut() {
    this.stop()
    if (localStorage.getItem(this.key) === this.disk)
      localStorage.removeItem(this.key)
    try {
      await client.auth.signOut({ scope: 'local' })
    } finally {
      sessionStorage.removeItem(authKey)
    }
  }
}
