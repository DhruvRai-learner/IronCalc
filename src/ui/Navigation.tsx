import { useLayoutEffect, useRef, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { go, useApp, panel, prefs, type Page } from '../state/store.ts'
import { bars } from '../domain/plates.ts'
import { units } from '../domain/model.ts'
import { RestTimer } from '../timer/RestTimer.tsx'

const paths = {
  Nutrition: 'M5 3v6a3 3 0 0 0 6 0V3M8 3v18M19 21V3c-3 1-4 5-4 10h4',
  Workout: 'M7 5v14M4 8v8M2 12h2m3 0h10m0-7v14m3-11v8m0-4h2',
  Load: 'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM8 6h8v3H8zM8 13h.2M12 13h.2M16 13h.2M8 17h.2M12 17h.2M16 17h.2',
  Analyze: 'M3 3v17h18M7 15v-4m5 4V6m5 9V9',
  Records: 'M7 3h10v6c0 9-10 9-10 0ZM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-4 1h8',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  moon: 'M20.7 14.4A9 9 0 0 1 9.6 3.3a9 9 0 1 0 11.1 11.1Z',
  settings:
    'M10 2h4l.8 2.4 2 .9 2.4-1.1 2 3.6-1.7 1.9.1 2.7 2.1 1.7-1.9 3.8-2.6-.7-2 1.3L15 21h-5l-.9-2.5-2.1-1.2-2.4.7-2.2-3.7L4.3 12V10L2.6 8l2.1-3.6 2.6.9 2-1ZM15.2 11.6a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6M12 2v3m6 3 2-2m-8 8 2-4',
  play: 'M7 4v16l12-8z',
  pause: 'M8 5v14M16 5v14',
  reset: 'M3 10a9 9 0 1 1 1 7M3 4v6h6',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'M4 12l5 5L20 6',
  plus: 'M4 12h16m-8-8v16',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  back: 'M20 12H4m6 6-6-6 6-6',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  save: 'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  history: 'M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v5l3 2',
  flame:
    'M12 2c1 6-4 7-3 12-2-1-2-3-3-4-6 13 12 16 13 5 0-4-2-7-7-13Zm0 19c-5-2 0-6 1-8 2 4 3 6-1 8Z',
  guide: 'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 5v15',
  sliders:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0m6 10a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2',
  edit: 'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  shuffle: 'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-5 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  weight: 'M5 9h14l3 12H2ZM15 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  layers: 'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
}
export type IconName = keyof typeof paths
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'play' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  )
}
export function Btn({
  icon,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName }) {
  return (
    <button type="button" className={'btn ' + className} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}
export function Units() {
  const u = useApp((s) => s.data.settings.unit)
  return (
    <div className="seg units">
      {units.map((x) => (
        <button
          key={x}
          aria-pressed={u === x}
          onClick={() => {
            if (u !== x) void prefs({ unit: x, bar: bars[x][0] })
          }}
        >
          {x}
        </button>
      ))}
    </div>
  )
}
export function Navigation() {
  const {
    page,
    data: { settings },
  } = useApp()
  return (
    <header className="mast">
      <div className="wrap mast-inner">
        <button className="brand" onClick={() => go('Workout')} aria-label="IronCalc workout">
          <span className="logo">
            <i />
            <i />
            <i />
          </span>
          IronCalc
        </button>
        <nav aria-label="Main">
          {(['Workout', 'Load', 'Nutrition', 'Analyze', 'Records'] as Page[]).map((x) => (
            <button key={x} aria-current={x === page ? 'page' : undefined} onClick={() => go(x)}>
              <Icon name={x} size={19} />
              {x}
            </button>
          ))}
        </nav>
        <div className="tools">
          <RestTimer />
          <Units />
          <Btn
            icon={settings.dark ? 'sun' : 'moon'}
            className="plain theme"
            aria-label="Toggle theme"
            title="Toggle theme"
            onClick={() => void prefs({ dark: !settings.dark })}
          />
          <Btn
            icon="settings"
            className="plain"
            aria-label="Settings"
            title="Settings"
            onClick={() => panel('settings')}
          />
        </div>
      </div>
    </header>
  )
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose?: () => void
}) {
  const toast = useApp((s) => s.toast)
  const ref = useRef<HTMLDialogElement>(null)
  const close = onClose ?? (() => panel(''))
  const reduce = useReducedMotion()
  useLayoutEffect(() => {
    const el = ref.current!
    const trigger = document.activeElement
    el.showModal()
    return () => {
      el.close()
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.14 }}
        className="dialog-body"
      >
        <div className="line">
          <h2>{title}</h2>
          <Btn icon="close" aria-label="Close" className="plain" onClick={close} />
        </div>
        {children}
        {toast && title !== 'Rest timer' && (
          <p className="muted" role="status">
            {toast}
          </p>
        )}
      </motion.div>
    </dialog>
  )
}
export function Select({
  label,
  value,
  items,
  change,
}: {
  label: string
  value: string
  items: readonly string[]
  change: (s: string) => void
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
}
