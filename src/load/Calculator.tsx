import { useState, useRef } from 'react'
import { useApp, prefs } from '../state/store.ts'
import { convert, fmt, rounded } from '../domain/units.ts'
import { formulas, maxFor, targetFor, zone, type Formula } from '../domain/strength.ts'
import { type Load } from '../domain/model.ts'
import { bars, nearest } from '../domain/plates.ts'
import { library } from '../data/exercises.ts'
import { Select, Units } from '../ui/Navigation.tsx'
import { LoadTable } from './LoadTable.tsx'
import { PlateSleeve } from './PlateSleeve.tsx'
export function Calculator() {
  const {
    preset: p,
    data: {
      custom,
      settings: { unit: u, bar },
    },
  } = useApp()
  const [name, lift] = useState(p?.lift.name ?? 'Bench press'),
    [load, set] = useState<Load>(p?.entry?.load ?? { value: 60, unit: 'kg' })
  const [raw, change] = useState<string | null>(null),
    [reps, performed] = useState(String(Math.min(15, p?.entry?.reps ?? 8))),
    [target, goal] = useState(String(Math.min(15, p?.reps ?? 6)))
  const [rir, effort] = useState(Math.min(3, Math.max(0, 10 - (p?.entry?.rpe ?? 10)))),
    [formula, method] = useState<Formula>('Epley')
  const [row, select] = useState<{ key: string; value: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const value = convert(load, u)
  const valid =
    value > 0 && value <= 2500 && [+reps, +target].every((n) => Number.isInteger(n) && n >= 1 && n <= 15)
  const max = valid ? maxFor(value, +reps, formula, rir) : 0,
    work = valid ? targetFor(max, +target, formula) : 0,
    ready = nearest(work, u)
  const key = [value, reps, rir, formula, target, u, bar].join('/')
  const selected = row?.key === key ? row.value : work
  function edit(v: string) {
    set({ value: +v, unit: u })
    change(v)
    select(null)
  }
  const selectedLift = [...library, ...custom].find((l) => l.name === name)
  const compatible = !selectedLift || selectedLift.mode === 'bar'
  return (
    <>
      <div className="page-top">
        <div>
          <h1>Load calculator</h1>
          <p>Estimate a one-rep max and plan your next set.</p>
        </div>
        <Units />
      </div>
      <div className="layout load-layout">
        <aside className="card pad">
          <h2>Lift details</h2>
          <label className="field">
            Lift
            <input list="lifts" value={name} onChange={(e) => lift(e.target.value)} />
            <datalist id="lifts">
              {[...library, ...custom].map((l) => (
                <option key={l.id} value={l.name} />
              ))}
            </datalist>
          </label>
          <label className="field">
            Weight lifted ({u})
            <input
              type="number"
              min=".01"
              max="2500"
              step="any"
              inputMode="decimal"
              value={raw !== null && u === load.unit ? raw : rounded(value, 3)}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <input
            className="full"
            aria-label="Weight slider"
            type="range"
            min="0"
            max={Math.max(u === 'kg' ? 300 : 660, Math.ceil(value))}
            step="any"
            value={Number.isFinite(value) ? value : 0}
            onChange={(e) => edit(e.target.value)}
          />
          <div className="pair">
            <label className="field">
              Reps performed
              <input
                type="number"
                min="1"
                max="15"
                value={reps}
                onChange={(e) => performed(e.target.value)}
              />
            </label>
            <label className="field">
              Target reps
              <input
                type="number"
                min="1"
                max="15"
                value={target}
                onChange={(e) => goal(e.target.value)}
              />
            </label>
          </div>
          <Select
            label="Effort"
            value={String(10 - rir) + ' RPE · ' + rir + ' RIR'}
            items={[0, 0.5, 1, 1.5, 2, 2.5, 3].map((n) => 10 - n + ' RPE · ' + n + ' RIR')}
            change={(s) => effort(10 - parseFloat(s))}
          />
          <Select
            label="Formula"
            value={formula}
            items={formulas}
            change={(s) => method(s as Formula)}
          />
          <Select
            label="Bar weight"
            value={bar + ' ' + u}
            items={bars[u].map((n) => n + ' ' + u)}
            change={(s) => void prefs({ bar: parseInt(s) })}
          />
          <p className="muted">
            Official records always use completed reps. Calculator changes stay here.
          </p>
        </aside>
        <div className="stack">
          {!valid ? (
            <div className="card pad" role="alert">
              Enter a positive weight up to 2,500 {u} and 1–15 whole reps in both fields.
            </div>
          ) : (
            <>
              <div className="card pad">
                <div className="readouts">
                  <div>
                    <small>Estimated 1RM</small>
                    <strong>
                      {fmt(max, 2)} <em>{u}</em>
                    </strong>
                  </div>
                  <div>
                    <small>Target · {target} reps</small>
                    <strong>
                      {fmt(work, 2)} <em>{u}</em>
                    </strong>
                  </div>
                  <div>
                    <small>Nearest load</small>
                    <strong className="accent">
                      {fmt(ready, 2)} <em>{u}</em>
                    </strong>
                  </div>
                </div>
                <p>
                  {fmt((100 * work) / max)}% of 1RM · {zone(+target)}
                </p>
                {!compatible && (
                  <p className="muted">
                    This lift uses a different loading setup. The bar diagram is a separate barbell
                    equivalent.
                  </p>
                )}
                <div ref={ref} className="loader">
                  {row?.key === key && (
                    <button className="textbtn" onClick={() => select(null)}>
                      Return to target weight
                    </button>
                  )}
                  <PlateSleeve weight={selected} bar={bar} u={u} />
                </div>
              </div>
              <LoadTable
                max={max}
                target={ready}
                bar={bar}
                formula={formula}
                u={u}
                choose={(n) => {
                  select({ key, value: n })
                  ref.current?.scrollIntoView({ block: 'center' })
                }}
              />
            </>
          )}
        </div>
      </div>
    </>
  )
}
