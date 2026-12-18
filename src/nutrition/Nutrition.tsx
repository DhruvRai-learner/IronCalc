import { useEffect, useState, useMemo } from 'react'
import { today, uid } from '../domain/model.ts'
import { Btn, Modal } from '../ui/Navigation.tsx'
import { useApp, get } from '../state/store.ts'
import { Diary } from './Diary.tsx'
import { Recipes } from './Recipes.tsx'
import { Review } from './Review.tsx'
import { Guidance } from './Guidance.tsx'
import { Targets } from './Targets.tsx'
import { Plans } from './Plans.tsx'
import { Serving } from './FoodEditor.tsx'
import { log } from './portions.ts'
import { save } from './storage.ts'
import { foodsFor, loadCatalog } from './catalog.ts'
import { meals, type Food, type Meal, type Portion } from './model.ts'
import './nutrition.css'
let catalog: Promise<Food[]> | undefined
const sections = ['Diary', 'Recipes', 'Plans', 'Targets', 'Check-in', 'Guides'] as const
type Section = (typeof sections)[number]
export default function Nutrition() {
  const [section, select] = useState<Section>('Diary')
  const [day, setDay] = useState(today())
  const [foods, fill] = useState<Food[]>([]),
    [error, failed] = useState(false)
  const [portion, open] = useState<Portion & { date: string; plan?: string }>()
  const [meal, pick] = useState<Meal>('Lunch')
  const n = useApp((s) => s.data.nutrition)
  useEffect(() => {
    ;(catalog ??= loadCatalog()).then(fill).catch(() => {
      failed(true)
      catalog = undefined
    })
  }, [])
  const options = useMemo(() => foodsFor(n, foods), [n, foods])
  function navigate(s: Section) {
    select(s)
    window.scrollTo(0, 0)
  }
  const close = () => open(undefined)
  return (
    <div className="nf">
      <div className="page-top">
        <div>
          <h1>Nutrition</h1>
          <p>Food diary, recipes and weekly progress</p>
        </div>
        <div className="nf-switch" role="group" aria-label="Nutrition sections">
          {sections.map((s) => (
            <button key={s} aria-pressed={s === section} onClick={() => navigate(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p role="alert">Local catalog unavailable. Saved foods and custom labels are available.</p>
      )}
      {section === 'Diary' && (
        <Diary
          foods={options}
          day={day}
          setDay={setDay}
          recipes={() => navigate('Recipes')}
          targets={() => navigate('Targets')}
        />
      )}
      {section === 'Recipes' && (
        <Recipes
          foods={options}
          logFood={(food) => {
            pick('Lunch')
            open({
              food,
              date: day,
              amount: food.unit === 'serving' ? 1 : Math.min(150, food.basis),
            })
          }}
        />
      )}
      {section === 'Plans' && (
        <Plans
          log={(i) => {
            pick(i.meal)
            open({ food: i.food, amount: i.amount, date: i.date, plan: i.id })
          }}
        />
      )}
      {section === 'Targets' && (
        <Targets
          done={() => {
            setDay(today())
            navigate('Diary')
          }}
        />
      )}
      {section === 'Check-in' && (
        <Review
          openDay={(d) => {
            setDay(d)
            navigate('Diary')
          }}
        />
      )}
      {section === 'Guides' && <Guidance foods={options} />}
      {section === 'Diary' && (
        <p className="muted nf-credit">
          {foods.length.toLocaleString('en-US')} local foods · USDA FoodData Central · Values vary
          by preparation.
        </p>
      )}
      {portion && (
        <Modal title={'Log portion · ' + portion.date} onClose={close}>
          <div className="nf stack">
            <label className="field">
              Meal
              <select value={meal} onChange={(e) => pick(e.target.value as Meal)}>
                {meals.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <Serving
              initial={portion}
              label="Log portion"
              done={(p) => {
                const data = get().data.nutrition
                if (portion.plan && data.entries.some((e) => e.plan === portion.plan)) return
                void save(
                  log(data, { ...p, meal, date: portion.date, id: uid(), plan: portion.plan }),
                  'Meal logged',
                  () => {
                    close()
                    setDay(portion.date)
                    navigate('Diary')
                  },
                )
              }}
            />
            <Btn onClick={close}>Cancel</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}
