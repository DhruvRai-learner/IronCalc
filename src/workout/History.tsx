import { dayLabel, sessionName } from '../domain/model.ts'
import { count } from '../domain/sets.ts'
import { analyze } from '../domain/analysis.ts'
import { fmt } from '../domain/units.ts'
import { useApp, setApp } from '../state/store.ts'
import { Icon, Modal } from '../ui/Navigation.tsx'
export function History() {
  const { sessions, settings } = useApp((s) => s.data)
  const list = sessions.filter((x) => x.finished).sort((a, b) => b.finished! - a.finished!)
  return (
    <Modal title="Workout history">
      {!list.length ? (
        <p className="empty">Finish a workout to see it here.</p>
      ) : (
        list.map((s) => (
          <button
            key={s.id}
            className="historyrow"
            onClick={() => setApp({ page: 'Workout', viewId: s.id, panel: '' })}
          >
            <div>
              <b>{sessionName(s)}</b>
              <p>
                {dayLabel(s.date)} · {count(s)} sets · {fmt(analyze(s, settings.unit).volume)}{' '}
                {settings.unit}
              </p>
            </div>
            <Icon name="right" />
          </button>
        ))
      )}
    </Modal>
  )
}
