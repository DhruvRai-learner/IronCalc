import { empty, type Library } from '../domain/model.ts'
import { findLift } from '../data/exercises.ts'
export function sampleData(): Library {
  const db = empty()
  for (const [i, id] of ['bench-press', 'back-squat', 'deadlift', 'overhead-press'].entries()) {
    for (let j = 0; j < 4; j++) {
      const key = 'sample' + i + '-' + j
      db.manual.push({
        id: key,
        date: '2025-0' + (j + 1) + '-10',
        lift: findLift(id),
        entry: {
          id: key + 'set',
          load: { value: [52, 84, 106, 32][i] + j * 2.5, unit: 'kg' },
          reps: 6,
          rpe: null,
          excluded: false,
          stamp: j,
          note: 'Preview only',
        },
      })
    }
  }
  return db
}
