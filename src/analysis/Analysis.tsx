import { useApp, current, setApp, go, panel } from '../state/store.ts'
import { analyze } from '../domain/analysis.ts'
import { active } from '../domain/session.ts'
import { dayLabel, sessionName } from '../domain/model.ts'
import { fmt, kg, show } from '../domain/units.ts'
import { results } from '../domain/records.ts'
import { bigFour, findLift } from '../data/exercises.ts'
import { Btn } from '../ui/Navigation.tsx'
import { MuscleVolume } from './MuscleVolume.tsx'
import { RepZones } from './RepZones.tsx'
export function Analysis() {
  const { data, preview } = useApp(),
    s = useApp(current),
    st = data.settings,
    a = analyze(s, st.unit)
  const { board } = results(data),
    bw = st.weight
  const high = Object.entries(a.muscles)
    .filter(([, x]) => x.sets > 10)
    .map(([k]) => k)
  const live = active(data) ?? preview
  return (
    <>
      <div className="page-top">
        <div>
          <h1>Workout analysis</h1>
          <p>
            {sessionName(s)} · {dayLabel(s.date)}
          </p>
        </div>
        <label className="field">
          Session
          <select
            value={s.id}
            onChange={(e) => setApp({ viewId: e.target.value === live.id ? '' : e.target.value })}
          >
            <option value={live.id}>Current workout</option>
            {data.sessions
              .filter((x) => x.finished)
              .map((x) => (
                <option value={x.id} key={x.id}>
                  {sessionName(x)} · {dayLabel(x.date)} ·{' '}
                  {new Date(x.finished!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="layout">
        <div className="stack">
          <div className="card pad">
            <div className="line">
              <h2>Session volume</h2>
              <Btn className="plain" icon="edit" onClick={() => go('Workout')}>
                View sets
              </Btn>
            </div>
            <div className="readouts">
              <div>
                <small>Logged tonnage</small>
                <strong>
                  {fmt(a.volume)} <em>{st.unit}</em>
                </strong>
              </div>
              <div>
                <small>Total reps</small>
                <strong>
                  {a.total} <em>/ {a.target}</em>
                </strong>
              </div>
              <div>
                <small>Working sets</small>
                <strong>{a.sets}</strong>
              </div>
            </div>
            {a.planned !== null && (
              <p>
                Planned tonnage · {fmt(a.planned)} {st.unit}
              </p>
            )}
            {a.sets > 0 && (
              <p>
                {fmt(a.average)} reps per set · {a.roles.Compound} compound / {a.roles.Accessory}{' '}
                accessory / {a.roles.Skill} skill
              </p>
            )}
          </div>
          {a.sets ? (
            <>
              <MuscleVolume muscles={a.muscles} />
              <div className="card pad">
                <h2>Exercise results</h2>
                {s.slots
                  .filter((x) => x.log.some(Boolean))
                  .map((x) => {
                    const stats = analyze({ ...s, slots: [x] }, st.unit)
                    return (
                      <details key={x.id} className="lift-result">
                        <summary className="line">
                          <b>{x.lift.name}</b>
                          <span>
                            {fmt(stats.volume)} {st.unit}
                          </span>
                        </summary>
                        <p className="muted">
                          {stats.sets} of {x.sets} sets · {stats.total} of {stats.target} target reps
                        </p>
                        {stats.planned !== null && (
                          <p className="muted">
                            Planned tonnage · {fmt(stats.planned)} {st.unit}
                          </p>
                        )}
                        {x.log.map(
                          (e, i) =>
                            e && (
                              <div className="line" key={e.id}>
                                <span>S{i + 1}</span>
                                <span>
                                  {show(e.load, st.unit)} × {e.reps}
                                  {e.right ? ' / ' + e.right : ''}
                                </span>
                                <small>RPE {e.rpe}</small>
                              </div>
                            ),
                        )}
                      </details>
                    )
                  })}
              </div>
              <div className="card pad">
                <h2>Session notes</h2>
                <p>
                  {high.length
                    ? 'High volume for ' +
                      high.join(', ') +
                      '. Review how these sets felt before adding more.'
                    : a.roles.Compound === 0
                      ? 'You logged accessory or skill work only. Check whether this matches your goal.'
                      : a.roles.Accessory === 0
                        ? 'All logged work is compound or skill work. Accessories can add targeted volume.'
                        : 'Your session combines compound and accessory work.'}
                </p>
                <p className="muted">
                  {a.total >= a.target
                    ? 'You reached the rep target.'
                    : a.target - a.total + ' reps below the full prescription.'}{' '}
                  Unweighted work counts toward sets and reps. Single-arm volume includes both sides.
                </p>
              </div>
            </>
          ) : (
            <div className="card empty">
              Save a set to see muscle volume and rep distribution.
              <Btn className="primary" onClick={() => go('Workout')}>
                Go to workout
              </Btn>
            </div>
          )}
        </div>
        <aside className="stack">
          {!!a.sets && <RepZones a={a} />}
          <div className="card pad">
            <h2>Relative strength</h2>
            <p className="muted">Best estimated max divided by current bodyweight.</p>
            {bigFour.map((id) => {
              const r = board.get(id + '|max')
              return (
                <div className="line" key={id}>
                  <span>{findLift(id).name}</span>
                  <b>{r && bw ? fmt(r.score / kg(bw), 2) + '×' : '—'}</b>
                </div>
              )
            })}
            <Btn icon="settings" onClick={() => panel('settings')}>
              {bw ? 'Edit' : 'Set'} bodyweight
            </Btn>
            <small>Missing records appear as a dash.</small>
          </div>
        </aside>
      </div>
    </>
  )
}
