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
import { analyze, band } from '../src/domain/analysis.ts'
test('22 reps instead of 24', () => {
  const s = generate(initial)
  s.slots = [{ ...s.slots[0], working: entry.load, log: [entry, entry, { ...entry, reps: 6 }] }]
  const a = analyze(s, 'kg')
  assert.deepEqual([a.total, a.target, a.volume, a.planned], [22, 24, 1320, 1440])
  assert.deepEqual([3, 4, 10, 11].map(band), ['Maintenance', 'Optimal', 'Optimal', 'High fatigue'])
})
