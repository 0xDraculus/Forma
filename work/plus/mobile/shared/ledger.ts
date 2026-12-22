import { z } from 'zod'
import {
  schema,
  dayKey,
  emptyHealth,
  type Data,
  type Day,
  type Task,
  type Health,
  type Entry,
  type Session,
} from './model'
import { seed } from './seed'
import { withLibrary } from './library'

export const ledgerSchema = z.record(
  z
    .string()
    .regex(
      /^(?:task|done|skip|project|item|exercise|day|entry|schedule|health|meal|active|checked|history|layout|setting)\/[a-zA-Z0-9/-]{1,235}$/,
    ),
  z.tuple([z.number().int().nonnegative(), z.string().regex(/^[a-zA-Z0-9-]{1,80}$/), z.unknown()]),
)
export type Ledger = z.infer<typeof ledgerSchema>
type Fields = Map<string, unknown>
export const blank = (): Data =>
  withLibrary({
    ...seed(false),
    days: [{ id: 'starter', name: 'Full body', focus: '', rest: false, entries: [] }],
  })
// New devices don't introduce examples, timestamps or a spare split day into an existing home.
export function flatten(data: Data) {
  const f: Fields = new Map()
  f.set('setting/anchor', data.anchor)
  f.set('setting/goal', data.goal)
  for (const { done, skip, ...task } of data.tasks) {
    f.set('task/' + task.id, task)
    for (const date of done) f.set('done/' + task.id + '/' + date, true)
    for (const date of skip) f.set('skip/' + task.id + '/' + date, true)
  }
  for (const [type, items] of [
    ['project', data.projects],
    ['item', data.items],
    ['history', data.history],
    ['exercise', data.exercises],
  ] as const)
    for (const row of items)
      if (type !== 'exercise' || !/^e\d+$|^plus-/.test(row.id)) f.set(type + '/' + row.id, row)
  f.set(
    'layout/days',
    data.days.map((d) => d.id),
  )
  for (const { entries, ...day } of data.days) {
    f.set('day/' + day.id, day)
    f.set(
      'layout/' + day.id + '/entries',
      entries.map((e) => e.id),
    )
    for (const entry of entries) f.set('entry/' + day.id + '/' + entry.id, entry)
  }
  for (const [date, id] of Object.entries(data.schedule)) f.set('schedule/' + date, id)
  for (const [date, { meals, ...stats }] of Object.entries(data.logs)) {
    for (const [stat, value] of Object.entries(stats))
      if (value !== null && (stat !== 'water' || value !== 0))
        f.set('health/' + date + '/' + stat, value)
    for (const meal of meals) f.set('meal/' + date + '/' + meal.id, meal)
  }
  if (data.active) {
    const { checked, ...session } = data.active
    f.set('active/current', session)
    for (const key of checked) f.set('checked/' + session.started + '/' + key, true)
  }
  return f
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export function changes(
  previous: Data | undefined,
  next: Data,
  base: Ledger,
  actor: string,
  time = Date.now(),
) {
  const before = previous ? flatten(previous) : new Map<string, unknown>(),
    after = flatten(next)
  const rows = { ...base }
  for (const k of new Set([...before.keys(), ...after.keys()])) {
    const val = after.get(k) ?? null
    if (
      k === 'layout/starter/entries' &&
      Array.isArray(val) &&
      val.length &&
      !rows['setting/anchor']
    )
      rows['setting/anchor'] = [time, actor, next.anchor]
    if (same(val, before.get(k) ?? null)) continue
    const initial = !previous && ((k === 'setting/goal' && val === 2500) || k === 'day/starter')
    // An untouched device has no authority over a home's anchor or split order.
    if (
      !previous &&
      next.days.length === 1 &&
      next.days[0].id === 'starter' &&
      (k === 'setting/anchor' || k === 'layout/days')
    )
      continue
    if (k === 'layout/days' && !rows['setting/anchor'])
      rows['setting/anchor'] = [time, actor, next.anchor]
    rows[k] = [Math.max((rows[k]?.[0] ?? -1) + 1, initial ? 0 : time), actor, val]
  }
  return rows
}
export function merge(a: Ledger, b: Ledger): Ledger {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) {
    const u = out[k]
    if (
      !u ||
      v[0] > u[0] ||
      (v[0] === u[0] &&
        (v[1] > u[1] || (v[1] === u[1] && JSON.stringify(v[2]) > JSON.stringify(u[2]))))
    )
      out[k] = v
  }
  return out
}
export function project(rows: Ledger): Data {
  const values = new Map<string, unknown>()
  const buckets = new Map<string, Map<string, unknown>>()
  for (const k of Object.keys(rows).sort()) {
    const v = rows[k][2]
    if (v === null) continue
    values.set(k, v)
    const cut = k.lastIndexOf('/'),
      prefix = k.slice(0, cut),
      id = k.slice(cut + 1)
    let bucket = buckets.get(prefix)
    if (!bucket) {
      bucket = new Map()
      buckets.set(prefix, bucket)
    }
    bucket.set(id, v)
  }
  const get = <T>(key: string, fallback: T): T => (values.get(key) ?? fallback) as T
  const list = <T>(key: string) => [...(buckets.get(key)?.values() ?? [])] as T[]
  const keys = (key: string) => [...(buckets.get(key)?.keys() ?? [])]
  const ordered = <T extends { id: string }>(items: T[], layout: string) => {
    const ids = get<string[]>(layout, [])
    const rank = new Map(ids.map((id, index) => [id, index]))
    return items.sort(
      (a, b) =>
        (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) ||
        a.id.localeCompare(b.id, 'en'),
    )
  }
  const d = blank()
  d.anchor = get('setting/anchor', dayKey())
  d.goal = get('setting/goal', 2500)
  d.tasks = list<Task>('task').map((t) => ({
    ...t,
    done: keys('done/' + t.id),
    skip: keys('skip/' + t.id),
  }))
  d.projects = list('project')
  const projects = new Set(d.projects.map((p) => p.id))
  d.items = list<Data['items'][number]>('item').filter((i) => projects.has(i.project))
  d.exercises.push(...list<Data['exercises'][number]>('exercise'))
  const moves = new Set(d.exercises.map((x) => x.id))
  const days = ordered(list<Day>('day'), 'layout/days').map((day) => ({
    ...day,
    entries: day.rest
      ? []
      : ordered(
          list<Entry>('entry/' + day.id).filter((e) => moves.has(e.exercise)),
          'layout/' + day.id + '/entries',
        ),
  }))
  const layout = get<string[]>('layout/days', [])
  const keep = days.filter(
    (day) =>
      day.id !== 'starter' ||
      layout.includes(day.id) ||
      day.entries.length ||
      day.name !== 'Full body' ||
      day.focus ||
      day.rest,
  )
  if (keep.length) d.days = keep
  for (const when of keys('schedule')) {
    const id = get('schedule/' + when, '')
    if (d.days.some((day) => day.id === id)) d.schedule[when] = id
  }
  for (const prefix of buckets.keys()) {
    const [type, date] = prefix.split('/')
    if (!['health', 'meal'].includes(type) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    const stats = emptyHealth()
    d.logs[date] = {
      ...stats,
      ...Object.fromEntries(buckets.get('health/' + date) ?? []),
      meals: list<Health['meals'][number]>('meal/' + date),
    }
  }
  const session = get<Session | null>('active/current', null)
  if (session && session.day.entries.every((e) => moves.has(e.exercise)))
    d.active = { ...session, checked: keys('checked/' + session.started) }
  d.history = list('history')
  d.history.sort((a, b) => b.date.localeCompare(a.date))
  return schema.parse(d)
}
export function accept(input: unknown) {
  const rows = ledgerSchema.parse(input)
  for (const [k, [ms, , value]] of Object.entries(rows)) {
    if (ms > Date.now() + 300000) throw Error('Check the clock on each device.')
    const kind = k.split('/')[0]
    if (
      value !== null &&
      ['day', 'task', 'exercise', 'item', 'project', 'meal', 'entry', 'history'].includes(kind) &&
      (typeof value !== 'object' || !('id' in value) || value.id !== k.split('/').pop())
    )
      throw Error('Mismatched item ID.')
  }
  project(rows)
  return rows
}
