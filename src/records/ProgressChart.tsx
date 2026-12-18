import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useState, useEffect, useRef } from 'react'
import { type Result, scoreIn } from '../domain/records.ts'
import type { Unit } from '../domain/model.ts'
import { rounded, show } from '../domain/units.ts'
export function ProgressChart({ rows, u }: { rows: Result[]; u: Unit }) {
  const groups = Array.from(
    new Map(rows.filter((x) => !x.entry.excluded).map((x) => [x.group, x])).values(),
  )
  const [id, set] = useState(''),
    [width, size] = useState(0)
  const group = groups.find((r) => r.group === id) ?? groups[0]
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current!
    const observer = new ResizeObserver(([e]) => {
      if (e.contentRect.width > 0) size(Math.floor(e.contentRect.width))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const values = group
    ? rows
        .filter((x) => x.group === group.group && !x.entry.excluded)
        .map((r) => ({ date: r.date, value: rounded(scoreIn(r, u)) }))
    : []
  return (
    <div ref={host}>
      {group && (
        <div className="card pad">
          <h2>Progress</h2>
          <select aria-label="Chart exercise" value={group.group} onChange={(e) => set(e.target.value)}>
            {groups.map((r) => (
              <option key={r.group} value={r.group}>
                {r.lift.name} ·{' '}
                {r.metric === 'max' ? 'Est. 1RM (' + u + ')' : 'Reps at ' + show(r.entry.load, u)}
              </option>
            ))}
          </select>
          {values.length < 2 ? (
            <p className="muted">Log this lift again to compare performance.</p>
          ) : (
            width > 120 && (
              <LineChart
                width={width - 54}
                height={200}
                data={values}
                margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  tickFormatter={(d) => d.slice(5)}
                  minTickGap={24}
                />
                <YAxis
                  width={42}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  domain={['auto', 'auto']}
                />
                <Tooltip contentStyle={{ background: 'var(--card)', borderColor: 'var(--line)' }} />
                <Line
                  dataKey="value"
                  name={group.metric === 'max' ? 'Est. 1RM (' + u + ')' : 'Reps'}
                  stroke="var(--ink)"
                  strokeWidth={2.4}
                  isAnimationActive={false}
                  dot={{ r: 4, fill: 'var(--accent)' }}
                />
              </LineChart>
            )
          )}
        </div>
      )}
    </div>
  )
}
