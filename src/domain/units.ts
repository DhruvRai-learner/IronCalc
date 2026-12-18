import type { Load, Unit } from './model.ts'
export const kg = (l: Load) => l.value * (l.unit === 'lb' ? 0.45359237 : 1)
export const convert = (l: Load, u: Unit) =>
  l.unit === u ? l.value : kg(l) / (u === 'lb' ? 0.45359237 : 1)
export const rounded = (n: number, d = 2) => Number(n.toFixed(d))
export function fmt(n: number, d = 1) {
  return n.toLocaleString('en-US', { maximumFractionDigits: d })
}
export const show = (l: Load, u: Unit) => fmt(convert(l, u), 2) + ' ' + u
export const validLoad = (l: Load, zero = false) =>
  Number.isFinite(l.value) && l.value <= 10000 && (zero ? l.value >= 0 : l.value > 0)
