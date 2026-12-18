import { analyze } from '../domain/analysis.ts'
import { progress } from '../domain/sets.ts'
import type { Session, Unit } from '../domain/model.ts'
import { fmt } from '../domain/units.ts'
export function SessionSummary({ session: s, u }: { session: Session; u: Unit }) {
  const a = analyze(s, u),
    all = progress(s)
  return (
    <div className="card summary">
      <div className="metrics">
        <div>
          <small>Exercises</small>
          <strong>{s.slots.length}</strong>
        </div>
        <div>
          <small>
            <span className="metric-word">Working </span>sets
          </small>
          <strong>{all}</strong>
        </div>
        <div>
          <small>
            <span className="metric-word">Target </span>reps
          </small>
          <strong>{a.target}</strong>
        </div>
        <div>
          <small>Tonnage</small>
          <strong>
            {fmt(a.volume)} <em>{u}</em>
          </strong>
        </div>
      </div>
      <div className="progress">
        <b>Sets completed</b>
        <progress value={a.sets} max={all} aria-label="Sets completed" />
        <strong>
          {a.sets} <span>/ {all}</span>
        </strong>
      </div>
    </div>
  )
}
