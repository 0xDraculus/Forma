import { useState, useEffect, useDeferredValue, startTransition, ViewTransition } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Clock3,
  Copy,
  Dumbbell,
  GripVertical,
  History,
  Layers3,
  Moon,
  Pencil,
  Play,
  Plus,
  Search,
  Timer,
} from 'lucide-react'
import {
  defaultEntry,
  format,
  gear,
  levels,
  minutes,
  move,
  muscles,
  planFor,
  poses,
  toggle,
  total,
  uid,
  upsert,
  type Day,
  type Exercise,
  type Entry,
  type Session,
} from './model'
import { useApp } from './store'
import { dragTo } from './drag'
import {
  Add,
  Confirm,
  Dialog,
  IconButton,
  NoItems,
  Options,
  PanelHeader,
  read,
  Ring,
  Tick,
  titleProps,
} from './ui'
import { Anatomy, MotionArt } from './Artwork'

function Start({ day }: { day: Day }) {
  const { data, update, open, date, go, area } = useApp()
  const active = data.active
  const ready = !day.rest && day.entries.length > 0
  if (!active && !ready)
    return area === 'Overview' ? (
      <button className="chip" onClick={() => go('Sports')}>
        Plan workout
      </button>
    ) : null
  return (
    <button
      className="primary"
      onClick={() => {
        if (!active)
          update({ active: { day, date, started: Date.now(), checked: [], until: 0, interval: 0 } })
        open(<ActiveWorkout />)
      }}
    >
      <Play size={16} fill="currentColor" />
      {active ? 'Resume workout' : 'Start workout'}
    </button>
  )
}
function Hero({ day }: { day: Day }) {
  const { data } = useApp()
  const first = data.exercises.find((e) => e.id === day.entries[0]?.exercise)
  const n = data.days.findIndex((d) => d.id === day.id) + 1
  const usePose = first && ['Legs', 'Core'].includes(first.muscle)
  return (
    <div className="hero">
      {day.rest ? (
        <Moon className="restMoon" />
      ) : usePose ? (
        <MotionArt exercise={first} />
      ) : (
        <ViewTransition name="training-anatomy" default="none" share="morph">
          <Anatomy focus={day.focus} />
        </ViewTransition>
      )}
      <div className="heroContent">
        <span className="dayTag">Day {n || '–'}</span>
        <h3>{day.name}</h3>
        <p>{day.focus || 'Custom routine'}</p>
        {!day.rest ? (
          <div className="row heroInfo">
            <Layers3 size={15} />
            {day.entries.length} {day.entries.length === 1 ? 'exercise' : 'exercises'}
            <i className="dot" />
            <Clock3 size={15} /> {minutes(day)} min
          </div>
        ) : null}
        <Start day={day} />
      </div>
    </div>
  )
}
export function WorkoutPanel() {
  const { data, date } = useApp()
  return (
    <section className="panel workoutPanel" data-area="Sports">
      <PanelHeader area="Sports" title="Workout" />
      <Hero day={planFor(data, date)} />
    </section>
  )
}
export function DayForm({ day, choose }: { day?: Day; choose?: (id: string) => void }) {
  const { data, update, close, toast } = useApp()
  const [rest, setRest] = useState(day?.rest ?? false)
  const remove = () => {
    const days = data.days.filter((d) => d.id !== day?.id)
    update({
      days,
      schedule: Object.fromEntries(
        Object.entries(data.schedule).filter(([, id]) => id !== day?.id),
      ),
    })
    choose?.(days[0].id)
    close()
  }
  return (
    <Dialog area="Sports" title={day ? 'Edit day' : 'New split day'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const next = {
            id: day?.id ?? uid(),
            name: read(f, 'name'),
            focus: read(f, 'focus'),
            rest,
            entries: day?.entries ?? [],
          }
          update({ days: upsert(data.days, next) })
          choose?.(next.id)
          close()
          toast('Split saved')
        }}
      >
        <label className="row checkLine">
          <input
            name="rest"
            checked={rest}
            type="checkbox"
            disabled={!!day?.entries.length}
            onChange={(e) => setRest(e.target.checked)}
          />
          Rest day
        </label>
        {day?.entries.length ? (
          <small>Remove all exercises first to switch to a rest day.</small>
        ) : null}
        <label>
          Day name
          <input
            key={String(rest)}
            {...titleProps}
            defaultValue={day?.name ?? (rest ? 'Rest day' : '')}
            placeholder="Leg day…"
          />
        </label>
        <label>
          Focus
          <input
            name="focus"
            autoComplete="off"
            maxLength={80}
            defaultValue={day?.focus}
            placeholder="Glutes and quads…"
          />
        </label>
        <div className="row wrap">
          {day && data.days.length > 1 ? (
            <Confirm text="Delete day" action={remove}>
              Delete
            </Confirm>
          ) : null}
          <div className="spacer" />
          <button className="primary">Save day</button>
        </div>
      </form>
    </Dialog>
  )
}
function ExerciseForm() {
  const { update, close, toast } = useApp()
  const [pose, setPose] = useState<Exercise['pose']>('curl')
  const [equipment, setGear] = useState<Exercise['gear']>('Dumbbells')
  const [muscle, setMuscle] = useState<Exercise['muscle']>('Biceps')
  const draft: Exercise = {
    id: 'draft',
    name: '',
    gear: equipment,
    muscle,
    level: 'Beginner',
    pose,
  }
  return (
    <Dialog area="Sports" title="Custom exercise">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          update((d) => ({
            exercises: [
              {
                ...draft,
                id: uid(),
                name: read(f, 'name'),
                level: read(f, 'level') as Exercise['level'],
              },
              ...d.exercises,
            ],
          }))
          close()
          toast('Added to the exercise library')
        }}
      >
        <MotionArt exercise={draft} />
        <label>
          Exercise name
          <input {...titleProps} placeholder="Alternating curl…" />
        </label>
        <div className="two">
          <label>
            Muscle
            <select
              name="muscle"
              value={muscle}
              onChange={(e) => setMuscle(e.target.value as Exercise['muscle'])}
            >
              <Options values={muscles} />
            </select>
          </label>
          <label>
            Equipment
            <select
              name="gear"
              value={equipment}
              onChange={(e) => setGear(e.target.value as Exercise['gear'])}
            >
              <Options values={gear} />
            </select>
          </label>
          <label>
            Difficulty
            <select name="level">
              <Options values={levels} />
            </select>
          </label>
          <label>
            Illustration
            <select
              name="pose"
              value={pose}
              onChange={(e) => setPose(e.target.value as Exercise['pose'])}
            >
              <Options values={poses} />
            </select>
          </label>
        </div>
        <button className="primary">Create exercise</button>
      </form>
    </Dialog>
  )
}
function EntryForm({
  day,
  exercise,
  entry,
  choose,
}: {
  day: Day
  exercise: Exercise
  entry?: Entry
  choose: (id: string) => void
}) {
  const { data, update, close, toast } = useApp()
  const draft = entry ?? defaultEntry(exercise.id)
  const change = (d: Day, entries: Entry[]) => {
    update({ days: upsert(data.days, { ...d, entries }) })
    choose(d.id)
    close()
  }
  const number = (name: keyof Entry, label: string, min: number, max: number, step = 1) => (
    <label>
      {label}
      <input
        name={name}
        type="number"
        required
        min={min}
        max={max}
        step={step}
        defaultValue={draft[name]}
      />
    </label>
  )
  return (
    <Dialog title={exercise.name} area="Sports">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const target = data.days.find((d) => d.id === f.get('day')) ?? day
          const updated = {
            ...draft,
            sets: Number(f.get('sets')),
            reps: Number(f.get('reps')),
            weight: Number(f.get('weight')),
            rpe: Number(f.get('rpe')),
            rest: Number(f.get('rest')),
          }
          change(target, upsert(target.entries, updated))
          toast('Saved to ' + target.name)
        }}
      >
        <MotionArt exercise={exercise} />
        <small>
          {exercise.muscle} · {exercise.gear} · {exercise.level}
        </small>
        {!entry ? (
          <label>
            Add to
            <select
              name="day"
              defaultValue={day.rest ? data.days.find((d) => !d.rest)?.id : day.id}
              required
            >
              {data.days.map((d, i) =>
                d.rest ? null : (
                  <option key={d.id} value={d.id}>
                    Day {i + 1} · {d.name}
                  </option>
                ),
              )}
            </select>
          </label>
        ) : null}
        <div className="two">
          {number('sets', 'Sets', 1, 30)}
          {number('reps', 'Reps', 1, 500)}
          {number('rest', 'Rest (seconds)', 0, 1200)}
          {number('weight', 'Weight (kg)', 0, 2000, 0.01)}
          {number('rpe', 'Target RPE', 0, 10, 0.5)}
        </div>
        <small>
          RPE measures perceived effort from 1 to 10. Use 0 to leave effort or weight unset.
        </small>
        <div className="row wrap">
          {entry ? (
            <Confirm
              text="Remove exercise"
              action={() =>
                change(
                  day,
                  day.entries.filter((e) => e.id !== entry.id),
                )
              }
            >
              Remove
            </Confirm>
          ) : null}
          <div className="spacer" />
          <button className="primary">{entry ? 'Save changes' : 'Add to workout'}</button>
        </div>
      </form>
    </Dialog>
  )
}
type Selection = { day: Day; choose: (id: string) => void }
function Library({ day, choose }: Selection) {
  const { data, open } = useApp()
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search.trim().toLowerCase())
  const [filter, set] = useState({ muscle: '', gear: '', level: '' })
  const field = (key: keyof typeof filter, title: string, options: readonly string[]) => (
    <select
      aria-label={title}
      name={key}
      value={filter[key]}
      onChange={(e) => set({ ...filter, [key]: e.target.value })}
    >
      <option value="">{title}</option>
      <Options values={options} />
    </select>
  )
  const found = data.exercises.filter(
    (x) =>
      (!filter.muscle || x.muscle === filter.muscle) &&
      (!filter.level || x.level === filter.level) &&
      (!filter.gear || x.gear === filter.gear) &&
      x.name.toLowerCase().includes(query),
  )
  const available = data.days.some((d) => !d.rest)
  return (
    <section className="panel library stack" id="library">
      <div className="row wrap">
        <h2>Exercise library</h2>
        <div className="spacer" />
        <Add
          onClick={() => {
            setSearch('')
            set({ muscle: '', gear: '', level: '' })
            open(<ExerciseForm />)
          }}
        >
          Custom
        </Add>
      </div>
      <label className="search">
        <Search size={18} />
        <input
          name="search"
          type="search"
          aria-label="Search exercises"
          placeholder="Search exercises…"
          autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="filters">
        {field('muscle', 'Muscle', muscles)}
        {field('gear', 'Equipment', gear)}
        {field('level', 'Difficulty', levels)}
      </div>
      {!available ? (
        <Add onClick={() => open(<DayForm choose={choose} />)}>
          Create a training day to add exercises
        </Add>
      ) : null}
      <div className="catalog">
        {found.map((x) => (
          <ViewTransition key={x.id}>
            <button
              disabled={!available}
              className="exerciseCard"
              aria-label={'Add ' + x.name}
              onClick={() => open(<EntryForm exercise={x} day={day} choose={choose} />)}
            >
              <Plus size={18} />
              <MotionArt exercise={x} />
              <strong>{x.name}</strong>
              <small>
                {x.muscle} · {x.level}
              </small>
            </button>
          </ViewTransition>
        ))}
      </div>
      {!found.length ? (
        <NoItems>
          <button
            className="chip"
            onClick={() => {
              set({ muscle: '', gear: '', level: '' })
              setSearch('')
            }}
          >
            Clear search and filters
          </button>
        </NoItems>
      ) : null}
    </section>
  )
}
function TrainingHistory() {
  const { data } = useApp()
  return (
    <Dialog area="Sports" title="Workout history">
      {data.history.map((h) => (
        <div className="summaryRow" key={h.id}>
          <span className="grow">
            <strong>{h.name}</strong>
            <small>
              {h.sets} sets · {Math.floor(h.duration / 60)} min {h.duration % 60} s
            </small>
          </span>
          {format(h.date, { dateStyle: 'medium' })}
        </div>
      ))}
      {!data.history.length ? <NoItems>Finish a workout to see it here.</NoItems> : null}
    </Dialog>
  )
}
const describe = (e: Entry) =>
  [
    e.sets + ' × ' + e.reps + ' reps',
    e.weight ? e.weight + ' kg' : '',
    e.rpe ? 'RPE ' + e.rpe : '',
    e.rest + 's rest',
  ]
    .filter(Boolean)
    .join(' · ')
export function Sports() {
  const { data, date, open, update, toast } = useApp()
  const planned = planFor(data, date)
  const [chosen, choose] = useState(planned.id)
  const day = data.days.find((d) => d.id === chosen) ?? planned
  const index = data.days.indexOf(day)
  useEffect(() => {
    const strip = document.querySelector<HTMLElement>('.dayStrip')
    const selected = strip?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (strip && selected && strip.scrollWidth > strip.clientWidth) {
      const left = selected.getBoundingClientRect().left - strip.getBoundingClientRect().left
      if (left < 0 || left + selected.offsetWidth > strip.clientWidth)
        strip.scrollLeft += left - (strip.clientWidth - selected.offsetWidth) / 2
    }
  }, [day.id, index])
  const order = (from: number, to: number) =>
    startTransition(() => update({ days: move(data.days, from, to) }))
  const reorder = (from: number, to: number) =>
    startTransition(() =>
      update({ days: upsert(data.days, { ...day, entries: move(day.entries, from, to) }) }),
    )
  const duplicate = () => {
    const copy = { ...day, id: uid(), entries: day.entries.map((e) => ({ ...e, id: uid() })) }
    update({ days: [...data.days, copy] })
    choose(copy.id)
    toast('Day duplicated')
  }
  const log = data.logs[date]
  return (
    <div className="sportsGrid">
      <div className="stack">
        <section className="panel stack">
          <div className="row wrap">
            <h2>Workout split</h2>
            <div className="spacer" />
            <IconButton label="Workout history" onClick={() => open(<TrainingHistory />)}>
              <History />
            </IconButton>
            <Add onClick={() => open(<DayForm choose={choose} />)}>Add day</Add>
          </div>
          <div className="row wrap dayStrip">
            {data.days.map((d, i) => (
              <ViewTransition key={d.id}>
                <button
                  data-drop="day"
                  data-destination={i}
                  onPointerDown={dragTo('day', d.name, (to) => order(i, Number(to)))}
                  className="chip"
                  aria-pressed={day.id === d.id}
                  onClick={() => startTransition(() => choose(d.id))}
                  title={d.name}
                >
                  {d.rest ? (
                    <>
                      <Moon size={14} /> Rest {i + 1}
                    </>
                  ) : (
                    'Day ' + (i + 1)
                  )}
                </button>
              </ViewTransition>
            ))}
          </div>
          <div className="row wrap">
            <IconButton
              label="Move day left"
              disabled={!index}
              onClick={() => order(index, index - 1)}
            >
              <ArrowLeft />
            </IconButton>
            <IconButton
              label="Move day right"
              disabled={index === data.days.length - 1}
              onClick={() => order(index, index + 1)}
            >
              <ArrowRight />
            </IconButton>
            <IconButton label="Duplicate day" onClick={duplicate}>
              <Copy />
            </IconButton>
            <IconButton
              label="Edit day"
              onClick={() => open(<DayForm day={day} choose={choose} />)}
            >
              <Pencil />
            </IconButton>
            <div className="spacer" />
            {day.id === planned.id ? (
              <small className="row">
                <Check size={15} />
                Scheduled for {format(date)}
              </small>
            ) : (
              <button
                className="chip"
                onClick={() => update({ schedule: { ...data.schedule, [date]: day.id } })}
              >
                Plan for {format(date)}
              </button>
            )}
          </div>
        </section>
        <section className="panel planner">
          <Hero day={day} />
          {log?.body ? (
            <a href="#health" className="recovery">
              Recovery · {log.body}
              {log.sleep !== null ? ' · ' + log.sleep + ' h sleep' : ''}
            </a>
          ) : null}
          {day.rest ? (
            <NoItems>Rest day. Pick a training day to build your routine.</NoItems>
          ) : (
            <>
              <div className="row wrap">
                <Dumbbell />
                <h2>Exercises</h2>
                <div className="spacer" />
                <button
                  className="chip"
                  onClick={() => {
                    document.querySelector('#library')?.scrollIntoView({ block: 'start' })
                    document
                      .querySelector<HTMLInputElement>('#library input')
                      ?.focus({ preventScroll: true })
                  }}
                >
                  <Plus />
                  Add exercise
                </button>
              </div>
              {day.entries.map((entry, i) => {
                const exercise = data.exercises.find((e) => e.id === entry.exercise)!
                return (
                  <ViewTransition key={entry.id}>
                    <div
                      className="entry row"
                      data-drop="entry"
                      data-destination={i}
                      onPointerDown={dragTo('entry', exercise.name, (to) => reorder(i, Number(to)))}
                    >
                      <GripVertical size={16} />
                      <MotionArt exercise={exercise} />
                      <button
                        className="grow unstyled"
                        onClick={() =>
                          open(
                            <EntryForm
                              entry={entry}
                              exercise={exercise}
                              day={day}
                              choose={choose}
                            />,
                          )
                        }
                      >
                        <strong>{exercise.name}</strong>
                        <small>{describe(entry)}</small>
                      </button>
                      <IconButton
                        label={'Move ' + exercise.name + ' up'}
                        disabled={!i}
                        onClick={() => reorder(i, i - 1)}
                      >
                        <ArrowUp />
                      </IconButton>
                      <IconButton
                        label={'Move ' + exercise.name + ' down'}
                        disabled={i === day.entries.length - 1}
                        onClick={() => reorder(i, i + 1)}
                      >
                        <ArrowDown />
                      </IconButton>
                    </div>
                  </ViewTransition>
                )
              })}
              {!day.entries.length ? (
                <NoItems>Choose an exercise from the library to start this day.</NoItems>
              ) : null}
            </>
          )}
        </section>
      </div>
      <Library day={day} choose={choose} />
    </div>
  )
}
function RestClock({ active }: { active: Session }) {
  const { update } = useApp()
  const [now, set] = useState(Date.now)
  useEffect(() => {
    if (!active.until) return
    const timer = window.setInterval(() => {
      const time = Date.now()
      set(time)
      if (time >= active.until) window.clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [active.until])
  const left = Math.max(0, Math.min(active.interval, Math.ceil((active.until - now) / 1000)))
  return (
    <div className="row timer">
      <Ring size={68} value={(left / (active.interval || 1)) * 100}>
        {left}s
      </Ring>
      <strong>{left ? 'Rest timer' : active.until ? 'Rest complete' : 'Ready'}</strong>
      <div className="spacer" />
      {left ? (
        <button className="chip" onClick={() => update({ active: { ...active, until: 0 } })}>
          Skip rest
        </button>
      ) : (
        <Timer />
      )}
    </div>
  )
}
export function ActiveWorkout() {
  const { data, update, close, toast } = useApp()
  const active = data.active
  if (!active) return null
  const { day, checked } = active
  const finish = () => {
    update({
      active: null,
      history: [
        {
          id: uid(),
          name: day.name,
          date: active.date,
          sets: checked.length,
          duration: Math.max(0, Math.round((Date.now() - active.started) / 1000)),
        },
        ...data.history,
      ],
    })
    close()
    toast('Workout saved to history')
  }
  return (
    <Dialog title={day.name} area="Sports" className="activeWorkout">
      <p>
        {format(active.date)} · {checked.length} of {total(day)} sets complete
      </p>
      <RestClock active={active} />
      {day.entries.map((e) => {
        const ex = data.exercises.find((x) => x.id === e.exercise)!
        return (
          <div key={e.id} className="workSet">
            <div className="row">
              <MotionArt exercise={ex} />
              <span className="grow">
                <strong>{ex.name}</strong>
                <small>{describe(e)}</small>
              </span>
            </div>
            <div className="row wrap">
              {Array.from({ length: e.sets }, (_, i) => {
                const id = e.id + '-' + i,
                  done = checked.includes(id)
                return (
                  <div className="row" key={id}>
                    <Tick
                      label={ex.name + ' set ' + (i + 1)}
                      checked={done}
                      onClick={() =>
                        update({
                          active: {
                            ...active,
                            checked: toggle(checked, id),
                            until:
                              done || !e.rest || checked.length + 1 === total(day)
                                ? 0
                                : Date.now() + e.rest * 1000,
                            interval: e.rest,
                          },
                        })
                      }
                    />{' '}
                    {i + 1}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
      <div className="row wrap">
        <Confirm
          text="Discard workout"
          action={() => {
            update({ active: null })
            close()
          }}
        >
          Discard
        </Confirm>
        <div className="spacer" />
        <button className="primary" disabled={!checked.length} onClick={finish}>
          Finish workout
        </button>
      </div>
      <p>Closing keeps this session ready to resume.</p>
    </Dialog>
  )
}
