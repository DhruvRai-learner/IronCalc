import {
  fresh,
  shift,
  meals,
  nutrients,
  positive,
  validDate,
  type Food,
  type Nutrition,
  type Recipe,
  type Portion,
  type Target,
  type Entry,
  type Weight,
} from '../nutrition/model.ts'
import { basisText } from '../nutrition/portions.ts'
import type { Conflict } from './merge.ts'
import { today } from '../domain/model.ts'

const str = (v: unknown, max = 240): v is string => typeof v === 'string' && v.length <= max
const text = (s: unknown) => str(s) && !!s.trim()
const array = <T>(a: T[], fn: (v: T) => boolean, limit = 100000) =>
  Array.isArray(a) && a.length <= limit && a.every(fn)
const validValues = (v: Food['values'], partial = false, allowEmpty = false) =>
  !!v &&
  Object.keys(v).length === 4 &&
  nutrients.every((k) => positive(v[k]) || v[k] === 0 || (partial && v[k] === null)) &&
  (allowEmpty || nutrients.some((k) => v[k] !== null))
const validMeasures = (items: Food['measures'], unit: string) =>
  array(
    items,
    (m) => !!m && text(m.name) && m.name !== unit && m.name !== '_custom' && positive(m.amount),
    50,
  ) && new Set(items.map((m) => m.name.trim().toLowerCase())).size === items.length
export function validFood(f: Food): boolean {
  return (
    !!f &&
    text(f.id) &&
    text(f.name) &&
    ['g', 'ml', 'serving'].includes(f.unit) &&
    positive(f.basis) &&
    text(f.source) &&
    validValues(f.values, true, f.source === 'Draft label' || f.gaps?.length === 4) &&
    (!f.gaps || array(f.gaps, (k) => nutrients.includes(k), 4)) &&
    validMeasures(f.measures, f.unit) &&
    [f.barcode, f.batch, f.tags, f.aliases].every((x) => x === undefined || str(x, 500))
  )
}
export const validPortion = (p: Portion) => !!p && validFood(p.food) && positive(p.amount)
export function validRecipe(r: Recipe): boolean {
  return (
    !!r &&
    text(r.id) &&
    text(r.name) &&
    positive(r.yield) &&
    ['g', 'serving'].includes(r.unit) &&
    (r.measures === undefined ||
      (validMeasures(r.measures, r.unit) &&
        r.measures.length < 50 &&
        !r.measures.some((m) => m.name === 'batch'))) &&
    array(r.ingredients, validPortion, 150) &&
    r.ingredients.length > 0 &&
    (!r.tags || str(r.tags))
  )
}
export function validTarget(t: Target) {
  const p = t.profile
  return (
    validDate(t.date) &&
    Number.isFinite(t.stamp) &&
    ['Maintain', 'Gain', 'Lose'].includes(t.goal) &&
    ['Guided', 'Manual', 'Diary only'].includes(t.mode) &&
    str(t.diet) &&
    str(t.avoid, 500) &&
    (t.archived === undefined || typeof t.archived === 'boolean') &&
    (t.archivedThrough === undefined || validDate(t.archivedThrough)) &&
    (t.mode === 'Diary only'
      ? t.values === null
      : !!t.values && validValues(t.values) && positive(t.values.kcal)) &&
    (t.mode !== 'Guided' ||
      (!!p &&
        Number.isInteger(p.age) &&
        p.age >= 19 &&
        p.age <= 78 &&
        positive(p.kg) &&
        positive(p.height) &&
        p.kg >= 30 &&
        p.kg <= 350 &&
        p.height >= 120 &&
        p.height <= 240 &&
        ['Male', 'Female'].includes(p.sex) &&
        [1.2, 1.375, 1.55, 1.725, 1.9].includes(p.activity)))
  )
}
const groups = [
  'foods',
  'recipes',
  'batches',
  'entries',
  'weights',
  'targets',
  'checks',
  'plans',
] as const
export function validateNutrition(n: Nutrition) {
  const bad = () => {
    throw Error('Invalid nutrition backup. Nothing was imported.')
  }
  if (
    !n ||
    !array(n.deleted, text) ||
    !array(n.confirmed, validDate) ||
    new Set(n.confirmed).size !== n.confirmed.length
  )
    bad()
  const ids = new Set(n.deleted)
  if (ids.size !== n.deleted.length) bad()
  for (const key of groups) {
    if (!Array.isArray(n[key])) bad()
    for (const row of n[key]) {
      if (!row || !text(row.id) || ids.has(row.id)) bad()
      ids.add(row.id)
    }
  }
  if (
    !n.foods.every(validFood) ||
    !n.recipes.every(validRecipe) ||
    !n.batches.every((r) => validRecipe(r) && validDate(r.date) && text(r.template)) ||
    !n.entries.every(
      (e) =>
        validPortion(e) &&
        validDate(e.date) &&
        meals.includes(e.meal) &&
        (e.plan === undefined || text(e.plan)),
    ) ||
    !n.weights.every((w) => validDate(w.date) && positive(w.kg) && w.kg < 2000) ||
    new Set(n.weights.map((x) => x.date)).size !== n.weights.length ||
    !n.targets.every(validTarget) ||
    !n.checks.every(
      (x) =>
        (x.archived === undefined || typeof x.archived === 'boolean') &&
        validDate(x.date) &&
        validDate(x.end) &&
        text(x.decision) &&
        (x.before === null || validValues(x.before)) &&
        (x.after === null || validValues(x.after)) &&
        (x.weight === undefined || positive(x.weight)),
    ) ||
    !n.plans.every(
      (p) =>
        text(p.name) &&
        array(p.checked, (x) => str(x, 520)) &&
        array(
          p.items,
          (i) =>
            text(i.id) &&
            validPortion(i) &&
            meals.includes(i.meal) &&
            validDate(i.date) &&
            typeof i.skip === 'boolean' &&
            (!i.recipe || validRecipe(i.recipe)),
          140,
        ) &&
        new Set(p.items.map((i) => i.id)).size === p.items.length,
    )
  )
    bad()
  return n
}
type Row = Nutrition[(typeof groups)[number]][number]
const describe = (r: Row) => {
  if ('meal' in r)
    return [
      r.date,
      r.meal,
      r.food.name,
      basisText(r),
      r.food.source,
      ...nutrients.map((k) => k + ' ' + (r.food.values[k] ?? '?')),
    ].join(' · ')
  if ('kg' in r) return r.date + ' · ' + r.kg + ' kg'
  if ('mode' in r) return [r.date, r.mode, r.goal, r.values?.kcal].join(' · ')
  if ('decision' in r) return r.date + ' · ' + r.decision
  if ('ingredients' in r)
    return (
      r.name +
      ' · ' +
      r.yield +
      ' ' +
      r.unit +
      ' · ' +
      r.ingredients.map((x) => x.food.name + ' ' + basisText(x)).join(', ')
    )
  if ('items' in r) return r.name + ' · ' + r.items.length + ' portions'
  return r.name + ' · ' + (r.values.kcal ?? '?') + ' kcal per ' + r.basis + ' ' + r.unit
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export function mergeNutrition(
  local: Nutrition = fresh(),
  other: Nutrition = fresh(),
  take: ReadonlySet<string> = new Set(),
  now = today(),
) {
  const result = structuredClone(local)
  const conflicts: Conflict[] = []
  let added = 0,
    skipped = 0
  const changed = new Set<string>()
  const localDates = new Set(local.entries.map((e) => e.date))
  const rejectedDates = new Set<string>()
  const editedDates = new Set<string>()
  const deleted = new Set(local.deleted)
  for (const key of groups) {
    const rows: Row[] = result[key]
    const index = new Map(rows.map((r, i) => [r.id, i]))
    for (const raw of other[key]) {
      const id = raw.id
      const decision = 'nutrition:' + key + ':' + id
      const removed = deleted.has(id)
      let i = index.get(id) ?? -1
      let row: Row = key === 'checks' ? { ...raw, archived: true } : raw
      if (key === 'targets') {
        const incoming = raw as Target
        const cap = shift(now, -1)
        const archivedThrough =
          incoming.archivedThrough && incoming.archivedThrough < cap
            ? incoming.archivedThrough
            : cap
        row = { ...incoming, archived: true, archivedThrough }
        const equalTarget = (target: Target) =>
          same({ ...target, id, archived: true, archivedThrough }, row)
        if (i >= 0) {
          const previous = result.targets[i]
          if (equalTarget(previous)) {
            skipped++
            continue
          }
          // A conflicting backup can add history, never retire a local approval.
          if (!previous.archived) {
            if (result.targets.some((t) => t.archived && equalTarget(t))) {
              skipped++
              continue
            }
            conflicts.push({
              key: decision,
              title: 'Target history',
              action: 'archive',
              local: describe(previous),
              incoming: describe(row),
            })
            if (!take.has(decision)) {
              skipped++
              continue
            }
            let suffix = 1
            const base = 'archive:' + id.slice(0, 210) + ':'
            while (
              index.has(base + suffix) ||
              deleted.has(base + suffix) ||
              other.targets.some((t) => t.id === base + suffix)
            )
              suffix++
            row = { ...row, id: base + suffix }
            index.set(row.id, rows.length)
            rows.push(row)
            added++
            continue
          }
        }
      }
      if (i >= 0 && (same(rows[i], raw) || same(rows[i], row))) {
        skipped++
        continue
      }
      if (i < 0 && !removed && key === 'weights')
        i = result.weights.findIndex((w) => w.date === (raw as Weight).date)
      const meal = key === 'entries' ? (raw as Entry) : undefined
      const similar =
        i < 0 &&
        !removed &&
        meal &&
        local.entries.find(
          (e) =>
            e.date === meal.date &&
            e.meal === meal.meal &&
            e.food.name.trim().toLowerCase() === meal.food.name.trim().toLowerCase(),
        )
      if (i >= 0 || removed || similar) {
        conflicts.push({
          key: decision,
          title: removed
            ? 'Previously removed'
            : similar
              ? 'Possible duplicate meal'
              : 'Edited ' + key,
          action: similar ? 'keepBoth' : 'replace',
          local: removed ? 'Removed on device' : describe(similar || rows[i]),
          incoming: describe(row),
        })
        if (!take.has(decision)) {
          skipped++
          if (meal) rejectedDates.add(meal.date)
          continue
        }
      }
      if (meal) {
        if (i >= 0) {
          const previous = (rows[i] as Entry).date
          changed.add(previous)
          editedDates.add(previous)
          editedDates.add(meal.date)
        }
        changed.add(meal.date)
      }
      deleted.delete(id)
      if (i >= 0) {
        if (rows[i].id !== id) index.delete(rows[i].id)
        rows[i] = row
        index.set(id, i)
      } else {
        index.set(id, rows.length)
        rows.push(row)
        added++
      }
    }
  }
  const live = new Set(groups.flatMap((k) => result[k].map((r) => r.id)))
  other.deleted.forEach((id) => {
    if (!live.has(id)) deleted.add(id)
  })
  result.deleted = [...deleted]
  result.confirmed = [
    ...local.confirmed.filter((d) => !changed.has(d)),
    ...other.confirmed.filter(
      (d) =>
        d <= now &&
        !localDates.has(d) &&
        !editedDates.has(d) &&
        changed.has(d) &&
        !rejectedDates.has(d),
    ),
  ]
  result.confirmed = [...new Set(result.confirmed)]
  return { result, conflicts, added, skipped, changed: [...changed].sort() }
}
