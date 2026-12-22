import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'

import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { homeServer, addresses } from '../bridge/server'
import { Replica } from './shared/replica'
import { blank, project, merge, changes } from './shared/ledger'
import { seed } from './shared/seed'
import { schema, defaultEntry, emptyHealth } from './shared/model'
import { extra, describe, gymIds, withLibrary } from './shared/library'
import { svg } from './shared/art'
import { address } from './shared/wire'
async function run() {
  const desktop = join(process.cwd(), '../desktop')
  const directory = mkdtempSync(join(process.cwd(), '../tests/bridge-'))
  const code = randomBytes(16).toString('hex')
  const hosts = addresses().slice(0, 1)
  const start = () => homeServer({ directory, desktop, code, port: 0, hosts })
  let server = await start()
  const home = { host: hosts[0] || '127.0.0.1', port: String(server.port), code }
  try {
    const app = blank()
    assert.equal(app.exercises.length, 176)
    assert.equal(gymIds.size, 100)
    assert.equal(new Set(app.exercises.map((e) => e.name.toLowerCase())).size, 176)
    const gym = app.exercises.filter((e) => gymIds.has(e.id))
    assert.equal(new Set(gym.map((e) => describe(e).ar)).size, 100)
    assert.equal(new Set(gym.map((e) => describe(e).cue)).size, 100)
    const old = { ...blank(), exercises: app.exercises.slice(0, 76) }
    const preserved = structuredClone(old)
    const upgraded = withLibrary(old)
    assert.deepEqual({ ...upgraded, exercises: upgraded.exercises.slice(0, 76) }, preserved)
    assert.deepEqual(withLibrary(upgraded), upgraded)
    const schedule = new Replica(upgraded, null, 'first', randomBytes)
    const existing = new Replica(preserved, null, 'second', randomBytes)
    const days = Array.from({ length: 3 }, (_, i) => ({
      id: 'day-' + i,
      name: 'Day ' + (i + 1),
      focus: 'Gym',
      rest: false,
      entries: gym
        .filter((_, j) => j % 3 === i)
        .map((e, t) => ({
          ...defaultEntry(e.id),
          sets: (t % 5) + 1,
          reps: 6 + t,
          rest: 30 + 5 * t,
        })),
    }))
    schedule.edit({ ...schedule.data, days })
    const isolated = await homeServer({
      desktop,
      directory: mkdtempSync(join(process.cwd(), '../tests/bridge-')),
      hosts: [],
      port: 0,
      code,
    })
    try {
      const homeGym = { host: '127.0.0.1', code, port: String(isolated.port) }
      await schedule.sync(homeGym)
      await existing.sync(homeGym)
      await existing.sync(homeGym)
      assert.deepEqual(existing.data.days, days)
      assert.equal(existing.data.exercises.length, 176)
      console.log(
        'PASS upgrade from 76, no duplicate IDs or names, all 100 Gym entries synced across three split days',
      )
    } finally {
      await isolated.stop()
    }
    assert.deepEqual(app.exercises.slice(0, 20), seed().exercises)
    assert.equal(new Set(extra.map(svg)).size, 156)
    for (const e of app.exercises) {
      assert.ok(describe(e).cue.length > 15)
      assert.doesNotMatch(svg(e), /undefined|NaN/)
    }
    app.days[0].entries = app.exercises.map((e) => defaultEntry(e.id))
    assert.equal(schema.parse(app).days[0].entries.length, 176)
    console.log('PASS 20 original exercises intact, 156 unique additions and all 176 scheduled')
    const testTime = Date.now() - 6000
    const a = changes(undefined, app, {}, 'a', testTime),
      b = changes(undefined, app, {}, 'b', testTime)
    assert.deepEqual(merge(a, b), merge(b, a))
    assert.deepEqual(merge(a, a), a)
    assert.equal(project(merge(a, b)).days[0].entries.length, 176)
    assert.throws(() => address({ ...home, host: 'example.org' }))
    const web = new Replica(seed(), null, 'web', randomBytes)
    const phone = new Replica({ ...blank(), anchor: '2031-10-01' }, null, 'zz-phone', randomBytes)
    const pad = new Replica(blank(), null, 'pad', randomBytes)
    await assert.rejects(phone.sync({ ...home, code: 'f'.repeat(32) }), /Pairing failed/)
    await web.sync(home)
    await Promise.all([phone.sync(home), pad.sync(home)])
    assert.deepEqual(phone.data, web.data)
    assert.deepEqual(pad.data, web.data)
    console.log(
      'PASS initial join without duplicates, wrong code refusal, ' +
        (hosts.length ? 'private adapter' : 'loopback') +
        ' HTTP',
    )
    const id = web.data.tasks[0].id,
      day = web.data.days[0],
      date = web.data.anchor
    const edit = (r: Replica, fn: (d: typeof app) => void) => {
      const d = structuredClone(r.data)
      fn(d)
      r.edit(d)
    }
    edit(phone, (d) => {
      d.tasks[0].name = 'Phone edit'
      d.logs[date].water = 2750
      d.days[0].entries[0].sets = 8
      d.days[0].entries.push(defaultEntry(extra[0].id))
    })
    await new Promise((r) => setTimeout(r, 12))
    edit(pad, (d) => {
      d.tasks[0].name = 'Later edit'
      d.logs[date].sleep = 8.5
      d.days[0].entries[1].rest = 42
      d.days[0].entries.push(defaultEntry(extra[1].id))
    })
    edit(web, (d) => {
      d.logs[date].meals.push({ id: 'meal-test', kind: 'Snack', note: 'Only on browser', tag: '' })
      d.days[0].name = 'Edited split'
      d.projects[0].name = 'Offline project'
    })
    await pad.sync(home)
    await phone.sync(home)
    await web.sync(home)
    await Promise.all([pad.sync(home), phone.sync(home)])
    for (const r of [web, phone, pad]) {
      assert.deepEqual(r.data, web.data)
      assert.equal(r.data.tasks.find((x) => x.id === id)?.name, 'Later edit')
      const result = r.data.days.find((x) => x.id === day.id)!
      assert.equal(result.entries.length, day.entries.length + 2)
      assert.equal(result.entries[0].sets, 8)
      assert.equal(result.entries[1].rest, 42)
      assert.equal(result.name, 'Edited split')
      assert.equal(r.data.logs[date].sleep, 8.5)
      assert.equal(r.data.logs[date].water, 2750)
      assert.ok(r.data.logs[date].meals.find((x) => x.id === 'meal-test'))
    }
    console.log(
      'PASS late arrival, latest ID wins, independent entries, health fields, meals, project and day edits',
    )
    await server.stop()
    edit(web, (d) => {
      d.tasks = d.tasks.filter((t) => t.id !== id)
      d.logs['2030-05-05'] = { ...emptyHealth(), water: 750 }
    })
    await assert.rejects(web.sync(home), /unavailable/)
    server = await start()
    home.port = String(server.port)
    await web.sync(home)
    await pad.sync(home)
    await phone.sync(home)
    assert.equal(
      phone.data.tasks.some((t) => t.id === id),
      false,
    )
    assert.equal(pad.data.logs['2030-05-05'].water, 750)
    assert.deepEqual(web.data, phone.data)
    console.log('PASS persisted restart, offline retry, deletion tombstones')
    const active = {
      day: web.data.days[0],
      started: Date.now(),
      date,
      checked: [],
      until: 0,
      interval: 0,
    }
    edit(web, (d) => {
      d.active = active
    })
    await web.sync(home)
    await pad.sync(home)
    await phone.sync(home)
    edit(phone, (d) => {
      d.active!.checked = [day.entries[0].id + '-0']
    })
    edit(pad, (d) => {
      d.active!.checked = [day.entries[0].id + '-1']
    })
    await Promise.all([pad.sync(home), phone.sync(home)])
    await web.sync(home)
    assert.equal(web.data.active?.checked.length, 2)
    console.log('PASS simultaneous active set check-offs')
  } finally {
    await server.stop()
  }
}
run().catch((e) => {
  console.error(String(e.stack).slice(0, 600))
  process.exitCode = 1
})
