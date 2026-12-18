import { fresh, type Nutrition } from '../nutrition/model.ts'
export const splits = [
  'Push',
  'Pull',
  'Legs',
  'Upper',
  'Lower',
  'Full Body',
  'Calisthenics',
] as const
export const goals = ['Strength', 'Hypertrophy', 'Strength + Hypertrophy', 'Endurance'] as const
export const gear = ['Full Gym', 'Barbell + Rack', 'Dumbbells Only', 'Bodyweight'] as const
export const levels = ['Beginner', 'Intermediate', 'Advanced'] as const
export const minutes = [30, 45, 60, 75] as const
export const units = ['kg', 'lb'] as const
export type Unit = (typeof units)[number]
export type Role = 'Compound' | 'Accessory' | 'Skill'
export type Mode = 'bar' | 'pair' | 'single' | 'body' | 'machine'
export type Settings = {
  unit: Unit
  dark: boolean
  weight: Load | null
  bar: number
  mute: boolean
  awake: boolean
}
export type Load = { value: number; unit: Unit }
export type Config = {
  split: (typeof splits)[number]
  goal: (typeof goals)[number]
  equipment: (typeof gear)[number]
  duration: (typeof minutes)[number]
  level: (typeof levels)[number]
}
export type Lift = {
  id: string
  name: string
  muscle: string
  pattern: string
  mode: Mode
  role: Role
}
export type Entry = {
  id: string
  load: Load
  reps: number
  right?: number
  rpe: number | null
  note: string
  excluded: boolean
  stamp: number
}
export type Slot = {
  id: string
  lift: Lift
  sets: number
  target: number
  rest: number
  rpe: number
  working: Load | null
  log: (Entry | null)[]
}
export type Session = {
  id: string
  date: string
  config: Config
  slots: Slot[]
  finished: number | null
  warmup: string[]
  bodyweight: Load | null
}
export type Manual = { id: string; date: string; lift: Lift; entry: Entry }
export type Library = {
  nutrition: Nutrition
  sessions: Session[]
  manual: Manual[]
  custom: Lift[]
  deleted: string[]
  settings: Settings
}
export const initial: Config = {
  split: 'Push',
  goal: 'Hypertrophy',
  equipment: 'Full Gym',
  duration: 45,
  level: 'Intermediate',
}
export function empty(): Library {
  return {
    nutrition: fresh(),
    sessions: [],
    manual: [],
    custom: [],
    deleted: [],
    settings: { unit: 'kg', bar: 20, weight: null, dark: false, mute: false, awake: false },
  }
}
export const uid = () => crypto.randomUUID() as string
export function today(d = new Date()) {
  return new Date(d.valueOf() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export function dayLabel(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
export const sessionName = (s: Session) =>
  s.config.split + (['Push', 'Pull', 'Legs'].includes(s.config.split) ? ' day' : ' workout')
