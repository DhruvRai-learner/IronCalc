import { commit, get, notify } from '../state/store.ts'
import type { Nutrition } from './model.ts'
import { uid } from '../domain/model.ts'
export type Collection = Exclude<keyof Nutrition, 'deleted' | 'confirmed'>
export function remove(n: Nutrition, key: Collection, id: string): Nutrition {
  const date = key === 'entries' ? n.entries.find((x) => x.id === id)?.date : null
  return {
    ...n,
    [key]: n[key].filter((r) => r.id !== id),
    deleted: [...new Set([...n.deleted, id])],
    confirmed: n.confirmed.filter((d) => d !== date),
  }
}
export function save(n: Nutrition, message: string, after?: () => void, kg?: number) {
  const db = get().data
  return commit(
    {
      ...db,
      nutrition: n,
      settings:
        kg === undefined ? db.settings : { ...db.settings, weight: { value: kg, unit: 'kg' } },
    },
    () => {
      after?.()
      notify(message)
    },
  )
}
export function weigh(n: Nutrition, date: string, kg: number) {
  const old = n.weights.find((x) => x.date === date)
  return {
    ...n,
    weights: [{ id: old?.id ?? uid(), date, kg }, ...n.weights.filter((x) => x.date !== date)],
  }
}
