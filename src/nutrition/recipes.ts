import { positive, type Batch, type Food, type Recipe } from './model.ts'
import { sum } from './portions.ts'
export function prepared(r: Recipe | Batch): Food {
  if (!positive(r.yield) || !r.ingredients.length)
    throw Error('Add ingredients and a positive yield.')
  const batch = 'template' in r
  return {
    id: (batch ? 'batch:' : 'recipe:') + r.id,
    name: r.name,
    unit: r.unit,
    basis: r.yield,
    measures: [{ name: 'batch', amount: r.yield }, ...(r.measures ?? [])],
    ...sum(r.ingredients),
    tags: r.tags,
    source: batch ? 'Batch · ' + r.date : 'Recipe estimate',
    ...(batch ? { batch: r.id } : {}),
  }
}
