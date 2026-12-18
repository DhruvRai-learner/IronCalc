import { useState } from 'react'
import { targetFor, type Formula } from '../domain/strength.ts'
import { nearest } from '../domain/plates.ts'
import type { Unit } from '../domain/model.ts'
import { fmt } from '../domain/units.ts'
import { Icon } from '../ui/Navigation.tsx'
export function LoadTable({
  max,
  target,
  bar,
  u,
  formula,
  choose,
}: {
  max: number
  target: number
  bar: number
  u: Unit
  formula: Formula
  choose: (v: number) => void
}) {
  const [warm, toggle] = useState(false)
  const rows = warm ? [0, 50, 70, 85, 100] : Array.from({ length: 12 }, (_, i) => i + 1)
  return (
    <div className="card pad">
      <div className="seg full">
        <button aria-pressed={!warm} onClick={() => toggle(false)}>
          Rep max
        </button>
        <button aria-pressed={warm} onClick={() => toggle(true)}>
          Warm-up ramp
        </button>
      </div>
      <p className="muted">
        {warm ? 'Percentages of the rounded working weight.' : 'Estimated maximum by rep count.'} Select
        a row to load the bar.
      </p>
      <div className="loadrow muted">
        <span>{warm ? 'Stage' : 'Reps'}</span>
        <span>Estimate</span>
        <span>On bar</span>
      </div>
      {rows.map((r) => {
        const raw = warm ? (r ? (target * r) / 100 : bar) : targetFor(max, r, formula)
        return (
          <button key={r} className="loadrow" onClick={() => choose(raw)}>
            <b>{warm ? (r ? r + '%' : 'Bar') : r}</b>
            <span>
              {fmt(raw, 2)} {u}
            </span>
            <strong>
              {fmt(Math.max(bar, nearest(raw, u)), 2)} {u} <Icon name="right" size={15} />
            </strong>
          </button>
        )
      })}
    </div>
  )
}
