import { test } from 'node:test'
import assert from 'node:assert/strict'

import { plates, bars, discs } from '../src/domain/plates.ts'
test('loads add up and never fall below the bar', () => {
  assert.deepEqual(plates(62.5, 20, 'kg').side, [20, 1.25])
  assert.deepEqual(plates(135, 45, 'lb').side, [45])
  for (const u of ['kg', 'lb'] as const)
    for (const bar of bars[u])
      for (let i = 0; i < 600; i++) {
        const p = plates(i, bar, u)
        assert.equal(
          p.side.reduce((n, w) => n + 2 * w, bar),
          p.total,
        )
        assert.ok(p.side.every((w) => discs[u].includes(w)))
        assert.ok(p.total >= bar)
      }
})
