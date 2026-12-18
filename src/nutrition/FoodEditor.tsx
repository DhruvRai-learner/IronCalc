import { useState } from 'react'
import { uid } from '../domain/model.ts'
import { Btn } from '../ui/Navigation.tsx'
import {
  nutrients,
  labels,
  replaceRow,
  type Portion,
  type Food,
  type Values,
  type Facts,
} from './model.ts'
import { validFood } from '../backup/nutrition.ts'
import { useApp } from '../state/store.ts'
import { save } from './storage.ts'
import { amountFor, portion, display, format } from './portions.ts'

export function FactsLine({ facts }: { facts: Facts }) {
  return (
    <div className="nf-facts">
      {nutrients.map((k) => (
        <span key={k} title={labels[k]}>
          {k !== 'kcal' ? labels[k] + ' ' : ''}
          <b>{display(facts, k)}</b>
          {facts.values[k] !== null ? (k === 'kcal' ? ' kcal' : ' g') : ''}
        </span>
      ))}
      {!!facts.gaps?.length && (
        <small>Incomplete · {facts.gaps.map((k) => labels[k]).join(', ')} missing or partial</small>
      )}
    </div>
  )
}
export function FoodEditor({
  food,
  name = '',
  barcode = '',
  done,
  cancel,
}: {
  food?: Food
  name?: string
  barcode?: string
  done: (f: Food) => void
  cancel: () => void
}) {
  const {
    data: { nutrition: n },
    pending,
  } = useApp()
  const [ms, set] = useState(food?.measures ?? [])
  const [err, error] = useState('')
  const [unit, change] = useState<Food['unit']>(food?.unit ?? 'g')
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const d = new FormData(e.currentTarget)
        const field = (k: string) => String(d.get(k) ?? '').trim()
        const values = Object.fromEntries(
          nutrients.map((k) => [k, field(k) === '' ? null : Number(field(k))]),
        ) as Values
        const code = field('barcode')
        const existing = food && n.foods.find((x) => x.id === food.id)
        const f: Food = {
          id: existing?.id ?? uid(),
          name: field('name'),
          values,
          unit,
          basis: +field('basis'),
          measures: ms,
          barcode: code,
          source: nutrients.every((k) => values[k] === null) ? 'Draft label' : 'My label',
          tags: field('tags'),
        }
        if (!validFood(f) || (code && !/^\d{8,14}$/.test(code)))
          return error(
            'Add a name and a positive basis. Each measure needs a unique name and positive amount. Use 8–14 digits for codes.',
          )
        if (code && n.foods.some((x) => x.barcode === code && x.id !== f.id))
          return error('This barcode is already saved. Find its existing food to edit it.')
        void save({ ...n, foods: replaceRow(n.foods, f) }, 'Food saved', () => done(f))
      }}
    >
      <h3>{food ? 'Edit label' : 'New food'}</h3>
      <label className="field">
        Food name
        <input required name="name" maxLength={210} defaultValue={food?.name ?? name} />
      </label>
      <div className="pair">
        <label className="field">
          Values per
          <input
            required
            type="number"
            name="basis"
            min=".001"
            step="any"
            defaultValue={food?.basis ?? 100}
          />
        </label>
        <label className="field">
          Unit
          <select value={unit} onChange={(e) => change(e.target.value as Food['unit'])}>
            {['g', 'ml', 'serving'].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">
        Enter the label values for this amount. Leave unknowns blank. A zero means confirmed zero.
        Leave all four blank to save a draft that will keep the day incomplete.
      </p>
      <div className="pair">
        {nutrients.map((k) => (
          <label className="field" key={k}>
            {labels[k]} ({k === 'kcal' ? 'kcal' : 'g'})
            <input
              type="number"
              name={k}
              min="0"
              max="100000"
              step="any"
              defaultValue={food?.values[k] ?? ''}
            />
          </label>
        ))}
      </div>
      <label className="field">
        Barcode (optional)
        <input name="barcode" inputMode="numeric" defaultValue={food?.barcode ?? barcode} />
      </label>
      <label className="field">
        Diet
        <select name="tags" defaultValue={food?.tags ?? ''}>
          <option value="">Unspecified</option>
          <option>Vegetarian</option>
          <option>Vegan</option>
        </select>
      </label>
      {ms.map((m, i) => (
        <div className="actions" key={i}>
          <label className="field grow">
            Measure
            <input
              required
              placeholder="katori"
              maxLength={60}
              value={m.name}
              onChange={(e) =>
                set(ms.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
              }
            />
          </label>
          <label className="field grow">
            {unit} per measure
            <input
              type="number"
              step="any"
              required
              min=".001"
              value={m.amount || ''}
              onChange={(e) =>
                set(ms.map((x, j) => (j === i ? { ...x, amount: +e.target.value } : x)))
              }
            />
          </label>
          <Btn
            aria-label="Delete measure"
            icon="close"
            onClick={() => set(ms.filter((_, j) => i !== j))}
          />
        </div>
      ))}
      <Btn icon="plus" onClick={() => set([...ms, { name: '', amount: 0 }])}>
        Add household measure
      </Btn>
      {err && <p role="alert">{err}</p>}
      <div className="actions">
        <Btn onClick={cancel}>Cancel</Btn>
        <Btn type="submit" className="primary grow" disabled={pending}>
          Save food
        </Btn>
      </div>
    </form>
  )
}
export function Serving({
  initial,
  label,
  done,
  back,
  extra,
}: {
  initial: Portion
  label: string
  done: (p: Portion) => void
  back?: () => void
  extra?: React.ReactNode
}) {
  const [food, set] = useState(initial.food)
  const [qty, input] = useState(String(initial.amount)),
    [unit, change] = useState<string>(food.unit)
  const [edit, editing] = useState(false),
    [remember, keep] = useState(false)
  const {
    data: { nutrition: n },
    pending,
  } = useApp()
  const [name, setName] = useState('katori'),
    [size, setSize] = useState('')
  const known = n.foods.find(
    (x) => x.id === food.id || (food.barcode && x.barcode === food.barcode),
  )
  const remote =
    !known && (food.source.startsWith('Open Food Facts') || food.source.startsWith('USDA online'))
  const recipe = food.id.startsWith('recipe:')
    ? n.recipes.find((r) => 'recipe:' + r.id === food.id)
    : undefined
  const batch = n.batches.find((r) => r.id === food.batch)
  const draft = food.source === 'Draft label'
  const custom = !!size
  let amount = 0
  const m = { name: name.trim(), amount: +size }
  const next = custom
    ? { ...food, measures: [...food.measures.filter((x) => x.name !== m.name), m] }
    : food
  try {
    amount = amountFor(next, +qty, custom ? m.name : unit)
  } catch {
    amount = 0
  }
  const valid =
    amount > 0 && validFood(next) && !(custom && (recipe || batch) && m.name === 'batch')
  if (edit)
    return (
      <FoodEditor
        food={food}
        done={(f) => {
          set(f)
          editing(false)
          change(f.unit)
          setSize('')
        }}
        cancel={() => editing(false)}
      />
    )
  return (
    <div className="stack">
      <div>
        <h3>{food.name}</h3>
        <p className="muted">
          {food.source} · per {food.basis} {food.unit}
        </p>
      </div>
      {food.source.startsWith('Open Food Facts') && (
        <p className="notice">
          Compare the label and confirm the basis, grams or ml, before saving.{' '}
          <a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">
            Open Food Facts
          </a>{' '}
          · ODbL
        </p>
      )}
      <FactsLine facts={food} />
      <div className="pair">
        <label className="field">
          Quantity
          <input
            type="number"
            min=".001"
            step="any"
            value={qty}
            onChange={(e) => input(e.target.value)}
          />
        </label>
        <label className="field">
          Measure
          <select
            value={custom ? '_custom' : unit}
            onChange={(e) => {
              change(e.target.value)
              setSize('')
              input('1')
            }}
          >
            <option>{food.unit}</option>
            {food.measures.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name} · {format(m.amount, 3)} {food.unit}
              </option>
            ))}
            <option value="_custom">Custom measure</option>
          </select>
        </label>
      </div>
      {unit === '_custom' && (
        <div className="pair">
          <label className="field">
            Measure name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
          <label className="field">
            {food.unit} per measure
            <input
              type="number"
              step="any"
              value={size}
              onChange={(e) => setSize(e.target.value)}
            />
          </label>
        </div>
      )}
      {valid ? (
        <div className="nf-inset">
          <b>
            Your portion · {format(amount, 3)} {food.unit}
          </b>
          <FactsLine facts={portion({ food: next, amount })} />
        </div>
      ) : (
        <p role="status">Enter a positive quantity and a known measure.</p>
      )}
      {extra}
      {!food.batch && !recipe && (
        <div className="actions">
          <Btn icon="edit" onClick={() => editing(true)}>
            Edit label
          </Btn>
          {!known && !remote && !custom && (
            <label className="switch">
              Save to my foods
              <input type="checkbox" checked={remember} onChange={() => keep(!remember)} />
            </label>
          )}
        </div>
      )}
      {remote && <p className="muted">This match will also be saved for offline use.</p>}
      <div className="actions">
        {back && <Btn onClick={back}>Back</Btn>}
        <Btn
          className="primary grow"
          disabled={!valid || pending}
          onClick={() => {
            if (custom && (recipe || batch)) {
              const measured = {
                ...next,
                measures: next.measures.filter((x) => x.name !== 'batch'),
              }
              const rememberMeasure = <T extends { measures?: Food['measures'] }>(r: T) => ({
                ...r,
                measures: measured.measures,
              })
              const data = recipe
                ? { ...n, recipes: replaceRow(n.recipes, rememberMeasure(recipe)) }
                : { ...n, batches: replaceRow(n.batches, rememberMeasure(batch!)) }
              void save(data, 'Measure saved', () => done({ food: next, amount }))
              return
            }
            const f = custom && !food.batch && !known ? { ...next, id: uid() } : next
            if ((custom || remember || remote) && !food.batch) {
              const stored = known ? { ...known, measures: next.measures } : f
              void save({ ...n, foods: replaceRow(n.foods, stored) }, 'Food saved', () =>
                done({ food: f, amount }),
              )
            } else done({ food: f, amount })
          }}
        >
          {draft && label === 'Log portion' ? 'Save draft portion' : label}
        </Btn>
      </div>
    </div>
  )
}
