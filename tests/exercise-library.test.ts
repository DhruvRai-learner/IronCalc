import { test } from 'node:test'
import assert from 'node:assert/strict'
import { library } from '../src/data/exercises.ts'
import { equipmentFor, equipmentOptions, muscles, searchExercises } from '../src/workout/exerciseSearch.ts'

function ids(text = '', muscle = '', equipment = '') {
  return searchExercises(text, muscle, equipment).map((x) => x.lift.id)
}

test('the library lists every built-in movement once without reordering workout choices', () => {
  const before = library.map((x) => x.id)
  const alphabetical = [...library].sort((a, b) => a.name.localeCompare(b.name, 'en'))
  assert.deepEqual(
    ids(),
    alphabetical.map((x) => x.id),
  )
  assert.deepEqual(ids('   '), ids())
  assert.deepEqual(
    library.map((x) => x.id),
    before,
  )
  assert.equal(muscles.length, 12)
  assert.equal(equipmentOptions.length, 6)
})

test('name, muscle and equipment search tolerate spacing, punctuation and word order', () => {
  assert.deepEqual(ids('PUSH-up'), ids(' push   up '))
  assert.deepEqual(ids('pushup'), ids('PUSH-UP'))
  assert.ok(ids(' BARBELL  chest paused ').includes('paused-bench-press'))
  assert.ok(ids('elbow out row').includes('dumbbell-elbow-out-row'))
  assert.deepEqual(ids('not a real exercise'), [])
})

test('search and both exact filters intersect and can return zero results', () => {
  assert.deepEqual(ids('squat', 'Quads', 'Barbell'), ['back-squat', 'front-squat', 'paused-squat'])
  assert.deepEqual(ids('squat', 'Chest', 'Barbell'), [])
  assert.deepEqual(ids('pullup', 'Back', 'Added weight'), ['weighted-pull-up'])
  assert.deepEqual(ids('pullup', 'Back', 'Bodyweight'), ['pull-up'])
  assert.deepEqual(ids('', 'Quads', 'Cable'), [])
  for (const lift of library) {
    assert.ok(ids(lift.name, lift.muscle, equipmentFor(lift)).includes(lift.id), lift.id)
  }
})

test('equipment filters include both dumbbell modes and distinguish machine, cable and weighted work', () => {
  assert.deepEqual(ids('', '', 'Added weight'), ['weighted-dip', 'weighted-pull-up'])
  assert.deepEqual(ids('', '', 'Machine'), [
    'chest-press',
    'lat-pulldown',
    'neutral-grip-pulldown',
    'reverse-pec-deck',
  ])
  assert.ok(ids('', 'Rear delts', 'Cable').includes('face-pull'))
  assert.ok(ids('', 'Triceps', 'Cable').includes('rope-extension'))
  assert.deepEqual(
    new Set(ids('', '', 'Dumbbells')),
    new Set(library.filter((l) => l.mode === 'single' || l.mode === 'pair').map((l) => l.id)),
  )
  assert.deepEqual(equipmentOptions.flatMap((gear) => ids('', '', gear)).sort(), ids().sort())
})
