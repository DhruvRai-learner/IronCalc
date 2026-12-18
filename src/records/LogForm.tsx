import { useState } from 'react'
import { useApp, get, commit, notify, setApp } from '../state/store.ts'
import { library, loadLabel } from '../data/exercises.ts'
import { type Lift, type Mode, uid, today } from '../domain/model.ts'
import { checkEntry } from '../domain/sets.ts'
import { maxFor } from '../domain/strength.ts'
import { results } from '../domain/records.ts'
import { insertManual } from '../storage/records.ts'
import { fmt } from '../domain/units.ts'
import { Btn } from '../ui/Navigation.tsx'
export function LogForm() {
  const { data, pending, filter } = useApp(),
    u = data.settings.unit
  const [id, choose] = useState(filter || 'bench-press'),
    [name, custom] = useState(''),
    [m, mode] = useState<Mode>('bar')
  const all = [...library, ...data.custom]
  const lift = all.find((l) => l.id === id),
    kind = lift?.mode ?? m
  const [w, weight] = useState(''),
    [r, reps] = useState('5'),
    [right, second] = useState('5'),
    [date, day] = useState(today()),
    [note, notes] = useState(''),
    [err, error] = useState('')
  const n = kind === 'single' ? Math.min(+r, +right) : +r
  const isRep = kind === 'body' || n > 15
  function submit() {
    const l: Lift = lift ?? {
      id: 'custom-' + uid(),
      name: name.trim(),
      mode: m,
      pattern: 'custom',
      role: 'Compound',
      muscle: 'Other',
    }
    if (!l.name || (!lift && all.some((t) => t.name.toLowerCase() === l.name.toLowerCase()))) {
      error('Choose the existing lift or enter a unique name.')
      return
    }
    const e = {
      id: uid(),
      load: { value: +w, unit: u },
      reps: +r,
      ...(kind === 'single' ? { right: +right } : {}),
      rpe: null,
      excluded: false,
      stamp: Date.now(),
      note: note.trim(),
    }
    const bad = checkEntry(e, kind, true)
    if (bad) {
      error(bad)
      return
    }
    const db = insertManual(get().data, { id: uid(), lift: l, date, entry: e })
    const recorded = results(db).rows.find((t) => t.id === e.id)!
    void commit(db, () => {
      choose(l.id)
      custom('')
      weight('')
      notes('')
      error('')
      setApp({ filter: l.id })
      notify(recorded.best ? 'New PR! ' + l.name : 'Lift logged')
    })
  }
  return (
    <form
      className="card pad"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <h2>Log a lift</h2>
      <label className="field">
        Exercise
        <select
          value={id}
          onChange={(e) => {
            choose(e.target.value)
            error('')
            weight('')
          }}
        >
          <option value="custom">+ Custom lift</option>
          {all.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {!lift && (
        <>
          <label className="field">
            Lift name
            <input required value={name} maxLength={90} onChange={(e) => custom(e.target.value)} />
          </label>
          <label className="field">
            Load type
            <select value={m} onChange={(e) => mode(e.target.value as Mode)}>
              <option value="bar">Total weight</option>
              <option value="pair">Dumbbells · per hand</option>
              <option value="single">Single arm</option>
              <option value="body">Bodyweight</option>
            </select>
          </label>
        </>
      )}
      <div className="pair">
        <label className="field">
          {loadLabel(kind)} ({u})
          <input
            type="number"
            required={kind !== 'body'}
            min="0"
            step="any"
            max="10000"
            placeholder={kind === 'body' ? '0' : '—'}
            inputMode="decimal"
            value={w}
            onChange={(e) => weight(e.target.value)}
          />
        </label>
        <label className="field">
          {kind === 'single' ? 'Left reps' : 'Reps'}
          <input
            type="number"
            min="1"
            max="999"
            required
            value={r}
            onChange={(e) => reps(e.target.value)}
          />
        </label>
      </div>
      {kind === 'single' && (
        <label className="field">
          Right reps
          <input
            type="number"
            min="1"
            max="999"
            required
            value={right}
            onChange={(e) => second(e.target.value)}
          />
        </label>
      )}
      <label className="field">
        Date
        <input type="date" required max={today()} value={date} onChange={(e) => day(e.target.value)} />
      </label>
      <label className="field">
        Note (optional)
        <input maxLength={500} value={note} onChange={(e) => notes(e.target.value)} />
      </label>
      <div className="line">
        <small>{isRep ? 'Rep attempt' : 'Estimated 1RM'}</small>
        <strong>{isRep ? n + ' reps' : +w > 0 && n > 0 ? fmt(maxFor(+w, n), 2) + ' ' + u : '—'}</strong>
      </div>
      {err && <p role="alert">{err}</p>}
      <Btn icon="plus" className="primary" type="submit" disabled={pending}>
        Save lift
      </Btn>
    </form>
  )
}
