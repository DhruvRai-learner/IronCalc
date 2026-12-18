import type { Nutrition, Plan, Planned } from './model.ts'
import type { Preview } from './exchange.ts'
export function importSelected(n: Nutrition, preview: Preview, ids: string[], full: boolean) {
  const refuse = new Set([...n.recipes.map((r) => r.id), ...n.deleted])
  const recipes = preview.recipes.filter((r) => ids.includes(r.id) && !refuse.has(r.id))
  const add =
    full &&
    preview.plan.items.length &&
    !n.plans.some((p) => p.id === preview.plan.id) &&
    !n.deleted.includes(preview.plan.id)
  return {
    ...n,
    recipes: [...recipes, ...n.recipes],
    plans: add ? [preview.plan, ...n.plans] : n.plans,
  }
}
export function shopping(items: Planned[]) {
  const groceries = new Map<string, { name: string; amount: number; unit: string }>()
  for (const item of items) {
    if (item.skip) continue
    const parts = item.recipe?.ingredients ?? [item]
    for (const p of parts) {
      const key = p.food.name.trim().toLowerCase() + '|' + p.food.unit
      const qty = p.amount * (item.recipe ? item.amount / item.recipe.yield : 1)
      groceries.set(key, {
        name: p.food.name,
        amount: (groceries.get(key)?.amount ?? 0) + qty,
        unit: p.food.unit,
      })
    }
  }
  return [...groceries.entries()]
}
export function editPlan(n: Nutrition, id: string, update: (p: Plan) => Plan) {
  return { ...n, plans: n.plans.map((p) => (p.id === id ? update(p) : p)) }
}
