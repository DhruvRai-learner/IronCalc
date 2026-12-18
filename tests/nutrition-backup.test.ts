import { test } from 'node:test'
import assert from 'node:assert/strict'
import { empty } from '../src/domain/model.ts'
import { merge } from '../src/backup/merge.ts'
import { decode, encode } from '../src/backup/format.ts'
import { diaryDay } from '../src/nutrition/portions.ts'
import { weeks } from '../src/nutrition/review.ts'
import { shift } from '../src/nutrition/model.ts'
function fixture() {
  const db = empty()
  for (let i = 0; i < 28; i++) {
    const date = shift('2026-01-05', i)
    if (i % 7 < 3) db.nutrition.weights.push({ date, id: 'w' + i, kg: 80 })
    if (i % 7 >= 5) continue
    db.nutrition.confirmed.push(date)
    db.nutrition.entries.push({
      date,
      id: 'm' + i,
      meal: 'Lunch',
      amount: 150,
      food: {
        id: 'food',
        name: 'Lunch',
        source: 'Label',
        basis: 100,
        unit: 'g',
        measures: [],
        values: { kcal: 120, protein: 8, fat: 4, carbs: 13 },
      },
    })
  }
  return db
}
test('edited portion changes eligibility only if selected, reimport never counts twice', () => {
  const db = fixture(),
    backup = decode(encode(db))
  const entry = backup.nutrition.entries[5]
  entry.amount = 200
  const now = '2026-02-02'
  const a = merge(db, backup)
  assert.equal(a.conflicts.length, 1)
  assert.ok(weeks(a.data.nutrition, now).every((w) => w.qualifies))
  const b = merge(db, backup, new Set([a.conflicts[0].key]))
  assert.equal(weeks(b.data.nutrition, now)[1].foodDays, 4)
  assert.equal(diaryDay(b.data.nutrition, entry.date).total.values.kcal, 240)
  assert.deepEqual(b.changed, [entry.date])
  b.data.nutrition.confirmed.push(entry.date)
  const c = merge(b.data, backup)
  assert.equal(c.data.nutrition.entries.length, 20)
  assert.ok(weeks(c.data.nutrition, now).every((w) => w.qualifies))
  assert.deepEqual(c.changed, [])
  assert.equal(db.nutrition.entries[5].amount, 150)
})
test('v1 preserves nutrition, v2 rejects corrupt rows, fresh restore retains confirmations', () => {
  const db = fixture()
  const old = JSON.parse(encode(empty()))
  delete old.data.nutrition
  old.version = 1
  assert.deepEqual(merge(db, decode(JSON.stringify(old))).data, db)
  assert.equal(merge(empty(), db).data.nutrition.confirmed.length, 20)
  const bad = structuredClone(db)
  bad.nutrition.entries[0].date = '2025-02-31'
  assert.throws(() => decode(encode(bad)))
  db.nutrition.weights.push({ ...db.nutrition.weights[0], id: 'x' })
  assert.throws(() => decode(encode(db)))
})
test('independent meal IDs can represent two servings, and removed rows stay removed', () => {
  const a = fixture(),
    b = fixture()
  b.nutrition.entries[0].id = 'copy'
  assert.equal(merge(a, b).data.nutrition.entries.length, 20)
  const c = merge(a, b, new Set(['nutrition:entries:copy']))
  assert.equal(c.data.nutrition.entries.length, 21)
  a.nutrition.deleted.push('copy')
  assert.deepEqual(merge(a, b).data.nutrition.deleted, ['copy'])
})
test('restored current targets are historical, not adopted without approval', () => {
  const db = empty()
  db.nutrition.targets.push({
    id: 't',
    date: '2026-01-01',
    stamp: 1,
    mode: 'Manual',
    goal: 'Maintain',
    values: { kcal: 2300, protein: 160, carbs: 280, fat: 60 },
    avoid: '',
    diet: 'Any',
  })
  const merged = merge(empty(), db).data
  assert.equal(merged.nutrition.targets[0].archived, true)
  assert.deepEqual(merge(merged, db).data, merged)
})
