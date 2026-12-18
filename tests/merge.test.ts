import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, empty, type Entry } from '../src/domain/model.ts'
import { generate } from '../src/domain/generate.ts'
const entry: Entry = {
  id: 'a',
  load: { value: 60, unit: 'kg' },
  rpe: 8,
  reps: 8,
  note: '',
  excluded: false,
  stamp: 1,
}
import { merge } from '../src/backup/merge.ts'
test('deletion beats similarity and importing preferences preserves strength weight', () => {
  const a = empty(),
    b = empty()
  a.sessions = [{ ...generate(initial), finished: 1 }]
  const twin = {
    ...generate(initial),
    finished: 1,
    slots: a.sessions[0].slots.map((s) => ({ ...s, id: crypto.randomUUID() })),
  }
  b.sessions = [twin]
  a.deleted = [twin.id]
  a.settings.weight = { value: 80, unit: 'kg' }
  b.settings.weight = { value: 75, unit: 'kg' }
  const kept = merge(a, b, new Set(), true)
  assert.equal(kept.conflicts[0].action, 'replace')
  assert.equal(kept.data.sessions.length, 1)
  assert.deepEqual(kept.data.deleted, [twin.id])
  assert.equal(kept.data.settings.weight?.value, 80)
  const restored = merge(a, b, new Set([twin.id]), false, true)
  assert.equal(restored.data.sessions.length, 2)
  assert.deepEqual(restored.data.deleted, [])
  assert.equal(restored.data.settings.weight?.value, 75)
  assert.equal(merge(restored.data, b).data.sessions.length, 2)
})

test('40 workouts into two twice', () => {
  function make(n: number) {
    const db = empty()
    db.sessions = Array.from({ length: n }, () => ({ ...generate(initial), finished: 22 }))
    return db
  }
  const incoming = make(40),
    local = make(2)
  const a = merge(local, incoming)
  assert.equal(a.data.sessions.length, 42)
  assert.equal(merge(a.data, incoming).data.sessions.length, 42)
  assert.equal(local.sessions.length, 2)
})
test('protect active session, removal, exclusion and edits', () => {
  const a = empty()
  a.sessions = [generate(initial)]
  a.sessions[0].slots[0].log[0] = entry
  const b = structuredClone(a)
  b.sessions[0].slots[0].log[0]!.excluded = true
  const id = a.sessions[0].id
  assert.equal(merge(b, a).conflicts.length, 1)
  assert.ok(merge(b, a).data.sessions[0].slots[0].log[0]?.excluded)
  assert.equal(merge(a, { ...empty(), sessions: [generate(initial)] }).held, 1)
  assert.equal(merge({ ...empty(), deleted: [id] }, a).data.sessions.length, 0)
})
