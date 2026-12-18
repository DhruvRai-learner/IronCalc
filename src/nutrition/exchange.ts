import {
  meals,
  positive,
  validDate,
  shift,
  type Meal,
  type Food,
  type Recipe,
  type Plan,
  type Portion,
} from './model.ts'
import { validFood } from '../backup/nutrition.ts'
import { prepared } from './recipes.ts'

export type Preview = { name: string; id: string; recipes: Recipe[]; plan: Plan }
function check(v: unknown): asserts v {
  if (!v)
    throw Error(
      'Check the plan version, IDs, dates, ingredient quantities and nutrient values. Nothing was imported.',
    )
}
const identifier = (s: unknown) => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,50}$/.test(s)
const name = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 120
type Transfer = {
  format: string
  version: number
  name: string
  id: string
  recipes: {
    id: string
    name: string
    yield: number
    unit: 'g' | 'serving'
    tags?: string
    ingredients: (Pick<Food, 'name' | 'unit' | 'basis' | 'values' | 'tags'> & { amount: number })[]
  }[]
  items: { id: string; day: number; meal: Meal; recipe: string; amount: number }[]
}
export function parsePlan(text: string, start: string): Preview {
  check(text.length <= 1500000 && validDate(start))
  const doc: Transfer = JSON.parse(text)
  check(
    doc?.format === 'IronCalc meals' &&
      doc.version === 1 &&
      name(doc.name) &&
      identifier(doc.id) &&
      Array.isArray(doc.recipes) &&
      doc.recipes.length > 0 &&
      doc.recipes.length <= 70 &&
      Array.isArray(doc.items) &&
      doc.items.length <= 140,
  )
  const id = 'plan:' + doc.id
  const refs = new Map<string, Recipe>()
  for (const r of doc.recipes) {
    check(
      identifier(r?.id) &&
        !refs.has(r.id) &&
        name(r.name) &&
        positive(r.yield) &&
        ['serving', 'g'].includes(r.unit) &&
        Array.isArray(r.ingredients) &&
        r.ingredients.length > 0 &&
        r.ingredients.length <= 50 &&
        (!r.tags || ['Vegetarian', 'Vegan'].includes(r.tags)),
    )
    const rid = id + ':recipe:' + r.id
    const ingredients: Portion[] = r.ingredients.map((x, i) => {
      const food: Food = {
        id: rid + ':' + i,
        name: x.name,
        basis: x.basis,
        unit: x.unit,
        source: 'Plan estimate',
        values: x.values,
        measures: [],
        tags: x.tags,
      }
      check(validFood(food) && positive(x.amount))
      return { food, amount: x.amount }
    })
    refs.set(r.id, {
      id: rid,
      name: r.name,
      unit: r.unit,
      yield: r.yield,
      ingredients,
      tags: r.tags,
    })
  }
  const ids = new Set<string>()
  const items = doc.items.map((x) => {
    const recipe = refs.get(x.recipe)
    check(
      identifier(x.id) &&
        !ids.has(x.id) &&
        Number.isInteger(x.day) &&
        x.day >= 1 &&
        x.day <= 7 &&
        meals.includes(x.meal) &&
        positive(x.amount) &&
        recipe,
    )
    ids.add(x.id)
    return {
      id: id + ':' + start + ':' + x.id,
      date: shift(start, x.day - 1),
      meal: x.meal,
      amount: x.amount,
      food: prepared(recipe),
      recipe,
      skip: false,
    }
  })
  return {
    name: doc.name,
    id,
    recipes: [...refs.values()],
    plan: { name: doc.name, id: id + ':' + start, items, checked: [] },
  }
}
