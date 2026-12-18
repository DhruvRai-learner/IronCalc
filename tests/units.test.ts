import { test } from 'node:test'
import assert from 'node:assert/strict'

import { kg, convert, validLoad } from '../src/domain/units.ts'
test('unit change preserves value', () => {
  const x = convert({ value: 60, unit: 'kg' }, 'lb')
  assert.ok(Math.abs(kg({ value: x, unit: 'lb' }) - 60) < 1e-10)
  const original = { value: 60, unit: 'kg' } as const
  for (let i = 0; i < 50; i++) convert(original, i % 2 ? 'kg' : 'lb')
  assert.equal(original.value, 60)
  assert.ok(!validLoad({ value: -1, unit: 'kg' }))
})
