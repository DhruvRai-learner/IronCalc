import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/nutrition/model.ts'
import { report } from '../src/nutrition/reports.ts'
test('reports preserve gaps, support detailed checks, omit identifying details', () => {
  const n = fresh()
  n.entries.push({
    id: 'xyz',
    date: '2026-01-30',
    meal: 'Snack',
    amount: 1,
    food: {
      id: 'hidden',
      name: 'Private meal',
      source: 'Home',
      values: { kcal: 160, protein: 12, fat: null, carbs: null },
      unit: 'serving',
      basis: 1,
      measures: [],
    },
  })
  const a = report(n, '2026-02-02', true),
    b = report(n, '2026-02-02', false)
  assert.deepEqual(a.review, b.review)
  assert.ok(!JSON.stringify([a, b]).includes('Private meal'))
  assert.ok(!JSON.stringify(b).includes('2026-01-30'))
  assert.match(JSON.stringify(a), /"fat":null/)
  assert.equal(b.weeks[3].foodDays, 0)
})
