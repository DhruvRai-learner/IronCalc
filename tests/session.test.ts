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
import { active, saveSession, swapSlot } from '../src/domain/session.ts'
import { swaps } from '../src/domain/generate.ts'
test('swapping a movement keeps its slot ID and changes the saved exercise', () => {
  const s = generate(initial),
    x = s.slots[0],
    to = swaps(x, s)[0]
  const db = saveSession(empty(), swapSlot(s, x, to))
  assert.equal(active(db)?.slots[0].lift.id, to.id)
  assert.equal(active(db)?.slots[0].id, x.id)
  x.log[0] = entry
  assert.equal(swapSlot(s, x, to), s)
})
test('finish once', () => {
  const s = generate(initial)
  const db = saveSession(empty(), s)
  assert.equal(active(db), s)
  const done = saveSession(db, { ...s, finished: 10 })
  assert.equal(done.sessions.length, 1)
  assert.equal(active(done), undefined)
})
