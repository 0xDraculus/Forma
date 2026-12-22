import { createRoot } from 'react-dom/client'
import { useEffect, ViewTransition } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Settings,
  ShieldCheck,
  Timer,
  Apple,
  FolderPlus,
} from 'lucide-react'
import { areas, format, shift } from './model'
import { useApp, Provider } from './store'
import { dateProps, Dialog, IconButton, icons } from './ui'
import { Daily, DailyPanel, TaskForm } from './Daily'
import { Projects, ProjectsPanel, ProjectForm, ItemForm } from './Projects'
import { Sports, WorkoutPanel, DayForm, ActiveWorkout } from './Sports'
import { HealthPanel, HealthPage, MealForm } from './Health'
import { Vault } from './Vault'
import './styles.css'

function Logo() {
  return (
    <a href="#overview" className="logo" aria-label="Forma home">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient id="mark" x1="0" y1="0" x2=".65" y2="1">
            <stop stopColor="#a4ffda" />
            <stop offset="1" stopColor="#2ce7c9" />
          </linearGradient>
        </defs>
        <path
          fill="url(#mark)"
          d="M1 34 15.6 8.6Q17.2 5.5 21 5.5H39L35.2 12Q34 14 30.5 14H23L13 31Q11 34 7.6 34Z"
        />
        <path fill="#3bdcc9" d="M17 34 26 18H35L27.5 31Q26 34 22.5 34Z" />
      </svg>
      Forma
    </a>
  )
}
function Dock() {
  const { area } = useApp()
  return (
    <nav aria-label="Main" className="dock">
      {areas.map((a) => {
        const Icon = icons[a]
        return (
          <a key={a} href={'#' + a.toLowerCase()} aria-current={a === area ? 'page' : undefined}>
            <Icon size={18} />
            <span>{a}</span>
          </a>
        )
      })}
    </nav>
  )
}
function DateForm() {
  const { date, current, setDate, close } = useApp()
  return (
    <Dialog title="Choose a date">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          setDate(String(new FormData(e.currentTarget).get('date')))
          close()
        }}
      >
        <label>
          Date
          <input {...dateProps} defaultValue={date} />
        </label>
        <div className="row">
          <button
            type="button"
            className="chip"
            onClick={() => {
              setDate(current)
              close()
            }}
          >
            Today
          </button>
          <div className="spacer" />
          <button className="primary">Show date</button>
        </div>
      </form>
    </Dialog>
  )
}
function QuickAdd() {
  const { open } = useApp()
  const options = [
    ['Daily task', icons.Daily, <TaskForm />, 'Daily'],
    ['Workout day', icons.Sports, <DayForm />, 'Sports'],
    ['Study task', icons.Study, <ItemForm area="Study" />, 'Study'],
    ['Work task', icons.Work, <ItemForm area="Work" />, 'Work'],
    ['Meal', Apple, <MealForm />, 'Health'],
    ['Study project', FolderPlus, <ProjectForm area="Study" />, 'Study'],
    ['Work project', FolderPlus, <ProjectForm area="Work" />, 'Work'],
  ] as const
  return (
    <Dialog title="Quick add">
      <div className="stack addMenu">
        {options.map(([name, Icon, form, area]) => (
          <button key={name} className="row" data-area={area} onClick={() => open(form)}>
            <Icon />
            {name}
            <span className="spacer" />
            <ChevronRight />
          </button>
        ))}
      </div>
    </Dialog>
  )
}
function Overview() {
  return (
    <div className="overview">
      <DailyPanel />
      <WorkoutPanel />
      <HealthPanel />
      <ProjectsPanel area="Study" />
      <ProjectsPanel area="Work" />
    </div>
  )
}
function App() {
  const { area, data, date, current, setDate, modal, open, message, persist, warning } = useApp()
  const title =
    area === 'Overview'
      ? date === current
        ? 'Today'
        : format(date, { weekday: 'long' })
      : area === 'Daily'
        ? 'Daily plan'
        : area === 'Sports'
          ? 'Workouts'
          : area
  useEffect(() => {
    document.title = title + ' · Forma'
  }, [title])
  return (
    <div className="shell" data-area={area}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <header>
        <Logo />
        <Dock />
        <div className="row tools">
          <button className="unstyled row privacy" onClick={() => open(<Vault />)}>
            <ShieldCheck size={17} />
            {persist && !warning ? 'Local only' : 'Temporary'}
          </button>
          <IconButton
            label="Settings and Data Vault"
            className="gear"
            onClick={() => open(<Vault />)}
          >
            <Settings size={20} />
          </IconButton>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {warning ? (
          <button className="chip danger" onClick={() => open(<Vault />)}>
            {warning}
          </button>
        ) : null}
        <div className="heading row">
          <h1>{title}</h1>
          <div className="dateNav row">
            <IconButton label="Previous day" onClick={() => setDate(shift(date, -1))}>
              <ChevronLeft size={18} />
            </IconButton>
            <button className="unstyled row dateText" onClick={() => open(<DateForm />)}>
              <CalendarDays size={17} />
              {format(date, {
                weekday: date === current ? 'long' : undefined,
                month: 'long',
                day: 'numeric',
                year: date.slice(0, 4) === current.slice(0, 4) ? undefined : 'numeric',
              })}
              <ChevronDown size={14} />
            </button>
            <IconButton label="Next day" onClick={() => setDate(shift(date, 1))}>
              <ChevronRight size={18} />
            </IconButton>
          </div>
          <div className="spacer" />
          {data.active ? (
            <button
              className="chip resume"
              onClick={() => open(<ActiveWorkout />)}
              aria-label="Resume active workout"
            >
              <Timer />
              <span>Resume</span>
            </button>
          ) : null}
          <button className="primary quick" onClick={() => open(<QuickAdd />)}>
            <Plus size={20} /> Quick add
          </button>
        </div>
        <ViewTransition key={area} enter="reveal" exit="none" default="none">
          {area === 'Overview' ? (
            <Overview />
          ) : area === 'Sports' ? (
            <Sports key={date} />
          ) : area === 'Daily' ? (
            <Daily />
          ) : area === 'Health' ? (
            <HealthPage key={date} />
          ) : (
            <Projects key={area} area={area} />
          )}
        </ViewTransition>
      </main>
      {modal}
      <div className={'toast ' + (message ? 'shown' : '')} role="status">
        {message}
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <Provider>
    <App />
  </Provider>,
)
