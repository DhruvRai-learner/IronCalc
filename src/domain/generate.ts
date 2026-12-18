import { eligible, library } from '../data/exercises.ts'
import { guide, patterns, warmup } from '../data/prescriptions.ts'
import { levels, today, uid } from './model.ts'
import type { Session, Config, Slot, Load } from './model.ts'
export function choices(c: Config, pattern: string) {
  const pool = library.filter((l) => l.pattern === pattern && eligible(l, c))
  const weighted = pool.filter((l) => l.mode !== 'body')
  return weighted.length ? weighted : pool
}
export function swaps(slot: Slot, s: Session) {
  const options = choices(s.config, slot.lift.pattern).filter(
    (l) => !s.slots.some((t) => t.lift.id === l.id && t.id !== slot.id),
  )
  const i = options.findIndex((l) => l.id === slot.lift.id)
  return options.slice(i + 1).concat(options.slice(0, i))
}
export const estimate = (slots: Slot[]) =>
  300 +
  slots.reduce(
    (n, s) =>
      n +
      90 +
      s.sets * (Math.max(35, s.target * 3 * (s.lift.mode === 'single' ? 2 : 1)) + s.rest) -
      s.rest,
    0,
  )
export function generate(config: Config, weight: Load | null = null, variation = 0): Session {
  const slots: Slot[] = []
  const budget = config.duration * 60
  const skill = levels.indexOf(config.level)
  for (const pattern of patterns[config.split]) {
    const pool = choices(config, pattern)
    if (!pool.length) continue
    const lift = pool[variation % pool.length]
    const [min, max, rest] = guide[config.goal][lift.role]
    const target = lift.role === 'Compound' && slots.length === 0 ? min : Math.round((min + max) / 2)
    let sets = lift.role === 'Compound' ? skill + 2 : skill === 0 ? 2 : 3
    const slot: Slot = {
      id: uid(),
      lift,
      sets,
      target,
      rest,
      rpe: lift.role === 'Skill' ? 6 + skill * 0.5 : 7 + skill,
      working: null,
      log: [],
    }
    while (sets >= 2 && estimate([...slots, slot]) > budget) {
      slot.sets = --sets
    }
    if (sets < 2) continue
    slot.log = Array(sets).fill(null)
    slots.push(slot)
  }
  // Longer sessions can add work within the lifter's experience cap.
  if (config.duration >= 45) {
    for (let pass = 0; pass < 2; pass++)
      for (const x of slots) {
        const cap = x.lift.role === 'Compound' ? 3 + skill : 3 + (skill === 2 ? 1 : 0)
        if (x.sets >= cap || budget - estimate(slots) < 240) continue
        x.sets++
        if (estimate(slots) > budget) x.sets--
        else x.log.push(null)
      }
  }
  return {
    id: uid(),
    config,
    date: today(),
    slots,
    warmup: warmup(config),
    finished: null,
    bodyweight: weight,
  }
}
