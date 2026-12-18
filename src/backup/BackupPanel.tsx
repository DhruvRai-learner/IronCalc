import { useState } from 'react'
import { today, type Library } from '../domain/model.ts'
import { decode, encode } from './format.ts'
import { merge } from './merge.ts'
import { coverage } from '../nutrition/review.ts'
import { restore } from '../storage/restore.ts'
import { download } from '../export/workout.ts'
import { useApp, get, notify, setApp } from '../state/store.ts'
import { Btn } from '../ui/Navigation.tsx'
import { ConflictReview } from './ConflictReview.tsx'
export function BackupPanel() {
  const { data, pending } = useApp()
  const [preview, set] = useState<{ db: Library; revision: number; date: string } | null>(null),
    [err, error] = useState(''),
    [take, choose] = useState(new Set<string>()),
    [settings, pick] = useState(false)
  const [weight, pickWeight] = useState(false)
  const plan = preview && merge(data, preview.db, take, settings, weight)
  async function read(f: File) {
    try {
      set(null)
      error('')
      if (f.size > 50 * 1024 * 1024) throw Error('This file is larger than 50 MB.')
      const content = await f.text(),
        db = decode(content)
      choose(new Set())
      pick(false)
      pickWeight(false)
      set({
        db,
        revision: get().revision,
        date: String(JSON.parse(content).exportedAt ?? '').slice(0, 10),
      })
    } catch (e) {
      error((e as Error).message)
    }
  }
  return (
    <div className="stack backup">
      <h3>Backup and restore</h3>
      <p className="muted">
        A backup includes your history, notes and preferences. Keep a copy somewhere private outside
        this device.
      </p>
      <Btn
        icon="save"
        onClick={() => download(encode(data), 'ironcalc-' + today() + '.json', 'application/json')}
      >
        Download backup
      </Btn>
      <label className="field">
        Restore from JSON
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void read(f)
            e.target.value = ''
          }}
        />
      </label>
      {err && <p role="alert">{err}</p>}
      {plan && preview && (
        <>
          <h3>Merge preview · {preview.date}</h3>
          <p>
            {preview.db.sessions.length} workouts · {preview.db.nutrition.entries.length} meal
            portions · {preview.db.nutrition.weights.length} weigh-ins
          </p>
          {!!(preview.db.nutrition.entries.length || preview.db.nutrition.weights.length) && (
            <details className="conflict">
              <summary>Review impact · {plan.changed.length} changed food dates</summary>
              <p>Complete diary days and weigh-in days before → after</p>
              {coverage(plan.data.nutrition, today()).map((w, i) => {
                const before = coverage(data.nutrition, today())[i]
                return (
                  <p key={w.start}>
                    {w.start} · {before.food}/{before.weigh} → {w.food}/{w.weigh} ·{' '}
                    {w.ok ? 'Meets minimum' : 'More data needed'}
                  </p>
                )
              })}
              {plan.changed.length > 0 && <p>Changed dates · {plan.changed.join(', ')}</p>}
              <p>Review changed days in the diary. An intact new day keeps its confirmation.</p>
            </details>
          )}
          {!!preview.db.nutrition.targets.length && (
            <p>
              Restored targets stay in history. Review and apply a target separately in Nutrition.
            </p>
          )}
          <p>
            {plan.added} additions · {plan.skipped} skipped · {plan.conflicts.length} conflicts
          </p>
          {plan.held > 0 && (
            <p role="alert">
              An incoming unfinished workout will be skipped. Finish the current workout and import
              again to recover it.
            </p>
          )}
          {!!plan.conflicts.length && (
            <p className="muted">
              Keep the device version or use the backup for each difference. Replacing a workout
              also replaces its PR exclusions.
            </p>
          )}
          <ConflictReview conflicts={plan.conflicts} take={take} choose={choose} />
          <label className="switch">
            Use backup preferences
            <input type="checkbox" checked={settings} onChange={() => pick(!settings)} />
          </label>
          {preview.db.settings.weight && (
            <label className="switch">
              Use backup bodyweight for strength ratios ({preview.db.settings.weight.value}{' '}
              {preview.db.settings.weight.unit})
              <input type="checkbox" checked={weight} onChange={() => pickWeight(!weight)} />
            </label>
          )}
          <div className="actions">
            <Btn onClick={() => set(null)}>Cancel</Btn>
            <Btn
              className="primary"
              disabled={pending}
              onClick={() =>
                void restore(plan.data, preview.revision, () => {
                  setApp({ viewId: '', panel: '', filter: '', page: 'Workout' })
                  notify('Backup merged')
                }).catch((e) => error(e.message))
              }
            >
              Confirm merge
            </Btn>
          </div>
        </>
      )}
    </div>
  )
}
