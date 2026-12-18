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
import { results, exclusion } from '../src/domain/records.ts'
import { analyze } from '../src/domain/analysis.ts'
test('exclusion and undo, ties, and high reps', () => {
  const s = generate(initial)
  s.slots[0].log = [
    entry,
    { ...entry, id: 'b', stamp: 2, load: { unit: 'kg', value: 80 }, reps: 5 },
    { ...entry, id: 'c', stamp: 3 },
  ]
  const db = { ...empty(), sessions: [s] }
  const removed = exclusion(db, 'b', true)
  assert.equal(results(removed).rows.filter((r) => r.best).length, 0)
  assert.equal(analyze(removed.sessions[0], 'kg').volume, 1360)
  assert.equal(results(exclusion(removed, 'b', false)).rows.filter((r) => r.best).length, 1)
  s.slots[0].log[0] = { ...entry, reps: 20 }
  assert.equal(results(db).rows[0].metric, 'reps')
})
