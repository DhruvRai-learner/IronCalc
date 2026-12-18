import { useLayoutEffect, useRef, useState } from 'react'
import type { Lift } from '../domain/model.ts'
import { Btn, Icon, Modal } from '../ui/Navigation.tsx'
import { DemoContent } from './ExerciseDemo.tsx'
import { equipmentOptions, muscles, searchExercises } from './exerciseSearch.ts'

export function ExerciseLibrary() {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState('')
  const [equipment, setEquipment] = useState('')
  const [selected, setSelected] = useState<Lift | null>(null)
  const results = useRef<HTMLUListElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const scroll = useRef(0)
  const matches = searchExercises(query, muscle, equipment)

  useLayoutEffect(() => {
    if (results.current) results.current.scrollTop = 0
  }, [query, muscle, equipment])

  // Android Back cancels the first open dialog. Keep the demo and results
  // inside one dialog so Back steps through the same views as Escape.
  useLayoutEffect(() => {
    if (selected) {
      back.current?.focus({ preventScroll: true })
    } else if (trigger.current) {
      if (results.current) results.current.scrollTop = scroll.current
      trigger.current.focus({ preventScroll: true })
    }
  }, [selected])

  function clear() {
    setQuery('')
    setMuscle('')
    setEquipment('')
  }
  const returnToList = () => setSelected(null)
  return (
    <Modal title={selected?.name ?? 'Exercise library'} onClose={selected ? returnToList : undefined}>
      <div className="library-browser" hidden={!!selected}>
        <div className="library-filters">
          <label className="field library-search">
            Search exercises
            <span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <circle cx="10" cy="10" r="6.75" />
                <path d="m15 15 6 6" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                placeholder="Try squat or push-up"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </span>
          </label>
          <label className="field">
            Muscle
            <select value={muscle} onChange={(e) => setMuscle(e.target.value)}>
              <option value="">All</option>
              {muscles.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Equipment
            <select value={equipment} onChange={(e) => setEquipment(e.target.value)}>
              <option value="">All</option>
              {equipmentOptions.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="line library-summary">
          <p role="status">
            {matches.length} {matches.length === 1 ? 'exercise' : 'exercises'}
          </p>
          <Btn className="plain" onClick={clear} disabled={!query && !muscle && !equipment}>
            Clear filters
          </Btn>
        </div>
        <ul className="library-results" ref={results} aria-label="Exercise results">
          {matches.map(({ lift, equipment }) => (
            <li key={lift.id}>
              <button
                className="library-row"
                type="button"
                onClick={(event) => {
                  trigger.current = event.currentTarget
                  scroll.current = results.current?.scrollTop ?? 0
                  setSelected(lift)
                }}
              >
                <img
                  loading="lazy"
                  decoding="async"
                  width="768"
                  height="576"
                  src={'./exercises/' + lift.id + '.png'}
                  alt=""
                />
                <span className="library-info">
                  <strong>{lift.name}</strong>
                  <span>
                    {lift.muscle} · {equipment}
                  </span>
                </span>
                <span className="library-play">
                  <Icon name="play" size={14} />
                </span>
              </button>
            </li>
          ))}
          {!matches.length && (
            <li className="library-empty">
              <Icon name="layers" size={30} />
              <h3>No matching exercises</h3>
              <p>Try another search or clear the filters.</p>
            </li>
          )}
        </ul>
      </div>
      {selected && (
        <>
          <button type="button" className="btn library-back" ref={back} onClick={returnToList}>
            <Icon name="back" /> Back to results
          </button>
          <DemoContent lift={selected} />
        </>
      )}
    </Modal>
  )
}
