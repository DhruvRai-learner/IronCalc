export type Timer = { duration: number; left: number; end: number | null }
export function reset(duration = 90): Timer {
  return { duration, left: duration, end: null }
}
export const remaining = (t: Timer, now = Date.now()) =>
  t.end === null ? t.left : Math.max(0, Math.ceil((t.end - now) / 1000))
export const start = (t: Timer, now = Date.now()): Timer => ({
  ...t,
  end: now + (t.left || t.duration) * 1000,
})
export const pause = (t: Timer, now = Date.now()): Timer => ({
  ...t,
  left: remaining(t, now),
  end: null,
})
export const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((k) => String(k).padStart(2, '0')).join(':')
