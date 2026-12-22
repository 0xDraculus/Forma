import { useState, ViewTransition, startTransition } from 'react'
import { Check, ChevronDown, Flag, Pencil, Trash2, Timer } from 'lucide-react'
import {
  byDate,
  colors,
  diff,
  format,
  priorities,
  statuses,
  uid,
  upsert,
  type Project,
  type Item,
  type Track,
} from './model'
import { useApp } from './store'
import {
  Add,
  Confirm,
  dateProps,
  Dialog,
  Due,
  IconButton,
  NoItems,
  Options,
  PanelHeader,
  read,
  Ring,
  Tick,
  tint,
  titleProps,
} from './ui'
const complete = (items: Item[]) => items.filter((i) => i.status === 'Done').length
function useProjects(area: Track) {
  const { data, project, setProject } = useApp()
  const projects = data.projects.filter((p) => p.area === area)
  const selected = projects.find((p) => p.id === project[area])
  const ids = new Set(projects.map((p) => p.id))
  const all = data.items.filter((i) => ids.has(i.project)).sort(byDate)
  const select = (id: string) => setProject((s) => ({ ...s, [area]: id }))
  return { projects, selected, all, select }
}
export function ProjectForm({ area, project }: { area: Track; project?: Project }) {
  const { update, data, close } = useApp()
  const { select } = useProjects(area)
  const [color, set] = useState(project?.color ?? (area === 'Study' ? colors[0] : colors[1]))
  return (
    <Dialog title={project ? 'Edit project' : 'New ' + area.toLowerCase() + ' project'} area={area}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const id = project?.id ?? uid()
          update({
            projects: upsert(data.projects, {
              id,
              name: read(new FormData(e.currentTarget), 'name'),
              area,
              color,
            }),
          })
          select(id)
          close()
        }}
      >
        <label>
          Project name
          <input
            {...titleProps}
            placeholder={area === 'Study' ? 'Algorithms…' : 'Client launch…'}
            defaultValue={project?.name}
          />
        </label>
        <div className="row wrap">
          {colors.map((c, i) => (
            <button
              type="button"
              key={c}
              style={{ background: c, color: '#111827' }}
              className="icon"
              aria-label={['Violet', 'Blue', 'Peach', 'Mint', 'Pink', 'Gold'][i]}
              aria-pressed={c === color}
              onClick={() => set(c)}
            >
              {c === color ? <Check /> : null}
            </button>
          ))}
        </div>
        <div className="row wrap">
          {project ? (
            <Confirm
              text="Delete project and all tasks"
              action={() => {
                update({
                  projects: data.projects.filter((p) => p.id !== project.id),
                  items: data.items.filter((i) => i.project !== project.id),
                })
                select('')
                close()
              }}
            >
              Delete project
            </Confirm>
          ) : null}
          <div className="spacer" />
          <button className="primary">Save project</button>
        </div>
      </form>
    </Dialog>
  )
}
export function ItemForm({ area, item }: { area: Track; item?: Item }) {
  const { data, update, close, date, toast } = useApp()
  const { projects, selected, select } = useProjects(area)
  if (!projects.length) return <ProjectForm area={area} />
  const study = area === 'Study'
  return (
    <Dialog title={item ? 'Edit task' : 'New ' + area.toLowerCase() + ' task'} area={area}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const id = read(f, 'project')
          const steps = read(f, 'steps')
            .split('\n')
            .map((n) => n.trim())
            .filter(Boolean)
          if (steps.some((n) => n.length > 100)) {
            const ta = e.currentTarget.querySelector('textarea')!
            ta.setCustomValidity('Keep each step under 101 characters.')
            ta.reportValidity()
            return
          }
          const next: Item = {
            id: item?.id ?? uid(),
            name: read(f, 'name'),
            date: read(f, 'date'),
            project: id,
            priority: read(f, 'priority') as Item['priority'],
            tag: read(f, 'tag'),
            status: read(f, 'status') as Item['status'],
            steps: steps.map((name, index) => ({
              name,
              done: item?.steps[index]?.name === name && item.steps[index].done,
            })),
          }
          update({ items: upsert(data.items, next) })
          if (selected) select(id)
          close()
          toast('Task saved')
        }}
      >
        <label>
          Task name
          <input
            {...titleProps}
            defaultValue={item?.name}
            placeholder={study ? 'Review lecture notes…' : 'Share the proposal…'}
          />
        </label>
        <div className="two">
          <label>
            Project
            <select name="project" defaultValue={item?.project ?? selected?.id}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input {...dateProps} defaultValue={item?.date ?? date} />
          </label>
        </div>
        <div className="two">
          <label>
            Priority
            <select name="priority" defaultValue={item?.priority ?? 'Medium'}>
              <Options values={priorities} />
            </select>
          </label>
          <label>
            Status
            <select name="status" defaultValue={item?.status ?? 'Backlog'}>
              <Options values={statuses} />
            </select>
          </label>
        </div>
        <label>
          {study ? 'Topic or milestone' : 'Sprint or tag'}
          <input
            name="tag"
            autoComplete="off"
            maxLength={60}
            defaultValue={item?.tag}
            placeholder={study ? 'Exam prep…' : 'Sprint 3…'}
          />
        </label>
        <label>
          Checklist, one step per line
          <textarea
            name="steps"
            rows={3}
            onInput={(e) => e.currentTarget.setCustomValidity('')}
            defaultValue={item?.steps.map((s) => s.name).join('\n')}
            placeholder="First step…"
          />
        </label>
        <div className="row wrap">
          {item ? (
            <Confirm
              text="Delete task"
              action={() => {
                update({ items: data.items.filter((i) => i.id !== item.id) })
                close()
              }}
            >
              <Trash2 /> Delete
            </Confirm>
          ) : null}
          <div className="spacer" />
          <button className="primary">Save task</button>
        </div>
      </form>
    </Dialog>
  )
}
function Course({
  project,
  items,
  onClick,
}: {
  project: Project
  items: Item[]
  onClick: () => void
}) {
  const done = complete(items)
  const next = items.find((i) => i.status !== 'Done')
  return (
    <button className="summaryRow course" style={tint(project.color)} onClick={onClick}>
      <Ring value={(100 * done) / (items.length || 1)} />
      <span className="grow">
        <strong>{project.name}</strong>
        <small>
          {done} of {items.length} tasks
        </small>
      </span>
      {next ? <Due date={next.date} /> : null}
    </button>
  )
}
export function ProjectsPanel({ area }: { area: Track }) {
  const { open, go, update } = useApp()
  const { projects, all, select } = useProjects(area)
  const pending = all.filter((i) => i.status !== 'Done')
  const study = area === 'Study'
  const list = projects.map((project) => ({
    project,
    items: all.filter((i) => i.project === project.id),
  }))
  const nextDate = (items: Item[]) => items.find((i) => i.status !== 'Done')?.date ?? '9999'
  return (
    <section className="panel projectPanel" data-area={area}>
      <PanelHeader area={area} />
      <div className="summaryList">
        {study
          ? list
              .sort((a, b) => nextDate(a.items).localeCompare(nextDate(b.items)))
              .slice(0, 3)
              .map(({ project, items }) => (
                <Course
                  key={project.id}
                  project={project}
                  items={items}
                  onClick={() => {
                    select(project.id)
                    go(area)
                  }}
                />
              ))
          : pending.slice(0, 3).map((i) => (
              <div className="summaryRow" key={i.id}>
                <Tick
                  checked={false}
                  label={'Complete ' + i.name}
                  onClick={() =>
                    update((d) => ({ items: upsert(d.items, { ...i, status: 'Done' }) }))
                  }
                />
                <button
                  className="grow unstyled"
                  onClick={() => open(<ItemForm area={area} item={i} />)}
                >
                  <strong>{i.name}</strong>
                  <small className="row">
                    <i className="dot" data-status={i.status} />
                    {i.status}
                  </small>
                </button>
                <Due date={i.date} />
              </div>
            ))}
        {!(study ? projects : pending).length ? (
          <NoItems>
            <Add
              onClick={() =>
                open(projects.length ? <ItemForm area={area} /> : <ProjectForm area={area} />)
              }
            >
              {projects.length ? 'New task' : 'New project'}
            </Add>
          </NoItems>
        ) : null}
      </div>
    </section>
  )
}
function Details({ area, item: i, project }: { area: Track; item: Item; project: Project }) {
  const { open, update } = useApp()
  const [expanded, set] = useState(false)
  const change = (patch: Partial<Item>) =>
    update((d) => ({ items: upsert(d.items, { ...i, ...patch }) }))
  const done = i.status === 'Done'
  return (
    <article className="item">
      <div className="row">
        <Tick
          label={(done ? 'Reopen ' : 'Complete ') + i.name}
          checked={done}
          onClick={() => change({ status: done ? 'In progress' : 'Done' })}
        />
        <button className="unstyled grow" onClick={() => set(!expanded)} aria-expanded={expanded}>
          <strong>{i.name}</strong>
          <small className="row wrap">
            <span style={{ color: project.color }}>{project.name}</span>{' '}
            {i.tag ? <span>{i.tag}</span> : null}
            <span>{i.status}</span>
            {i.steps.length ? (
              <span>
                {i.steps.filter((s) => s.done).length}/{i.steps.length}
              </span>
            ) : null}
          </small>
        </button>
        <Flag
          size={15}
          data-priority={i.priority}
          aria-label={i.priority + ' priority'}
          fill="currentColor"
        />
        {done ? <small>Done</small> : <Due date={i.date} />}
        <IconButton
          label={(expanded ? 'Collapse ' : 'Expand ') + i.name}
          aria-expanded={expanded}
          onClick={() => set(!expanded)}
        >
          <ChevronDown className={expanded ? 'rotate' : ''} />
        </IconButton>
      </div>
      {expanded ? (
        <div className="stack detail">
          <div className="row wrap">
            <span>
              {format(i.date, { dateStyle: 'medium' })} · {i.priority} priority
            </span>
            <div className="spacer" />
            <button className="chip" onClick={() => open(<ItemForm area={area} item={i} />)}>
              <Pencil /> Edit task
            </button>
          </div>
          <label>
            Status
            <select
              name="status"
              value={i.status}
              onChange={(e) => change({ status: e.target.value as Item['status'] })}
            >
              <Options values={statuses} />
            </select>
          </label>
          {i.steps.map((s, index) => (
            <label className="row checkLine" key={index}>
              <input
                type="checkbox"
                name="step"
                checked={s.done}
                onChange={() =>
                  change({
                    steps: i.steps.map((step, j) =>
                      j === index ? { ...step, done: !step.done } : step,
                    ),
                  })
                }
              />
              {s.name}
            </label>
          ))}
        </div>
      ) : null}
    </article>
  )
}
export function Projects({ area }: { area: Track }) {
  const { date, open } = useApp()
  const { projects, all, selected, select } = useProjects(area)
  const [filter, setFilter] = useState('Open')
  const soon = all.filter((i) => i.status !== 'Done' && diff(i.date, date) <= 3)
  const options = ['Open', 'Due soon', ...statuses, 'All']
  const visible = all.filter(
    (i) =>
      (!selected || i.project === selected.id) &&
      (filter === 'All' ||
        (filter === 'Open' && i.status !== 'Done') ||
        (filter === 'Due soon' && soon.includes(i)) ||
        filter === i.status),
  )
  return (
    <div className="split">
      <div className="stack">
        <section className="panel">
          <div className="row wrap">
            <h2>Projects</h2>
            <div className="spacer" />
            <Add onClick={() => open(<ProjectForm area={area} />)}>New project</Add>
          </div>
          <button className="allProjects" aria-pressed={!selected} onClick={() => select('')}>
            All projects <span>{all.length}</span>
          </button>
          {projects.map((p) => (
            <div
              className={'projectSelect ' + (selected?.id === p.id ? 'selected' : '')}
              key={p.id}
            >
              <Course
                project={p}
                items={all.filter((i) => i.project === p.id)}
                onClick={() => startTransition(() => select(p.id))}
              />
            </div>
          ))}
        </section>
        <button
          className="panel radar"
          onClick={() => {
            select('')
            setFilter('Due soon')
          }}
        >
          <Timer size={26} />
          <span className="grow">
            <strong>Due soon</strong>
            <small>Next 3 days and overdue</small>
          </span>
          <b>{soon.length}</b>
        </button>
      </div>
      <section className="panel">
        <div className="row wrap">
          <h2>{selected?.name ?? (area === 'Study' ? 'Study sessions' : 'Deliverables')}</h2>
          {selected ? (
            <IconButton
              label="Edit project"
              onClick={() => open(<ProjectForm area={area} project={selected} />)}
            >
              <Pencil />
            </IconButton>
          ) : null}
          <div className="spacer" />
          <Add onClick={() => open(<ItemForm area={area} />)}>
            {projects.length ? 'Add task' : 'Create project'}
          </Add>
        </div>
        <div className="row wrap tabs">
          {options.map((o) => (
            <button
              key={o}
              aria-pressed={filter === o}
              onClick={() => startTransition(() => setFilter(o))}
            >
              {o}
            </button>
          ))}
        </div>
        {visible.map((i) => (
          <ViewTransition key={i.id}>
            <Details item={i} area={area} project={projects.find((p) => p.id === i.project)!} />
          </ViewTransition>
        ))}
        {!visible.length ? (
          <NoItems>
            {projects.length
              ? 'No tasks match this view.'
              : 'Create a project to start adding tasks.'}
          </NoItems>
        ) : null}
      </section>
    </div>
  )
}
