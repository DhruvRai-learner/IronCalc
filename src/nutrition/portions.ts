import {
  nutrients,
  positive,
  type Facts,
  type Food,
  type Portion,
  type Nutrition,
  type Entry,
  replaceRow,
} from './model.ts'
export function amountFor(food: Food, qty: number, unit: string) {
  const factor = unit === food.unit ? 1 : food.measures.find((m) => m.name === unit)?.amount
  if (!positive(factor) || !positive(qty) || !positive(qty * factor))
    throw Error('Enter a positive portion with a known measure.')
  return qty * factor
}
export function portion({ food, amount }: Portion): Facts {
  if (!positive(amount) || !positive(food.basis)) throw Error('Check the portion and serving size.')
  const values = { ...food.values }
  for (const k of nutrients) {
    const value = values[k]
    if (value !== null) values[k] = (value * amount) / food.basis
  }
  return { values, gaps: nutrients.filter((k) => values[k] === null || food.gaps?.includes(k)) }
}
export function sum(items: Portion[]): Facts {
  const values: Facts['values'] = { kcal: null, protein: null, carbs: null, fat: null }
  const parts = items.map(portion)
  for (const p of parts)
    for (const k of nutrients) {
      const v = p.values[k]
      if (v !== null) values[k] = (values[k] ?? 0) + v
    }
  return { values, gaps: nutrients.filter((k) => parts.some((p) => p.gaps?.includes(k))) }
}
export function diaryDay(n: Nutrition, date: string) {
  const items = n.entries.filter((x) => x.date === date)
  const total = sum(items)
  const known = items.length > 0 && !total.gaps?.length
  return { items, total, known, complete: known && n.confirmed.includes(date) }
}
export function log(n: Nutrition, row: Entry): Nutrition {
  const old = n.entries.find((e) => e.id === row.id)
  if (JSON.stringify(old) === JSON.stringify(row)) return n
  return {
    ...n,
    entries: replaceRow(n.entries, row),
    confirmed: n.confirmed.filter((d) => d !== row.date && d !== old?.date),
  }
}
export const format = (v: number | null, d = 1) =>
  v == null ? '—' : v.toLocaleString('en-US', { maximumFractionDigits: d })
export function display(f: Facts, k: keyof Facts['values']) {
  const v = f.values[k]
  if (v === null) return '—'
  return format(v, k === 'kcal' ? 0 : 1) + (f.gaps?.includes(k) ? '+' : '')
}
export const basisText = (p: Portion) => format(p.amount, 2) + ' ' + p.food.unit
