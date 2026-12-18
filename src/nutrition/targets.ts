import type { Goal, Macros, Profile } from './model.ts'
export const activities = [1.2, 1.375, 1.55, 1.725, 1.9]
export const activityNames = [
  'Mostly seated',
  'Lightly active',
  'Moderately active',
  'Very active',
  'Highly active',
]
export function resting(p: Profile) {
  return Math.round(10 * p.kg + 6.25 * p.height - 5 * p.age + (p.sex === 'Male' ? 5 : -161))
}
export function estimate(p: Profile) {
  return Math.round(resting(p) * p.activity)
}
export function macros(kcal: number, kg: number): Macros {
  const protein = Math.round(kg * 1.6),
    fat = Math.round((kcal * 0.3) / 9)
  return { kcal, protein, fat, carbs: Math.round((kcal - 4 * protein - 9 * fat) / 4) }
}
export function suitable(p: Profile, goal: Goal) {
  return (
    Number.isInteger(p.age) &&
    p.age >= 19 &&
    p.age <= 78 &&
    p.height >= 120 &&
    p.height <= 240 &&
    p.kg >= 30 &&
    p.kg <= 350 &&
    activities.includes(p.activity) &&
    p.kg / (p.height / 100) ** 2 >= (goal === 'Lose' ? 20 : 18.5)
  )
}
export function initialTarget(p: Profile, goal: Goal) {
  if (!suitable(p, goal)) return null
  const kcal = estimate(p) + (goal === 'Gain' ? 150 : goal === 'Lose' ? -200 : 0)
  const v = macros(kcal, p.kg)
  return kcal >= Math.max(1500, resting(p)) && v.carbs > 0 ? v : null
}
export function reasonToHold(p: Profile, goal: Goal, v: Macros) {
  if (
    !suitable(p, goal) ||
    v.kcal < Math.max(1500, resting(p)) ||
    v.kcal > 6500 ||
    Object.values(v).some((x) => !Number.isFinite(x) || x <= 0) ||
    Math.abs(v.kcal - 4 * (v.protein + v.carbs) - 9 * v.fat) > 80
  )
    return 'These values are outside the guided range. Review with a qualified dietitian.'
  return ''
}
