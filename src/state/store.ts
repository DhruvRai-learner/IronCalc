import { create } from 'zustand'
import {
  empty,
  type Library,
  type Settings,
  type Session,
  type Lift,
  type Entry,
} from '../domain/model.ts'
import { generate } from '../domain/generate.ts'
import { initial } from '../domain/model.ts'
import { active, saveSession } from '../domain/session.ts'
import { read, write } from '../storage/database.ts'
export type Page = 'Workout' | 'Load' | 'Analyze' | 'Records' | 'Nutrition'
export type Preset = { lift: Lift; reps: number; entry?: Entry; key: number }
type State = {
  data: Library
  revision: number
  ready: boolean
  pending: boolean
  error: string
  preview: Session
  toast: string
  page: Page
  viewId: string
  panel: string
  preset?: Preset
  offline: boolean
  filter: string
}
export const useApp = create<State>(() => ({
  data: empty(),
  revision: 0,
  ready: false,
  pending: false,
  error: '',
  preview: generate(initial),
  toast: '',
  page: 'Workout',
  viewId: '',
  panel: '',
  offline: false,
  filter: '',
}))
export const setApp = useApp.setState
export const get = useApp.getState
export const current = (s: State) =>
  s.data.sessions.find((x) => x.id === s.viewId) ?? active(s.data) ?? s.preview
export function go(page: Page) {
  setApp({
    page,
    panel: '',
    filter: '',
    ...(page === 'Workout' && get().page === 'Records' ? { viewId: '' } : {}),
  })
}
export function loadLift(lift: Lift, reps: number, entry?: Entry) {
  setApp({ preset: { lift, reps, entry, key: Date.now() } })
  go('Load')
}
let clear: number | undefined
export function notify(toast: string) {
  clearTimeout(clear)
  setApp({ toast })
  clear = window.setTimeout(() => setApp({ toast: '' }), 3300)
}
export async function hydrate() {
  try {
    const saved = await read()
    setApp({
      ...saved,
      ready: true,
      error: '',
      preview: generate(initial, saved.data.settings.weight),
    })
  } catch {
    setApp({ error: 'Could not open device storage. Check browser permissions and retry.' })
  }
}
let retrySave: (() => Promise<boolean>) | undefined
export async function commit(data: Library, after?: () => void): Promise<boolean> {
  const { pending, revision, ready } = get()
  if (!ready || pending) return false
  setApp({ pending: true, error: '' })
  try {
    const next = await write(data, revision)
    setApp({ data, revision: next, pending: false })
    retrySave = undefined
  } catch (e) {
    retrySave = () => commit(data, after)
    setApp({ pending: false, error: e instanceof Error ? e.message : 'Could not save. Retry.' })
    return false
  }
  after?.()
  return true
}
export function retry() {
  if (get().ready) void retrySave?.()
  else void hydrate()
}
export function save(s: Session, after?: () => void) {
  return commit(saveSession(get().data, s), after)
}
export function prefs(patch: Partial<Settings>) {
  const db = get().data
  return commit({ ...db, settings: { ...db.settings, ...patch } })
}
export function panel(name: string) {
  setApp({ panel: name })
}
