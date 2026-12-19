import { chromium } from 'playwright'
import readXlsxFile from 'read-excel-file/node'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
})
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    offline: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let dismiss = false
  page.on('dialog', (d) => (dismiss ? d.dismiss() : d.accept()))
  page.setDefaultTimeout(3500)
  await page.clock.install()
  await page.goto(new URL('../dist/index.html', import.meta.url).href)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const text = async (s) => page.getByText(s, { exact: true }).first().waitFor()
  const noOverflow = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  for (const width of [1440, 1024, 900, 820, 768, 690, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await noOverflow()
  }
  const field = (name) => page.getByRole('textbox', { name, exact: true })
  const heading = (name) =>
    page.getByRole('heading', { level: 1, name, exact: true }).waitFor()
  const departmentNames = () =>
    page
      .getByRole('textbox', { name: /^Department \d+ name$/ })
      .evaluateAll((inputs) => inputs.map((input) => input.value))
  await heading('No players yet')
  await text('Setup needed')
  await page.evaluate(() =>
    localStorage.setItem(
      'lwp.auction.v2',
      JSON.stringify({ phase: 'ready', queue: [{ name: 'Old', dept: 10 }] }),
    ),
  )
  await page.reload()
  await heading('No players yet')
  await click('Open Setup')
  assert.equal(await page.locator('textarea').count(), 8)
  assert.deepEqual(await departmentNames(), [
    'Production',
    'Decor',
    'Design',
    'Accounts & Admin',
    'Client Servicing & Social Media',
    'Others 1',
    'Others 2',
    'Others 3',
  ])
  await field('Captain 1').fill('Host One')
  await field('Team 1').fill('Snow Team')
  await field('Players in Production').fill('Jo Doe\nAlex Example')
  await field('Department 5 name').fill('Client Services')
  await field('Players in Client Services').fill('Sam Last')
  assert.equal(await button('Remove Production').count(), 0)
  await click('Remove Others 3')
  assert.equal(await page.locator('textarea').count(), 7)
  await click('Add department')
  await field('Department 8 name').fill('production')
  await click('Save setup')
  await text('Choose a different name for each department.')
  await field('Department 8 name').fill('Guests')
  await field('Players in Guests').fill('Zed Guest')
  await click('Save setup')
  await heading('Jo Doe')
  await text('Round 1')
  assert.doesNotMatch(await page.locator('main').innerText(), /Production/)
  await click('Auction rules')
  await text('15 seconds for live bidding')
  await text('Choose who goes next')
  await click('Close')
  await click('Player 1 of 4')
  await page.getByText('4. Zed Guest').waitFor()
  assert.equal(await button('Bring up Sam Last').count(), 0)
  assert.equal(await button('Bring up Zed Guest').count(), 0)
  await click('Bring up Alex Example')
  await heading('Alex Example')
  await page.reload()
  await heading('Alex Example')
  await click('Player 1 of 4')
  await page.getByText('2. Jo Doe').waitFor()
  await click('Bring up Jo Doe')
  await heading('Jo Doe')
  await click('Start bidding')
  await page.getByRole('combobox').selectOption('80')
  await page.locator('.cards button').first().click()
  await text('Leading')
  await click('Pause')
  await page.reload()
  await text('Paused')
  await click('Resume')
  await page.clock.fastForward(10500)
  await text('Live bidding')
  assert.doesNotMatch(
    await page.locator('main').innerText(),
    /Government & Corporate Events/,
  )
  assert.match(await page.locator('.clock').innerText(), /00:1[45]/)
  await page.keyboard.press('2')
  await text('Next bid 100 pts')
  await click('Undo bid')
  await text('Next bid 90 pts')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await noOverflow()
  }
  await page.clock.fastForward(15500)
  await text('Sold')
  await text('Snow Team · 80 pts')
  await click('Next player')
  await click('Start bidding')
  assert.equal(await page.locator('.cards button').first().isDisabled(), true)
  await page.getByRole('combobox').selectOption('150')
  await page.locator('.cards button').nth(1).click()
  await text('Sold')
  await click('Undo')
  await text('Alex Example')
  await click('Skip player')
  await click('Next player')
  await click('Start bidding')
  await page.locator('.cards button').last().click()
  await click('Sell now')
  await click('Next player')
  await heading('Zed Guest')
  await click('Start bidding')
  await page.locator('.cards button').nth(2).click()
  await click('Sell now')
  await click('Finish auction')
  await text('Auction complete')
  await click('View teams')
  await text('920 pts left')
  await page.reload()
  await click('Teams')
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await noOverflow()
  }
  const workbook = page.waitForEvent('download')
  await click('Export Excel')
  const file = await workbook
  assert.equal(file.suggestedFilename(), 'LWP-auction-teams.xlsx')
  const tabs = await readXlsxFile(await file.path())
  assert.equal(tabs.length, 8)
  assert.deepEqual(tabs[0].data[3], ['Snow Team', 'Host One', 1, 80, 920])
  assert.deepEqual(tabs[0].data[4], [
    'Reindeer Rebels',
    'Captain 2',
    0,
    0,
    1000,
  ])
  assert.deepEqual(tabs[0].data[5], ['Snow Squad', 'Captain 3', 1, 20, 980])
  assert.equal(tabs[1].sheet, '1. Snow Team')
  assert.deepEqual(tabs[1].data.slice(3), [['Jo Doe', 'Production', 80]])
  assert.deepEqual(tabs[3].data.slice(3), [['Zed Guest', 'Guests', 20]])
  assert.deepEqual(tabs[6].data.slice(3), [['Sam Last', 'Client Services', 20]])
  assert.equal(tabs[7].sheet, 'Unsold')
  assert.deepEqual(tabs[7].data.slice(3), [['Alex Example', 'Production']])
  await page.setViewportSize({ width: 1440, height: 844 })
  await click('History')
  const download = page.waitForEvent('download')
  await click('Export CSV')
  const csv = await readFile(await (await download).path(), 'utf8')
  assert.match(csv, /Jo Doe","Production","Snow Team","Host One","80"/)
  assert.match(csv, /Alex Example","Production","Unsold"/)
  assert.match(csv, /Zed Guest","Guests","Snow Squad","Captain 3","20"/)
  await click('Setup')
  dismiss = true
  const confirmation = page.waitForEvent('dialog')
  await click('Reset auction')
  assert.match((await confirmation).message(), /practice auction/)
  dismiss = false
  await click('Cancel')
  await click('Retry unsold (1)')
  await text('Alex Example')
  await click('Teams')
  assert.equal(await button('Export Excel').count(), 0)
  await click('Setup')
  await click('Reset auction')
  await page.reload()
  await text('Player 1 of 4')
  await heading('Jo Doe')
  await text('Host One')
  await text('Snow Team')
  await click('History')
  await text('No results yet')
  await click('Back to auction')
  await click('Skip player')
  await click('Setup')
  await click('Clear player list')
  await field('Players in Design').fill('P1\nP2\nP3\nP4\nP5\nP6\nP7')
  await click('Start new auction')
  await page.reload()
  await text('Player 1 of 7')
  await heading('P1')
  await text('Host One')
  await text('Snow Team')
  assert.ok(await page.evaluate(() => localStorage.getItem('lwp.auction.v2')))
  const teamField = field
  await click('Start bidding')
  await page.getByRole('combobox').selectOption('150')
  await page.locator('.team').first().click()
  await click('Next player')
  await click('Setup')
  await click('Add team')
  await teamField('Team 7').fill('Snow Team')
  await teamField('Captain 7').fill('Seven')
  await click('Save setup')
  await text('Choose a different name for each team.')
  await teamField('Team 7').fill('Ice Caps')
  await click('Add team')
  await click('Remove last team')
  await click('Save setup')
  await page.reload()
  await text('Ice Caps')
  assert.equal(await page.locator('.team').count(), 7)
  assert.match(await page.locator('.team').first().innerText(), /850/)
  assert.match(await page.locator('.team').last().innerText(), /1,000/)
  await click('Start bidding')
  await page.keyboard.press('7')
  await text('Ice Caps leads at 20 pts')
  await click('Setup')
  assert.equal(await button('Remove last team').count(), 0)
  for (let n = 8; n <= 11; n++) {
    await click('Add team')
    await teamField('Team ' + n).fill('Group ' + n)
    await teamField('Captain ' + n).fill('Leader ' + n)
  }
  assert.equal(await button('Remove Design').count(), 0)
  await click('Remove Decor')
  await field('Department 2 name').fill('Design Studio')
  await click('Save setup')
  await text('Paused')
  await click('Resume')
  await page.keyboard.press('0')
  await text('Group 10 leads at 30 pts')
  await page.locator('.team').last().click()
  await text('Group 11 leads at 40 pts')
  for (const width of [1440, 1150, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await noOverflow()
  }
  await click('Sell now')
  await page.reload()
  await text('Group 11 · 40 pts')
  await click('Teams')
  await text('960 pts left')
  await text('850 pts left')
  await text('Leader 11')
  assert.equal(
    await page.getByText('Design Studio', { exact: true }).count(),
    2,
  )
  await click('History')
  const updated = page.waitForEvent('download')
  await click('Export CSV')
  const updatedCsv = await readFile(await (await updated).path(), 'utf8')
  assert.match(updatedCsv, /P1","Design Studio","Snow Team","Host One","150"/)
  assert.match(updatedCsv, /P2","Design Studio","Group 11","Leader 11","40"/)
  await click('Setup')
  assert.equal(await page.locator('textarea').count(), 7)
  assert.equal((await departmentNames())[1], 'Design Studio')
  await click('Reset auction')
  await page.reload()
  await text('Leader 11')
  await text('Player 1 of 7')
  await heading('P1')
  assert.equal(
    await page.locator('.team').filter({ hasText: '1,000' }).count(),
    11,
  )
  assert.deepEqual(errors, [])
  console.log('Offline auction passed at desktop, tablet and phone widths.')
} finally {
  await browser.close()
}
