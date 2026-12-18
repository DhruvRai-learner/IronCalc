import { useState } from 'react'
import { useApp } from '../state/store.ts'
import { today } from '../domain/model.ts'
import { Btn, Modal } from '../ui/Navigation.tsx'
import { currentTarget, type Food, type Portion, nutrients, labels } from './model.ts'
import { FoodSearch } from './FoodSearch.tsx'
import { Serving, FactsLine } from './FoodEditor.tsx'
import { basisText, portion, format } from './portions.ts'
import { matches } from './guidance.ts'

export function Guidance({ foods }: { foods: Food[] }) {
  const t = useApp((s) => currentTarget(s.data.nutrition, today()))
  const [left, a] = useState<Portion>(),
    [right, b] = useState<Portion>(),
    [side, compare] = useState(''),
    [picked, pick] = useState<Food>()
  return (
    <div className="layout">
      <div className="card pad">
        <h2>Compare portions</h2>
        <p>
          Choose a local ingredient or recipe twice to compare quantities, or compare a swap. Your
          diary stays unchanged.
        </p>
        {[left, right].map((p, i) => (
          <div className="nf-inset" key={i}>
            {p && (
              <>
                <b>
                  {p.food.name} · {basisText(p)}
                </b>
                <FactsLine facts={portion(p)} />
              </>
            )}
            <Btn
              onClick={() => {
                compare(i ? 'Alternative' : 'Original')
                pick(undefined)
              }}
            >
              {i ? 'Choose alternative' : 'Choose original'}
            </Btn>
          </div>
        ))}
        {left && right && (
          <div>
            <h3>Change per portion</h3>
            {nutrients.map((k) => {
              const f = portion(left),
                g = portion(right),
                x = f.values[k],
                y = g.values[k]
              return (
                <p key={k}>
                  {labels[k]} ·{' '}
                  {x === null || y === null || f.gaps?.includes(k) || g.gaps?.includes(k)
                    ? 'Unknown'
                    : (y > x ? '+' : '') + format(y - x) + (k === 'kcal' ? ' kcal' : ' g')}
                </p>
              )
            })}
          </div>
        )}
        {t?.avoid && (
          <p>
            Allergen information may be missing. Check every ingredient and label before making a
            swap.
          </p>
        )}
      </div>
      <aside className="card pad">
        <h2>Offline guides</h2>
        <details open>
          <summary>Daily energy</summary>
          <p>
            Resting energy, movement, training and digestion all contribute. Activity estimates
            already include training. Avoid adding exercise calories twice. Use several weeks of
            data and check serving assumptions.
          </p>
        </details>
        <details>
          <summary>Protein across the day</summary>
          <p>
            For many healthy exercising adults, 1.4–2.0 g/kg/day is a reference range. Distribute
            protein across meals. Try dal with curd, tofu, eggs or fish according to preference.
          </p>
        </details>
        <details>
          <summary>Training around 5 pm</summary>
          <p>
            Try a familiar lunch, an optional banana and yogurt before training if tolerated, then a
            dinner with carbohydrates and protein. Adjust timing to appetite, comfort and the last
            meal. There is no single deadline for everyone.
          </p>
        </details>
        <details>
          <summary>Creatine and hydration</summary>
          <p>
            Creatine monohydrate can support repeated high-intensity effort. Early water gain can
            affect weight trends. Supplements are optional. Check medications, kidney concerns and
            individual risks with a clinician.
          </p>
        </details>
        <details>
          <summary>Food safety and sources</summary>
          <p>
            Confirm allergens and preparation on the label. Estimates vary with oil, ingredients and
            cooking yield. Use a weighed batch when possible.
          </p>
          <p>
            <a href="https://fdc.nal.usda.gov/download-datasets/">USDA FoodData Central</a> ·{' '}
            <a href="https://www.openfoodfacts.org/">Open Food Facts</a> (ODbL) ·{' '}
            <a href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/">
              NIH supplement guidance
            </a>{' '}
            · <a href="https://doi.org/10.1186/s12970-017-0177-8">ISSN protein guidance</a>
          </p>
        </details>
      </aside>
      {side && (
        <Modal title={side} onClose={() => compare('')}>
          <div className="nf stack">
            {picked ? (
              <Serving
                label="Compare portion"
                initial={{ food: picked, amount: picked.basis }}
                done={(v) => {
                  if (side === 'Original') a(v)
                  else b(v)
                  compare('')
                }}
                back={() => pick(undefined)}
              />
            ) : (
              <FoodSearch
                foods={t?.avoid ? foods : foods.filter((f) => matches(f, t))}
                pick={pick}
              />
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
