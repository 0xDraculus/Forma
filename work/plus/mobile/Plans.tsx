import { useState } from 'react'
import { View } from 'react-native'
import Clock from 'lucide-react-native/icons/clock'
import Flag from 'lucide-react-native/icons/flag'
import Repeat2 from 'lucide-react-native/icons/repeat-2'
import { usePlan } from './state'
import {
  type Task,
  type Project,
  type Track,
  type Item,
  priorities,
  repeats,
  statuses,
  colors,
  upsert,
  tasksFor,
  format,
  shift,
  timeLabel,
  toggle,
  uid,
  due,
  diff,
  byDate,
} from './shared/model'
import {
  s,
  tones,
  T,
  Card,
  Columns,
  Heading,
  Button,
  Tap,
  Remove,
  Choices,
  Field,
  Sheet,
  Badge,
  CheckMark,
  muted,
  red,
} from './ui'
const amber = tones.Daily
const priorityColors = { Urgent: red, High: '#ff9885', Medium: amber, Low: '#84baff' }
export const isDate = (date: string) =>
  /^\d{4}-\d\d-\d\d$/.test(date) &&
  !isNaN(Date.parse(date)) &&
  new Date(date).toISOString().slice(0, 10) === date
export function TaskEditor({ task: original, day }: { task?: Task; day: string }) {
  const { edit, close, data } = usePlan()
  const task = data.tasks.find((row) => row.id === original?.id)
  const [name, title] = useState(task?.name ?? '')
  const [date, setDate] = useState(day)
  const [time, setTime] = useState(task?.time ?? '09:00')
  const [duration, setDuration] = useState(String(task?.duration ?? 30))
  const [priority, prioritySet] = useState<Task['priority']>(task?.priority ?? 'Medium')
  const recurring = task && task.repeat !== 'Once'
  const [mode, setMode] = useState(recurring ? 'Occurrence' : 'Series')
  const [repeat, setRepeat] = useState<Task['repeat']>(task?.repeat ?? 'Once')
  const single = mode === 'Occurrence'
  if (original && !task)
    return (
      <Sheet title="Task removed">
        <T>This task was removed on another device.</T>
      </Sheet>
    )
  const valid =
    !!name.trim() &&
    isDate(date) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
    Number.isInteger(+duration) &&
    +duration > 0 &&
    +duration <= 1440
  const exclude = (tasks: Task[]) =>
    task && single ? upsert(tasks, { ...task, skip: [...task.skip, day] }) : tasks
  function save() {
    const one = single || task?.repeat === 'Once'
    const row: Task = {
      id: !task || single ? uid() : task.id,
      name: name.trim(),
      date,
      time,
      duration: +duration,
      priority,
      repeat: single ? 'Once' : repeat,
      done: one ? (task?.done.includes(day) ? [date] : []) : (task?.done ?? []),
      skip: single ? [] : (task?.skip ?? []),
    }
    edit((d) => ({ tasks: upsert(exclude(d.tasks), row) }))
    close()
  }
  return (
    <Sheet title={task ? 'Edit task' : 'New daily task'}>
      {recurring ? (
        <Choices
          options={['Occurrence', 'Series']}
          tone={amber}
          value={mode}
          onChange={(v) => {
            setMode(v)
            setDate(v === 'Series' ? task.date : day)
          }}
        />
      ) : null}
      <Field label="Task name" value={name} onChangeText={title} placeholder="Plan tomorrow…" />
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <View style={s.wrap}>
        {[0, 1, 2, 3].map((n) => (
          <Button
            key={n}
            title={format(shift(day, n))}
            onPress={() => setDate(shift(day, n))}
            tone={amber}
          />
        ))}
      </View>
      <View style={s.row}>
        <Field label="Time (HH:MM)" value={time} onChangeText={setTime} />
        <Field label="Minutes" value={duration} onChangeText={setDuration} keyboardType="numeric" />
      </View>
      <Choices
        label="Priority"
        options={priorities}
        value={priority}
        onChange={prioritySet}
        tone={amber}
      />
      {!single ? (
        <Choices
          label="Repeat"
          options={repeats}
          value={repeat}
          onChange={setRepeat}
          tone={amber}
        />
      ) : null}
      {!valid && name.trim() ? (
        <T color={red}>Enter a valid date, 24-hour time and 1 to 1440 minutes.</T>
      ) : null}
      <Button title="Save task" onPress={save} disabled={!valid} tone={amber} mode="solid" />
      {task ? (
        <Remove
          onRemove={() => {
            edit((d) => ({
              tasks: single ? exclude(d.tasks) : d.tasks.filter((t) => t.id !== task.id),
            }))
            close()
          }}
        />
      ) : null}
    </Sheet>
  )
}
function TaskLine({ task: t, date }: { task: Task; date: string }) {
  const { edit, open } = usePlan()
  const checked = t.done.includes(date)
  return (
    <View style={s.row}>
      <T size={12} color={muted} style={{ width: 61 }}>
        {timeLabel(t.time)}
      </T>
      <CheckMark
        label={t.name}
        done={checked}
        tone={amber}
        press={() =>
          edit((d) => ({ tasks: upsert(d.tasks, { ...t, done: toggle(t.done, date) }) }))
        }
      />
      <Tap
        style={s.fill}
        label={'Edit ' + t.name}
        onPress={() => open(<TaskEditor task={t} day={date} />)}
      >
        <T
          bold
          color={checked ? muted : undefined}
          style={{ textDecorationLine: checked ? 'line-through' : 'none' }}
        >
          {t.name}
        </T>
        <View style={[s.row, { gap: 5, marginTop: 4 }]}>
          <Clock color={muted} size={12} />
          <T size={12} color={muted}>
            {t.duration} min
          </T>
          {t.repeat !== 'Once' ? <Repeat2 size={13} color={muted} /> : null}
        </View>
      </Tap>
      <Flag size={15} color={priorityColors[t.priority]} fill={priorityColors[t.priority]} />
    </View>
  )
}
export function PlanCard() {
  const { data, date, open, area } = usePlan()
  const rows = tasksFor(data.tasks, date),
    done = rows.filter((t) => t.done.includes(date)).length
  return (
    <Card area="Daily">
      <Heading
        title="Daily plan"
        area="Daily"
        action={area === 'Daily' ? <Badge color={amber} text={format(date)} /> : undefined}
      />
      <View style={s.row}>
        <View style={{ flex: 1, height: 5, borderRadius: 10, backgroundColor: '#ffffff1b' }}>
          <View
            style={{
              width: ((100 * done) / (rows.length || 1) + '%') as `${number}%`,
              borderRadius: 10,
              height: 5,
              backgroundColor: amber,
            }}
          />
        </View>
        <T size={12} color={muted}>
          {done} of {rows.length} complete
        </T>
      </View>
      {rows.slice(0, area === 'Daily' ? rows.length : 5).map((t) => (
        <TaskLine task={t} date={date} key={t.id} />
      ))}
      {!rows.length ? <T color={muted}>Your schedule is open.</T> : null}
      <Button title="Add task" tone={amber} onPress={() => open(<TaskEditor day={date} />)} />
    </Card>
  )
}
export function Daily() {
  const { date, data, setDate, open } = usePlan()
  const [mode, choose] = useState('Timeline')
  const [scope, range] = useState('Day')
  const days = Array.from({ length: 7 }, (_, n) => shift(date, n))
  const rows = (scope === 'Day' ? [date] : days).flatMap((when) =>
    tasksFor(data.tasks, when).map((task) => ({ task, when })),
  )
  const groups = mode === 'Priority' ? ['Urgent & high', 'Medium', 'Low'] : days
  return (
    <Columns
      left={
        <Card area="Daily">
          <T bold size={20}>
            Next seven days
          </T>
          <Choices options={['Timeline', 'Priority']} value={mode} onChange={choose} tone={amber} />
          <Choices options={['Day', 'This week']} value={scope} onChange={range} tone={amber} />
          {days.map((when) => (
            <Tap
              key={when}
              style={[s.row, s.divider]}
              onPress={() => {
                setDate(when)
                range('Day')
              }}
              label={format(when)}
            >
              <T style={s.fill} color={date === when ? amber : undefined}>
                {format(when, { weekday: 'long', day: 'numeric', month: 'short' })}
              </T>
              <Badge color={amber} text={tasksFor(data.tasks, when).length + ' tasks'} />
            </Tap>
          ))}
          <Button
            title="Add task"
            tone={amber}
            mode="solid"
            onPress={() => open(<TaskEditor day={date} />)}
          />
        </Card>
      }
      right={
        mode === 'Timeline' && scope === 'Day' ? (
          <PlanCard />
        ) : (
          groups.map((g) => {
            const group = rows.filter(({ task, when }) =>
              mode === 'Timeline'
                ? when === g
                : g === 'Urgent & high'
                  ? ['Urgent', 'High'].includes(task.priority)
                  : task.priority === g,
            )
            return (
              <Card key={g} area="Daily">
                <T size={18} bold>
                  {mode === 'Timeline'
                    ? format(g, { weekday: 'long', month: 'short', day: 'numeric' })
                    : g}
                </T>
                {group.length ? (
                  group.map(({ task, when }) => (
                    <View key={task.id + when}>
                      {mode === 'Priority' && scope === 'This week' ? (
                        <T size={12} color={amber}>
                          {format(when)}
                        </T>
                      ) : null}
                      <TaskLine task={task} date={when} />
                    </View>
                  ))
                ) : (
                  <T color={muted}>No tasks here.</T>
                )}
              </Card>
            )
          })
        )
      }
    />
  )
}
export function ProjectEditor({ area, project }: { area: Track; project?: Project }) {
  const { edit, close } = usePlan()
  const [name, set] = useState(project?.name ?? '')
  const [color, pick] = useState<Project['color']>(
    project?.color ?? (area === 'Work' ? colors[1] : colors[0]),
  )
  return (
    <Sheet title={project ? 'Edit project' : 'New ' + area.toLowerCase() + ' project'}>
      <Field label="Project name" value={name} onChangeText={set} />
      <View style={s.wrap}>
        {colors.map((c, i) => (
          <Tap
            key={c}
            label={['Violet', 'Sky', 'Peach', 'Mint', 'Pink', 'Gold'][i]}
            onPress={() => pick(c)}
            selected={color === c}
            style={{
              width: 44,
              borderRadius: 23,
              borderWidth: 3,
              borderColor: color === c ? 'white' : 'transparent',
              backgroundColor: c,
              alignItems: 'center',
            }}
          >
            {color === c ? (
              <T color="#0d111a" bold>
                ✓
              </T>
            ) : null}
          </Tap>
        ))}
      </View>
      <Button
        title="Save project"
        disabled={!name.trim()}
        mode="solid"
        tone={color}
        onPress={() => {
          edit((d) => ({
            projects: upsert(d.projects, {
              id: project?.id ?? uid(),
              name: name.trim(),
              area,
              color,
            }),
          }))
          close()
        }}
      />
      {project ? (
        <>
          <T color={muted}>Deleting this project also removes its tasks.</T>
          <Remove
            onRemove={() => {
              edit((d) => ({
                projects: d.projects.filter((p) => p.id !== project.id),
                items: d.items.filter((i) => i.project !== project.id),
              }))
              close()
            }}
          />
        </>
      ) : null}
    </Sheet>
  )
}
export function ItemEditor({
  area,
  item,
  project,
}: {
  area: Track
  item?: Item
  project?: Project
}) {
  const { data, edit, date: today, close } = usePlan()
  const projects = data.projects.filter((p) => p.area === area)
  const [id, pick] = useState(item?.project ?? project?.id ?? projects[0]?.id)
  const [name, setName] = useState(item?.name ?? '')
  const [date, setDate] = useState(item?.date ?? today)
  const [priority, setPriority] = useState<Item['priority']>(item?.priority ?? 'Medium')
  const [status, change] = useState<Item['status']>(item?.status ?? 'Backlog')
  const [tag, setTag] = useState(item?.tag ?? '')
  const [steps, write] = useState(item?.steps.map((t) => t.name).join('\n') ?? '')
  const lines = steps
    .split('\n')
    .map((n) => n.trim())
    .filter(Boolean)
  const valid =
    projects.some((p) => p.id === id) &&
    !!name.trim() &&
    isDate(date) &&
    lines.every((n) => n.length <= 100)
  if (!projects.length) return <ProjectEditor area={area} />
  const tone = tones[area]
  return (
    <Sheet title={item ? 'Edit task' : 'New ' + area.toLowerCase() + ' task'}>
      <Field label="Task name" value={name} onChangeText={setName} />
      <View style={s.wrap}>
        {projects.map((p) => (
          <Button
            key={p.id}
            title={p.name}
            tone={p.color}
            mode={p.id === id ? 'solid' : 'ghost'}
            onPress={() => pick(p.id)}
          />
        ))}
      </View>
      <Field label="Deadline (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <Field
        label={area === 'Study' ? 'Topic or milestone' : 'Sprint or tag'}
        maxLength={60}
        value={tag}
        onChangeText={setTag}
      />
      <Choices label="Status" value={status} options={statuses} onChange={change} tone={tone} />
      <Choices
        label="Priority"
        value={priority}
        options={priorities}
        onChange={setPriority}
        tone={tone}
      />
      <Field
        label="Checklist, one step per line"
        multiline
        maxLength={1500}
        value={steps}
        onChangeText={write}
      />
      {!valid && name ? (
        <T color={red}>Check your date and keep each step under 101 characters.</T>
      ) : null}
      <Button
        title="Save task"
        mode="solid"
        tone={tone}
        disabled={!valid}
        onPress={() => {
          const next: Item = {
            id: item?.id ?? uid(),
            project: id,
            date,
            priority,
            name: name.trim(),
            tag,
            status,
            steps: lines.map((n) => ({
              name: n,
              done: item?.steps.find((s) => s.name === n)?.done ?? false,
            })),
          }
          edit((d) => ({ items: upsert(d.items, next) }))
          close()
        }}
      />
      {item ? (
        <Remove
          onRemove={() => {
            edit((d) => ({ items: d.items.filter((i) => i.id !== item.id) }))
            close()
          }}
        />
      ) : null}
    </Sheet>
  )
}
function ItemLine({ item, area }: { item: Item; area: Track }) {
  const { edit, data, date, open } = usePlan()
  const [show, set] = useState(false)
  const done = item.status === 'Done',
    tone = tones[area]
  const update = (patch: Partial<Item>) =>
    edit((d) => ({ items: upsert(d.items, { ...item, ...patch }) }))
  return (
    <View style={{ gap: 8 }}>
      <View style={[s.row, s.divider]}>
        <CheckMark
          done={done}
          label={item.name}
          tone={tone}
          press={() => update({ status: done ? 'In progress' : 'Done' })}
        />
        <Tap label={'Expand ' + item.name} style={s.fill} onPress={() => set(!show)}>
          <T bold>{item.name}</T>
          <T size={12} color={muted}>
            {data.projects.find((p) => p.id === item.project)?.name} · {item.status}
          </T>
        </Tap>
        <Badge
          color={diff(item.date, date) <= 0 && !done ? red : tone}
          text={done ? 'Done' : due(item.date, date)}
        />
      </View>
      {show ? (
        <>
          <T color={priorityColors[item.priority]}>
            {item.priority} priority · {format(item.date)} {item.tag}
          </T>
          {item.steps.map((step, i) => (
            <View style={s.row} key={i}>
              <CheckMark
                done={step.done}
                label={step.name}
                tone={tone}
                press={() =>
                  update({
                    steps: item.steps.map((v, j) => (i === j ? { ...v, done: !v.done } : v)),
                  })
                }
              />
              <T>{step.name}</T>
            </View>
          ))}
          <Button
            title="Edit task"
            tone={tone}
            onPress={() => open(<ItemEditor area={area} item={item} />)}
          />
        </>
      ) : null}
    </View>
  )
}
export function Projects({ area }: { area: Track }) {
  const { data, date, open, area: current } = usePlan()
  const tone = tones[area],
    projects = data.projects.filter((p) => p.area === area)
  const [id, pick] = useState(''),
    [filter, choose] = useState('Open')
  const selected = projects.find((p) => p.id === id)
  const items = data.items.filter((i) => projects.some((p) => p.id === i.project)).sort(byDate)
  const soon = items.filter((i) => i.status !== 'Done' && diff(i.date, date) <= 3)
  const visible = items.filter(
    (i) =>
      (!selected || selected.id === i.project) &&
      (filter === 'All' ||
        filter === i.status ||
        (filter === 'Open' && i.status !== 'Done') ||
        (filter === 'Due soon' && soon.includes(i))),
  )
  const add = () =>
    open(
      projects.length ? (
        <ItemEditor area={area} project={selected} />
      ) : (
        <ProjectEditor area={area} />
      ),
    )
  if (current === 'Overview')
    return (
      <Card area={area}>
        <Heading area={area} title={area} />
        {visible.slice(0, 3).map((i) => (
          <ItemLine key={i.id} item={i} area={area} />
        ))}
        {!visible.length ? (
          <Button
            title={projects.length ? 'Add task' : 'Create ' + area.toLowerCase() + ' project'}
            tone={tone}
            onPress={add}
          />
        ) : null}
      </Card>
    )
  return (
    <Columns
      left={
        <Card area={area}>
          <Heading
            area={area}
            title="Projects"
            action={
              <Button title="New" tone={tone} onPress={() => open(<ProjectEditor area={area} />)} />
            }
          />
          <Button
            title="All projects"
            mode={!selected ? 'solid' : 'ghost'}
            tone={tone}
            onPress={() => pick('')}
          />
          {projects.map((p) => {
            const list = items.filter((i) => i.project === p.id)
            return (
              <Tap
                key={p.id}
                label={p.name}
                selected={p.id === id}
                style={[
                  s.row,
                  {
                    backgroundColor: p.id === id ? p.color + '15' : 'transparent',
                    borderRadius: 17,
                    padding: 10,
                  },
                ]}
                onPress={() => pick(p.id)}
              >
                <View style={s.fill}>
                  <T color={p.color} bold>
                    {p.name}
                  </T>
                  <T color={muted} size={13}>
                    {list.filter((i) => i.status === 'Done').length} of {list.length} tasks
                  </T>
                </View>
                <Badge
                  color={p.color}
                  text={
                    Math.round(
                      (100 * list.filter((i) => i.status === 'Done').length) / (list.length || 1),
                    ) + '%'
                  }
                />
              </Tap>
            )
          })}
          <Button
            title={'Due soon · ' + soon.length}
            tone={amber}
            onPress={() => {
              choose('Due soon')
              pick('')
            }}
          />
        </Card>
      }
      right={
        <Card area={area}>
          <T size={20} bold>
            {selected?.name ?? (area === 'Work' ? 'Deliverables' : 'Study sessions')}
          </T>
          <View style={s.wrap}>
            <Button
              title={projects.length ? 'Add task' : 'Create project'}
              mode="solid"
              tone={tone}
              onPress={add}
            />
            {selected ? (
              <Button
                title="Edit project"
                tone={tone}
                onPress={() => open(<ProjectEditor area={area} project={selected} />)}
              />
            ) : null}
          </View>
          <Choices
            options={['Open', 'Due soon', ...statuses, 'All']}
            value={filter}
            onChange={choose}
            tone={tone}
          />
          {visible.length ? (
            visible.map((i) => <ItemLine key={i.id} item={i} area={area} />)
          ) : (
            <T color={muted}>No tasks in this view.</T>
          )}
        </Card>
      }
    />
  )
}
