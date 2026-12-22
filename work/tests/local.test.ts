import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schema, planFor, shift, move, reschedule, tasksFor, dayKey } from '../src/model.ts'
import { seed } from '../src/seed.ts'
import { localRepository, backup, restore, endpoint, transfer } from '../src/repository.ts'

const date = '2026-12-16'
const data = seed(true, date)
test('Fresh, empty and populated workspaces validate', () => {
  assert.deepEqual(schema.parse(data), data)
  assert.ok(schema.safeParse(seed(false)).success)
  assert.equal(tasksFor(data.tasks, date).length, 6)
  assert.equal(dayKey(new Date(2026, 0, 1, 0, 30)), '2026-01-01')
})
test('Cycle works before and after the anchor, including across years', () => {
  for (const offset of [-1, 6, 13, 20])
    assert.equal(planFor(data, shift(date, offset)), data.days[6])
  assert.equal(shift('2028-02-28', 1), '2028-02-29')
  assert.equal(planFor({ ...data, schedule: { [date]: data.days[2].id } }, date), data.days[2])
  assert.deepEqual(move([1, 2, 3], 2, 0), [3, 1, 2])
})
test('Moving a weekly instance preserves the rest of the series', () => {
  const weekly = data.tasks.find((t) => t.repeat === 'Weekly')!
  const moved = reschedule([weekly], weekly, date, shift(date, 1))
  assert.equal(tasksFor(moved, date).length, 0)
  assert.equal(tasksFor(moved, shift(date, 1))[0].repeat, 'Once')
  assert.equal(tasksFor(moved, shift(date, 7))[0].id, weekly.id)
})
test('Both backup formats round-trip, ciphertext requires the correct passphrase', async () => {
  const raw = await backup(data)
  const secret = 'test passphrase'
  const encrypted = await backup(data, secret)
  assert.ok(!encrypted.includes(data.tasks[0].name))
  assert.deepEqual(await restore(raw, ''), data)
  assert.deepEqual(await restore(encrypted, secret), data)
  await assert.rejects(restore(encrypted, 'incorrect'))
  await assert.rejects(restore(raw, '', true))
  await assert.rejects(restore(JSON.stringify({ ...data, days: [] }), ''))
  await assert.rejects(restore(JSON.stringify({ ...data, projects: [] }), ''))
  await assert.rejects(restore('invalid', ''))
})
test('Temporary mode removes saved records and loads an empty workspace', () => {
  let value: string | null = null
  const repo = localRepository(
    () =>
      ({
        getItem: () => value,
        setItem: (_: string, v: string) => {
          value = v
        },
      }) as unknown as Storage,
  )
  repo.save(data, true)
  assert.deepEqual(repo.load().data, data)
  repo.save(data, false)
  assert.equal(value, 'session')
  assert.equal(repo.load().data.tasks.length, 0)
  value = '{broken'
  assert.ok(repo.load().warning)
  assert.equal(value, '{broken')
})
test('Only explicit self-hosted endpoint forms are accepted', () => {
  for (const url of ['http://localhost:8080/snapshot', 'https://example.org/archive'])
    assert.equal(endpoint(url), url)
  for (const url of [
    'http://example.org',
    'https://name@example.org',
    'https://example.org/a?x=y',
    'javascript:void(0)',
  ])
    assert.throws(() => endpoint(url))
})
test('Manual transfers send an encrypted snapshot without browser credentials or redirects', async (t) => {
  let payload = ''
  const dest = 'http://127.0.0.1:8400/snapshot'
  t.mock.method(globalThis, 'fetch', async (input: string, options: RequestInit) => {
    assert.equal(input, dest)
    assert.equal(options.credentials, 'omit')
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
    if (options.method === 'PUT') {
      payload = String(options.body)
      assert.ok(!payload.includes('Screen test'))
      assert.ok(!payload.includes(data.tasks[0].name))
      assert.equal(JSON.parse(payload).format, 'forma-aes-v1')
      return new Response(null, { status: 204 })
    }
    assert.equal(options.method, 'GET')
    return new Response(payload)
  })
  const pass = 'a local test phrase'
  await transfer(dest, await backup(data, pass))
  assert.deepEqual(await restore(await transfer(dest), pass, true), data)
})
