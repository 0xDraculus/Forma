import { chromium } from 'playwright-core'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir, readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--disable-background-networking'],
})
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  offline: true,
  reducedMotion: 'no-preference',
})
const p = await ctx.newPage()
p.setDefaultTimeout(4000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push('Unexpected remote request')
})
const url = pathToFileURL(resolve('dist/index.html')).href
const role = (role, name) => p.getByRole(role, { name, exact: true })
const btn = (name) => role('button', name)
const click = async (name) => btn(name).first().click()
const nav = async (name) => {
  await role('link', name).click()
  await p.locator('.shell[data-area="' + name + '"]').waitFor()
}
const field = (name) => p.locator('dialog [name="' + name + '"]')
const fill = async (name, value) => field(name).fill(value)
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('forma:v1')))
const audit = async (name) => {
  const results = await new AxeBuilder({ page: p })
    .setLegacyMode()
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  console.log(
    name,
    JSON.stringify(results.violations.map((v) => [v.id, v.nodes.map((n) => n.target).slice(0, 5)])),
  )
}
const expectText = async (text) => p.getByText(text, { exact: true }).first().waitFor()
const shot = async (name) => {
  await p.waitForTimeout(320)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
try {
  await mkdir('test-results', { recursive: true })
  await p.goto(url)
  await expectText('Push day')
  await click('250 ml')
  await click('Complete Study algorithms')
  await p.reload()
  assert.equal((await read()).logs[(await read()).anchor].water, 1750)
  await btn('Reopen Study algorithms').waitFor()
  await click('Add task')
  await fill('name', 'Screen test')
  await field('repeat').selectOption('Weekly')
  await audit('task dialog')
  await p.locator('dialog button.primary').click()
  await nav('Daily')
  await expectText('Screen test')
  await click('Priority')
  await click('This week')
  await p.getByText('Screen test', { exact: true }).first().click()
  await fill('date', '2027-01-25')
  await click('Save changes')
  assert.equal((await read()).tasks.filter((t) => t.name === 'Screen test').length, 2)
  await click('Timeline')
  await click('Today')
  await p.locator('input[name="name"]').fill('Push report')
  await click('Add task')
  await expectText('Push report')
  const from = p.locator('.taskRow').filter({ hasText: 'Push report' })
  await p.waitForTimeout(450)
  await from.scrollIntoViewIfNeeded()
  await from.dragTo(p.locator('.weekStrip button').nth(1), {
    sourcePosition: { x: 30, y: 32 },
    steps: 15,
  })
  await p.waitForFunction(() => {
    const d = JSON.parse(localStorage.getItem('forma:v1'))
    return d.tasks.find((t) => t.name === 'Push report').date !== d.anchor
  })
  const daily = await read()
  assert.notEqual(daily.tasks.find((t) => t.name === 'Push report').date, daily.anchor)
  console.log('PASS schedule')
  await nav('Sports')
  await click('Add day')
  await fill('name', 'Test split')
  await click('Save day')
  await click('Duplicate day')
  await click('Move day left')
  await p.waitForTimeout(380)
  await click('Custom')
  await fill('name', 'Test curl')
  await click('Create exercise')
  await p.getByRole('searchbox').fill('test')
  await p.getByRole('combobox', { name: 'Equipment' }).selectOption('Dumbbells')
  await click('Add Test curl')
  await fill('sets', '2')
  await fill('weight', '5.5')
  await fill('rest', '30')
  await click('Add to workout')
  await click('Start workout')
  await click('Test curl set 1')
  await btn('Skip rest').waitFor()
  await audit('workout')
  await shot('active')
  await p.reload()
  await click('Resume active workout')
  await click('Skip rest')
  await click('Test curl set 2')
  await click('Finish workout')
  assert.equal((await read()).history[0].sets, 2)
  await click('Workout history')
  await expectText('Test split')
  await p.keyboard.press('Escape')
  console.log('PASS workouts')
  await nav('Study')
  await click('New project')
  await fill('name', 'Writing')
  await click('Save project')
  await click('Add task')
  await fill('name', 'Write weekly column')
  await fill('steps', 'Outline\nDraft')
  await click('Save task')
  await click('Expand Write weekly column')
  await p.locator('.detail input').first().check()
  assert.ok((await read()).items.at(-1).steps[0].done)
  await click('Complete Write weekly column')
  await click('Done')
  await expectText('Write weekly column')
  await nav('Work')
  await click('Due soon')
  await click('Expand Send design proposal')
  await p.locator('select[name="status"]').selectOption('Done')
  assert.equal((await read()).items.find((i) => i.name === 'Send design proposal').status, 'Done')
  console.log('PASS projects')
  await nav('Health')
  await click('Dinner')
  await fill('note', 'Test meal')
  await click('Save meal')
  await click('Edit goal')
  await fill('goal', '3000')
  await click('Save changes')
  await click('500 ml')
  await click('Sore')
  await p.locator('select[name="sleep"]').selectOption('8')
  const data = await read()
  assert.equal(data.logs[data.anchor].body, 'Sore')
  assert.equal(data.logs[data.anchor].water, 2250)
  assert.equal(data.logs[data.anchor].meals.length, 3)
  assert.equal(data.goal, 3000)
  console.log('PASS health')
  await click('Settings and Data Vault')
  await click('Backups')
  await audit('vault')
  await shot('vault')
  const download = async (button) => {
    const [d] = await Promise.all([p.waitForEvent('download'), click(button)])
    return readFile(await d.path(), 'utf8')
  }
  const plain = await download('Export JSON')
  assert.deepEqual(JSON.parse(plain), data)
  await fill('backup-passphrase', 'temporary test 123')
  const locked = await download('Export encrypted')
  assert.ok(!locked.includes('Test meal'))
  await click('Storage')
  await click('Start fresh')
  await click('Erase all data')
  assert.equal((await read()).tasks.length, 0)
  await click('Settings and Data Vault')
  await click('Backups')
  const use = async (raw) => {
    await field('backup').setInputFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(raw),
    })
    await click('Review import')
  }
  await use('{"version":1}')
  await expectText('This backup has invalid or missing data. Choose a different Forma backup.')
  await fill('backup-passphrase', 'temporary test 123')
  await use(locked)
  await click('Replace local data')
  assert.deepEqual(await read(), data)
  await click('Settings and Data Vault')
  await click('Sync')
  await p.locator('input[name="sync"]').check()
  await fill('url', 'http://example.org')
  await click('Pull backup')
  await expectText('Enter your backup passphrase.')
  await fill('backup-passphrase', 'something local')
  await click('Pull backup')
  await expectText('Use HTTPS or local HTTP without credentials, query parameters or fragments.')
  await p.keyboard.press('Escape')
  console.log('PASS vault')
  await p.setViewportSize({ width: 360, height: 774 })
  await nav('Overview')
  await click('Quick add')
  await click('Daily task')
  await fill('name', 'Phone task')
  await shot('mobileDialog')
  await p.locator('dialog button.primary').click()
  await nav('Sports')
  await shot('mobileSports')
  await nav('Work')
  await shot('mobileWork')
  await nav('Daily')
  await shot('mobileDaily')
  await click('Settings and Data Vault')
  await p.locator('[name="persist"]').click()
  await click('Erase saved copy')
  await p.reload()
  await expectText('Temporary')
  await expectText('No tasks planned.')
  console.log('PASS small screen and temporary mode')
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(
    errors,
    await p
      .locator('body')
      .innerText()
      .then((t) => t.slice(-600)),
  )
  await shot('failure')
  throw e
} finally {
  await browser.close()
}
