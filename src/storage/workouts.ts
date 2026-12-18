import type { Library, Session } from '../domain/model.ts'
import { active, saveSession, discard } from '../domain/session.ts'
export function replaceActive(data: Library, next: Session) {
  const last = active(data)
  return saveSession(last && last.id !== next.id ? discard(data, last.id) : data, next)
}
