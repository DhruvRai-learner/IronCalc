export const nutrients = ['kcal', 'protein', 'carbs', 'fat'] as const
export type Key = (typeof nutrients)[number]
export const labels = { kcal: 'Calories', protein: 'Protein', carbs: 'Carbs', fat: 'Fat' }
export type Values = Record<Key, number | null>
export type Facts = { values: Values; gaps?: Key[] }
export type Measure = { name: string; amount: number }
export type Food = Facts & {
  id: string
  name: string
  unit: 'g' | 'ml' | 'serving'
  basis: number
  measures: Measure[]
  source: string
  barcode?: string
  aliases?: string
  tags?: string
  batch?: string
}
export type Portion = { food: Food; amount: number }
export type Recipe = {
  id: string
  name: string
  ingredients: Portion[]
  yield: number
  measures?: Measure[]
  unit: 'g' | 'serving'
  tags?: string
}
export type Batch = Recipe & { date: string; template: string }
export const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const
export type Meal = (typeof meals)[number]
export type Entry = Portion & { id: string; date: string; meal: Meal; plan?: string }
export type Weight = { id: string; date: string; kg: number }
export type Mode = 'Guided' | 'Manual' | 'Diary only'
export type Goal = 'Maintain' | 'Gain' | 'Lose'
export type Profile = {
  age: number
  height: number
  kg: number
  sex: 'Female' | 'Male'
  activity: number
}
export type Macros = Record<Key, number>
export type Target = {
  id: string
  date: string
  stamp: number
  mode: Mode
  goal: Goal
  values: Macros | null
  profile?: Profile
  diet: string
  avoid: string
  archived?: boolean
  archivedThrough?: string
}
export type Review = {
  id: string
  date: string
  end: string
  decision: string
  before: Macros | null
  after: Macros | null
  weight?: number
  archived?: boolean
}
export type Planned = Portion & {
  id: string
  date: string
  meal: Meal
  skip: boolean
  recipe?: Recipe
}
export type Plan = { id: string; name: string; items: Planned[]; checked: string[] }
export type Nutrition = {
  foods: Food[]
  recipes: Recipe[]
  batches: Batch[]
  entries: Entry[]
  weights: Weight[]
  confirmed: string[]
  targets: Target[]
  checks: Review[]
  plans: Plan[]
  deleted: string[]
}
export function fresh(): Nutrition {
  return {
    foods: [],
    recipes: [],
    batches: [],
    entries: [],
    weights: [],
    confirmed: [],
    targets: [],
    checks: [],
    plans: [],
    deleted: [],
  }
}
export const currentTarget = (n: Nutrition, day: string) =>
  n.targets
    .filter(
      (t) => t.date <= day && (!t.archived || (t.archivedThrough && day <= t.archivedThrough)),
    )
    .sort(
      (a, b) =>
        Number(!!a.archived) - Number(!!b.archived) ||
        b.date.localeCompare(a.date) ||
        b.stamp - a.stamp,
    )[0] as Target | undefined
export function shift(day: string, count: number) {
  const d = new Date(day + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + count)
  return d.toISOString().slice(0, 10)
}
export function monday(day: string) {
  return shift(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7))
}
export const replaceRow = <T extends { id: string }>(rows: T[], row: T) => [
  row,
  ...rows.filter((x) => x.id !== row.id),
]
export const validDate = (date: unknown): date is string =>
  typeof date === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(date) &&
  Number.isFinite(Date.parse(date)) &&
  new Date(date).toISOString().slice(0, 10) === date &&
  date >= '1900-01-01' &&
  date <= '9998-12-31'
export const positive = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 1e7
