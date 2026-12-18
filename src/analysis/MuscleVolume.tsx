import { band } from '../domain/analysis.ts'
export function MuscleVolume({ muscles }: { muscles: Record<string, { sets: number; reps: number }> }) {
  const rows = Object.entries(muscles).sort((a, b) => b[1].sets - a[1].sets)
  return (
    <div className="card pad">
      <h2>Muscle volume</h2>
      {rows.map(([k, m]) => (
        <div key={k}>
          <div className="line">
            <b>{k}</b>
            <small>
              {m.sets} sets · {m.reps} reps
            </small>
          </div>
          <progress className="full" value={m.sets} max={Math.max(12, rows[0][1].sets)} />
          <small>{band(m.sets)}</small>
        </div>
      ))}
      <p className="muted">
        Session guide by primary muscle. Under 4 sets for maintenance, 4–10 optimal, over 10 high
        fatigue. These are general training labels.
      </p>
    </div>
  )
}
