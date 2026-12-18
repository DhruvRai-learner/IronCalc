import type { Library, Manual } from '../domain/model.ts'
export function insertManual(db: Library, m: Manual) {
  return {
    ...db,
    manual: [...db.manual, m],
    custom:
      m.lift.id.startsWith('custom-') && !db.custom.some((l) => l.id === m.lift.id)
        ? [...db.custom, m.lift]
        : db.custom,
  }
}
export function removeManual(db: Library, entryId: string) {
  const manual = db.manual.find((m) => m.entry.id === entryId)
  if (!manual) return db
  return {
    ...db,
    manual: db.manual.filter((m) => m.id !== manual.id),
    deleted: [...db.deleted, manual.id],
  }
}
