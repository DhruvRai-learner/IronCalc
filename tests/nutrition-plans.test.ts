import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fresh } from '../src/nutrition/model.ts'
import { importSelected, shopping } from '../src/nutrition/plans.ts'
import { parsePlan } from '../src/nutrition/exchange.ts'
import { validateNutrition } from '../src/backup/nutrition.ts'
import { log } from '../src/nutrition/portions.ts'
test('preview, selection, full import twice, shopping fractions, actual meals independent', () => {
  const text = readFileSync('docs/sample-meal-plan.json', 'utf8')
  const p = parsePlan(text, '2026-01-05')
  assert.throws(() => parsePlan(text.replace('"version": 1', '"version": 3'), '2026-01-05'))
  const ids = p.recipes.map((r) => r.id)
  const partial = importSelected(fresh(), p, [ids[1]], false)
  assert.equal(partial.plans.length, 0)
  const n = importSelected(partial, p, ids, true)
  assert.deepEqual(importSelected(n, p, ids, true), n)
  assert.equal(n.recipes.length, 2)
  const i = n.plans[0].items[1]
  assert.equal(shopping(n.plans[0].items).find((x) => x[1].name === 'Roti')?.[1].amount, 204)
  i.skip = true
  assert.equal(shopping(n.plans[0].items).find((x) => x[1].name === 'Roti')?.[1].amount, 136)
  assert.equal(n.entries.length, 0)
  const next = log(n, {
    id: 'actual',
    meal: 'Lunch',
    food: i.food,
    amount: 2,
    date: i.date,
    plan: i.id,
  })
  assert.equal(importSelected(next, p, ids, true).entries[0].amount, 2)
  assert.doesNotThrow(() => validateNutrition(next))
})
