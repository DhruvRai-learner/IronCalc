import type { Lift, Mode, Role, Config } from '../domain/model.ts'
const list: Lift[] = []
function group(pattern: string, muscle: string, role: Role, items: Partial<Record<Mode, string>>) {
  for (const [mode, names] of Object.entries(items)) {
    for (const name of names.split('|'))
      list.push({
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name,
        pattern,
        muscle,
        mode: mode as Mode,
        role,
      })
  }
}
group('press', 'Chest', 'Compound', {
  bar: 'Bench press|Paused bench press|Close-grip paused press',
  pair: 'Dumbbell bench press|Dumbbell floor press|Paused dumbbell press',
  machine: 'Chest press',
  body: 'Push-up|Knee push-up|Wide push-up',
})
group('overhead', 'Shoulders', 'Compound', {
  bar: 'Overhead press|Seated barbell press',
  pair: 'Dumbbell shoulder press|Arnold press',
  body: 'Pike push-up|Kneeling pike push-up',
})
group('incline', 'Chest', 'Compound', {
  pair: 'Incline dumbbell press|Neutral-grip floor press',
  bar: 'Incline barbell press|Spoto press',
  body: 'Slow push-up|Archer push-up',
})
group('triceps', 'Triceps', 'Accessory', {
  machine: 'Cable pushdown|Rope extension',
  pair: 'Dumbbell skull crusher|Triceps kickback',
  bar: 'Lying barbell extension|Close-grip bench press',
  body: 'Diamond push-up|Close-grip knee push-up',
})
group('lateral', 'Shoulders', 'Accessory', {
  pair: 'Lateral raise|Bent-arm lateral raise',
  machine: 'Cable lateral raise',
  single: 'One-arm lateral raise',
})
group('row', 'Back', 'Compound', {
  bar: 'Barbell row|Pendlay row|Underhand barbell row',
  single: 'One-arm dumbbell row|Dumbbell elbow-out row',
  pair: 'Bent-over dumbbell row|Dumbbell gorilla row',
  machine: 'Seated cable row',
  body: 'Prone W pull|Prone lat pull-down',
})
group('vertical', 'Lats', 'Compound', {
  machine: 'Lat pulldown|Neutral-grip pulldown',
  bar: 'Barbell pullover|Bent-arm pullover',
  pair: 'Dumbbell pullover|Floor pullover',
  body: 'Reverse snow angel|Prone Y pull',
})
group('curl', 'Biceps', 'Accessory', {
  bar: 'Barbell curl|Reverse curl',
  pair: 'Hammer curl|Dumbbell curl',
  body: 'Self-resisted curl|Isometric curl pulses',
})
group('rear', 'Rear delts', 'Accessory', {
  machine: 'Face pull|Reverse pec deck',
  pair: 'Reverse fly|Rear delt row',
  bar: 'Wide-grip high row|Rear delt barbell row',
  body: 'Prone T raise|Prone Y raise',
})
group('squat', 'Quads', 'Compound', {
  bar: 'Back squat|Front squat|Paused squat',
  pair: 'Dumbbell front squat|Dumbbell squat',
  body: 'Air squat|Tempo squat|Pause squat',
})
group('hinge', 'Hamstrings', 'Compound', {
  bar: 'Deadlift|Romanian deadlift|Sumo deadlift',
  pair: 'Dumbbell Romanian deadlift|Dumbbell deadlift',
  body: 'Hip hinge|Good morning',
})
group('lunge', 'Glutes', 'Compound', {
  pair: 'Dumbbell reverse lunge|Dumbbell split squat',
  bar: 'Barbell reverse lunge|Barbell split squat',
  body: 'Reverse lunge|Split squat',
})
group('bridge', 'Glutes', 'Accessory', {
  bar: 'Barbell glute bridge|Barbell hip thrust',
  pair: 'Dumbbell glute bridge|Dumbbell hip thrust',
  body: 'Glute bridge|Frog pump',
})
group('calves', 'Calves', 'Accessory', {
  pair: 'Dumbbell calf raise|Seated calf raise',
  bar: 'Barbell calf raise|Barbell calf pulse',
  body: 'Standing calf raise|Bent-knee calf raise',
})
group('core', 'Core', 'Skill', { body: 'Dead bug|Hollow rock|Bird dog|Plank shoulder tap' })
group('control', 'Shoulders', 'Skill', { body: 'Scapular push-up|Wall slide|Shoulder tap' })
group('hang', 'Back', 'Compound', { body: 'Pull-up|Chin-up|Weighted pull-up' })
group('dip', 'Triceps', 'Compound', { body: 'Dip|Weighted dip' })
export const library = list.filter((l, i) => list.findIndex((x) => x.id === l.id) === i)
export const findLift = (id: string) => library.find((x) => x.id === id)!
export function eligible(l: Lift, c: Config) {
  if (l.pattern === 'hang' || l.pattern === 'dip') return c.equipment === 'Full Gym'
  if (l.mode === 'body') return true
  if (c.split === 'Calisthenics') return false
  return (
    c.equipment === 'Full Gym' ||
    (c.equipment === 'Barbell + Rack'
      ? l.mode === 'bar'
      : c.equipment === 'Dumbbells Only' && ['pair', 'single'].includes(l.mode))
  )
}
export const bigFour = ['back-squat', 'bench-press', 'deadlift', 'overhead-press']
export const loadLabel = (m: Mode) =>
  m === 'body' ? 'Added weight' : m === 'pair' || m === 'single' ? 'Per hand' : 'Weight'
