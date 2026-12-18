import {
  gear,
  goals,
  levels,
  minutes,
  splits,
  units,
  type Library,
  type Entry,
  type Lift,
  type Load,
} from '../domain/model.ts'
import { validLoad } from '../domain/units.ts'
import { checkEntry } from '../domain/sets.ts'
import { bars } from '../domain/plates.ts'
import { library } from '../data/exercises.ts'
import { validateNutrition } from './nutrition.ts'
import { fresh } from '../nutrition/model.ts'
export function encode(db: Library) {
  return JSON.stringify(
    { app: 'IronCalc', version: 2, exportedAt: new Date().toISOString(), data: db },
    null,
    2,
  )
}
function assert(v: unknown): asserts v {
  if (!v)
    throw Error(
      'This backup contains missing, inconsistent or duplicate data. Nothing was imported.',
    )
}
const str = (x: unknown) => typeof x === 'string' && x.length > 0 && x.length < 300
const date = (x: string) =>
  typeof x === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x
const load = (x: Load, zero = false) => x && units.includes(x.unit) && validLoad(x, zero)
export function decode(input: string): Library {
  let doc
  try {
    doc = JSON.parse(input)
  } catch {
    throw Error('Choose a valid IronCalc JSON backup.')
  }
  if (doc?.app !== 'IronCalc' || ![1, 2].includes(doc.version))
    throw Error('Unsupported backup format or version.')
  const db: Library = doc.data
  try {
    assert(db && [db.sessions, db.custom, db.deleted, db.manual].every(Array.isArray))
    if (doc.version === 1) {
      assert(!Object.hasOwn(db, 'nutrition'))
      db.nutrition = fresh()
    } else validateNutrition(db.nutrition)
    const ids = new Set<string>()
    function id(x: string) {
      assert(str(x) && !ids.has(x))
      ids.add(x)
    }
    const known = new Map(library.map((l) => [l.id, l]))
    const lift = (l: Lift) =>
      l &&
      str(l.id) &&
      str(l.muscle) &&
      str(l.pattern) &&
      str(l.name) &&
      ['Compound', 'Skill', 'Accessory'].includes(l.role) &&
      ['pair', 'bar', 'machine', 'body', 'single'].includes(l.mode)
    for (const l of db.custom) {
      assert(lift(l) && l.id.startsWith('custom-') && !known.has(l.id))
      known.set(l.id, l)
    }
    const checkLift = (l: Lift) => {
      assert(lift(l) && known.get(l.id)?.mode === l.mode)
    }
    const check = (e: Entry, l: Lift, manual = false) => {
      id(e.id)
      assert(
        load(e.load, true) &&
          !checkEntry(e, l.mode, manual) &&
          typeof e.excluded === 'boolean' &&
          typeof e.note === 'string' &&
          Number.isFinite(e.stamp) &&
          (l.mode === 'single' || e.right === undefined),
      )
    }
    const st = db.settings
    assert(
      st &&
        units.includes(st.unit) &&
        bars[st.unit].includes(st.bar) &&
        [st.mute, st.dark, st.awake].every((x) => typeof x === 'boolean') &&
        (!st.weight || load(st.weight)),
    )
    for (const s of db.sessions) {
      id(s.id)
      const c = s.config
      assert(
        date(s.date) &&
          (s.finished === null || Number.isFinite(s.finished)) &&
          splits.includes(c.split) &&
          goals.includes(c.goal) &&
          levels.includes(c.level) &&
          gear.includes(c.equipment) &&
          minutes.includes(c.duration),
      )
      assert(
        Array.isArray(s.warmup) &&
          s.warmup.every(str) &&
          Array.isArray(s.slots) &&
          s.slots.length &&
          (!s.bodyweight || load(s.bodyweight)),
      )
      for (const x of s.slots) {
        id(x.id)
        checkLift(x.lift)
        assert(
          Array.isArray(x.log) &&
            x.log.length === x.sets &&
            x.sets > 0 &&
            x.sets <= 100 &&
            Number.isInteger(x.target) &&
            x.target > 0 &&
            x.target <= 999 &&
            Number.isFinite(x.rest) &&
            x.rest > 0 &&
            Number.isFinite(x.rpe) &&
            (!x.working || load(x.working, true)),
        )
        for (const e of x.log) if (e !== null) check(e, x.lift)
      }
    }
    assert(db.sessions.filter((s) => s.finished === null).length <= 1)
    for (const m of db.manual) {
      id(m.id)
      assert(date(m.date))
      checkLift(m.lift)
      check(m.entry, m.lift, true)
    }
    for (const key of db.deleted) id(key)
    return db
  } catch {
    throw Error('Invalid backup data or duplicate IDs. Your log has not changed.')
  }
}
