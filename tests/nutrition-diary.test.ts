import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog, search } from '../src/nutrition/catalog.ts'
import { validFood } from '../src/backup/nutrition.ts'
import { fresh, type Food, type Batch } from '../src/nutrition/model.ts'
import { sum, amountFor, portion, log, diaryDay } from '../src/nutrition/portions.ts'
import { prepared } from '../src/nutrition/recipes.ts'
import { suggest } from '../src/nutrition/guidance.ts'
const food: Food = {
  id: 'a',
  name: 'Yogurt',
  source: 'Label',
  basis: 100,
  unit: 'g',
  values: { kcal: 160, protein: 12, fat: 0, carbs: null },
  measures: [{ name: 'katori', amount: 150 }],
}
test('unknown carbs, real zero, food-specific measures, partial batch', () => {
  assert.equal(amountFor(food, 1.5, 'katori'), 225)
  assert.throws(() => amountFor(food, 1, 'ml'))
  const f = { ...food, values: { ...food.values, carbs: 12 } }
  const ingredients = [
    { food, amount: 100 },
    { food: f, amount: 100 },
  ]
  assert.deepEqual(sum(ingredients), {
    values: { kcal: 320, protein: 24, fat: 0, carbs: 12 },
    gaps: ['carbs'],
  })
  const recipe: Batch = {
    id: 'b',
    name: 'Curd',
    unit: 'g',
    yield: 900,
    ingredients,
    template: 'r',
    date: '2026-01-05',
  }
  const a = prepared(recipe)
  const b = prepared({ ...recipe, yield: 1200 })
  assert.equal(portion({ food: a, amount: 225 }).values.kcal, 80)
  assert.equal(portion({ food: b, amount: 225 }).values.kcal, 60)
  const n = log(fresh(), { id: 'row', date: recipe.date, meal: 'Lunch', food: a, amount: 225 })
  assert.equal(diaryDay({ ...n, confirmed: [recipe.date] }, recipe.date).complete, false)
})
test('catalog is searchable, unique and has valid nutrition and measures', () => {
  const foods = catalog(JSON.parse(readFileSync('src/data/foods.json', 'utf8')))
  assert.ok(foods.length > 12000)
  assert.equal(new Set(foods.map((f) => f.id)).size, foods.length)
  assert.deepEqual(foods.filter((f) => !validFood(f)).slice(0, 1), [])
  const dal = search(foods, 'dal')[0]
  assert.equal(dal.values.kcal, 145)
  assert.equal(amountFor(dal, 1, 'cup'), 240)
  for (const q of [
    'rajma',
    'chana',
    'paneer',
    'idli',
    'phulka',
    'tofu',
    'whey',
    'yogurt',
    'rice',
    'banana',
    'chicken breast',
  ])
    assert.ok(search(foods, q).length, q)
  assert.equal(
    suggest(foods, sum([]), {
      id: 't',
      date: '2026-01-01',
      stamp: 1,
      mode: 'Manual',
      goal: 'Maintain',
      values: { kcal: 2000, protein: 100, fat: 50, carbs: 250 },
      diet: 'Vegan',
      avoid: 'peanut',
    }).length,
    0,
  )
})
