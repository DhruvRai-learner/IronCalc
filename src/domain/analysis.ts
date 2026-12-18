import { zone } from './strength.ts'
import { completed, reps, tonnage } from './sets.ts'
import type { Session, Unit } from './model.ts'
export const band = (n: number) => (n < 4 ? 'Maintenance' : n <= 10 ? 'Optimal' : 'High fatigue')
export function analyze(s: Session, u: Unit) {
  const muscles: Record<string, { sets: number; reps: number }> = Object.create(null)
  const zones = { Strength: 0, Hypertrophy: 0, Endurance: 0 }
  const roles = { Compound: 0, Accessory: 0, Skill: 0 }
  let sets = 0,
    total = 0,
    target = 0,
    volume = 0,
    planned = 0,
    missing = false
  for (const x of s.slots) {
    const mult = x.lift.mode === 'single' ? 2 : 1
    target += x.sets * x.target * mult
    if (x.working)
      planned +=
        tonnage(
          { load: x.working, reps: x.target * mult } as import('./model.ts').Entry,
          x.lift.mode,
          u,
        ) * x.sets
    else if (x.lift.mode !== 'body') missing = true
    for (const e of completed(x)) {
      sets++
      total += reps(e)
      volume += tonnage(e, x.lift.mode, u)
      roles[x.lift.role]++
      zones[zone(Math.min(e.reps, e.right ?? Infinity))]++
      const m = (muscles[x.lift.muscle] ??= { sets: 0, reps: 0 })
      m.sets++
      m.reps += reps(e)
    }
  }
  return {
    muscles,
    zones,
    roles,
    sets,
    total,
    target,
    volume,
    planned: missing ? null : planned,
    average: sets ? total / sets : 0,
  }
}
