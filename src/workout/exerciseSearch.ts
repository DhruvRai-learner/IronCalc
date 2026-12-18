import { library } from '../data/exercises.ts'
import type { Lift } from '../domain/model.ts'

// The workout planner uses load modes. Browsing groups one- and two-dumbbell
// movements together and distinguishes added weight from unweighted reps.
export function equipmentFor(lift: Lift) {
  switch (lift.mode) {
    case 'bar':
      return 'Barbell'
    case 'single':
    case 'pair':
      return 'Dumbbells'
    case 'body':
      return lift.id.startsWith('weighted-') ? 'Added weight' : 'Bodyweight'
    case 'machine':
      return lift.id.includes('cable') || lift.id === 'rope-extension' || lift.id === 'face-pull'
        ? 'Cable'
        : 'Machine'
  }
}

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const entries = library
  .map((lift) => {
    const equipment = equipmentFor(lift)
    const name = clean(lift.name)
    return {
      lift,
      equipment,
      text: [name, name.replaceAll(' ', ''), clean(lift.muscle), clean(equipment)].join(' '),
    }
  })
  .sort((a, b) => a.lift.name.localeCompare(b.lift.name, 'en'))

export const muscles = [...new Set(library.map((lift) => lift.muscle))].sort()
export const equipmentOptions = [...new Set(entries.map((entry) => entry.equipment))].sort()

export function searchExercises(query: string, muscle: string, equipment: string) {
  const terms = clean(query).split(' ').filter(Boolean)
  return entries.filter(
    (entry) =>
      (!muscle || entry.lift.muscle === muscle) &&
      (!equipment || entry.equipment === equipment) &&
      terms.every((term) => entry.text.includes(term)),
  )
}
