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
  await text('Player 1 of 97')
  await text('PB Gowda')
  await page.evaluate(() => {
    localStorage.removeItem('lwp.auction.v2')
    localStorage.setItem(
      'lwp.auction.v1',
      JSON.stringify({ phase: 'ready', queue: [] }),
    )
  })
  await page.reload()
  await click('Player 1 of 97')
  await page.getByText('97. Shruthi Sunagar').waitFor()
  await click('Close')
  await click('Setup')
  assert.equal(await page.locator('textarea').count(), 11)
  await page
    .getByRole('textbox', { name: 'Captain 1', exact: true })
    .fill('Host One')
  await click('Clear player list')
  await page
    .getByRole('textbox', { name: 'Team 1', exact: true })
    .fill('Snow Team')
  await page
    .getByRole('textbox', {
      name: 'Government & Corporate Events',
      exact: true,
    })
    .fill('Jo Doe\nAlex Example')
  await page
    .getByRole('textbox', { name: 'Iksha & Kalanation', exact: true })
    .fill('Sam Last')
  await click('Save setup')
  await text('Jo Doe')
  await text('Round 1')
  assert.doesNotMatch(
    await page.locator('main').innerText(),
    /Government & Corporate Events/,
  )
  await click('Auction rules')
  await text('15 seconds for live bidding')
  await click('Close')
  await click('Player 1 of 3')
  await page.getByText('3. Sam Last').waitFor()
  await click('Close')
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
  assert.equal(tabs[1].sheet, '1. Snow Team')
  assert.deepEqual(tabs[1].data.slice(3), [
    ['Jo Doe', 'Government & Corporate Events', 80],
  ])
  assert.deepEqual(tabs[6].data.slice(3), [
    ['Sam Last', 'Iksha & Kalanation', 20],
  ])
  assert.equal(tabs[7].sheet, 'Unsold')
  assert.deepEqual(tabs[7].data.slice(3), [
    ['Alex Example', 'Government & Corporate Events'],
  ])
  await page.setViewportSize({ width: 1440, height: 844 })
  await click('History')
  const download = page.waitForEvent('download')
  await click('Export CSV')
  const csv = await readFile(await (await download).path(), 'utf8')
  assert.match(
    csv,
    /Jo Doe","Government & Corporate Events","Snow Team","Host One","80"/,
  )
  assert.match(csv, /Alex Example","Government & Corporate Events","Unsold"/)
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
  await text('Player 1 of 3')
  await text('Jo Doe')
  await text('Host One')
  await text('Snow Team')
  await click('History')
  await text('No results yet')
  await click('Back to auction')
  await click('Skip player')
  await click('Setup')
  await click('Restore event roster')
  await click('Start new auction')
  await page.reload()
  await text('Player 1 of 97')
  await text('Host One')
  await text('Snow Team')
  assert.ok(await page.evaluate(() => localStorage.getItem('lwp.auction.v1')))
  const teamField = (name) => page.getByRole('textbox', { name, exact: true })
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
  await click('History')
  const updated = page.waitForEvent('download')
  await click('Export CSV')
  assert.match(
    await readFile(await (await updated).path(), 'utf8'),
    /Group 11","Leader 11","40"/,
  )
  await click('Setup')
  await click('Reset auction')
  await page.reload()
  await text('Leader 11')
  await text('Player 1 of 97')
  assert.equal(
    await page.locator('.team').filter({ hasText: '1,000' }).count(),
    11,
  )
  assert.deepEqual(errors, [])
  console.log('Offline auction passed at desktop, tablet and phone widths.')
} finally {
  await browser.close()
}
