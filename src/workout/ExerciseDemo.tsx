import { useEffect, useState } from 'react'
import { library } from '../data/exercises.ts'
import type { Lift } from '../domain/model.ts'
import { Btn, Icon, Modal } from '../ui/Navigation.tsx'
import { equipmentFor } from './exerciseSearch.ts'

const known = new Set(library.map((lift) => lift.id))

const poses = [
  { ext: 'svg', label: 'Pose 1' },
  { ext: 'png', label: 'Pose 2' },
] as const

export function DemoContent({ lift }: { lift: Lift }) {
  const [pose, setPose] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const { id, name, muscle } = lift
  const gear = equipmentFor(lift)
  useEffect(() => {
    const stop = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', stop)
    return () => document.removeEventListener('visibilitychange', stop)
  }, [])
  function show(index: number) {
    setFailed(false)
    setPlaying(false)
    setPose(index)
  }
  const ext = playing ? 'gif' : poses[pose].ext
  return (
    <>
      <div className="demo-stage">
        {failed ? (
          <p role="status">This view is unavailable. Try another pose.</p>
        ) : (
          <img
            key={ext}
            width="768"
            height="576"
            src={'./exercises/' + id + '.' + ext}
            alt={name + (playing ? ' in motion' : ' · ' + poses[pose].label)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="demo-meta">
        <span>
          {muscle} · {gear}
        </span>
        <span aria-live="polite">{playing && !failed ? 'Looping' : ''}</span>
      </div>
      <div className="demo-controls">
        <div className="seg" role="group" aria-label="Still poses">
          {poses.map(({ label }, i) => (
            <button key={label} type="button" aria-pressed={!playing && pose === i} onClick={() => show(i)}>
              {label}
            </button>
          ))}
        </div>
        <Btn
          className="solid"
          onClick={() => {
            setFailed(false)
            setPlaying(!playing)
          }}
        >
          {playing ? (
            <>
              <span className="stop-mark" aria-hidden />
              Stop
            </>
          ) : (
            <>
              <Icon name="play" size={16} />
              Play demo
            </>
          )}
        </Btn>
      </div>
    </>
  )
}

export function ExerciseDemo({ lift, num }: { lift: Lift; num: number }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const index = String(num).padStart(2, '0')
  if (!known.has(lift.id)) return <span className="ordinal">{index}</span>
  return (
    <>
      <button
        type="button"
        className="exercise-demo"
        aria-label={'View ' + lift.name + ' demonstration'}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {failed ? (
          <span>Demo</span>
        ) : (
          <img
            src={'./exercises/' + lift.id + '.png'}
            width="768"
            height="576"
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
          />
        )}
        <span className="demo-index">{index}</span>
        <span className="demo-play">
          <Icon name="play" size={12} />
        </span>
      </button>
      {open && (
        <Modal title={lift.name} onClose={() => setOpen(false)}>
          <DemoContent lift={lift} />
        </Modal>
      )}
    </>
  )
}
