import { type Result, scoreIn } from '../domain/records.ts'
import type { Unit } from '../domain/model.ts'
import { convert, rounded } from '../domain/units.ts'
function cell(v: string | number) {
  const s = String(v)
  return '"' + (/^\s*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
}
export function csv(rows: Result[], u: Unit) {
  return [
    [
      'Date',
      'Lift',
      'Weight (' + u + ')',
      'Load convention',
      'Reps',
      'Right reps',
      'RPE',
      'Est. max (' + u + ')',
      'Rep record',
      'Status',
      'Note',
    ],
    ...rows.map((r) => [
      r.date,
      r.lift.name,
      rounded(convert(r.entry.load, u), 3),
      r.lift.mode,
      r.entry.reps,
      r.entry.right ?? '',
      r.entry.rpe ?? '',
      r.metric === 'max' ? rounded(scoreIn(r, u)) : '',
      r.metric === 'reps' ? r.score : '',
      r.entry.excluded ? 'Excluded' : r.first ? 'Baseline' : r.best ? 'PR' : 'Logged',
      r.entry.note,
    ]),
  ]
    .map((a) => a.map(cell).join(','))
    .join('\r\n')
}
