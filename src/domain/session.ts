import type { Session, Library, Slot } from './model.ts'
export function updateSlot(s: Session, slot: Slot) {
  return { ...s, slots: s.slots.map((x) => (x.id === slot.id ? slot : x)) }
}
export function swapSlot(s: Session, slot: Slot, lift: Slot['lift']) {
  if (slot.log.some(Boolean) || lift.pattern !== slot.lift.pattern) return s
  return updateSlot(s, { ...slot, lift, working: null })
}
export function saveSession(db: Library, s: Session): Library {
  return {
    ...db,
    sessions: db.sessions.some((x) => x.id === s.id)
      ? db.sessions.map((x) => (x.id === s.id ? s : x))
      : [s, ...db.sessions],
  }
}
export const active = (db: Library) => db.sessions.find((x) => x.finished === null)
export function discard(db: Library, id: string) {
  return {
    ...db,
    sessions: db.sessions.filter((x) => x.id !== id),
    deleted: Array.from(new Set([...db.deleted, id])),
  }
}
