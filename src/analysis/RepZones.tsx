import type { analyze } from '../domain/analysis.ts'
import { fmt } from '../domain/units.ts'
export function RepZones({ a }: { a: ReturnType<typeof analyze> }) {
  return (
    <div className="card pad">
      <h2>Rep zones</h2>
      {Object.entries(a.zones).map(([k, n], i) => (
        <div key={k}>
          <div className="line">
            <b>{k}</b>
            <small>{['1–6', '7–12', '13+'][i]} reps</small>
            <strong>{fmt((100 * n) / a.sets)}%</strong>
          </div>
          <progress className="full" value={n} max={a.sets} />
        </div>
      ))}
    </div>
  )
}
