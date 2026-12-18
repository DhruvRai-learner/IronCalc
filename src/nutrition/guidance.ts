import type { Food, Target, Facts } from './model.ts'
import { nutrients } from './model.ts'
export function matches(f: Food, target?: Target) {
  if (target?.avoid.trim()) return false
  if (target?.diet === 'Vegan') return f.tags === 'Vegan'
  if (target?.diet === 'Vegetarian') return f.tags === 'Vegan' || f.tags === 'Vegetarian'
  return true
}
export function suggest(foods: Food[], total: Facts, target?: Target) {
  if (!target?.values || total.gaps?.length || target.avoid.trim()) return []
  const budget = target.values
  const left = (k: keyof typeof budget) => budget[k] - (total.values[k] ?? 0)
  if (left('kcal') < 40) return []
  return foods
    .filter(
      (f) =>
        (!f.source.startsWith('USDA ·') || f.aliases || !!f.tags) &&
        matches(f, target) &&
        !f.gaps?.length &&
        nutrients.every((k) => f.values[k] !== null) &&
        f.values.kcal! > 0,
    )
    .slice(0, 150)
    .flatMap((food) => {
      const qty =
        food.unit === 'serving'
          ? 1
          : (food.measures.find((m) => ['cup', 'piece', 'item', 'medium'].includes(m.name))
              ?.amount ?? Math.min(food.basis, 150))
      const amount = Math.min(qty, Math.floor((left('kcal') * food.basis) / food.values.kcal!))
      if (amount <= 0) return []
      const score = nutrients.reduce(
        (s, k) =>
          s +
          Math.abs(Math.max(0, left(k)) - (food.values[k]! * amount) / food.basis) /
            Math.max(1, budget[k]),
        0,
      )
      return [{ food, amount, score }]
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
}
