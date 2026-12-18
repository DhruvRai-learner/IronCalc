import { lazy, Suspense, useState, useEffect } from 'react'
import { useApp, setApp } from '../state/store.ts'
import { results } from '../domain/records.ts'
import { sampleData } from './sample.ts'
import { LogForm } from './LogForm.tsx'
const ProgressChart = lazy(() =>
  import('./ProgressChart.tsx').then((m) => ({ default: m.ProgressChart })),
)
import { RecordHistory } from './RecordHistory.tsx'
import { BestBoard } from './BestBoard.tsx'
import { Btn, Icon } from '../ui/Navigation.tsx'
export function Records() {
  const { data, filter, page } = useApp(),
    u = data.settings.unit
  const [preview, set] = useState(false)
  useEffect(() => {
    if (page !== 'Records') set(false)
  }, [page])
  const { rows, first, board } = results(preview ? sampleData() : data)
  const lifts = new Map(rows.map((r) => [r.lift.id, r.lift.name]))
  const selected = lifts.has(filter) ? filter : ''
  const match = (r: (typeof rows)[number]) => !selected || r.lift.id === selected
  return (
    <>
      <div className="page-top">
        <div>
          <h1>Personal records</h1>
          <p>
            {preview
              ? 'Sample preview · separate from your history'
              : 'Estimated strength and rep bests'}
          </p>
        </div>
        {!!rows.length && (
          <select
            aria-label="Filter by lift"
            value={selected}
            onChange={(e) => setApp({ filter: e.target.value })}
          >
            <option value="">All lifts</option>
            {[...lifts].map(([id, name]) => (
              <option value={id} key={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="layout records">
        <div className="stack">
          {!rows.length ? (
            <div className="card empty">
              <Icon name="Records" size={42} />
              <h2>Your first record starts here</h2>
              <p>Save a working set or log a lift to establish your baseline.</p>
              <Btn
                onClick={() => {
                  setApp({ filter: '' })
                  set(true)
                }}
              >
                Load Sample PRs
              </Btn>
            </div>
          ) : (
            <>
              {preview && (
                <Btn
                  className="solid"
                  icon="close"
                  onClick={() => {
                    set(false)
                    setApp({ filter: '' })
                  }}
                >
                  Exit sample preview
                </Btn>
              )}
              <BestBoard
                rows={Array.from(board.values()).filter(match)}
                first={first}
                u={u}
                preview={preview}
              />
              <Suspense fallback={<p>Loading progress…</p>}>
                <ProgressChart rows={rows.filter(match)} u={u} />
              </Suspense>
              <RecordHistory rows={rows.filter(match)} preview={preview} />
            </>
          )}
        </div>
        <aside>
          {!preview ? (
            <LogForm key={u} />
          ) : (
            <div className="card pad">
              <h2>Preview mode</h2>
              <p>These sample lifts are temporary. Exit the preview to enter your own.</p>
            </div>
          )}
        </aside>
      </div>
    </>
  )
}
