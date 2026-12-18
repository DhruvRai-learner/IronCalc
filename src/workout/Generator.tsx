import { useState } from 'react'
import { type Config, type Session, gear, goals, splits, minutes, levels } from '../domain/model.ts'
import { generate, choices } from '../domain/generate.ts'
import { guide } from '../data/prescriptions.ts'
import { count } from '../domain/sets.ts'
import { replaceActive } from '../storage/workouts.ts'
import { active } from '../domain/session.ts'
import { get, setApp, commit, notify, useApp } from '../state/store.ts'
import { Icon, Btn, Select } from '../ui/Navigation.tsx'
export function Generator({ session }: { session: Session }) {
  const [c, set] = useState(session.config)
  const editing = JSON.stringify(session.config) !== JSON.stringify(c)
  const [open, toggle] = useState(false)
  const pending = useApp((s) => s.pending)
  function submit() {
    const db = get().data,
      prev = active(db)
    if (
      prev &&
      count(prev) &&
      !confirm(
        'Replace your unfinished workout? Its saved sets and automatic records will be removed. Finish it first to keep it.',
      )
    )
      return
    const first = session.slots[0].lift
    const n = editing ? 0 : 1 + choices(c, first.pattern).findIndex((l) => l.id === first.id)
    const s = generate(c, db.settings.weight, n)
    void commit(replaceActive(db, s), () => {
      setApp({ viewId: '' })
      toggle(false)
      notify('Workout generated')
      window.scrollTo(0, 0)
    })
  }
  return (
    <aside className="rail">
      <div className={'card generator ' + (open ? 'expanded' : '')}>
        <h2 className="desktop-title">
          <Icon name="sliders" size={20} />
          Workout setup
        </h2>
        <button className="mobile-title line" aria-expanded={open} onClick={() => toggle(!open)}>
          <Icon name="sliders" />
          Workout setup <small>{c.duration} min</small>
          <Icon name="down" />
        </button>
        <div className="setup-fields">
          <Select
            label="Split"
            items={splits}
            value={c.split}
            change={(split) => set({ ...c, split: split as Config['split'] })}
          />
          <Select
            label="Goal"
            items={goals}
            value={c.goal}
            change={(goal) => set({ ...c, goal: goal as Config['goal'] })}
          />
          <Select
            label="Equipment"
            items={gear}
            value={c.equipment}
            change={(equipment) => set({ ...c, equipment: equipment as Config['equipment'] })}
          />
          <div className="field">
            <div className="line">
              Duration <small>min</small>
            </div>
            <div className="seg full">
              {minutes.map((duration) => (
                <button
                  key={duration}
                  aria-pressed={c.duration === duration}
                  onClick={() => set({ ...c, duration })}
                >
                  {duration}
                </button>
              ))}
            </div>
          </div>
          <Select
            label="Experience"
            items={levels}
            value={c.level}
            change={(level) => set({ ...c, level: level as Config['level'] })}
          />
          <Btn className="primary full" icon="shuffle" disabled={pending} onClick={submit}>
            Generate workout
          </Btn>
        </div>
      </div>
      <details className="card guide" open={false}>
        <summary>
          <Icon name="guide" />
          Rep guide
          <Icon name="down" />
        </summary>
        <p className="muted">{session.config.goal} · reps and rest</p>
        {Object.entries(guide[session.config.goal]).map(([k, [min, max, rest]]) => (
          <div key={k} className="line">
            <b>{k}</b>
            <span>
              {min}–{max} reps
            </span>
            <span>{rest}s</span>
          </div>
        ))}
        <p className="muted">
          RPE 8 means about two reps in reserve. The target is a guide. Log the effort you felt.
        </p>
      </details>
    </aside>
  )
}
