import { current, get, useApp, save, setApp, notify, panel } from '../state/store.ts'
import { sessionName, dayLabel } from '../domain/model.ts'
import { generate, estimate } from '../domain/generate.ts'
import { count, progress } from '../domain/sets.ts'
import { Btn, Icon, Modal } from '../ui/Navigation.tsx'
import { workoutText, download, copy } from '../export/workout.ts'
import { ExerciseCard, Equipment } from './ExerciseCard.tsx'
import { SessionSummary } from './SessionSummary.tsx'
import { Generator } from './Generator.tsx'
import { History } from './History.tsx'
import { ExerciseLibrary } from './ExerciseLibrary.tsx'
export function Workout() {
  const s = useApp(current),
    u = useApp((x) => x.data.settings.unit),
    dialog = useApp((x) => x.panel)
  const done = count(s)
  function finish() {
    if (!done) {
      notify('Log a working set first')
      return
    }
    if (
      done < progress(s) &&
      !confirm('Save this workout with ' + done + ' of ' + progress(s) + ' sets completed?')
    )
      return
    void save({ ...s, finished: Date.now() }, () => {
      setApp({ viewId: s.id, page: 'Analyze', preview: generate(s.config, get().data.settings.weight) })
      notify('Workout saved to history')
      window.scrollTo(0, 0)
    })
  }
  return (
    <>
      <div className="page-top workout-title">
        <Equipment mode={s.slots[0].lift.mode} id="cover" />
        <div>
          <div className="date">
            <Icon name="calendar" size={16} />
            {s.finished ? 'History · ' : ''}
            {dayLabel(s.date)}
          </div>
          <h1>{sessionName(s)}</h1>
          <p className="metadata">
            <span>{s.config.goal}</span>
            <span>{s.config.duration} min</span>
            <span>{s.config.level}</span>
          </p>
        </div>
        <div className="actions">
          <Btn icon="history" onClick={() => panel('history')}>
            History
          </Btn>
          <Btn icon="copy" onClick={() => panel('export')}>
            Export
          </Btn>
          {s.finished ? (
            <Btn icon="back" className="solid" onClick={() => setApp({ viewId: '' })}>
              Current workout
            </Btn>
          ) : (
            <Btn className="solid" icon="check" disabled={!done} onClick={finish}>
              Finish workout
            </Btn>
          )}
        </div>
      </div>
      <div className={'layout ' + (s.finished ? 'past' : '')}>
        <div className="leftcol">
          <SessionSummary session={s} u={u} />
          <details className="card warmup">
            <summary>
              <Icon name="flame" size={21} />
              <b>Warm-up &amp; activation</b>
              <small>5 min</small>
              <Icon name="down" />
            </summary>
            <ul>
              {s.warmup.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </details>
          <div className="exercise-label">
            <div className="exercise-heading">
              <h2>Exercises</h2>
              <span>Est. {Math.ceil(estimate(s.slots) / 60)} min</span>
            </div>
            <Btn icon="layers" aria-haspopup="dialog" onClick={() => panel('library')}>
              Exercise library
            </Btn>
          </div>
          {s.slots.map((x, i) => (
            <ExerciseCard key={x.id + u} s={s} x={x} num={i + 1} />
          ))}
          {!s.finished && (
            <Btn className="solid full" icon="check" disabled={!done} onClick={finish}>
              Finish workout
            </Btn>
          )}
        </div>
        {s.finished ? (
          <aside className="rail card pad">
            <h2>Saved workout</h2>
            <p className="muted">Select a set to review or correct it. Changes update your records.</p>
            <Btn className="primary" icon="Analyze" onClick={() => setApp({ page: 'Analyze' })}>
              View analysis
            </Btn>
          </aside>
        ) : (
          <Generator key={s.id} session={s} />
        )}
      </div>
      {dialog === 'history' && <History />}
      {dialog === 'library' && <ExerciseLibrary />}
      {dialog === 'export' && (
        <Modal title="Export workout">
          {[false, true].map((md) => {
            const text = workoutText(s, u, md)
            return (
              <div className="line" key={String(md)}>
                <b>{md ? 'Markdown' : 'Plain text'}</b>
                <div className="actions">
                  <Btn icon="copy" onClick={() => void copy(text, notify)}>
                    Copy
                  </Btn>
                  <Btn
                    icon="save"
                    aria-label={'Download ' + (md ? 'Markdown' : 'text')}
                    onClick={() => download(text, 'IronCalc-' + s.date + (md ? '.md' : '.txt'))}
                  />
                </div>
              </div>
            )
          })}
        </Modal>
      )}
    </>
  )
}
