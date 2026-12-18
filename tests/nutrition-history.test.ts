import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, currentTarget, type Food, type Entry, type Target } from '../src/nutrition/model.ts'
import { mergeNutrition, validateNutrition } from '../src/backup/nutrition.ts'
import { foodsFor } from '../src/nutrition/catalog.ts'
import { amountFor, log, diaryDay, sum } from '../src/nutrition/portions.ts'
import { report } from '../src/nutrition/reports.ts'
import { suggest } from '../src/nutrition/guidance.ts'
const now = '2026-02-02'
const values = { kcal: 2400, protein: 150, carbs: 270, fat: 80 }
const target: Target = {
  id: 'a',
  date: '2026-01-01',
  stamp: 1,
  mode: 'Manual',
  goal: 'Maintain',
  diet: 'Any',
  avoid: '',
  values,
}
const food: Food = {
  id: 'food',
  name: 'Custom food',
  unit: 'g',
  measures: [],
  source: 'Draft label',
  basis: 100,
  values: { kcal: null, protein: null, carbs: null, fat: null },
}
test('historical targets survive restore without activating a restored approval', () => {
  const original = fresh()
  original.targets.push(target)
  const n = mergeNutrition(fresh(), original, new Set(), now).result
  assert.equal(currentTarget(n, now), undefined)
  assert.equal(currentTarget(n, '2026-01-31')?.values?.kcal, 2400)
  assert.match(JSON.stringify(report(n, now, true)), /"target":\{"kcal":2400/)
  assert.deepEqual(mergeNutrition(n, original, new Set(), '2026-05-05').result, n)
  const other = structuredClone(original)
  other.targets[0].values!.kcal = 2500
  const selected = new Set(['nutrition:targets:a'])
  const result = mergeNutrition(original, other, selected, now).result
  assert.equal(currentTarget(result, now)?.values?.kcal, 2400)
  assert.equal(result.targets.length, 2)
  assert.deepEqual(mergeNutrition(result, other, selected, now).result, result)
  validateNutrition(result)
})
test('saving an unknown label keeps a draft, and correcting that portion replaces it once', () => {
  const draft: Entry = { id: 'draft', date: now, meal: 'Snack', food, amount: 50 }
  const n = validateNutrition(log(fresh(), draft))
  assert.deepEqual(diaryDay(n, now).total.values, food.values)
  assert.equal(diaryDay(n, now).known, false)
  const corrected = log(n, {
    ...draft,
    food: { ...food, source: 'My label', values: { kcal: 200, carbs: 35, fat: 0, protein: 15 } },
  })
  assert.equal(diaryDay(corrected, now).total.values.kcal, 100)
  assert.equal(diaryDay(corrected, now).known, true)
  assert.equal(corrected.entries.length, 1)
})
test('food-specific measures and batch fractions work in local suggestions', () => {
  const n = fresh()
  n.recipes.push({
    id: 'r',
    name: 'Chana',
    unit: 'g',
    measures: [{ name: 'katori', amount: 150 }],
    yield: 900,
    ingredients: [
      {
        food: { ...food, values: { kcal: 150, protein: 7, carbs: 20, fat: 3 }, source: 'My label' },
        amount: 900,
      },
    ],
  })
  const foods = foodsFor(validateNutrition(n), [])
  assert.equal(amountFor(foods[0], 1.5, 'katori'), 225)
  assert.equal(amountFor(foods[0], 0.25, 'batch'), 225)
  assert.equal(suggest(foods, sum([]), target)[0].food.name, 'Chana')
})
test('moving a meal through a backup reopens both dates and retains the weigh-in', () => {
  const n = fresh(),
    from = '2026-01-30',
    to = '2026-01-31'
  n.entries.push(
    {
      meal: 'Lunch',
      date: from,
      id: 'a',
      food: { ...food, source: 'My label', values },
      amount: 100,
    },
    {
      meal: 'Breakfast',
      date: to,
      id: 'b',
      food: { ...food, source: 'My label', values },
      amount: 100,
    },
  )
  n.confirmed = [from, to]
  n.weights.push({ date: from, id: 'w', kg: 80 })
  const change = structuredClone(n)
  change.entries[0].date = to
  const x = mergeNutrition(n, change, new Set(['nutrition:entries:a']), now)
  assert.deepEqual(x.changed, [from, to])
  assert.deepEqual(x.result.confirmed, [])
  assert.deepEqual(x.result.weights, n.weights)
  n.entries.pop()
  n.confirmed = [from]
  change.entries.pop()
  assert.deepEqual(
    mergeNutrition(n, change, new Set(['nutrition:entries:a']), now).result.confirmed,
    [],
  )
})
