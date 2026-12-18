import { test } from 'node:test'
import assert from 'node:assert/strict'

import { maxFor, targetFor, formulas, zone } from '../src/domain/strength.ts'
test('max, RIR, inverse and single', () => {
  assert.equal(maxFor(60, 8), 76)
  assert.equal(maxFor(60, 8, 'Epley', 2), 80)
  assert.equal(maxFor(100, 1), 100)
  assert.deepEqual(
    formulas.map((f) => maxFor(60, 8, f).toFixed(2)),
    ['76.00', '74.48', '73.87'],
  )
  for (const f of formulas)
    for (let i = 1; i <= 15; i++) assert.ok(Math.abs(targetFor(maxFor(80, i, f), i, f) - 80) < 1e-8)
  assert.deepEqual([6, 7, 12, 13].map(zone), ['Strength', 'Hypertrophy', 'Hypertrophy', 'Endurance'])
})
