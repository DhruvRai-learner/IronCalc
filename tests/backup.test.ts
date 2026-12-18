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
import { insertManual, removeManual } from '../src/storage/records.ts'
import { results } from '../src/domain/records.ts'
test('deleting by history row ID leaves a restorable archive', () => {
  const lift = generate(initial).slots[0].lift
  const db = insertManual(empty(), { id: 'manual-row', date: '2025-05-17', lift, entry })
  const next = removeManual(db, results(db).rows[0].id)
  assert.equal(next.manual.length, 0)
  assert.deepEqual(next.deleted, ['manual-row'])
  assert.deepEqual(decode(encode(next)), next)
})
import { decode, encode } from '../src/backup/format.ts'
test('roundtrip and rejection', () => {
  const db = empty()
  const s = generate(initial)
  s.slots[0].log[0] = entry
  db.sessions.push(s)
  assert.deepEqual(decode(encode(db)), db)
  assert.throws(() => decode('{'))
  assert.throws(() => decode(encode(db).replace('"version": 2', '"version": 8')))
  db.sessions.push(s)
  assert.throws(() => decode(encode(db)))
})
