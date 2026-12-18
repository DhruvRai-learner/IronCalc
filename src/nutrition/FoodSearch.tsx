import { useEffect, useRef, useState } from 'react'
import { Btn } from '../ui/Navigation.tsx'
import { search } from './catalog.ts'
import type { Food } from './model.ts'
import { Scanner } from './Scanner.tsx'
import { FoodEditor, FactsLine } from './FoodEditor.tsx'
import { findOnline, isCode } from './lookup.ts'
export function FoodSearch({ foods, pick }: { foods: Food[]; pick: (f: Food) => void }) {
  const [q, input] = useState(''),
    [online, results] = useState<Food[]>([]),
    [message, status] = useState(''),
    [scanning, scan] = useState(false),
    [custom, create] = useState(false)
  const request = useRef<AbortController | null>(null)
  const term = q.trim(),
    local = search(foods, term)
  useEffect(() => () => request.current?.abort(), [])
  function clear() {
    request.current?.abort()
    results([])
    status('')
  }
  async function submit(value: string) {
    clear()
    const ctrl = new AbortController()
    request.current = ctrl
    status('Looking up food…')
    try {
      const found = await findOnline(value, ctrl.signal)
      if (ctrl.signal.aborted) return
      results(
        found.map((f) =>
          f.source.startsWith('USDA ·')
            ? { ...f, source: f.source.replace('USDA ·', 'USDA online ·') }
            : f,
        ),
      )
      status(
        found.length
          ? 'Check the product, units and serving before adding.'
          : 'No usable match. Choose New food to enter a label or save a draft.',
      )
    } catch (e) {
      if (!ctrl.signal.aborted)
        status(
          e instanceof Error && e.message.includes('limit')
            ? e.message
            : 'Lookup unavailable. Choose New food to enter a label or save a draft.',
        )
    }
  }
  function select(f: Food) {
    clear()
    scan(false)
    pick(f)
  }
  if (custom)
    return (
      <FoodEditor
        name={isCode(term) ? 'Product ' + term : term}
        barcode={isCode(term) ? term : ''}
        done={select}
        cancel={() => create(false)}
      />
    )
  return (
    <div className="stack">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const saved = isCode(term) && foods.find((f) => f.barcode === term)
          if (saved) select(saved)
          else if (term.length >= 2) void submit(term)
        }}
      >
        <label className="field">
          Food or barcode
          <input
            type="search"
            maxLength={100}
            placeholder="Dal, chicken, yogurt…"
            value={q}
            onChange={(e) => {
              clear()
              input(e.target.value)
            }}
          />
        </label>
        <div className="actions">
          <Btn
            onClick={() => {
              clear()
              scan(!scanning)
            }}
          >
            Scan
          </Btn>
          <Btn type="submit" disabled={term.length < 2}>
            Search online
          </Btn>
          <Btn
            icon="plus"
            onClick={() => {
              clear()
              scan(false)
              create(true)
            }}
          >
            New food
          </Btn>
        </div>
      </form>
      {scanning && (
        <Scanner
          close={() => scan(false)}
          found={(code) => {
            scan(false)
            input(code)
            const hit = foods.find((f) => f.barcode === code)
            if (hit) select(hit)
            else void submit(code)
          }}
        />
      )}
      <p className="muted">
        Search is local. Online lookup sends the term or barcode only. Scanning an unknown code
        starts a lookup.
      </p>
      {message && <p role="status">{message}</p>}
      {[online, local].map(
        (rows, i) =>
          rows.length > 0 && (
            <div key={i}>
              <h3>{i ? 'On this device' : 'Online results'}</h3>
              {rows.map((f, j) => (
                <button key={f.id + j} className="nf-result" onClick={() => select(f)}>
                  <b>{f.name}</b>
                  <small>
                    {f.source} · {f.basis} {f.unit}
                  </small>
                  <FactsLine facts={f} />
                </button>
              ))}
            </div>
          ),
      )}
      {!local.length && <p>No local match. Check the spelling or add a food.</p>}
    </div>
  )
}
