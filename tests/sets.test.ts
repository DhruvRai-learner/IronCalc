import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, type Entry } from '../src/domain/model.ts'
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
import { checkEntry, tonnage, putSet, completed } from '../src/domain/sets.ts'
test('paired and asymmetric sets', () => {
  assert.equal(tonnage({ ...entry, load: { value: 20, unit: 'kg' } }, 'pair', 'kg'), 320)
  assert.equal(tonnage({ ...entry, right: 7, load: { value: 20, unit: 'kg' } }, 'single', 'kg'), 300)
  assert.ok(checkEntry({ ...entry, rpe: null }, 'bar'))
  assert.ok(checkEntry(entry, 'single'))
  assert.equal(checkEntry(entry, 'bar'), '')
})
test('edits cannot duplicate a set', () => {
  const s = putSet(generate(initial).slots[0], 0, entry)
  assert.equal(completed(putSet(s, 0, { ...entry, reps: 6 })).length, 1)
})
