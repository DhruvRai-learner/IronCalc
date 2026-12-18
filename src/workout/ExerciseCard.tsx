import { useEffect, useState } from 'react'
import { Btn, Icon } from '../ui/Navigation.tsx'
import { SetEditor } from './SetEditor.tsx'
import { ExerciseDemo } from './ExerciseDemo.tsx'
import { type Session, type Slot } from '../domain/model.ts'
import { completed } from '../domain/sets.ts'
import { swaps } from '../domain/generate.ts'
import { updateSlot, swapSlot } from '../domain/session.ts'
import { loadLabel } from '../data/exercises.ts'
import { convert, rounded, show } from '../domain/units.ts'
import { useApp, save, loadLift, notify, setApp } from '../state/store.ts'
import { rest } from '../timer/RestTimer.tsx'
export function Equipment({ mode, id }: { mode: Slot['lift']['mode']; id: string }) {
  if (mode === 'body' || mode === 'machine') return null
  const db = mode !== 'bar'
  const steel = id + '-steel',
    rubber = id + '-rubber',
    grid = id + '-grid'
  function disc(x: number, r: number, w: number) {
    const rx = r * 0.48
    return (
      <g key={x}>
        <path
          d={
            'M' +
            x +
            ' ' +
            -r +
            'h' +
            w +
            'a' +
            rx +
            ' ' +
            r +
            ' 0 0 1 0 ' +
            2 * r +
            'h-' +
            w +
            'a' +
            rx +
            ' ' +
            r +
            ' 0 0 1 0 -' +
            2 * r
          }
          fill={'url(#' + rubber + ')'}
          stroke="#1c1d1c"
          strokeWidth="1.1"
        />
        <ellipse cx={x + w} rx={rx} ry={r} fill="#30302e" stroke="#141412" strokeWidth="1.1" />
        <ellipse cx={x + w} rx={rx - 2} ry={r - 3} fill="none" stroke="#777572" strokeWidth=".8" />
        <ellipse
          cx={x + w}
          rx={rx * 0.75}
          ry={r * 0.76}
          fill="#21211f"
          stroke="#121211"
          strokeWidth="2"
        />
        <ellipse cx={x + w} rx={rx * 0.73} ry={r * 0.74} fill="none" stroke="#63625f" strokeWidth=".7" />
        <ellipse
          cx={x + w}
          rx={rx * 0.47}
          ry={r * 0.47}
          fill="#333331"
          stroke="#141414"
          strokeWidth="1"
        />
        <ellipse cx={x + w} rx="5" ry="10" fill="#adaba6" stroke="#141414" strokeWidth="1" />
        <path
          d={'M' + (x + w - 5) + ' ' + -r * 0.51 + 'l6 -2m-2 ' + r * 1.09 + 'l6 -2'}
          stroke="#adaea9"
          strokeWidth="1"
        />
      </g>
    )
  }
  return (
    <svg className="equipment" viewBox="0 0 255 145" aria-hidden>
      <defs>
        <linearGradient id={steel} x2="0" y2="1">
          <stop stopColor="#6e6e6b" />
          <stop offset=".25" stopColor="#efefec" />
          <stop offset=".46" stopColor="#a4a5a1" />
          <stop offset=".73" stopColor="#e2e1de" />
          <stop offset="1" stopColor="#72716d" />
        </linearGradient>
        <linearGradient id={rubber} x2="0" y2="1">
          <stop stopColor="#1d1c1b" />
          <stop offset=".14" stopColor="#5a5a55" />
          <stop offset=".39" stopColor="#333332" />
          <stop offset=".72" stopColor="#1b1b19" />
          <stop offset="1" stopColor="#383735" />
        </linearGradient>
        <pattern id={grid} patternUnits="userSpaceOnUse" width="12" height="12">
          <circle cx="6" cy="6" r=".8" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="255" height="145" fill={'url(#' + grid + ')'} opacity=".21" />
      <g transform={'translate(127 72) rotate(-17) scale(' + (db ? 1.12 : 1) + ')'}>
        <path d="M-129 0H128" stroke="currentColor" strokeDasharray="5 4" opacity=".45" />
        <rect
          x={db ? -84 : -117}
          y="-7"
          width="44"
          height="14"
          fill={'url(#' + steel + ')'}
          stroke="#525351"
        />
        {db ? [-73, -58].map((x) => disc(x, 32, 14)) : [-94, -81].map((x) => disc(x, 36, 12))}
        <rect
          x={db ? -44 : -68}
          y={db ? -6 : -4.5}
          width="150"
          height={db ? 12 : 9}
          fill={'url(#' + steel + ')'}
          stroke="#525351"
        />
        {Array.from({ length: db ? 27 : 41 }, (_, i) => (
          <path
            key={i}
            d={'M' + ((db ? -31 : -50) + i * 2.4) + ' -3l-2 6'}
            stroke="#777"
            strokeWidth=".7"
          />
        ))}
        <rect
          x={db ? 30 : 58}
          y="-8"
          width="12"
          height="16"
          rx="1"
          fill={'url(#' + steel + ')'}
          stroke="#525351"
        />
        {db ? [39, 55].map((x) => disc(x, 37, 16)) : [69, 84].map((x) => disc(x, 44, 14))}
        <rect
          x={db ? 71 : 98}
          y="-7"
          width={db ? 10 : 22}
          height="14"
          fill={'url(#' + steel + ')'}
          stroke="#373735"
        />
        <ellipse cx={db ? 81 : 120} rx="3.4" ry="7" fill="#c4c3bb" stroke="#41413f" />
        <ellipse cx={db ? 81 : 120} rx="2" ry="4.8" fill="#333" />
      </g>
    </svg>
  )
}
export function ExerciseCard({ s, x, num }: { s: Session; x: Slot; num: number }) {
  const u = useApp((st) => st.data.settings.unit),
    [edit, setEdit] = useState(-1)
  const rows = completed(x),
    alternatives = swaps(x, s),
    mode = x.lift.mode
  function swap() {
    if (rows.length || !alternatives.length) return
    const lift = alternatives[0]
    void save(swapSlot(s, x, lift), () => {
      setEdit(-1)
      setDraft('')
      notify('Swapped to ' + lift.name)
    })
  }
  const seed = x.working ? String(rounded(convert(x.working, u), 3)) : ''
  const [draft, setDraft] = useState(seed)
  useEffect(() => setDraft(seed), [seed])
  const total = x.sets * x.target * (mode === 'single' ? 2 : 1)
  function weight() {
    if (draft === seed) return
    if (draft !== '' && (+draft > 10000 || +draft < 0 || (+draft === 0 && mode !== 'body'))) {
      notify('Check the working weight')
      setDraft(seed)
      return
    }
    void save(updateSlot(s, { ...x, working: draft === '' ? null : { unit: u, value: +draft } }))
  }
  return (
    <article className="card exercise">
      <div className="exercise-top">
        <ExerciseDemo key={x.lift.id} lift={x.lift} num={num} />
        <div className="grow">
          <h3>{x.lift.name}</h3>
          <div className="metadata">
            <span>{x.lift.role}</span>
            <span>{x.lift.muscle}</span>
          </div>
        </div>
        <button className="restchip" title="Start rest" onClick={() => rest(x.rest)}>
          <Icon name="timer" size={16} />
          {x.rest}s
        </button>
      </div>
      <div className="prescription">
        <strong>
          {x.sets} × {x.target}
        </strong>
        <span>
          {total} reps{mode === 'single' ? ' total' : ''}
        </span>
        <i />
        <span>RPE {x.rpe}</span>
        <span>{10 - x.rpe} RIR</span>
      </div>
      <div className="track">
        <label className="field">
          {loadLabel(mode)}
          <span className="weightbox">
            <input
              aria-label={x.lift.name + ' working weight'}
              type="number"
              step="any"
              min="0"
              max="10000"
              placeholder={mode === 'body' ? '0' : '—'}
              inputMode="decimal"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={weight}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
            <span>{u}</span>
          </span>
        </label>
        <div className="field">
          <span>Sets</span>
          <div className="pills">
            {x.log.map((e, i) => (
              <button
                key={i}
                aria-expanded={edit === i}
                aria-label={
                  'S' + (i + 1) + ' · ' + (e ? 'Edit' : 'Log') + ' ' + x.lift.name + ' set ' + (i + 1)
                }
                className={e ? 'checked' : ''}
                onClick={() => setEdit(edit === i ? -1 : i)}
              >
                {e && <Icon name="check" size={14} />}S{i + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
      {edit !== -1 && (
        <SetEditor
          key={edit}
          s={s}
          x={draft !== seed && +draft > 0 ? { ...x, working: { value: +draft, unit: u } } : x}
          index={edit}
          done={() => setEdit(-1)}
        />
      )}
      {!!rows.length && (
        <div className="logged">
          {x.log.map(
            (e, i) =>
              e && (
                <button key={e.id} onClick={() => setEdit(i)}>
                  S{i + 1} · {show(e.load, u)} × {e.reps}
                  {e.right ? ' / ' + e.right : ''} · RPE {e.rpe}
                  {e.excluded ? ' · Excluded' : ''}
                </button>
              ),
          )}
        </div>
      )}
      <div className="card-actions">
        <Btn
          className="plain"
          icon="swap"
          disabled={!alternatives.length || !!rows.length}
          title={
            rows.length
              ? 'Completed sets keep their exercise'
              : !alternatives.length
                ? 'No matches for this equipment'
                : 'Swap exercise'
          }
          onClick={swap}
        >
          Swap
        </Btn>
        <Btn className="plain" icon="Load" onClick={() => loadLift(x.lift, x.target, rows.at(-1))}>
          Calc load
        </Btn>
        <Btn
          className="plain"
          icon="Records"
          onClick={() => {
            if (rows.length) setApp({ page: 'Records', filter: x.lift.id })
            else {
              setEdit(0)
              notify('Save a completed set to check for a PR')
            }
          }}
        >
          {rows.length ? 'View PRs' : 'Log PR'}
        </Btn>
      </div>
    </article>
  )
}
