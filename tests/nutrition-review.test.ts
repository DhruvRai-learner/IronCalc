import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, shift, monday } from '../src/nutrition/model.ts'
import { weeks, recommend } from '../src/nutrition/review.ts'
import { resting, initialTarget } from '../src/nutrition/targets.ts'
const p = { kg: 80, age: 30, height: 180, sex: 'Male' as const, activity: 1.55 }
test('resting estimate and eligibility bounds', () => {
  assert.equal(resting(p), 1780)
  assert.equal(initialTarget({ ...p, age: 17 }, 'Lose'), null)
  assert.equal(initialTarget({ ...p, kg: 58 }, 'Lose'), null)
  assert.equal(initialTarget(p, 'Maintain')?.kcal, 2759)
  assert.equal(monday('2026-01-01'), '2025-12-29')
})
test('four weekly minimums, stable goal, sparse days, uncertain trend, no automatic change', () => {
  const n = fresh(),
    start = '2025-12-08',
    asOf = shift(start, 28)
  const values = { kcal: 2600, protein: 150, carbs: 320, fat: 80 }
  n.targets.push({
    id: 't',
    date: start,
    stamp: 1,
    mode: 'Guided',
    profile: p,
    values,
    goal: 'Gain',
    diet: 'Any',
    avoid: '',
  })
  for (let i = 0; i < 28; i++) {
    const date = shift(start, i)
    if (i % 7 < 3) n.weights.push({ id: 'w' + i, date, kg: 80 })
    if (i % 7 < (i < 7 ? 6 : i < 14 ? 4 : 5)) n.confirmed.push(date)
    n.entries.push({
      id: 'r' + i,
      date,
      meal: 'Dinner',
      amount: 1,
      food: {
        id: 'a',
        source: 'test',
        name: 'Food',
        basis: 1,
        unit: 'serving',
        measures: [],
        values,
      },
    })
  }
  assert.deepEqual(
    weeks(n, asOf).map((w) => w.foodDays),
    [6, 4, 5, 5],
  )
  assert.equal(recommend(n, asOf).proposal, null)
  n.confirmed.push(shift(start, 11))
  assert.equal(recommend(n, asOf).proposal?.kcal, 2700)
  assert.equal(n.targets[0].values?.kcal, 2600)
  n.weights[3].kg = 85
  assert.equal(recommend(n, asOf).proposal, null)
  n.weights[3].kg = 80
  n.weights.pop()
  assert.equal(recommend(n, asOf).proposal, null)
  n.targets[0].mode = 'Manual'
  assert.equal(recommend(n, asOf).proposal, null)
})
