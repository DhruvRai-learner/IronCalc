import type { Food, Nutrition } from './model.ts'
import { prepared } from './recipes.ts'

const aliases: Record<string, string> = {
  '2707427': 'daal dhal lentils tadka',
  '171844': 'phulka chapatti roti chapati',
  '174075': 'chapati roti wheat',
  '2705740': 'paneer cottage cheese',
  '2708346': 'idly idli',
  '2708347': 'dosai dosa',
  '2709631': 'saag paneer',
  '173757': 'chana kabuli chole',
  '174288': 'besan gram flour',
  '174257': 'moong dal green gram',
  '175194': 'rajma red kidney beans',
  '170886': 'dahi curd yoghurt',
  '170887': 'dahi curd yoghurt',
  '172421': 'masoor dal lentils',
  '173412': 'ghee clarified butter',
  '168893': 'atta whole wheat flour',
  '2705385': 'doodh milk',
  '2708403': 'chawal rice',
  '2706538': 'chicken biryani',
  '2709224': 'kela banana',
  '173424': 'anda boiled egg',
  '171477': 'roast chicken breast',
  '173177': 'whey isolate protein powder',
  '173806': 'groundnuts peanuts',
  '170894': 'greek yogurt yoghurt',
  '172475': 'tofu',
  '168462': 'palak spinach',
}
const vegan = new Set([
  '173757',
  '174288',
  '174257',
  '175194',
  '172421',
  '168893',
  '2709224',
  '173806',
  '172475',
  '168462',
  '173944',
])
const veggie = new Set(['170886', '170887', '173412', '2705385', '170894', '2705740'])
const featured = [
  '2707427',
  '171844',
  '2705740',
  '2708403',
  '173424',
  '2709224',
  '2708346',
  '2708347',
  '170886',
  '2705968',
  '2706538',
  '2709631',
  '175194',
  '173757',
  '173177',
  '172475',
  '170894',
  '172421',
  '171477',
  '168462',
  '173806',
  '174257',
]
type Row = [string, string, number[], [string, number][]]
export function catalog(rows: Row[]): Food[] {
  const byId = new Map(rows.map((r) => [r[0], r]))
  return [...new Set([...featured, ...byId.keys()])].flatMap((id) => {
    const row = byId.get(id)
    if (!row) return []
    const [, name, [kcal, protein, carbs, fat], measures] = row
    return [
      {
        id: 'fdc:' + id,
        name,
        values: { kcal, protein, carbs, fat },
        basis: 100,
        unit: 'g' as const,
        measures: measures.map(([name, amount]) => ({ name, amount })),
        source: 'USDA · ' + id,
        aliases: aliases[id] || '',
        tags: vegan.has(id) ? 'Vegan' : veggie.has(id) ? 'Vegetarian' : '',
      },
    ]
  })
}
export async function loadCatalog() {
  const r = await fetch(new URL('../data/foods.json', import.meta.url))
  if (!r.ok) throw Error('Food catalog unavailable')
  return catalog(await r.json())
}
export function foodsFor(n: Nutrition, base: Food[]) {
  const batches = n.batches.map(prepared)
  const saved = [...n.foods, ...batches, ...n.recipes.map(prepared)]
  const ids = new Set(saved.map((x) => x.id))
  const recent = n.entries
    .slice(0, 30)
    .map((e) => e.food)
    .filter((x) => !ids.has(x.id) && !n.deleted.includes(x.id) && !x.batch)
  const recentIds = new Set(recent.map((x) => x.id))
  return [
    ...saved,
    ...new Map(recent.map((x) => [x.id, x])).values(),
    ...base.filter((x) => !ids.has(x.id) && !recentIds.has(x.id)),
  ]
}
export function search(foods: Food[], q: string, limit = 32) {
  const terms = q.toLowerCase().trim().split(/\s+/)
  if (!q.trim()) return foods.slice(0, limit)
  const out: Food[] = []
  for (const f of foods) {
    const name = f.name.toLowerCase(),
      hay = name + ' ' + (f.aliases || '').toLowerCase() + ' ' + (f.barcode || '')
    if (terms.every((w) => hay.includes(w))) out.push(f)
  }
  const score = (f: Food) =>
    f.name.toLowerCase() === q.toLowerCase() || f.barcode === q
      ? 0
      : f.source.startsWith('USDA') && !f.aliases
        ? 2
        : 1
  return out.sort((a, b) => score(a) - score(b)).slice(0, limit)
}
