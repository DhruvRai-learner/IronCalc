import { currentTarget, type Nutrition } from './model.ts'
import { weeks, recommend } from './review.ts'
export const rule =
  'Monday–Sunday, four full weeks. At least 5 complete food dates and 3 distinct weigh-in dates per week. Means use complete days only. Rate = difference between last and first weekly mean kg divided by 3. Maintenance ≈ mean complete kcal − 7700 × rate / 7. Product heuristic, not measured expenditure.'
export function report(n: Nutrition, asOf: string, detailed: boolean) {
  const t = currentTarget(n, asOf)
  const period = weeks(n, asOf)
  return {
    format: 'IronCalc review',
    version: 1,
    kind: detailed ? 'detail' : 'summary',
    asOf,
    units: 'Weight in kg. Energy in kcal. Macros in g. Null means unknown.',
    mode: t?.mode ?? 'Diary only',
    goal: t?.values ? t.goal : null,
    targets: t?.values ?? null,
    rule,
    weeks: period.map(({ days, ...w }) => (detailed ? { ...w, days } : w)),
    review: recommend(n, asOf, period),
    ...(detailed
      ? {
          rules:
            'Weekly weights and kg/week rounded to 0.01. Same Guided goal for 28 days and the current target in place for the last full week. Hold for weekly swing over 1% of latest weight, change range over 1.2%, intake off target by over 12%, pace error under 0.1% or kcal difference under 75. Goal kg/week = 0, +0.15% or −0.25% of latest kg. Compare maintenance plus 7700 × goal rate / 7 with current kcal. Step ±100 kcal via ±25 g carbs, subject to safety and review limits.',
        }
      : {}),
  }
}
