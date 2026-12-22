import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform, PermissionsAndroid, type Permission } from 'react-native'
import { getRandomBytes, randomUUID } from 'expo-crypto'
import storage from '@react-native-async-storage/async-storage'
import { Replica } from './shared/replica'
import { blank } from './shared/ledger'
import type { Home } from './shared/wire'
import { dayKey, type Data, type Area } from './shared/model'

const key = 'forma.native.v1'
function usePlanner() {
  const [data, set] = useState<Data>()
  const [warning, warn] = useState('')
  const [area, setArea] = useState<Area>('Overview')
  const [date, setDate] = useState(dayKey)
  const [modal, open] = useState<ReactNode>(null)
  const [status, say] = useState('Disconnected')
  const [automatic, enable] = useState(false)
  const [paired, pair] = useState(false)
  const [busy, wait] = useState(false)
  const replica = useRef<Replica | null>(null)
  const home = useRef<Home>({ host: '', port: '43821', code: '' })
  const write = useRef(Promise.resolve())
  const close = useCallback(() => open(null), [])
  const commit = useCallback((r: Replica) => {
    set(r.data)
    const text = JSON.stringify({
      data: r.data,
      rows: r.rows,
      actor: r.actor,
      host: home.current.host,
      port: home.current.port,
    })
    write.current = write.current
      .then(() => storage.setItem(key, text))
      .then(() => warn(''))
      .catch(() => warn('Storage is full. Keep this session open and sync before closing.'))
  }, [])
  useEffect(() => {
    let alive = true
    storage
      .getItem(key)
      .then((text) => {
        if (!alive) return
        const prior = text ? JSON.parse(text) : null
        const r = new Replica(
          prior?.data ?? blank(),
          prior?.rows,
          prior?.actor ?? randomUUID(),
          getRandomBytes,
        )
        replica.current = r
        if (prior) home.current = { host: prior.host, port: prior.port, code: '' }
        commit(r)
      })
      .catch(() => warn('Could not open local records. Check device storage and reopen Forma.'))
    let today = dayKey()
    const clock = setInterval(() => {
      const next = dayKey()
      if (next !== today) {
        setDate((d) => (d === today ? next : d))
        today = next
      }
    }, 30000)
    return () => {
      alive = false
      clearInterval(clock)
    }
  }, [commit])
  const edit = useCallback(
    (change: (old: Data) => Partial<Data>) => {
      const r = replica.current!
      r.edit({ ...r.data, ...change(r.data) })
      commit(r)
    },
    [commit],
  )
  const syncing = useRef(false)
  const sync = useCallback(async () => {
    const r = replica.current
    if (!r || syncing.current) return
    syncing.current = true
    wait(true)
    say('Syncing…')
    try {
      if (Platform.OS === 'android' && Platform.Version >= 37) {
        const name = 'android.permission.ACCESS_LOCAL_NETWORK' as Permission
        if (
          !(await PermissionsAndroid.check(name)) &&
          (await PermissionsAndroid.request(name)) !== PermissionsAndroid.RESULTS.GRANTED
        ) {
          enable(false)
          throw Error('Allow local network access in Android settings to sync.')
        }
      }
      const changed = await r.sync({ ...home.current })
      commit(r)
      pair(true)
      say('Synced at ' + new Date().toLocaleTimeString() + (changed ? ' · Edits pending' : ''))
    } catch (e) {
      say(e instanceof Error ? e.message : 'Check your home connection.')
      pair(false)
    } finally {
      syncing.current = false
      wait(false)
    }
  }, [commit])
  useEffect(() => {
    if (!automatic) return
    const tick = () => {
      if (AppState.currentState === 'active' || AppState.currentState == null) void sync()
    }
    const t = setInterval(tick, 5000)
    const s = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync()
    })
    return () => {
      clearInterval(t)
      s.remove()
    }
  }, [automatic, sync])
  const disconnect = () => {
    home.current.code = ''
    enable(false)
    pair(false)
    say('Disconnected')
  }
  function navigate(next: Area) {
    close()
    setArea(next)
  }
  return {
    data: data!,
    area,
    navigate,
    edit,
    open,
    close,
    modal,
    date,
    setDate,
    warning,
    sync,
    automatic,
    enable,
    status,
    home,
    disconnect,
    paired,
    busy,
  }
}
const Context = createContext<ReturnType<typeof usePlanner> | null>(null)
export function Provider({ children }: { children: ReactNode }) {
  return <Context value={usePlanner()}>{children}</Context>
}
export const usePlan = () => use(Context)!
