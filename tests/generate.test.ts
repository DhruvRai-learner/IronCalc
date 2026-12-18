import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../src/domain/generate.ts'
import { splits, goals, minutes, gear, levels } from '../src/domain/model.ts'
import { estimate, swaps } from '../src/domain/generate.ts'
import { eligible } from '../src/data/exercises.ts'
import { guide } from '../src/data/prescriptions.ts'
test('all 1344 filter combinations match equipment, time and targets', () => {
  let count = 0
  for (const split of splits)
    for (const goal of goals)
      for (const equipment of gear)
        for (const level of levels)
          for (const duration of minutes) {
            const s = generate({ split, goal, equipment, level, duration })
            count++
            assert.ok(s.slots.length > 0)
            assert.ok(estimate(s.slots) <= duration * 60)
            for (const x of s.slots) {
              const [lo, hi, rest] = guide[goal][x.lift.role]
              assert.ok(eligible(x.lift, s.config))
              assert.ok(x.target >= lo && x.target <= hi && rest === x.rest)
              for (const a of swaps(x, s)) {
                assert.equal(a.pattern, x.lift.pattern)
                assert.ok(eligible(a, s.config))
                assert.notEqual(a.id, x.lift.id)
              }
            }
          }
  assert.equal(count, 1344)
})
