import { z } from 'zod'
export const areas = ['Overview', 'Sports', 'Daily', 'Study', 'Work', 'Health'] as const
export type Area = (typeof areas)[number]
export type Track = 'Study' | 'Work'
export const muscles = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Core',
  'Full body',
] as const
export const gear = ['Bodyweight', 'Dumbbells', 'Barbell', 'Mobility'] as const
export const levels = ['Beginner', 'Intermediate', 'Advanced'] as const
export const priorities = ['Urgent', 'High', 'Medium', 'Low'] as const
export const repeats = ['Once', 'Daily', 'Weekly'] as const
export const statuses = ['Backlog', 'In progress', 'Review', 'Done'] as const
export const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const
export const moods = ['Low', 'Steady', 'Good', 'Great'] as const
export const readiness = ['Sore', 'Rested', 'Ready'] as const
export const colors = ['#be9bff', '#83baff', '#ffac8a', '#59ebcc', '#ed96d7', '#fbd085'] as const
export const poses = [
  'press',
  'curl',
  'squat',
  'raise',
  'pushup',
  'row',
  'plank',
  'pullup',
  'lunge',
  'stretch',
  'fly',
  'overhead',
  'bridge',
  'deadlift',
  'dip',
  'crunch',
] as const
const name = z.string().trim().min(1).max(100),
  id = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/),
  date = z.iso.date()
const integer = (min: number, max: number) => z.number().int().min(min).max(max)
const task = z.object({
  id,
  name,
  date,
  time: z.iso.time({ precision: -1 }),
  duration: integer(1, 1440),
  priority: z.enum(priorities),
  repeat: z.enum(repeats),
  done: z.array(date),
  skip: z.array(date),
})
const project = z.object({ id, name, area: z.enum(['Work', 'Study']), color: z.enum(colors) })
const item = z.object({
  id,
  name,
  project: id,
  date,
  priority: z.enum(priorities),
  status: z.enum(statuses),
  tag: z.string().max(60),
  steps: z.array(z.object({ name, done: z.boolean() })),
})
const exercise = z.object({
  id,
  name,
  muscle: z.enum(muscles),
  gear: z.enum(gear),
  level: z.enum(levels),
  pose: z.enum(poses),
})
const entry = z.object({
  id,
  exercise: id,
  sets: integer(1, 30),
  reps: integer(1, 500),
  rest: integer(0, 1200),
  rpe: z.number().min(0).max(10),
  weight: z.number().min(0).max(2000),
})
const split = z.object({
  id,
  name,
  focus: z.string().max(80),
  rest: z.boolean(),
  entries: z.array(entry),
})
const session = z.object({
  day: split,
  date,
  started: z.number(),
  checked: z.array(z.string().max(100)),
  until: z.number(),
  interval: z.number().min(0).max(1200),
})
const health = z.object({
  water: integer(0, 100000),
  sleep: z.number().min(0).max(24).nullable(),
  energy: z.enum(moods).nullable(),
  body: z.enum(readiness).nullable(),
  meals: z.array(
    z.object({ id, kind: z.enum(meals), tag: z.string().max(40), note: z.string().max(240) }),
  ),
})
const unique = (rows: { id: string }[]) => new Set(rows.map((r) => r.id)).size === rows.length
export const schema = z
  .object({
    version: z.literal(1),
    anchor: date,
    goal: integer(250, 15000),
    tasks: z.array(task),
    projects: z.array(project),
    items: z.array(item),
    exercises: z.array(exercise).min(1),
    days: z.array(split).min(1),
    schedule: z.record(date, id),
    logs: z.record(date, health),
    active: session.nullable(),
    history: z.array(
      z.object({ id, name, date, sets: integer(1, 100000), duration: z.number().nonnegative() }),
    ),
  })
  .refine((d) => {
    const moves = new Set(d.exercises.map((e) => e.id)),
      projects = new Set(d.projects.map((p) => p.id))
    return (
      [d.days, d.exercises, d.tasks, d.projects, d.items, d.history].every(unique) &&
      d.items.every((i) => projects.has(i.project)) &&
      [...d.days, ...(d.active ? [d.active.day] : [])].every(
        (day) =>
          unique(day.entries) &&
          day.entries.every((e) => moves.has(e.exercise)) &&
          (!day.rest || !day.entries.length),
      ) &&
      Object.values(d.schedule).every((value) => d.days.some((day) => day.id === value)) &&
      Object.values(d.logs).every((l) => unique(l.meals)) &&
      (!d.active ||
        (!d.active.day.rest &&
          d.active.day.entries.length > 0 &&
          new Set(d.active.checked).size === d.active.checked.length &&
          d.active.checked.every((key) => {
            const split = key.lastIndexOf('-')
            const set = Number(key.slice(split + 1))
            return d.active?.day.entries.some(
              (e) =>
                e.id === key.slice(0, split) && Number.isInteger(set) && set >= 0 && set < e.sets,
            )
          })))
    )
  })
export type Data = z.infer<typeof schema>
export type Task = z.infer<typeof task>
export type Project = z.infer<typeof project>
export type Item = z.infer<typeof item>
export type Exercise = z.infer<typeof exercise>
export type Entry = z.infer<typeof entry>
export type Day = z.infer<typeof split>
export type Health = z.infer<typeof health>
export type Session = z.infer<typeof session>
export const uid = () => crypto.randomUUID()
export function dayKey(now = new Date()) {
  return [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}
export function shift(key: string, by: number) {
  const d = new Date(key + 'T12:00:00')
  d.setDate(d.getDate() + by)
  return dayKey(d)
}
export const diff = (key: string, from: string) =>
  Math.round((Date.parse(key) - Date.parse(from)) / 86400000)
export const format = (
  key: string,
  opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) => new Date(key + 'T12:00:00').toLocaleDateString('en-US', opts)
export const timeLabel = (t: string) =>
  new Date('2000-01-01T' + t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export function due(key: string, today: string) {
  const n = diff(key, today)
  return n < 0
    ? 'Overdue'
    : n === 0
      ? 'Today'
      : n === 1
        ? 'Tomorrow'
        : n <= 7
          ? 'In ' + n + 'd'
          : format(key)
}
export function tasksFor(tasks: Task[], date: string) {
  return tasks
    .filter((t) => {
      const gap = diff(date, t.date)
      return (
        !t.skip.includes(date) &&
        (gap === 0 ||
          (gap > 0 && (t.repeat === 'Daily' || (t.repeat === 'Weekly' && gap % 7 === 0))))
      )
    })
    .sort((a, b) => a.time.localeCompare(b.time))
}
export function toggle<T>(arr: T[], el: T) {
  return arr.includes(el) ? arr.filter((x) => x !== el) : [...arr, el]
}
export function upsert<T extends { id: string }>(rows: T[], row: T) {
  return rows.some((r) => r.id === row.id)
    ? rows.map((r) => (r.id === row.id ? row : r))
    : [...rows, row]
}
export function move<T>(arr: T[], from: number, to: number) {
  const next = arr.slice()
  if (from >= 0 && to >= 0 && to < arr.length) next.splice(to, 0, ...next.splice(from, 1))
  return next
}
export function reschedule(tasks: Task[], t: Task, from: string, to: string) {
  if (from === to) return tasks
  const changed = { ...t, date: to, done: t.done.includes(from) ? [to] : [] }
  return t.repeat === 'Once'
    ? upsert(tasks, changed)
    : [
        ...upsert(tasks, { ...t, skip: [...t.skip, from] }),
        { ...changed, id: uid(), repeat: 'Once' as const, skip: [] },
      ]
}
export function planFor(data: Data, date: string) {
  const { days, schedule, anchor } = data
  return (
    days.find((d) => d.id === schedule[date]) ??
    days[((diff(date, anchor) % days.length) + days.length) % days.length]
  )
}
export const emptyHealth = (): Health => ({
  water: 0,
  meals: [],
  sleep: null,
  energy: null,
  body: null,
})
export const defaultEntry = (exercise: string): Entry => ({
  id: uid(),
  exercise,
  sets: 3,
  reps: 10,
  rest: 90,
  weight: 0,
  rpe: 7,
})
export const minutes = (d: Day) =>
  Math.round(d.entries.reduce((n, e) => n + e.sets * (55 + e.rest), 0) / 60)
export const total = (d: Day) => d.entries.reduce((n, e) => n + e.sets, 0)
export const byDate = (a: Item, b: Item) =>
  a.date.localeCompare(b.date) || priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
