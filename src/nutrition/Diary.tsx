import { useState } from 'react'
import { Btn, Modal } from '../ui/Navigation.tsx'
import { get, useApp } from '../state/store.ts'
import { dayLabel, today, uid } from '../domain/model.ts'
import {
  meals,
  validDate,
  currentTarget,
  labels,
  nutrients,
  shift,
  type Food,
  type Entry,
  type Meal,
  type Portion,
  type Planned,
} from './model.ts'
import { basisText, diaryDay, display, format, log, portion, sum } from './portions.ts'
import { save, remove } from './storage.ts'
import { FactsLine, Serving } from './FoodEditor.tsx'
import { FoodSearch } from './FoodSearch.tsx'
import { suggest } from './guidance.ts'

export function Diary({
  foods,
  day,
  setDay,
  targets,
  recipes,
}: {
  foods: Food[]
  day: string
  setDay: (s: string) => void
  targets: () => void
  recipes: () => void
}) {
  const n = useApp((s) => s.data.nutrition),
    pending = useApp((s) => s.pending)
  const [meal, select] = useState<Meal>('Breakfast'),
    [entry, edit] = useState<Entry>(),
    [open, toggle] = useState(false),
    [serving, pick] = useState<Portion>(),
    [date, move] = useState(day),
    [scheduled, schedule] = useState<Planned>()
  const { items, total, known, complete } = diaryDay(n, day)
  const t = currentTarget(n, day)
  const plans = n.plans.flatMap((p) =>
    p.items.filter((i) => i.date === day && !i.skip && !n.entries.some((e) => e.plan === i.id)),
  )
  function start(m: Meal, p?: Portion, e?: Entry, plan?: Planned) {
    select(m)
    edit(e)
    pick(p)
    move(day)
    schedule(plan)
    toggle(true)
  }
  const close = () => toggle(false)
  const add = (p: Portion) => {
    const data = get().data.nutrition
    void save(
      log(data, { ...p, id: entry?.id ?? uid(), date, meal, plan: scheduled?.id ?? entry?.plan }),
      entry ? 'Portion updated' : 'Portion logged',
      () => {
        close()
        setDay(date)
      },
    )
  }
  const suggested = suggest(foods, total, t)
  return (
    <>
      <div className="layout nf-diary">
        <div className="stack">
          <div className="card pad nf-dashboard">
            <div className="line">
              <div>
                <p className="overline">{day === today() ? 'Today' : dayLabel(day)}</p>
                <h2>Daily intake</h2>
              </div>
              <div className="nf-date">
                <Btn
                  aria-label="Previous day"
                  disabled={day <= '1900-01-01'}
                  onClick={() => setDay(shift(day, -1))}
                >
                  ‹
                </Btn>
                <input
                  aria-label="Diary date"
                  type="date"
                  max={today()}
                  value={day}
                  onChange={(e) => {
                    if (validDate(e.target.value) && e.target.value <= today())
                      setDay(e.target.value)
                  }}
                />
                <Btn
                  aria-label="Next day"
                  disabled={day >= today()}
                  onClick={() => setDay(shift(day, 1))}
                >
                  ›
                </Btn>
              </div>
            </div>
            <div className="nf-energy">
              <strong className="number">
                {display(total, 'kcal')} <em>kcal</em>
              </strong>
              {t?.values && (
                <span>
                  {total.gaps?.includes('kcal')
                    ? 'Partial energy'
                    : format(t.values.kcal - (total.values.kcal ?? 0), 0) + ' kcal left'}{' '}
                  · {format(t.values.kcal, 0)} target
                </span>
              )}
            </div>
            <div className="nf-macros">
              {nutrients.slice(1).map((k) => (
                <div key={k}>
                  <small>{labels[k]}</small>
                  <strong>{display(total, k)} g</strong>
                  {t?.values && (
                    <>
                      <progress
                        aria-label={labels[k]}
                        value={total.values[k] ?? 0}
                        max={Math.max(t.values[k], 1)}
                      />
                      <small>of {t.values[k]} g</small>
                    </>
                  )}
                </div>
              ))}
            </div>
            {!!total.gaps?.length && (
              <p className="notice">
                Incomplete · missing {total.gaps.map((k) => labels[k]).join(', ')}. A plus marks the
                known subtotal.
              </p>
            )}
          </div>
          <div className="line">
            <h2>Meals</h2>
            <Btn icon="plus" className="primary" onClick={() => start('Breakfast')}>
              Log food
            </Btn>
          </div>
          {meals.map((m) => {
            const rows = items.filter((e) => e.meal === m)
            return (
              <div key={m} className="card nf-meal">
                <div className="line">
                  <h3>{m}</h3>
                  <div className="actions">
                    {!!rows.length && <b>{display(sum(rows), 'kcal')} kcal</b>}
                    <Btn icon="plus" aria-label={'Add to ' + m} onClick={() => start(m)} />
                  </div>
                </div>
                {rows.map((e) => (
                  <button className="nf-result" key={e.id} onClick={() => start(m, e, e)}>
                    <b>
                      {e.food.source === 'Draft label' ? 'Draft · ' : ''}
                      {e.food.name} · {basisText(e)}
                    </b>
                    <FactsLine facts={portion(e)} />
                  </button>
                ))}
                {plans
                  .filter((i) => i.meal === m)
                  .map((i) => (
                    <button
                      className="nf-result"
                      key={i.id}
                      onClick={() => start(m, i, undefined, i)}
                    >
                      <small>Planned · confirm portion</small>
                      <b>
                        {i.food.name} · {basisText(i)}
                      </b>
                    </button>
                  ))}
              </div>
            )
          })}
        </div>
        <aside className="stack">
          <div className="card pad">
            <div className="line">
              <h2>{complete ? 'Day confirmed' : 'Day check'}</h2>
              <span className="nf-badge">{items.length} logged</span>
            </div>
            <p className="muted">
              {complete
                ? 'This day counts toward your weekly review. Editing a meal reopens it.'
                : known
                  ? 'Confirm when every meal, snack and drink is recorded.'
                  : 'Log complete portions to include this date in reviews.'}
            </p>
            <Btn
              className="primary"
              disabled={!known || pending}
              onClick={() =>
                void save(
                  {
                    ...n,
                    confirmed: complete
                      ? n.confirmed.filter((x) => x !== day)
                      : [...new Set([...n.confirmed, day])],
                  },
                  complete ? 'Day reopened' : 'Day confirmed',
                )
              }
            >
              {complete ? 'Reopen day' : 'Confirm complete day'}
            </Btn>
          </div>
          <div className="card pad">
            <h2>{t?.mode ?? 'Diary only'}</h2>
            <p className="muted">
              {t?.values
                ? t.goal + ' · ' + t.values.kcal + ' kcal per day'
                : 'Track portions without targets, or set a goal.'}
            </p>
            <Btn onClick={targets}>Nutrition targets</Btn>
            <Btn onClick={recipes}>Build a recipe</Btn>
          </div>
          {!!t?.values && (
            <div className="card pad">
              <h2>Meal ideas</h2>
              <p className="muted">
                {t.avoid
                  ? 'Automatic suggestions are off because ingredient safety cannot be confirmed.'
                  : total.gaps?.length
                    ? 'Complete the missing nutrients first.'
                    : suggested.length
                      ? 'Based on your remaining targets. Check labels and adjust the portion.'
                      : 'No suitable local matches for this budget.'}
              </p>
              {suggested.map((p) => (
                <button key={p.food.id} className="nf-result" onClick={() => start('Snack', p)}>
                  <b>{p.food.name}</b>
                  <span>
                    {basisText(p)} · {display(portion(p), 'kcal')} kcal
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
      {open && (
        <Modal title={entry ? 'Edit portion' : 'Log food'} onClose={close}>
          <div className="nf stack">
            <div className="pair">
              <label className="field">
                Meal
                <select value={meal} onChange={(e) => select(e.target.value as Meal)}>
                  {meals.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Date
                <input
                  type="date"
                  max={today()}
                  value={date}
                  onChange={(e) => {
                    if (validDate(e.target.value) && e.target.value <= today()) move(e.target.value)
                  }}
                />
              </label>
            </div>
            {serving ? (
              <Serving
                key={serving.food.id}
                initial={serving}
                label={entry ? 'Save portion' : 'Log portion'}
                done={add}
                back={() => pick(undefined)}
                extra={
                  entry ? (
                    <p className="muted">
                      Changes reopen the affected diary day. Other logged portions keep their
                      original values.
                    </p>
                  ) : undefined
                }
              />
            ) : (
              <FoodSearch
                foods={foods}
                pick={(food) => pick({ food, amount: food.batch ? food.basis / 2 : food.basis })}
              />
            )}
            {entry && (
              <Btn
                className="plain"
                onClick={() => {
                  if (confirm('Remove this portion and reopen the day?'))
                    void save(remove(n, 'entries', entry.id), 'Portion removed', close)
                }}
              >
                Remove portion
              </Btn>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
