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
import { csv } from '../src/export/records.ts'
import { workoutText } from '../src/export/workout.ts'
import { results } from '../src/domain/records.ts'
test('exports escape notes and separate targets', () => {
  const s = generate(initial)
  s.slots[0].log[0] = { ...entry, note: '=1,"test"' }
  const rows = results({ ...empty(), sessions: [s] }).rows
  assert.ok(csv(rows, 'kg').includes("'=1,"))
  assert.ok(csv(rows, 'kg').includes('""test""'))
  assert.ok(workoutText(s, 'kg', true).includes('60 kg × 8'))
})
