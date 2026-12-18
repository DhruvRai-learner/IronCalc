import { useState } from 'react'
import { Btn } from '../ui/Navigation.tsx'
import { useApp, notify } from '../state/store.ts'
import { dayLabel, today, uid } from '../domain/model.ts'
import { kg as toKg } from '../domain/units.ts'
import {
  currentTarget,
  labels,
  nutrients,
  shift,
  validDate,
  type Weight,
  type Macros,
  type Target,
  type Review as ReviewLog,
} from './model.ts'
import { weeks, recommend } from './review.ts'
import { copy, download } from '../export/workout.ts'
import { report } from './reports.ts'
import { format } from './portions.ts'
import { save, remove, weigh } from './storage.ts'
import { TargetInputs } from './Targets.tsx'
import { reasonToHold } from './targets.ts'

function WeightTrend({ weights, now }: { weights: Weight[]; now: string }) {
  const start = shift(now, -27)
  const values = weights
    .filter((w) => w.date >= start && w.date <= now)
    .sort((a, b) => a.date.localeCompare(b.date))
  if (values.length < 2) return null
  const low = Math.min(...values.map((w) => w.kg)),
    high = Math.max(...values.map((w) => w.kg))
  const scale = Math.max(high - low, 1)
  const points = values.map((w) => ({
    ...w,
    x: 5 + (280 * (Date.parse(w.date) - Date.parse(start))) / (27 * 86400000),
    y: 41 - (64 * (w.kg - (low + high) / 2)) / scale,
  }))
  const first = values[0],
    last = values[values.length - 1]
  return (
    <div className="nf-inset">
      <b>Last 28 days · {values.length} weigh-ins</b>
      <p>
        {format(first.kg, 2)} → {format(last.kg, 2)} kg
      </p>
      <svg
        viewBox="0 0 290 82"
        role="img"
        aria-label={
          'Weight in kilograms. ' + values.map((w) => w.date + ' · ' + format(w.kg, 2)).join(', ')
        }
      >
        {[9, 41, 73].map((y) => (
          <line key={y} x1={0} x2={290} y1={y} y2={y} stroke="var(--line)" />
        ))}
        <polyline
          points={points.map((p) => p.x + ',' + p.y).join(' ')}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {points.map((p) => (
          <circle key={p.date} cx={p.x} cy={p.y} r={3.25} fill="var(--ink)">
            <title>
              {p.date} · {format(p.kg, 2)} kg
            </title>
          </circle>
        ))}
      </svg>
      <div className="line">
        <small>{dayLabel(start)}</small>
        <small>{dayLabel(now)}</small>
      </div>
    </div>
  )
}
export function Review({ openDay }: { openDay: (d: string) => void }) {
  const {
    data: { nutrition: n, settings },
    pending,
  } = useApp()
  const now = today(),
    t = currentTarget(n, now)
  const period = weeks(n, now),
    end = period[3].end
  const result = recommend(n, now, period)
  const [date, day] = useState(now),
    [input, change] = useState(''),
    [selected, set] = useState('')
  const [detail, show] = useState<boolean | null>(null)
  const [custom, edit] = useState<Macros | null>(null)
  const next = result.proposal ? (custom ?? result.proposal) : null
  const chosen = n.weights.find((w) => w.id === selected)
  const weight = toKg({ unit: settings.unit, value: +input })
  const prior = n.weights.find((w) => w.date === date)
  const data = detail === null ? '' : JSON.stringify(report(n, now, detail), null, 2)
  function decide(decision: string, values?: Macros, kg?: number) {
    const row: ReviewLog = {
      id: uid(),
      date: now,
      end,
      decision,
      before: t?.values ?? null,
      after: values ?? t?.values ?? null,
      weight: kg,
    }
    const targets =
      values && t
        ? [{ ...t, date: now, id: uid(), stamp: Date.now(), values } as Target, ...n.targets]
        : n.targets
    void save(
      { ...n, targets, checks: [row, ...n.checks] },
      'Decision saved',
      () => {
        edit(null)
        set('')
      },
      kg,
    )
  }
  return (
    <div className="layout">
      <div className="stack">
        <div className="card pad">
          <div className="line">
            <h2>Weekly check-in</h2>
            <span className="nf-badge">{period.filter((w) => w.qualifies).length} / 4 weeks</span>
          </div>
          <p>
            Four full weeks through {dayLabel(end)}. Each needs five complete food days and three
            weigh-in days.
          </p>
          {period.map((w) => (
            <details key={w.start} className="nf-week">
              <summary>
                <span>
                  {dayLabel(w.start)} · {w.qualifies ? 'Ready' : 'Incomplete'}
                </span>
                <small>
                  {w.foodDays} food · {w.weighDays} weight
                </small>
              </summary>
              <p>
                {format(w.averageKg)} kg average · {format(w.averages.kcal)} kcal per complete day
              </p>
              <p className="muted">
                {nutrients
                  .slice(1)
                  .map((k) => labels[k] + ' ' + format(w.averages[k]) + ' g')
                  .join(' · ')}
              </p>
              {w.days.map((d) => (
                <button key={d.date} className="nf-result" onClick={() => openDay(d.date)}>
                  {dayLabel(d.date)} ·{' '}
                  {d.complete
                    ? 'Confirmed'
                    : d.gaps?.length
                      ? 'Missing ' + d.gaps.map((k) => labels[k]).join(', ')
                      : d.logged
                        ? 'Review day'
                        : 'No meals'}{' '}
                  · {format(d.kg)} kg
                </button>
              ))}
            </details>
          ))}
          <div className="nf-inset">
            <h3>{next ? 'Review a change' : 'Keep current settings'}</h3>
            <p>{result.reason}</p>
            {result.rate !== null && <p>Trend · {result.rate} kg/week</p>}
            {result.maintenance !== null && (
              <p>Estimated maintenance · {result.maintenance} kcal/day</p>
            )}
            <small>
              Weight can shift with hydration. Four weeks and a rough energy conversion cannot
              measure your true needs.
            </small>
          </div>
          {next && t?.values && t.profile && (
            <>
              <div className="nf-inset">
                {nutrients.map((k) => (
                  <p key={k}>
                    {labels[k]} · {t.values![k]} → {next[k]} {k === 'kcal' ? 'kcal' : 'g'}
                  </p>
                ))}
              </div>
              <TargetInputs values={next} change={edit} />
              {reasonToHold(t.profile, t.goal, next) && (
                <p role="alert">{reasonToHold(t.profile, t.goal, next)}</p>
              )}
              <div className="actions">
                <Btn
                  disabled={pending || !!reasonToHold(t.profile, t.goal, next)}
                  className="primary"
                  onClick={() => decide(custom ? 'Modified' : 'Accepted', next)}
                >
                  Approve change
                </Btn>
                <Btn onClick={() => decide('Declined')}>Decline</Btn>
              </div>
            </>
          )}
          <details>
            <summary>How the review works</summary>
            <p>{report(n, now, false).rule}</p>
            <p>{report(n, now, true).rules}</p>
          </details>
          {!next &&
            !n.checks.some(
              (c) => !c.archived && c.end === end && c.decision !== 'Strength weight',
            ) && <Btn onClick={() => decide('Reviewed')}>Save check-in</Btn>}
        </div>
        <div className="card pad">
          <h2>Review with Codex</h2>
          <p>
            Preview before sharing. Both reports omit food names, notes, recipes and workouts.
            Detailed reports include daily weights and totals.
          </p>
          <div className="actions">
            <Btn onClick={() => show(false)}>Summary</Btn>
            <Btn onClick={() => show(true)}>Detailed report</Btn>
          </div>
          {detail !== null && (
            <>
              <textarea aria-label="Report preview" rows={10} readOnly value={data} />
              <div className="actions">
                <Btn onClick={() => void copy(data, notify)}>Copy report</Btn>
                <Btn
                  onClick={() =>
                    download(data, 'ironcalc-review-' + now + '.json', 'application/json')
                  }
                >
                  Download JSON
                </Btn>
                <Btn onClick={() => show(null)}>Close</Btn>
              </div>
            </>
          )}
        </div>
      </div>
      <aside className="stack">
        <div className="card pad">
          <h2>Weigh-ins</h2>
          <label className="field">
            Weigh-in date
            <input type="date" value={date} max={now} onChange={(e) => day(e.target.value)} />
          </label>
          <label className="field">
            Weight ({settings.unit})
            <input
              type="number"
              step="any"
              value={input}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          {prior && <p>Existing entry · {format(prior.kg, 2)} kg</p>}
          <Btn
            disabled={
              !validDate(date) ||
              date > now ||
              !Number.isFinite(weight) ||
              weight <= 0 ||
              weight >= 2000 ||
              pending
            }
            className="primary"
            onClick={() =>
              void save(weigh(n, date, weight), 'Weigh-in saved', () => {
                change('')
                edit(null)
              })
            }
          >
            {prior ? 'Update weigh-in' : 'Save weigh-in'}
          </Btn>
          <WeightTrend weights={n.weights} now={now} />
          <details>
            <summary>Weight history · {n.weights.length}</summary>
            {[...n.weights]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((w) => (
                <div className="line" key={w.id}>
                  <button
                    onClick={() => {
                      day(w.date)
                      change(
                        String(
                          settings.unit === 'kg'
                            ? w.kg
                            : Math.round((w.kg / 0.45359237) * 100) / 100,
                        ),
                      )
                    }}
                  >
                    {w.date} · {format(w.kg, 2)} kg
                  </button>
                  <Btn
                    aria-label={'Remove ' + w.date}
                    icon="close"
                    onClick={() => {
                      if (confirm('Remove this weigh-in?'))
                        void save(remove(n, 'weights', w.id), 'Removed', () => edit(null))
                    }}
                  />
                </div>
              ))}
          </details>
        </div>
        <div className="card pad">
          <h2>Strength ratios</h2>
          <p>
            Current setting ·{' '}
            {settings.weight ? settings.weight.value + ' ' + settings.weight.unit : 'Unset'}
          </p>
          <label className="field">
            Dated weigh-in
            <select value={selected} onChange={(e) => set(e.target.value)}>
              <option value="">Choose a weight</option>
              {n.weights.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.date} · {format(w.kg, 2)} kg
                </option>
              ))}
            </select>
          </label>
          <p className="muted">
            This updates relative strength for every analysis. Your saved lifts stay unchanged.
          </p>
          <Btn
            disabled={!chosen || pending}
            onClick={() => {
              if (chosen) decide('Strength weight', undefined, chosen.kg)
            }}
          >
            Approve strength weight
          </Btn>
        </div>
        {!!n.checks.length && (
          <div className="card pad">
            <h2>Check-in history</h2>
            {n.checks.map((c) => (
              <div key={c.id}>
                <b>
                  {c.archived ? 'Restored · ' : ''}
                  {c.date} · {c.decision}
                </b>
                <p>
                  {c.weight
                    ? format(c.weight, 2) + ' kg'
                    : c.after
                      ? c.after.kcal + ' kcal'
                      : 'No target'}
                </p>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}
