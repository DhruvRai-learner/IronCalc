import { useState } from 'react'
import { get, useApp } from '../state/store.ts'
import { Btn } from '../ui/Navigation.tsx'
import { today } from '../domain/model.ts'
import { parsePlan } from './exchange.ts'
import { importSelected, shopping, editPlan } from './plans.ts'
import { remove, save } from './storage.ts'
import { type Planned, type Plan, positive } from './model.ts'
import { basisText, format } from './portions.ts'
import { FactsLine } from './FoodEditor.tsx'
import { prepared } from './recipes.ts'
import example from '../../docs/sample-meal-plan.json?raw'
function Schedule({ plan, log }: { plan: Plan; log: (i: Planned) => void }) {
  const n = useApp((s) => s.data.nutrition)
  function update(fn: (p: Plan) => Plan) {
    void save(editPlan(get().data.nutrition, plan.id, fn), 'Plan updated')
  }
  function change(i: Planned, patch: Partial<Planned>) {
    update((p) => ({
      ...p,
      checked: [],
      items: p.items.map((x) => (x.id === i.id ? { ...x, ...patch } : x)),
    }))
  }
  const list = shopping(plan.items)
  return (
    <div className="card pad">
      <h2>{plan.name}</h2>
      {plan.items.map((i) => {
        const logged = n.entries.find((e) => e.plan === i.id)
        return (
          <div className="nf-inset" key={i.id}>
            <small>
              {i.date} · {i.meal}
            </small>
            <h3>{i.food.name}</h3>
            <p>
              {basisText(i)} planned
              {logged ? ' · Logged ' + basisText(logged) : i.skip ? ' · Skipped' : ''}
            </p>
            {!logged && (
              <div className="actions">
                {!i.skip && (
                  <>
                    <Btn disabled={i.date > today()} onClick={() => log(i)}>
                      Log eaten
                    </Btn>
                    <Btn
                      onClick={() => {
                        const amount = Number(
                          prompt('Planned amount in ' + i.food.unit, String(i.amount)),
                        )
                        if (positive(amount)) change(i, { amount })
                      }}
                    >
                      Portion
                    </Btn>
                  </>
                )}
                <Btn onClick={() => change(i, { skip: !i.skip })}>
                  {i.skip ? 'Restore meal' : 'Skip'}
                </Btn>
              </div>
            )}
          </div>
        )
      })}
      <details>
        <summary>Grocery list · {list.length} items</summary>
        <p className="muted">For planned portions, excluding skipped meals.</p>
        {list.map(([k, g]) => (
          <label className="switch" key={k}>
            {g.name} · {format(g.amount, 2)} {g.unit}
            <input
              type="checkbox"
              checked={plan.checked.includes(k)}
              onChange={() =>
                update((p) => ({
                  ...p,
                  checked: p.checked.includes(k)
                    ? p.checked.filter((x) => x !== k)
                    : [...p.checked, k],
                }))
              }
            />
          </label>
        ))}
      </details>
      <Btn
        onClick={() => {
          if (confirm('Remove this schedule? Logged meals stay in the diary.'))
            void save(remove(n, 'plans', plan.id), 'Schedule removed')
        }}
      >
        Remove schedule
      </Btn>
    </div>
  )
}
export function Plans({ log }: { log: (i: Planned) => void }) {
  const {
    data: { nutrition: n },
    pending,
  } = useApp()
  const [raw, set] = useState(''),
    [start, date] = useState(today()),
    [selected, select] = useState<string[]>(),
    [err, error] = useState('')
  let preview
  try {
    if (raw) preview = parsePlan(raw, start)
  } catch {}
  const ready = preview
  function previewFile(s: string) {
    set(s)
    select(undefined)
    error('')
  }
  const ids = selected ?? ready?.recipes.map((r) => r.id) ?? []
  function apply(full: boolean) {
    if (!ready) return
    const next = importSelected(n, ready, full ? ready.recipes.map((r) => r.id) : ids, full)
    if (next.plans.length === n.plans.length && next.recipes.length === n.recipes.length) {
      error('No new items. Matching IDs are already saved or were removed.')
      return
    }
    void save(next, 'Plan imported', () => previewFile(''))
  }
  return (
    <div className="layout">
      <div className="stack">
        <div className="card pad">
          <h2>Import a meal plan</h2>
          <p className="muted">
            Use an IronCalc meals JSON file from Codex. Preview it before adding anything. Only food
            you confirm counts.
          </p>
          <label className="field">
            Start date
            <input type="date" value={start} onChange={(e) => date(e.target.value)} />
          </label>
          <label className="field">
            Plan file
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                if (f.size > 1500000) {
                  previewFile('')
                  error('Choose a plan under 1.5 MB.')
                  return
                }
                try {
                  previewFile(await f.text())
                } catch {
                  error('Cannot open this file.')
                }
              }}
            />
          </label>
          <Btn onClick={() => previewFile(example)}>Preview sample week</Btn>
          {raw && !ready && <p role="alert">Invalid plan or start date. Nothing was imported.</p>}
          {err && <p role="alert">{err}</p>}
          {ready && (
            <>
              <h3>{ready.name}</h3>
              <p>
                Review ingredients and dietary restrictions. Existing templates keep local edits.
              </p>
              {ready.recipes.map((r) => (
                <div className="nf-inset" key={r.id}>
                  <label className="switch">
                    {r.name} · {r.yield} {r.unit}
                    <input
                      type="checkbox"
                      checked={ids.includes(r.id)}
                      onChange={() =>
                        select(ids.includes(r.id) ? ids.filter((x) => x !== r.id) : [...ids, r.id])
                      }
                    />
                  </label>
                  <p>{r.ingredients.map((p) => p.food.name + ' ' + basisText(p)).join(' · ')}</p>
                  <FactsLine facts={prepared(r)} />
                </div>
              ))}
              {ready.plan.items.map((i) => (
                <p key={i.id}>
                  {i.date} · {i.meal} · {i.food.name} · {basisText(i)}
                </p>
              ))}
              <div className="actions">
                <Btn disabled={pending || !ids.length} onClick={() => apply(false)}>
                  Save selected recipes
                </Btn>
                <Btn
                  disabled={pending || !ready.plan.items.length}
                  className="primary"
                  onClick={() => apply(true)}
                >
                  Import full schedule
                </Btn>
                <Btn onClick={() => previewFile('')}>Cancel</Btn>
              </div>
            </>
          )}
        </div>
      </div>
      <aside className="stack">
        {!n.plans.length && (
          <div className="card pad">
            <h2>Schedule & groceries</h2>
            <p>Imported schedules and shopping lists will be available offline here.</p>
          </div>
        )}
        {n.plans.map((p) => (
          <Schedule key={p.id} plan={p} log={log} />
        ))}
      </aside>
    </div>
  )
}
