import { useState } from 'react'
import { useApp } from '../state/store.ts'
import { Btn } from '../ui/Navigation.tsx'
import { today, uid } from '../domain/model.ts'
import {
  currentTarget,
  nutrients,
  labels,
  type Goal,
  type Macros,
  type Mode,
  type Target,
  type Profile,
} from './model.ts'
import {
  activityNames,
  activities,
  initialTarget,
  estimate,
  resting,
  reasonToHold,
} from './targets.ts'
import { save } from './storage.ts'
import { validTarget } from '../backup/nutrition.ts'

export function TargetInputs({ values, change }: { values: Macros; change: (v: Macros) => void }) {
  return (
    <div className="pair">
      {nutrients.map((k) => (
        <label className="field" key={k}>
          {labels[k]} ({k === 'kcal' ? 'kcal' : 'g'})
          <input
            type="number"
            min="0"
            max="100000"
            step="any"
            value={Number.isFinite(values[k]) ? values[k] : ''}
            onFocus={(e) => e.target.select()}
            onChange={(e) =>
              change({ ...values, [k]: e.target.value === '' ? NaN : +e.target.value })
            }
          />
        </label>
      ))}
    </div>
  )
}
export function Targets({ done }: { done: () => void }) {
  const {
    data: { nutrition: n },
    pending,
  } = useApp()
  const [draft, load] = useState<Target | undefined>(() => currentTarget(n, today()))
  const [mode, setMode] = useState<Mode>(draft?.mode ?? 'Diary only'),
    [goal, setGoal] = useState<Goal>(draft?.goal ?? 'Maintain')
  const [profile, set] = useState<Profile>(
    draft?.profile ?? { height: 0, kg: 0, age: 0, sex: 'Female', activity: 1.375 },
  )
  const [diet, choose] = useState(draft?.diet || 'Any'),
    [avoid, exclude] = useState(draft?.avoid || '')
  const [consent, allow] = useState(false),
    [override, edit] = useState<Macros | null>(draft?.values ?? null)
  const guided = mode === 'Guided'
  const calculated = guided && consent ? initialTarget(profile, goal) : null
  const values =
    mode === 'Diary only'
      ? null
      : (override ?? calculated ?? { kcal: NaN, protein: NaN, carbs: NaN, fat: NaN })
  function update(p: Partial<Profile>) {
    set({ ...profile, ...p })
    edit(null)
  }
  const target: Target = {
    id: 'draft',
    stamp: 0,
    date: today(),
    mode,
    goal,
    diet,
    avoid: avoid.trim(),
    values,
    ...(guided ? { profile } : {}),
  }
  const ready =
    validTarget(target) &&
    (!guided || !!(consent && calculated && values && !reasonToHold(profile, goal, values)))
  function useSaved(t: Target) {
    load(t)
    setMode(t.mode)
    setGoal(t.goal)
    choose(t.diet)
    exclude(t.avoid)
    edit(t.values)
    allow(false)
    if (t.profile) set(t.profile)
  }
  return (
    <div className="layout">
      <div className="card pad">
        <h2>Nutrition targets</h2>
        <div className="seg full">
          {(['Diary only', 'Manual', 'Guided'] as Mode[]).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m)
                edit(null)
                allow(false)
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <p className="muted">
          {guided
            ? 'Estimate daily needs for generally healthy adult lifters. Every change requires your approval.'
            : mode === 'Manual'
              ? 'Set your own daily calories and macros. Automatic adjustments stay off.'
              : 'Log meals without a target. You can change modes without losing your history.'}
        </p>
        {mode !== 'Diary only' && (
          <label className="field">
            Weight goal
            <select
              value={goal}
              onChange={(e) => {
                setGoal(e.target.value as Goal)
                if (guided) edit(null)
              }}
            >
              {['Maintain', 'Gain', 'Lose'].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        )}
        {guided && (
          <>
            <label className="switch">
              I am 19–78, generally healthy, not pregnant or breastfeeding, and do not need
              specialist care for nutrition or disordered eating.
              <input type="checkbox" checked={consent} onChange={() => allow(!consent)} />
            </label>
            <p className="muted">
              If this does not apply, use diary mode or follow your clinician’s targets. Estimates
              are approximate.
            </p>
            {consent && (
              <>
                <div className="pair">
                  {(['age', 'height', 'kg'] as const).map((k, i) => (
                    <label className="field" key={k}>
                      {['Age (years)', 'Height (cm)', 'Bodyweight (kg)'][i]}
                      <input
                        type="number"
                        step="any"
                        value={profile[k] || ''}
                        onChange={(e) => update({ [k]: +e.target.value })}
                      />
                    </label>
                  ))}
                  <label className="field">
                    Mifflin equation
                    <select
                      value={profile.sex}
                      onChange={(e) => update({ sex: e.target.value as Profile['sex'] })}
                    >
                      <option>Female</option>
                      <option>Male</option>
                    </select>
                  </label>
                </div>
                <label className="field">
                  Usual activity including training
                  <select
                    value={profile.activity}
                    onChange={(e) => update({ activity: +e.target.value })}
                  >
                    {activities.map((a, i) => (
                      <option key={a} value={a}>
                        {activityNames[i]} · ×{a}
                      </option>
                    ))}
                  </select>
                </label>
                {calculated ? (
                  <div className="nf-inset">
                    <b>Resting estimate · {resting(profile)} kcal</b>
                    <p>Daily maintenance · {estimate(profile)} kcal</p>
                    <p>Starting target · {calculated.kcal} kcal</p>
                    <small>
                      Mifflin–St Jeor × activity. Includes training. Initial macros use 1.6 g
                      protein/kg, 30% energy from fat and the balance from carbs. These are editable
                      starting assumptions.
                    </small>
                  </div>
                ) : (
                  <p>
                    Enter your measurements. Guided estimates stay off outside the supported range.
                  </p>
                )}
              </>
            )}
          </>
        )}
        {values && (!guided || calculated) && (
          <>
            <TargetInputs values={values} change={edit} />
            {guided && override && <Btn onClick={() => edit(null)}>Use calculated values</Btn>}
            {Math.abs(values.kcal - (4 * values.protein + 4 * values.carbs + 9 * values.fat)) >
              80 && (
              <p className="notice">
                Your macros and calorie target differ by more than 80 kcal using 4/4/9. Check the
                numbers before applying.
              </p>
            )}
          </>
        )}
        <label className="field">
          Food preference
          <select value={diet} onChange={(e) => choose(e.target.value)}>
            <option>Any</option>
            <option>Vegetarian</option>
            <option>Vegan</option>
          </select>
        </label>
        <label className="field">
          Allergies and exclusions
          <input
            maxLength={300}
            value={avoid}
            placeholder="Optional"
            onChange={(e) => exclude(e.target.value)}
          />
        </label>
        <small>
          Any listed restriction disables automatic suggestions. Always check ingredients and
          cross-contact information.
        </small>
        <Btn
          className="primary"
          disabled={!ready || pending}
          onClick={() =>
            void save(
              { ...n, targets: [{ ...target, id: uid(), stamp: Date.now() }, ...n.targets] },
              'Targets updated',
              done,
            )
          }
        >
          {values ? 'Approve targets from today' : 'Use diary only'}
        </Btn>
      </div>
      <aside className="card pad">
        <h2>Target history</h2>
        <p>Reopen a target as a draft. Saving changes today and future dates only.</p>
        {n.targets.map((t) => (
          <button className="nf-result" key={t.id} onClick={() => useSaved(t)}>
            <b>
              {t.date} · {t.mode}
            </b>
            <small>
              {t.archived ? 'Restored · ' : ''}
              {t.values ? t.goal + ' · ' + t.values.kcal + ' kcal' : 'No targets'}
            </small>
          </button>
        ))}
      </aside>
    </div>
  )
}
