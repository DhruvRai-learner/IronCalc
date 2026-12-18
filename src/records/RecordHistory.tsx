import { useState } from 'react'
import { type Result, exclusion, scoreIn } from '../domain/records.ts'
import { dayLabel } from '../domain/model.ts'
import { fmt, show } from '../domain/units.ts'
import { removeManual } from '../storage/records.ts'
import { csv } from '../export/records.ts'
import { copy, download } from '../export/workout.ts'
import { useApp, commit, notify } from '../state/store.ts'
import { Btn } from '../ui/Navigation.tsx'
export function RecordHistory({ rows, preview }: { rows: Result[]; preview: boolean }) {
  const { data } = useApp(),
    u = data.settings.unit
  const [desc, set] = useState(true)
  const order = desc ? [...rows].reverse() : rows
  return (
    <div className="card pad">
      <div className="line wrapline">
        <h2>Lift history</h2>
        <Btn className="plain" onClick={() => set(!desc)} icon="calendar">
          {desc ? 'Newest first' : 'Oldest first'}
        </Btn>
      </div>
      {order.map((r) => (
        <div className="historyrow" key={r.id}>
          <div className="grow">
            <b>{r.lift.name}</b>
            <p>
              {dayLabel(r.date)} · {show(r.entry.load, u)} × {r.entry.reps}
              {r.entry.right ? ' / ' + r.entry.right : ''}{' '}
              {r.entry.excluded ? '· Excluded' : r.best ? '· PR' : ''}
            </p>
            {r.entry.note && <p className="note">{r.entry.note}</p>}
          </div>
          <strong>
            {fmt(scoreIn(r, u), 2)} {r.metric === 'max' ? u : 'reps'}
          </strong>
          {!preview &&
            (r.source ? (
              <Btn
                className="plain"
                onClick={() =>
                  void commit(exclusion(data, r.id, !r.entry.excluded), () =>
                    notify(
                      r.entry.excluded ? 'Eligible again' : 'Excluded from PRs · select Undo to restore',
                    ),
                  )
                }
              >
                {r.entry.excluded ? 'Undo' : 'Exclude'}
              </Btn>
            ) : (
              <Btn
                className="plain"
                icon="trash"
                aria-label={'Delete ' + r.lift.name}
                onClick={() => {
                  if (confirm('Delete this manual lift?'))
                    void commit(removeManual(data, r.id), () => notify('Lift removed'))
                }}
              />
            ))}
        </div>
      ))}
      {!order.length && <p className="muted">No entries for this lift.</p>}
      {!preview && (
        <div className="actions">
          <Btn icon="copy" onClick={() => void copy(csv(order, u), notify)}>
            Copy CSV
          </Btn>
          <Btn icon="save" onClick={() => download(csv(order, u), 'ironcalc-records.csv', 'text/csv')}>
            Export CSV
          </Btn>
        </div>
      )}
    </div>
  )
}
