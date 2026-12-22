import { chromium, type Page } from 'playwright-core'
import { mkdtempSync, mkdirSync, existsSync } from 'node:fs'
import { join, resolve, extname } from 'node:path'
import { randomBytes } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { addresses, homeServer } from '../bridge/server'
import { seed } from './shared/seed'
const desktop = resolve('../desktop')
const code = randomBytes(16).toString('hex')
const hosts = addresses().slice(0, 1)
const server = await homeServer({
  directory: mkdtempSync(resolve('../tests/ui-')),
  desktop,
  code,
  port: 0,
  hosts,
})
const origin = 'http://127.0.0.1:' + server.port
const lan = 'http://' + (hosts[0] ?? '127.0.0.1') + ':' + server.port
const out = resolve('../tests/results')
mkdirSync(out, { recursive: true })
const b = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--disable-background-networking'],
})
const errors: string[] = []
const pages: Page[] = []
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function device(width: number, height: number, native = false) {
  const p = await b.newPage({
    viewport: { width, height },
    reducedMotion: 'reduce',
    hasTouch: native,
  })
  pages.push(p)
  if (native) await p.context().grantPermissions(['local-network-access'], { origin })
  p.on('response', (r) => {
    if (r.url().endsWith('v1/merge'))
      console.log('merge', r.status(), r.headers()['access-control-allow-origin'] ?? 'none')
  })
  p.on('pageerror', (e) => {
    console.log('UI error', e.message.slice(0, 250))
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log('log', m.text().replaceAll(lan, '[home]').slice(0, 500))
  })
  p.setDefaultTimeout(6500)
  await p.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (![origin, lan].includes(url.origin)) return route.abort()
    // Supply only the exported mobile UI assets. All /v1/merge requests go to the running HTTP server.
    if (!native || url.pathname === '/v1/merge') return route.continue()
    const path = join(
      process.cwd(),
      'bundle',
      url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname),
    )
    if (!existsSync(path)) return route.abort()
    return route.fulfill({
      path,
      contentType: extname(path) === '.js' ? 'application/javascript' : undefined,
    })
  })
  await p.goto(origin)
  return p
}
const button = (p: any, name: string) => p.getByRole('button', { name, exact: true }).first()
const tap = (p: any, name: string) => button(p, name).click()
const visible = (p: any, label: string) => p.getByText(label, { exact: true }).first().waitFor()
async function snapshot(p: Page, name: string) {
  await wait(260)
  await p.screenshot({ path: join(out, name + '.png') })
}
async function connect(p: Page) {
  await tap(p, 'Settings and Data Vault')
  await p.getByLabel('Home host IP', { exact: true }).fill(hosts[0] ?? '127.0.0.1')
  await p.getByLabel('Port', { exact: true }).fill(String(server.port))
  await p.getByLabel('Pairing code', { exact: true }).fill(code)
  await tap(p, 'Sync now')
  await p
    .getByText(/^Synced at/)
    .first()
    .waitFor()
  await p.getByRole('switch').click()
  await p
    .getByText(/^Synced at/)
    .first()
    .waitFor()
  await tap(p, 'Close')
}
try {
  const web = await device(1440, 900)
  const frame = web.frameLocator('#original')
  await visible(frame, 'Daily plan')
  await tap(frame, 'Settings and Data Vault')
  await frame.getByText('Backups', { exact: true }).click()
  const old = seed()
  await frame.getByLabel('Backup file').setInputFiles({
    name: 'original-example.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  })
  await tap(frame, 'Review import')
  await tap(frame, 'Replace local data')
  await wait(700)
  const imported = await web.evaluate(() => JSON.parse(localStorage.getItem('forma:v1')!))
  assert.deepEqual(imported.tasks, old.tasks)
  assert.deepEqual(imported.days, old.days)
  assert.deepEqual(imported.exercises.slice(0, 20), old.exercises)
  console.log(
    'PASS original-format backup imported with tasks, workout days and exercise IDs unchanged',
  )
  await frame.getByRole('link', { name: 'Sports', exact: true }).click()
  await visible(frame, 'Exercise library')
  await wait(500)
  const n = await frame.locator('.exerciseCard').count()
  console.log('Desktop exercises', n)
  assert.equal(n, 176)
  await tap(frame, 'Gym 100')
  assert.equal(await frame.locator('.exerciseCard:visible').count(), 100)
  await snapshot(web, 'gym')
  await frame.getByLabel('Search Gym 100').fill('سكوات بلغاري')
  await tap(frame, 'Add Bulgarian split squat')
  await frame.getByText(/Rest your rear foot/).waitFor()
  await frame.locator('[name=sets]').fill('4')
  await frame.locator('[name=reps]').fill('12')
  await frame.locator('[name=rest]').fill('75')
  await tap(frame, 'Add to workout')
  await frame.getByLabel('Search Gym 100').fill('')
  await tap(frame, 'Gym 100')
  console.log('PASS desktop Gym 100 toggle, Arabic search, split selection and custom prescription')
  await frame.getByLabel('All equipment').selectOption('Cables')
  await wait(300)
  await snapshot(web, 'desktop')
  await tap(frame, 'Add Cable crossover')
  await frame.getByText(/Keep a slight elbow bend/).waitFor()
  await frame.locator('[name=sets]').fill('6')
  await tap(frame, 'Add to workout')
  await wait(300)
  await tap(frame, 'Settings and Data Vault')
  await tap(frame, 'Home network')
  await frame.getByLabel('Pairing code', { exact: true }).fill(code)
  await frame.getByLabel('Auto-sync every 5 seconds').check()
  await frame.getByText(/^Synced at/).waitFor()
  await frame.locator('[data-close]').click()
  await tap(frame, 'Close')
  console.log('PASS original page plus LAN add-on, new cable filter, cues and schedule')
  const phone = await device(390, 844, true),
    pad = await device(1024, 900, true)
  for (const p of [phone, pad]) {
    await visible(p, 'Daily plan')
    await connect(p)
  }
  await snapshot(phone, 'phone')
  await snapshot(pad, 'tablet')
  await tap(phone, 'Health')
  await tap(phone, 'Add 250 ml')
  await tap(pad, 'Sports')
  await visible(pad, 'Cable crossover')
  await visible(pad, 'Bulgarian split squat')
  await tap(pad, 'Gym 100')
  await visible(pad, '100 matches')
  await tap(pad, 'Edit Bulgarian split squat')
  assert.equal(await pad.getByLabel('Reps', { exact: true }).inputValue(), '12')
  assert.equal(await pad.getByLabel('Sets', { exact: true }).inputValue(), '4')
  assert.equal(await pad.getByLabel('Rest (seconds)', { exact: true }).inputValue(), '75')
  await tap(pad, 'Close')
  await pad
    .getByText(/6 × 10 reps/)
    .first()
    .waitFor()
  await snapshot(pad, 'training')
  await tap(pad, 'Edit Cable crossover')
  await pad.getByLabel('Reps', { exact: true }).fill('14')
  await tap(pad, 'Save changes')
  await tap(phone, 'Quick add')
  await tap(phone, 'Daily task')
  await phone.getByLabel('Task name', { exact: true }).fill('Phone to iPad')
  await tap(phone, 'Save task')
  await web.waitForFunction(
    () => {
      const d = JSON.parse(localStorage.getItem('forma:v1')!)
      return (
        d.tasks.some((t: any) => t.name === 'Phone to iPad') &&
        d.days[0].entries.some((v: any) => v.exercise === 'plus-02' && v.reps === 14) &&
        d.logs[d.anchor].water === 1750
      )
    },
    null,
    { timeout: 23500 },
  )
  await frame.getByRole('link', { name: 'Daily', exact: true }).click()
  await visible(frame, 'Phone to iPad')
  await tap(frame, 'Complete Phone to iPad')
  await tap(pad, 'Daily')
  await button(pad, 'Reopen Phone to iPad').waitFor({ timeout: 23000 })
  console.log(
    'PASS manual pairing and five-second auto-sync in three isolated UIs: mobile task and water, tablet reps, desktop completion',
  )
  await tap(phone, 'Sports')
  await tap(phone, 'Gym 100')
  await visible(phone, '100 matches')
  await phone.getByLabel('Search 176 exercises').fill('تجديف')
  await tap(phone, 'Add Rowing machine')
  await phone.getByText(/Drive with your legs/).waitFor()
  await snapshot(phone, 'gym-phone')
  await tap(phone, 'Close')
  await tap(phone, 'Gym 100')
  await phone.getByLabel('Search 176 exercises').fill('Pallof')
  await tap(phone, 'Add Pallof press')
  await phone.getByText(/Stand side-on/).waitFor()
  await snapshot(phone, 'exercise')
  await tap(phone, 'Add to workout')
  await tap(phone, 'Start workout')
  await tap(phone, 'Complete Bench press set 1')
  await visible(phone, 'Rest timer')
  await tap(phone, 'Skip rest')
  await tap(phone, 'Finish workout')
  await tap(phone, 'Work')
  await tap(phone, 'Expand Send design proposal')
  await tap(phone, 'Complete Confirm timeline')
  await tap(phone, 'Study')
  await tap(phone, 'Expand Graph traversal')
  await tap(phone, 'Complete Trace a breadth-first search')
  await tap(phone, 'Daily')
  await tap(phone, 'Priority')
  await tap(phone, 'This week')
  await visible(phone, 'Urgent & high')
  await phone.reload()
  await visible(phone, 'Local only')
  await tap(phone, 'Daily')
  await visible(phone, 'Phone to iPad')
  assert.equal(errors.length, 0)
  console.log('PASS live companion workout, study, work, daily, offline reload, no page exceptions')
} catch (e) {
  for (const [i, p] of pages.entries()) {
    console.log('surface', i, (await p.locator('body').innerText()).slice(0, 250))
    await snapshot(p, 'failed' + i)
  }
  console.error(String(e).replaceAll(code, '[test code]').slice(0, 650))
  process.exitCode = 1
} finally {
  await b.close()
  await server.stop()
}
