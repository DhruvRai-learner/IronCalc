import type { Unit } from './model.ts'
export const bars = { kg: [20, 15, 10], lb: [45, 35, 25] }
export const discs = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] }
export const nearest = (weight: number, unit: Unit) => {
  const step = unit === 'kg' ? 2.5 : 5
  return Math.round(weight / step) * step
}
export function plates(weight: number, bar: number, unit: Unit) {
  const total = Math.max(bar, nearest(weight, unit))
  const side: number[] = []
  let remaining = (total - bar) / 2
  if (!Number.isFinite(total) || total > 100000 || !bars[unit].includes(bar))
    throw Error('Invalid bar or load')
  for (const p of discs[unit])
    while (remaining >= p) {
      side.push(p)
      remaining -= p
    }
  return { total, side, below: weight < bar }
}
