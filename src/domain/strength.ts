export const formulas = ['Epley', 'Brzycki', 'Lombardi'] as const
export type Formula = (typeof formulas)[number]
export function factor(r: number, f: Formula = 'Epley') {
  if (r === 1) return 1
  return f === 'Epley' ? 1 + r / 30 : f === 'Brzycki' ? 36 / (37 - r) : Math.pow(r, 0.1)
}
export const maxFor = (load: number, reps: number, f: Formula = 'Epley', rir = 0) =>
  load * factor(reps + rir, f)
export const targetFor = (max: number, reps: number, f: Formula = 'Epley') => max / factor(reps, f)
export const zone = (r: number) => (r <= 6 ? 'Strength' : r <= 12 ? 'Hypertrophy' : 'Endurance')
