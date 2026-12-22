import { useState, startTransition, ViewTransition } from 'react'
import { CalendarClock, Clock3, Flag, Plus, Repeat2, Trash2 } from 'lucide-react'
import {
  format,
  priorities,
  repeats,
  reschedule,
  shift,
  tasksFor,
  timeLabel,
  toggle,
  uid,
  upsert,
  type Task,
} from './model'
import { useApp } from './store'
import { dragTo } from './drag'
import {
  Confirm,
  Dialog,
  NoItems,
  Options,
  PanelHeader,
  Tick,
  dateProps,
  read,
  titleProps,
} from './ui'

export function TaskForm({
  task,
  day,
  draft,
}: {
  task?: Task
  day?: string
  draft?: { name: string; time: string; clear: () => void }
}) {
  const { data, date, update, close, toast } = useApp()
  const selected = day ?? date
  const [repeat, setRepeat] = useState<Task['repeat']>(task?.repeat ?? 'Once')
  const series = task && task.repeat !== 'Once'
  const [scope, setScope] = useState(series ? 'One occurrence' : 'Entire task')
  const one = series && scope === 'One occurrence'
  const remove = () => {
    if (task)
      update({
        tasks: one
          ? upsert(data.tasks, { ...task, skip: [...task.skip, selected] })
          : data.tasks.filter((t) => t.id !== task.id),
      })
    close()
  }
  return (
    <Dialog title={task ? 'Edit task' : 'New daily task'} area="Daily">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const when = read(f, 'date')
          const next: Task = {
            name: read(f, 'name'),
            id: one || !task ? uid() : task.id,
            date: when,
            time: read(f, 'time'),
            duration: Number(f.get('duration')),
            priority: read(f, 'priority') as Task['priority'],
            repeat: one ? 'Once' : repeat,
            skip: one ? [] : (task?.skip ?? []),
            done:
              task?.repeat === 'Once' || one
                ? task?.done.includes(selected)
                  ? [when]
                  : []
                : (task?.done ?? []),
          }
          update({
            tasks: upsert(
              one ? upsert(data.tasks, { ...task, skip: [...task.skip, selected] }) : data.tasks,
              next,
            ),
          })
          draft?.clear()
          close()
          toast('Task saved for ' + format(when))
        }}
      >
        {series ? (
          <label>
            Edit
            <select value={scope} name="scope" onChange={(e) => setScope(e.target.value)}>
              <Options values={['One occurrence', 'Entire series']} />
            </select>
          </label>
        ) : null}
        <label>
          Task name
          <input
            {...titleProps}
            defaultValue={task?.name ?? draft?.name}
            placeholder="Plan the week…"
          />
        </label>
        <div className="two">
          <label>
            {series && !one ? 'Start date' : 'Date'}
            <input
              {...dateProps}
              key={scope}
              defaultValue={one ? selected : (task?.date ?? selected)}
            />
          </label>
          <label>
            Start time
            <input
              name="time"
              type="time"
              required
              defaultValue={task?.time ?? draft?.time ?? '09:00'}
            />
          </label>
        </div>
        <div className="two">
          <label>
            Duration (min)
            <input
              name="duration"
              type="number"
              min="1"
              max="1440"
              defaultValue={task?.duration ?? 30}
              required
            />
          </label>
          <label>
            Priority
            <select name="priority" defaultValue={task?.priority ?? 'Medium'}>
              <Options values={priorities} />
            </select>
          </label>
        </div>
        {one ? null : (
          <label>
            Repeat
            <select
              name="repeat"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as Task['repeat'])}
            >
              <Options values={repeats} />
            </select>
          </label>
        )}
        <div className="row wrap">
          {task ? (
            <Confirm action={remove} text={series && !one ? 'Delete entire series' : 'Delete task'}>
              <Trash2 /> Delete
            </Confirm>
          ) : null}
          <div className="spacer" />
          <button className="primary">{task ? 'Save changes' : 'Add task'}</button>
        </div>
      </form>
    </Dialog>
  )
}
function TaskRow({ task: t, day }: { task: Task; day: string }) {
  const { update, open, area, toast } = useApp()
  const drag = dragTo('date', t.name, (destination) => {
    if (destination !== day) {
      startTransition(() => update((d) => ({ tasks: reschedule(d.tasks, t, day, destination) })))
      toast('Moved to ' + format(destination))
    }
  })
  const done = t.done.includes(day)
  return (
    <div
      className={'taskRow ' + (done ? 'checked' : '')}
      onPointerDown={area === 'Daily' ? drag : undefined}
    >
      <time dateTime={t.time}>{timeLabel(t.time)}</time>
      <Tick
        label={(done ? 'Reopen ' : 'Complete ') + t.name}
        checked={done}
        onClick={() =>
          update((d) => ({ tasks: upsert(d.tasks, { ...t, done: toggle(t.done, day) }) }))
        }
      />
      <button className="taskTitle unstyled" onClick={() => open(<TaskForm task={t} day={day} />)}>
        <strong>{t.name}</strong>
        <small className="row">
          <Clock3 size={13} />
          {t.duration} min{' '}
          {t.repeat !== 'Once' ? (
            <>
              <i className="dot" />
              <Repeat2 size={14} />
              {t.repeat}
            </>
          ) : null}
        </small>
      </button>
      <button
        className="flag unstyled"
        data-priority={t.priority}
        aria-label={t.name + ', ' + t.priority + ' priority, edit'}
        title={t.priority + ' priority'}
        onClick={() => open(<TaskForm task={t} day={day} />)}
      >
        <Flag fill="currentColor" size={16} />
      </button>
    </div>
  )
}
function InlineTask({ day }: { day: string }) {
  const { open, update } = useApp()
  return (
    <form
      className="inlineTask row"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        update((d) => ({
          tasks: [
            ...d.tasks,
            {
              id: uid(),
              date: day,
              name: read(f, 'name'),
              time: read(f, 'time'),
              duration: 30,
              priority: 'Medium',
              repeat: 'Once',
              done: [],
              skip: [],
            },
          ],
        }))
        e.currentTarget.reset()
      }}
    >
      <input {...titleProps} aria-label="New task name" placeholder="Add a task…" />
      <input type="time" name="time" aria-label="Task time" defaultValue="09:00" required />
      <button className="icon solid" aria-label="Add task">
        <Plus />
      </button>
      <button
        type="button"
        className="icon"
        title="Add task with details"
        aria-label="Add task with details"
        onClick={(e) => {
          const form = e.currentTarget.form!
          const values = new FormData(form)
          open(
            <TaskForm
              day={day}
              draft={{
                name: read(values, 'name'),
                time: read(values, 'time') || '09:00',
                clear: () => form.reset(),
              }}
            />,
          )
        }}
      >
        <CalendarClock />
      </button>
    </form>
  )
}
function Progress({ tasks, day }: { tasks: Task[]; day: string }) {
  const n = tasks.filter((t) => t.done.includes(day)).length
  return (
    <div className="row progress">
      <span className="track">
        <i style={{ transform: 'scaleX(' + n / (tasks.length || 1) + ')' }} />
      </span>
      <span>
        {n} of {tasks.length} complete
      </span>
    </div>
  )
}
export function DailyPanel() {
  const { data, date, open } = useApp()
  const tasks = tasksFor(data.tasks, date)
  return (
    <section className="panel dailyPanel" data-area="Daily">
      <PanelHeader area="Daily" title="Daily plan" />
      <Progress tasks={tasks} day={date} />
      <div className="timeline">
        {tasks.slice(0, 6).map((t) => (
          <TaskRow task={t} key={t.id} day={date} />
        ))}
        {!tasks.length ? <NoItems>Your schedule is open.</NoItems> : null}
      </div>
      {tasks.length > 6 ? (
        <a className="more" href="#daily">
          View all {tasks.length} tasks
        </a>
      ) : null}
      <button className="dashed" onClick={() => open(<TaskForm />)}>
        <Plus size={17} /> Add task
      </button>
    </section>
  )
}
export function Daily() {
  const { data, date, setDate, current } = useApp()
  const [view, setView] = useState('Timeline')
  const [week, setWeek] = useState(false)

  const days = Array.from({ length: 7 }, (_, i) => shift(date, i))
  const occurrences = (week ? days : [date]).flatMap((day) =>
    tasksFor(data.tasks, day).map((t) => ({ t, day })),
  )
  const timeline = view === 'Timeline'
  const groups = timeline ? (week ? days : [date]) : ['Urgent & high', 'Medium', 'Low']
  return (
    <div className="stack">
      <section className="panel stack">
        <div className="row wrap">
          <div className="seg">
            {['Timeline', 'Priority'].map((v) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => startTransition(() => setView(v))}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="spacer" />
          <div className="seg">
            <button aria-pressed={!week} onClick={() => setWeek(false)}>
              {date === current ? 'Today' : 'Day'}
            </button>
            <button aria-pressed={week} onClick={() => setWeek(true)}>
              This week
            </button>
          </div>
        </div>
        <div className="weekStrip">
          {days.map((d) => (
            <button
              key={d}
              aria-label={format(d)}
              data-drop="date"
              data-destination={d}
              aria-pressed={date === d}
              onClick={() => {
                setDate(d)
                setWeek(false)
              }}
            >
              <small>{format(d, { weekday: 'short' })}</small>
              {format(d, { day: 'numeric' })}
            </button>
          ))}
        </div>
        <InlineTask day={date} />
      </section>
      <div className={'groups ' + (!timeline ? 'priorityGroups' : '')}>
        {groups.map((group) => {
          const list = occurrences.filter(({ t, day }) =>
            timeline
              ? group === day
              : group === 'Urgent & high'
                ? ['Urgent', 'High'].includes(t.priority)
                : group === t.priority,
          )
          return (
            <ViewTransition key={group}>
              <section className="panel">
                <h2>
                  {timeline
                    ? format(group, { weekday: 'long', day: 'numeric', month: 'short' })
                    : group}
                </h2>
                {timeline ? <Progress tasks={list.map((l) => l.t)} day={group} /> : null}
                <div className="timeline">
                  {list.map(({ t, day }) => (
                    <div key={day + t.id}>
                      {week && !timeline ? <small>{format(day)}</small> : null}
                      <TaskRow task={t} day={day} />
                    </div>
                  ))}
                </div>
                {!list.length ? (
                  <NoItems>{timeline ? 'No tasks planned.' : 'No tasks at this priority.'}</NoItems>
                ) : null}
              </section>
            </ViewTransition>
          )
        })}
      </div>
    </div>
  )
}
