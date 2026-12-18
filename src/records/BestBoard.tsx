import { type Result, scoreIn } from '../domain/records.ts'
import type { Unit } from '../domain/model.ts'
import { dayLabel } from '../domain/model.ts'
import { show, fmt } from '../domain/units.ts'
import { Btn } from '../ui/Navigation.tsx'
import { loadLift } from '../state/store.ts'
export function BestBoard({
  rows,
  first,
  u,
  preview,
}: {
  rows: Result[]
  first: Map<string, Result>
  u: Unit
  preview: boolean
}) {
  return (
    <div className="bestgrid">
      {rows.map((r) => {
        const gain = scoreIn(r, u) - scoreIn(first.get(r.group)!, u),
          max = r.metric === 'max'
        return (
          <div className="card pad best" key={r.group}>
            <div className="line">
              <h3>{r.lift.name}</h3>
              {max && !preview && (
                <Btn
                  className="plain"
                  aria-label={'Calculate ' + r.lift.name}
                  icon="Load"
                  onClick={() => loadLift(r.lift, r.entry.reps, r.entry)}
                />
              )}
            </div>
            <div>
              <small>
                {max ? 'Best estimated 1RM' : 'Most reps'}
                {['pair', 'single'].includes(r.lift.mode) ? ' per hand' : ''}
              </small>
              <strong className="number">
                {fmt(scoreIn(r, u), 2)} <em>{max ? u : 'reps'}</em>
              </strong>
            </div>
            <div className="line">
              <span>
                {r.lift.mode === 'body' ? '+' : ''}
                {show(r.entry.load, u)} × {r.entry.reps}
                {r.entry.right ? ' / ' + r.entry.right : ''}
              </span>
              <small>{dayLabel(r.date)}</small>
            </div>
            <small>
              Gain since first · +{fmt(gain, 2)} {max ? u : 'reps'}
            </small>
          </div>
        )
      })}
    </div>
  )
}
