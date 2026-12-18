import {
  currentTarget,
  monday,
  nutrients,
  shift,
  type Nutrition,
  type Macros,
  type Target,
} from './model.ts'
import { diaryDay } from './portions.ts'
import { reasonToHold } from './targets.ts'
export function mean(data: number[]) {
  return data.length ? data.reduce((a, b) => a + b, 0) / data.length : null
}
const round = (n: number) => Math.round(n * 100) / 100
export function week(n: Nutrition, start: string) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shift(start, i),
      { complete, total, items } = diaryDay(n, date)
    const target = currentTarget(n, date)
    return {
      date,
      complete,
      logged: !!items.length,
      values: total.values,
      gaps: total.gaps,
      kg: n.weights.find((w) => w.date === date)?.kg ?? null,
      target: target?.values ?? null,
      mode: target?.mode ?? null,
      goal: target?.goal ?? null,
    }
  })
  const full = days.filter((d) => d.complete)
  const kg = days.flatMap((d) => (d.kg === null ? [] : [d.kg]))
  const avg = mean(kg)
  const averages = Object.fromEntries(
    nutrients.map((k) => [k, full.length ? round(mean(full.map((d) => d.values[k]!))!) : null]),
  )
  return {
    start,
    end: days[6].date,
    days,
    foodDays: full.length,
    weighDays: kg.length,
    averageKg: avg === null ? null : round(avg),
    averages,
    qualifies: full.length >= 5 && kg.length >= 3,
  }
}
export function weeks(n: Nutrition, asOf: string) {
  const first = shift(monday(asOf), -28)
  return [0, 7, 14, 21].map((i) => week(n, shift(first, i)))
}
export const coverage = (n: Nutrition, asOf: string) =>
  weeks(n, asOf).map((w) => ({
    start: w.start,
    food: w.foodDays,
    weigh: w.weighDays,
    ok: w.qualifies,
  }))
export type Recommendation = {
  reason: string
  proposal: Macros | null
  maintenance: number | null
  rate: number | null
}
export function recommend(
  n: Nutrition,
  asOf: string,
  period = weeks(n, asOf),
  target: Target | undefined = currentTarget(n, asOf),
): Recommendation {
  const hold = (reason: string, maintenance: number | null = null, rate: number | null = null) => ({
    reason,
    proposal: null,
    maintenance,
    rate,
  })
  if (target?.archived || target?.mode !== 'Guided' || !target.values || !target.profile)
    return hold('Target suggestions are available in Guided mode only.')
  const last = period[3].end
  if (
    n.checks.some(
      (c) =>
        !c.archived &&
        c.end === last &&
        c.decision !== 'Strength weight' &&
        c.decision !== 'Reviewed',
    )
  )
    return hold('This week’s target decision is saved. Review again next week.')
  if (period.some((w) => !w.qualifies))
    return hold(
      'Each of the four completed weeks needs five confirmed food days and three separate weigh-in days.',
    )
  if (
    period.flatMap((w) => w.days).some((d) => d.mode !== 'Guided' || d.goal !== target.goal) ||
    target.date > period[3].start
  )
    return hold(
      'Wait for four comparable weeks in Guided mode with the same goal and a completed week on the current target.',
    )
  const masses = period.map((w) => w.averageKg!)
  const changes = masses.slice(1).map((v, i) => v - masses[i])
  const kg = masses[3],
    rate = round((kg - masses[0]) / 3)
  if (
    changes.some((x) => Math.abs(x) > kg * 0.01) ||
    Math.max(...changes) - Math.min(...changes) > kg * 0.012
  )
    return hold(
      'The weight trend is too variable for a reliable adjustment. Keep logging.',
      null,
      rate,
    )
  const days = period.flatMap((w) => w.days).filter((d) => d.complete)
  const intake = mean(days.map((d) => d.values.kcal!))!
  const maintenance = Math.round(intake - (7700 * rate) / 7)
  if (Math.abs(mean(days.map((d) => d.values.kcal! - d.target!.kcal))!) > target.values.kcal * 0.12)
    return hold(
      'Recorded intake differs substantially from the targets. Check portions and consistency first.',
      maintenance,
      rate,
    )
  const desired = target.goal === 'Gain' ? 0.0015 * kg : target.goal === 'Lose' ? -0.0025 * kg : 0
  const delta = maintenance + (7700 * desired) / 7 - target.values.kcal
  if (Math.abs(desired - rate) < 0.001 * kg || Math.abs(delta) < 75)
    return hold(
      'The trend is close to the goal or the estimated change is small. Keep the current targets.',
      maintenance,
      rate,
    )
  const step = delta > 0 ? 100 : -100
  const proposal = {
    ...target.values,
    kcal: target.values.kcal + step,
    carbs: target.values.carbs + step / 4,
  }
  const unsafe = reasonToHold({ ...target.profile, kg }, target.goal, proposal)
  if (unsafe) return hold(unsafe, null, rate)
  return {
    reason:
      'Your trend is ' +
      (rate < desired ? 'below' : 'above') +
      ' the selected pace. Review a ' +
      (step > 0 ? '+' : '') +
      step +
      ' kcal step with protein and fat unchanged.',
    proposal,
    maintenance,
    rate,
  }
}
