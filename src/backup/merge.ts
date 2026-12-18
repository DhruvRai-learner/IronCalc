import type { Library, Session, Manual, Lift } from '../domain/model.ts'
import { active } from '../domain/session.ts'
import { mergeNutrition } from './nutrition.ts'
export type Conflict = {
  key: string
  title: string
  local: string
  incoming: string
  action: 'replace' | 'skip' | 'keepBoth' | 'archive'
}
const signature = (s: Session) =>
  JSON.stringify([
    s.date,
    s.config.split,
    s.slots.map((x) => [
      x.lift.id,
      x.log.map((e) => e && [e.reps, e.right, e.load.value, e.load.unit]),
    ]),
  ])
const describe = (x: Session | Manual | Lift) => {
  if ('slots' in x)
    return x.slots
      .map(
        (t) =>
          t.lift.name +
          ' ' +
          t.log
            .map((e) =>
              e
                ? e.load.value +
                  ' ' +
                  e.load.unit +
                  ' × ' +
                  e.reps +
                  (e.right ? ' / ' + e.right : '') +
                  ' @ ' +
                  e.rpe +
                  (e.excluded ? ' (excluded)' : '') +
                  ' ' +
                  e.note
                : '–',
            )
            .join(', '),
      )
      .join(' · ')
  if ('entry' in x)
    return (
      x.date +
      ' ' +
      x.lift.name +
      ' ' +
      x.entry.load.value +
      x.entry.load.unit +
      ' × ' +
      x.entry.reps +
      ' ' +
      x.entry.note
    )
  return x.name + ' · ' + x.mode
}
export function merge(
  base: Library,
  incoming: Library,
  take: ReadonlySet<string> = new Set(),
  settings = false,
  weight = false,
) {
  const data = structuredClone(base)
  const conflicts: Conflict[] = []
  let added = 0,
    skipped = 0,
    held = 0
  function combine<T extends Session | Manual | Lift>(current: T[], other: T[]) {
    for (const row of other) {
      const i = current.findIndex((x) => x.id === row.id)
      if (i >= 0 && JSON.stringify(current[i]) === JSON.stringify(row)) {
        skipped++
        continue
      }
      if ('slots' in row && !row.finished && active(data) && active(data)?.id !== row.id) {
        held++
        continue
      }
      const deleted = data.deleted.includes(row.id)
      const similar =
        i < 0 && 'slots' in row && base.sessions.find((s) => signature(s) === signature(row))
      const lookalike = !deleted && similar
      if (i >= 0 || deleted || lookalike) {
        conflicts.push({
          key: row.id,
          action: lookalike ? 'skip' : 'replace',
          title: deleted
            ? 'Previously removed'
            : lookalike
              ? 'Possible duplicate'
              : ('date' in row ? row.date + ' · ' : '') + 'Edited on both devices',
          local: deleted
            ? 'Removed on this device' +
              (similar
                ? '. A similar workout is already saved. Restoring will keep both. ' +
                  describe(similar)
                : '')
            : describe(lookalike || current[i]),
          incoming: describe(row),
        })
        if (lookalike ? take.has(row.id) : !take.has(row.id)) {
          skipped++
          continue
        }
      }
      if (i >= 0) current[i] = row
      else {
        current.push(row)
        added++
      }
      if (deleted) data.deleted = data.deleted.filter((id) => id !== row.id)
    }
  }
  combine(data.custom, incoming.custom)
  combine(data.sessions, incoming.sessions)
  combine(data.manual, incoming.manual)
  for (const id of incoming.deleted)
    if (
      !data.deleted.includes(id) &&
      !data.sessions.some((s) => s.id === id) &&
      !data.manual.some((m) => m.id === id)
    )
      data.deleted.push(id)
  if (settings) data.settings = { ...incoming.settings, weight: base.settings.weight }
  if (weight) data.settings = { ...data.settings, weight: incoming.settings.weight }
  const meals = mergeNutrition(base.nutrition, incoming.nutrition, take)
  data.nutrition = meals.result
  return {
    data,
    conflicts: conflicts.concat(meals.conflicts),
    added: added + meals.added,
    skipped: skipped + meals.skipped,
    held,
    changed: meals.changed,
  }
}
