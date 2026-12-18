import type { Entry, Slot, Session, Mode, Unit } from './model.ts'
import { convert, validLoad } from './units.ts'
export function reps(e: Entry) {
  return e.reps + (e.right ?? 0)
}
export function tonnage(e: Entry, mode: Mode, u: Unit) {
  return convert(e.load, u) * reps(e) * (mode === 'pair' ? 2 : 1)
}
export function checkEntry(e: Entry, mode: Mode, manual = false) {
  if (!validLoad(e.load, mode === 'body')) return 'Enter a valid weight up to 10,000.'
  if (
    ![e.reps, ...(mode === 'single' ? [e.right] : [])].every(
      (x) => Number.isInteger(x) && Number(x) >= 1 && Number(x) <= 999,
    )
  )
    return 'Enter 1–999 whole reps for each side.'
  if (
    !(manual && e.rpe === null) &&
    (e.rpe === null || !Number.isFinite(e.rpe) || e.rpe < 1 || e.rpe > 10)
  )
    return 'Enter an effort from 1 to 10 RPE.'
  return ''
}
export const completed = (slot: Slot) => slot.log.filter((x): x is Entry => x !== null)
export const count = (s: Session) => s.slots.reduce((sum, x) => sum + completed(x).length, 0)
export const progress = (s: Session) => s.slots.reduce((sum, x) => sum + x.sets, 0)
export function putSet(slot: Slot, index: number, entry: Entry | null): Slot {
  if (index < 0 || index >= slot.sets) throw Error('Invalid set number')
  const log = slot.log.slice()
  log[index] = entry
  return { ...slot, log, working: slot.working ?? entry?.load ?? null }
}
