import { test } from 'node:test'
import assert from 'node:assert/strict'

import { clock, start, reset, pause, remaining } from '../src/domain/timer.ts'
test('deadline, pause, resume and expiration', () => {
  const t = start(reset(), 1000)
  assert.equal(clock(remaining(t, 61000)), '00:30')
  assert.equal(remaining(t, 101000), 0)
  const p = pause(t, 66000)
  assert.equal(remaining(p, 100000), 25)
  assert.equal(remaining(start(p, 100000), 105000), 20)
  assert.equal(clock(reset(180).left), '03:00')
})
