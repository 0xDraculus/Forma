import {
  useEffect,
  useRef,
  useId,
  useState,
  type ReactNode,
  type ButtonHTMLAttributes,
  type CSSProperties,
} from 'react'
import {
  ArrowUpRight,
  Check,
  Plus,
  X,
  CalendarCheck2,
  GraduationCap,
  BriefcaseBusiness,
  HeartPulse,
  Dumbbell,
  LayoutGrid,
} from 'lucide-react'
import { useApp } from './store'
import { diff, due, type Area } from './model'
export const icons = {
  Overview: LayoutGrid,
  Sports: Dumbbell,
  Daily: CalendarCheck2,
  Study: GraduationCap,
  Work: BriefcaseBusiness,
  Health: HeartPulse,
}
export const tint = (color: string) => ({ '--accent': color }) as CSSProperties
export function IconButton({
  label,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={'icon ' + className}
      {...props}
    >
      {children}
    </button>
  )
}
export function PanelHeader({
  area,
  title,
  children,
}: {
  area: Area
  title?: string
  children?: ReactNode
}) {
  const Icon = icons[area]
  return (
    <div className="row panelHeader">
      <span className="emblem">
        <Icon size={21} />
      </span>
      <h2>{title ?? area}</h2>
      <div className="spacer" />
      {children ?? (
        <a className="icon openArea" href={'#' + area.toLowerCase()} aria-label={'Open ' + area}>
          <ArrowUpRight size={19} />
        </a>
      )}
    </div>
  )
}
export function Add({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="chip" onClick={onClick}>
      <Plus size={16} />
      {children}
    </button>
  )
}
export function Dialog({
  title,
  children,
  area,
  className = '',
  onClose,
}: {
  title: string
  children: ReactNode
  area?: Area
  className?: string
  onClose?: () => void
}) {
  const { close } = useApp()
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const dismiss = onClose ?? close
  useEffect(() => {
    const el = ref.current!
    let changed = false
    const dirty = () => {
      changed = true
    }
    const onUnload = (event: BeforeUnloadEvent) => {
      if (changed) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    el.addEventListener('input', dirty)
    window.addEventListener('beforeunload', onUnload)
    el.showModal()
    return () => {
      el.removeEventListener('input', dirty)
      window.removeEventListener('beforeunload', onUnload)
      el.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      className={className}
      data-area={area}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="dialogBody">
        <div className="row dialogTitle">
          <h2 id={heading}>{title}</h2>
          <div className="spacer" />
          <IconButton label="Close" onClick={dismiss}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Confirm({
  children,
  action,
  text = 'Confirm',
}: {
  children: ReactNode
  action: () => void
  text?: string
}) {
  const [ask, set] = useState(false)
  return ask ? (
    <div className="row wrap">
      <button
        type="button"
        className="danger chip"
        onClick={() => {
          set(false)
          action()
        }}
      >
        {text}
      </button>
      <button type="button" className="chip" onClick={() => set(false)}>
        Cancel
      </button>
    </div>
  ) : (
    <button type="button" className="danger chip" onClick={() => set(true)}>
      {children}
    </button>
  )
}
export function Tick({
  label,
  checked,
  onClick,
}: {
  label: string
  checked: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={checked}
      onClick={onClick}
      className="tick"
    >
      <span>{checked ? <Check size={15} strokeWidth={3} /> : null}</span>
    </button>
  )
}
export function Ring({
  value,
  size = 46,
  children,
}: {
  value: number
  size?: number
  children?: ReactNode
}) {
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        aria-hidden="true"
        fill="none"
        strokeWidth="4"
      >
        <circle cx="24" cy="24" r="21" stroke="currentColor" opacity=".14" />
        <circle
          cx="24"
          cy="24"
          r="21"
          pathLength="100"
          stroke="currentColor"
          strokeLinecap="round"
          strokeDasharray={Math.max(0, Math.min(100, value)) + ' 100'}
          transform="rotate(-90 24 24)"
        />
      </svg>
      {children ?? Math.round(value) + '%'}
    </span>
  )
}
export function Due({ date }: { date: string }) {
  const { date: base } = useApp()
  const d = diff(date, base)
  return (
    <span className={'due ' + (d <= 0 ? 'urgent' : d === 1 ? 'soon' : '')}>{due(date, base)}</span>
  )
}
export function Options({ values }: { values: readonly string[] }) {
  return values.map((v) => <option key={v}>{v}</option>)
}
export function NoItems({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export const read = (form: FormData, key: string) => String(form.get(key) ?? '').trim()
export const titleProps = {
  name: 'name',
  type: 'text',
  required: true,
  maxLength: 100,
  pattern: '.*\\S.*',
  autoComplete: 'off',
}
export const dateProps = {
  type: 'date',
  name: 'date',
  min: '1900-01-01',
  max: '9999-12-31',
  required: true,
}
