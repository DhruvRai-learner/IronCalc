import { useState } from 'react'
import { useApp, get } from '../state/store.ts'
import { Btn, Modal } from '../ui/Navigation.tsx'
import { uid, today } from '../domain/model.ts'
import { replaceRow, type Food, type Portion, type Recipe, type Batch } from './model.ts'
import { validRecipe } from '../backup/nutrition.ts'
import { prepared } from './recipes.ts'
import { basisText, sum } from './portions.ts'
import { save, remove } from './storage.ts'
import { FoodSearch } from './FoodSearch.tsx'
import { FactsLine, Serving } from './FoodEditor.tsx'

function Builder({
  recipe,
  batch,
  foods,
  close,
}: {
  recipe: Recipe
  batch: boolean
  foods: Food[]
  close: () => void
}) {
  const [r, set] = useState<Recipe>(recipe),
    [date, select] = useState(today())
  const [editing, edit] = useState<number | null>(null),
    [current, pick] = useState<Portion>()
  const pending = useApp((s) => s.pending)
  const ok = validRecipe(r) && !!date && date <= today()
  function submit() {
    const n = get().data.nutrition
    if (batch) {
      const item: Batch = { ...r, id: uid(), template: recipe.id, date }
      void save({ ...n, batches: [item, ...n.batches] }, 'Batch saved', close)
    } else void save({ ...n, recipes: replaceRow(n.recipes, r) }, 'Recipe saved', close)
  }
  return (
    <div className="card pad">
      <div className="line">
        <h2>{batch ? 'Cook a batch' : 'Recipe template'}</h2>
        <Btn onClick={close}>Cancel</Btn>
      </div>
      <label className="field">
        Recipe name
        <input
          placeholder="e.g. Moong dal"
          maxLength={110}
          value={r.name}
          onChange={(e) => set({ ...r, name: e.target.value })}
        />
      </label>
      {batch && (
        <label className="field">
          Cooked on
          <input type="date" max={today()} value={date} onChange={(e) => select(e.target.value)} />
        </label>
      )}
      <div className="pair">
        <label className="field">
          Finished yield
          <input
            type="number"
            step="any"
            min=".01"
            value={r.yield || ''}
            onChange={(e) => set({ ...r, yield: +e.target.value })}
          />
        </label>
        <label className="field">
          Unit
          <select
            value={r.unit}
            onChange={(e) => set({ ...r, measures: [], unit: e.target.value as Recipe['unit'] })}
          >
            <option value="g">Grams</option>
            <option value="serving">Servings</option>
          </select>
        </label>
      </div>
      <label className="field">
        Diet
        <select value={r.tags ?? ''} onChange={(e) => set({ ...r, tags: e.target.value })}>
          <option value="">Unspecified</option>
          <option>Vegetarian</option>
          <option>Vegan</option>
        </select>
      </label>
      <h3>Ingredients</h3>
      {r.ingredients.map((p, i) => (
        <div className="line" key={i}>
          <button
            className="nf-result grow"
            onClick={() => {
              edit(i)
              pick(p)
            }}
          >
            {p.food.name} · {basisText(p)}
          </button>
          <Btn
            icon="close"
            aria-label={'Remove ' + p.food.name}
            onClick={() => set({ ...r, ingredients: r.ingredients.filter((_, j) => j !== i) })}
          />
        </div>
      ))}
      <Btn
        icon="plus"
        disabled={r.ingredients.length >= 150}
        onClick={() => {
          edit(-1)
          pick(undefined)
        }}
      >
        Add ingredient
      </Btn>
      {r.ingredients.length > 0 && (
        <div className="nf-inset">
          <b>Entire recipe</b>
          <FactsLine facts={sum(r.ingredients)} />
        </div>
      )}
      <Btn className="primary" disabled={!ok || pending} onClick={submit}>
        {batch ? 'Save batch' : 'Save template'}
      </Btn>
      {editing !== null && (
        <Modal title="Ingredient" onClose={() => edit(null)}>
          <div className="nf stack">
            {current ? (
              <Serving
                initial={current}
                label="Use ingredient"
                back={() => pick(undefined)}
                done={(p) => {
                  set({
                    ...r,
                    ingredients:
                      editing === -1
                        ? [...r.ingredients, p]
                        : r.ingredients.map((x, i) => (i === editing ? p : x)),
                  })
                  edit(null)
                }}
              />
            ) : (
              <FoodSearch foods={foods} pick={(food) => pick({ food, amount: food.basis })} />
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
export function Recipes({ foods, logFood }: { foods: Food[]; logFood: (f: Food) => void }) {
  const n = useApp((s) => s.data.nutrition)
  const [builder, build] = useState<{ recipe: Recipe; batch: boolean }>()
  function removeItem(key: 'batches' | 'recipes', id: string) {
    if (confirm('Remove this saved item? Logged meals will stay unchanged.'))
      void save(remove(n, key, id), 'Removed')
  }
  return (
    <div className="layout">
      <div className="stack">
        {builder ? (
          <Builder foods={foods} {...builder} close={() => build(undefined)} />
        ) : (
          <>
            <div className="line">
              <h2>Recipes</h2>
              <Btn
                icon="plus"
                className="primary"
                onClick={() =>
                  build({
                    recipe: { id: uid(), name: '', unit: 'g', yield: 0, ingredients: [] },
                    batch: false,
                  })
                }
              >
                New recipe
              </Btn>
            </div>
            {!n.recipes.length && (
              <div className="card pad">
                <h3>Cook once, log by portion</h3>
                <p>
                  Save the ingredients for a dish. Each time you cook, record the actual yield. No
                  scale? Use servings and log a fraction.
                </p>
              </div>
            )}
            {n.recipes.map((r) => (
              <div className="card pad" key={r.id}>
                <h3>{r.name}</h3>
                <details>
                  <summary>
                    {r.ingredients.length} ingredients · {r.yield} {r.unit}
                  </summary>
                  {r.ingredients.map((i, k) => (
                    <p key={k}>
                      {i.food.name} · {basisText(i)}
                    </p>
                  ))}
                </details>
                <FactsLine facts={prepared(r)} />
                <div className="actions">
                  <Btn className="primary" onClick={() => build({ recipe: r, batch: true })}>
                    Cook batch
                  </Btn>
                  <Btn onClick={() => logFood(prepared(r))}>Log estimate</Btn>
                  <Btn onClick={() => build({ recipe: r, batch: false })}>Edit</Btn>
                  <Btn onClick={() => removeItem('recipes', r.id)}>Remove</Btn>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      <aside className="stack">
        <div className="card pad">
          <h2>Cooked batches</h2>
          <p className="muted">
            Choose the original batch for leftovers. Editing a template leaves past servings intact.
          </p>
          {n.batches.map((r) => (
            <div className="nf-inset" key={r.id}>
              <b>{r.name}</b>
              <p>
                {r.date} · {r.yield} {r.unit}
              </p>
              <div className="actions">
                <Btn onClick={() => logFood(prepared(r))}>Log batch</Btn>
                <Btn onClick={() => removeItem('batches', r.id)}>Remove</Btn>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  )
}
