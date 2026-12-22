import {
  createContext,
  startTransition,
  use,
  useCallback,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react'
import {
  areas,
  dayKey,
  emptyHealth,
  type Area,
  type Data,
  type Health,
  type Track,
} from './model.ts'
import { localRepository, key } from './repository.ts'
const repo = localRepository(() => window.localStorage)
const getRoute = () => areas.find((a) => a.toLowerCase() === location.hash.slice(1)) ?? 'Overview'
function useWorkspace() {
  const [state, setState] = useState(repo.load)
  const { data, persist, warning } = state
  const [area, setArea] = useState(getRoute)
  const [date, setDate] = useState(dayKey)
  const [current, setCurrent] = useState(dayKey)
  const [project, setProject] = useState<Record<Track, string>>({ Study: '', Work: '' })
  const [modal, open] = useState<ReactNode>(null)
  const [message, setMessage] = useState('')
  const toastTimer = useRef<number>(0)
  const toast = useCallback((msg: string) => {
    setMessage(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setMessage(''), 2700)
  }, [])
  const close = useCallback(() => open(null), [])
  const update = useCallback((patch: Partial<Data> | ((d: Data) => Partial<Data>)) => {
    setState((s) => ({
      ...s,
      data: { ...s.data, ...(typeof patch === 'function' ? patch(s.data) : patch) },
    }))
  }, [])
  const log = useCallback(
    (patch: Partial<Health>) =>
      update((d) => ({
        logs: { ...d.logs, [date]: { ...(d.logs[date] ?? emptyHealth()), ...patch } },
      })),
    [date, update],
  )
  const replace = (next: Data, remember: boolean) => {
    try {
      repo.save(next, remember)
      setState({ data: next, persist: remember, warning: '' })
      setProject({ Study: '', Work: '' })
      return true
    } catch {
      return false
    }
  }
  useEffect(() => {
    if (!persist || warning) return
    try {
      repo.save(data, true)
    } catch {
      setState((s) => ({
        ...s,
        warning: 'Unable to save. Export a backup from Settings before closing.',
      }))
    }
  }, [data, persist, warning])
  useEffect(() => {
    const route = () => {
      startTransition(() => setArea(getRoute()))
      close()
      setMessage('')
      window.scrollTo(0, 0)
    }
    const midnight = window.setInterval(() => {
      const now = dayKey()
      if (now !== current) {
        setDate((d) => (d === current ? now : d))
        setCurrent(now)
      }
    }, 30000)
    const changed = (ev: StorageEvent) => {
      if (ev.key === key) setState(repo.load())
    }
    window.addEventListener('hashchange', route)
    window.addEventListener('storage', changed)
    return () => {
      window.clearInterval(midnight)
      window.removeEventListener('hashchange', route)
      window.removeEventListener('storage', changed)
    }
  }, [current, close])
  const go = (a: Area) => {
    close()
    location.hash = a.toLowerCase()
  }
  return {
    area,
    go,
    date,
    setDate,
    current,
    data,
    update,
    log,
    persist,
    warning,
    replace,
    modal,
    open,
    close,
    message,
    toast,
    project,
    setProject,
  }
}
const Context = createContext<ReturnType<typeof useWorkspace> | null>(null)
export const useApp = () => use(Context)!
export function Provider({ children }: { children: ReactNode }) {
  return <Context value={useWorkspace()}>{children}</Context>
}
