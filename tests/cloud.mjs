import { chromium } from 'playwright'
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const url = 'https://ghnzyhezzuiiwbdbftll.supabase.co'
const admin = createClient(url, readFileSync(0, 'utf8').trim(), {
  auth: { persistSession: false, autoRefreshToken: false },
})
const email = 'temp-' + randomUUID() + '@auction.invalid'
const password = randomUUID()
const base = 'https://madhu-u.github.io/LWP-auction/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
})
const { data, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: { auction_host: true },
})
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
const text = (p, t) => p.getByText(t, { exact: true }).first().waitFor()
const synced = (p) => text(p, 'Host · Synced')
async function device() {
  const p = await browser.newPage({ serviceWorkers: 'block' })
  p.on('dialog', (d) => d.accept())
  p.on('pageerror', (e) => console.error(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname)
  })
  p.setDefaultTimeout(12000)
  await p.route(base, (r) =>
    r.fulfill({ path: 'dist/index.html', contentType: 'text/html' }),
  )
  await p.route(url + '/auth/v1/token**', (r) =>
    r.continue({
      postData: JSON.stringify({ ...r.request().postDataJSON(), email }),
    }),
  )
  await p.goto(base)
  await click(p, 'Host sign in')
  await p.getByLabel('Host code').fill(password)
  await click(p, 'Sign in')
  await synced(p)
  return p
}
try {
  if (error) throw error
  const a = await device()
  console.log('Private test host signed in')
  await click(a, 'Setup')
  await a.getByLabel('Captain 1', { exact: true }).fill('Test host')
  await a
    .getByLabel('Players in Production', { exact: true })
    .fill('Cloud One\nCloud Two\nCloud Three')
  await click(a, 'Add team')
  await a.getByLabel('Team 7', { exact: true }).fill('Online Seven')
  await a.getByLabel('Captain 7', { exact: true }).fill('New captain')
  await click(a, 'Save setup')
  await synced(a)
  await click(a, 'Start bidding')
  await a.getByRole('combobox').selectOption('80')
  await a.keyboard.press('7')
  await click(a, 'Pause')
  await synced(a)
  await a.reload()
  await text(a, 'Paused')
  const b = await device()
  await text(b, 'Paused')
  await text(b, 'Test host')
  await text(b, 'New captain')
  await text(b, 'Online Seven leads at 80 pts')
  console.log('Second device recovered the paused bid')
  await a.context().setOffline(true)
  await click(a, 'Sell now')
  await text(a, 'Sold')
  await text(a, 'Host · Offline')
  await a.reload()
  await text(a, 'Sold')
  await a.context().setOffline(false)
  await synced(a)
  console.log('Offline changes survived reload and synced')
  await click(b, 'Undo bid')
  await text(b, 'Host · Conflict')
  await click(b, 'Host controls')
  await click(b, 'Load cloud version')
  await text(b, 'Sold')
  await synced(b)
  console.log('Stale host blocked and recovered cloud sale')
  await click(b, 'Host controls')
  const [download] = await Promise.all([
    b.waitForEvent('download'),
    click(b, 'Download backup'),
  ])
  const backup = readFileSync(await download.path())
  assert.equal(JSON.parse(backup).game.history[0].bid.price, 80)
  await click(b, 'Close')
  await click(b, 'Setup')
  await click(b, 'Reset auction')
  await text(b, 'Player 1 of 3')
  await synced(b)
  await a.reload()
  await synced(a)
  await text(a, 'Player 1 of 3')
  await text(a, 'Online Seven')
  await click(a, 'History')
  await text(a, 'No results yet')
  console.log('Reset synced to the other device and kept the added team')
  await click(b, 'Host controls')
  await click(b, 'Sign out')
  await text(b, 'Practice · Local only')
  await text(b, 'Captain 1')
  await click(b, 'Host sign in')
  await b.getByLabel('Restore backup').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: backup,
  })
  await text(b, 'Sold')
  await text(b, 'Online Seven · 80 pts')
  console.log('Sign out returned to practice, backup restored')
  const host = createClient(
    url,
    'sb_publishable_7VXbPB_7oPbBrLTh2xblLA_rJo8pJNl',
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  const { error: loginError } = await host.auth.signInWithPassword({
    email,
    password,
  })
  if (loginError) throw loginError
  const { data: rows, error: readError } = await host
    .from('auction_saves')
    .select('revision,game')
    .eq('owner_id', data.user.id)
    .order('revision')
  if (readError) throw readError
  assert.deepEqual(
    rows.map((r) => r.revision),
    [1, 2, 3, 4, 5, 6, 7],
  )
  assert.equal(rows.at(-2).game.history[0].bid.price, 80)
  assert.equal(rows.at(-2).game.history[0].bid.team, 6)
  assert.deepEqual(rows.at(-1).game.history, [])
  assert.equal(rows.at(-1).game.queue.length, 3)
  console.log('Every change saved once')
} finally {
  await browser.close()
  if (data?.user) {
    const { error } = await admin.auth.admin.deleteUser(data.user.id)
    if (error) throw error
  }
}
