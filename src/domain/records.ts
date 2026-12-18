import type { Library, Lift, Entry, Unit } from './model.ts'
import { completed } from './sets.ts'
import { maxFor } from './strength.ts'
import { kg, convert } from './units.ts'
export type Result = {
  id: string
  date: string
  lift: Lift
  entry: Entry
  source: string | null
  group: string
  metric: 'reps' | 'max'
  score: number
  best: boolean
  first: boolean
}
export const scoreIn = (r: Result, u: Unit) =>
  r.metric === 'max' ? convert({ value: r.score, unit: 'kg' }, u) : r.score
export function results(db: Library) {
  const rows: Result[] = []
  const add = (date: string, lift: Lift, e: Entry, source: string | null) => {
    const n = Math.min(e.reps, e.right ?? Infinity)
    const rep = lift.mode === 'body' || n > 15
    const group = lift.id + '|' + (rep ? 'rep' + kg(e.load).toFixed(5) : 'max')
    rows.push({
      id: e.id,
      date,
      lift,
      entry: e,
      source,
      group,
      metric: rep ? 'reps' : 'max',
      score: rep ? n : maxFor(kg(e.load), n),
      best: false,
      first: false,
    })
  }
  db.manual.forEach((m) => add(m.date, m.lift, m.entry, null))
  db.sessions.forEach((s) =>
    s.slots.forEach((x) => completed(x).forEach((e) => add(s.date, x.lift, e, s.id))),
  )
  rows.sort(
    (a, b) => a.date.localeCompare(b.date) || a.entry.stamp - b.entry.stamp || a.id.localeCompare(b.id),
  )
  const board = new Map<string, Result>(),
    first = new Map<string, Result>()
  for (const r of rows) {
    if (r.entry.excluded) continue
    const prev = board.get(r.group)
    if (!prev) {
      r.first = true
      first.set(r.group, r)
    }
    if (!prev || r.score > prev.score + 1e-8) {
      board.set(r.group, r)
      r.best = !!prev
    }
  }
  return { rows, board, first }
}
export function exclusion(db: Library, id: string, value: boolean): Library {
  return {
    ...db,
    sessions: db.sessions.map((s) => ({
      ...s,
      slots: s.slots.map((x) => ({
        ...x,
        log: x.log.map((e) => (e?.id === id ? { ...e, excluded: value } : e)),
      })),
    })),
  }
}
