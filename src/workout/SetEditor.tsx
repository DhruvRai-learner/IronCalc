import { useRef, useLayoutEffect, useState } from 'react'
import { type Slot, type Session, uid } from '../domain/model.ts'
import { convert, rounded } from '../domain/units.ts'
import { results } from '../domain/records.ts'
import { checkEntry, putSet } from '../domain/sets.ts'
import { updateSlot, saveSession } from '../domain/session.ts'
import { loadLabel } from '../data/exercises.ts'
import { Btn } from '../ui/Navigation.tsx'
import { useApp, get, commit, notify } from '../state/store.ts'
export function SetEditor({
  s,
  x,
  index,
  done,
}: {
  s: Session
  x: Slot
  index: number
  done: () => void
}) {
  const editor = useRef<HTMLFormElement>(null)
  useLayoutEffect(() => {
    const trigger = document.activeElement
    const el = editor.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.bottom > window.innerHeight - 80 || rect.top < 80)
      el.scrollIntoView({ block: 'center' })
    el.querySelector('input')?.focus({ preventScroll: true })
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [])
  const old = x.log[index],
    mode = x.lift.mode,
    u = useApp((st) => st.data.settings.unit),
    pending = useApp((st) => st.pending)
  const base = old?.load ?? x.working
  const initial = base ? String(rounded(convert(base, u), 3)) : mode === 'body' ? '0' : ''
  const [w, weight] = useState(initial),
    [r, reps] = useState(String(old?.reps ?? x.target)),
    [second, right] = useState(String(old?.right ?? x.target)),
    [eff, rpe] = useState(String(old?.rpe ?? x.rpe)),
    [note, setNote] = useState(old?.note ?? ''),
    [err, error] = useState('')
  const [rir, useRir] = useState(false)
  function submit() {
    const e = {
      id: old?.id ?? uid(),
      load: base && w === initial ? base : { value: Number(w), unit: u },
      reps: +r,
      ...(mode === 'single' ? { right: +second } : {}),
      rpe: rir ? 10 - Number(eff) : Number(eff),
      note: note.trim(),
      excluded: old?.excluded ?? false,
      stamp: old?.stamp ?? Date.now(),
    }
    const bad = checkEntry(e, mode)
    if (bad || !w || !eff) {
      error(bad || 'Enter weight and effort.')
      return
    }
    const db = saveSession(
      get().data,
      updateSlot(
        {
          ...s,
          bodyweight:
            s.finished === null ? (s.bodyweight ?? get().data.settings.weight) : s.bodyweight,
        },
        putSet(x, index, e),
      ),
    )
    const row = results(db).rows.find((t) => t.id === e.id)!
    void commit(db, () => {
      done()
      notify(
        row.best && !old
          ? 'New PR! ' + x.lift.name
          : old
            ? 'Set updated'
            : 'Set ' + (index + 1) + ' saved',
      )
    })
  }
  return (
    <form
      ref={editor}
      className="editor"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !pending) done()
      }}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="line">
        <b>
          {old ? 'Edit' : 'Log'} set {index + 1}
        </b>
        <button
          type="button"
          className="textbtn"
          onClick={() => {
            if (eff) rpe(String(10 - Number(eff)))
            useRir(!rir)
          }}
        >
          Use {rir ? 'RPE' : 'RIR'}
        </button>
      </div>
      <div className="entry-fields">
        <label className="field">
          {loadLabel(mode)} ({u})
          <input
            required
            type="number"
            step="any"
            min={mode === 'body' ? 0 : 0.001}
            max="10000"
            inputMode="decimal"
            value={w}
            onChange={(e) => weight(e.target.value)}
          />
        </label>
        <label className="field">
          {mode === 'single' ? 'Left reps' : 'Reps'}
          <input
            required
            type="number"
            min="1"
            max="999"
            inputMode="numeric"
            value={r}
            onChange={(e) => reps(e.target.value)}
          />
        </label>
        {mode === 'single' && (
          <label className="field">
            Right reps
            <input
              required
              type="number"
              min="1"
              max="999"
              value={second}
              onChange={(e) => right(e.target.value)}
            />
          </label>
        )}
        <label className="field">
          {rir ? 'RIR' : 'RPE'}
          <input
            required
            type="number"
            min={rir ? 0 : 1}
            max={rir ? 9 : 10}
            step=".5"
            value={eff}
            onChange={(e) => rpe(e.target.value)}
          />
        </label>
      </div>
      <input
        className="full"
        aria-label="Set note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        maxLength={500}
      />
      {err && <p role="alert">{err}</p>}
      <div className="actions">
        {old && (
          <Btn
            className="plain"
            aria-label="Delete set"
            icon="trash"
            onClick={() => {
              if (confirm('Remove this set and recalculate the workout?'))
                void commit(saveSession(get().data, updateSlot(s, putSet(x, index, null))), done)
            }}
          />
        )}
        <Btn className="plain" onClick={done}>
          Cancel
        </Btn>
        <Btn type="submit" disabled={pending} className="primary grow" icon="check">
          Save set {index + 1}
        </Btn>
      </div>
    </form>
  )
}
