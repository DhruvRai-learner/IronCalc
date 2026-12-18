import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { start, pause, remaining, reset, clock, type Timer } from '../domain/timer.ts'
import { activate, chime } from './audio.ts'
import { useWakeLock } from './wakeLock.ts'
import { get, useApp, prefs, panel, notify } from '../state/store.ts'
import { Btn, Modal, Icon } from '../ui/Navigation.tsx'
function restore(): Timer {
  try {
    const t: Timer = JSON.parse(localStorage.getItem('ic-timer') || 'null')
    if (t?.duration > 0) return t.end && remaining(t) === 0 ? pause(t) : t
  } catch {}
  return reset()
}
const timer = create<{ t: Timer }>(() => ({ t: restore() }))
function put(t: Timer) {
  timer.setState({ t })
  try {
    localStorage.setItem('ic-timer', JSON.stringify(t))
  } catch {
    notify('Timer can only run in this window')
  }
}
export function rest(seconds: number) {
  void activate()
  put(start(reset(seconds)))
  notify('Rest started · ' + clock(seconds))
}
export function RestTimer() {
  const t = timer((s) => s.t),
    {
      panel: opened,
      data: { settings: st },
    } = useApp()
  const [, tick] = useState(0)
  const wake = useWakeLock(!!t.end && st.awake)
  const seconds = remaining(t)
  useEffect(() => {
    if (!t.end) return
    const update = () => {
      if (timer.getState().t !== t) return
      if (remaining(t) > 0) {
        tick((k) => k + 1)
        return
      }
      put(pause(t))
      const ok = document.hidden || get().data.settings.mute || Date.now() - t.end! > 1100 || chime()
      notify(ok ? 'Rest complete' : 'Rest complete · sound unavailable')
    }
    const id = window.setInterval(update, 250)
    const onVisible = () => {
      if (!document.hidden) {
        if (!remaining(t) && timer.getState().t === t) {
          put(pause(t))
          notify('Rest complete')
        } else void activate()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [t])
  const toggle = () => {
    void activate()
    put(t.end ? pause(t) : start(t))
  }
  const label = t.end ? 'Pause timer' : 'Start timer'
  return (
    <>
      <div className={'timerbar ' + (t.end ? 'running' : '')}>
        <button
          aria-label={'Rest timer ' + clock(seconds)}
          title="Rest timer"
          onClick={() => panel('timer')}
        >
          <Icon name="timer" />
          {clock(seconds)}
        </button>
        <button aria-label={label} onClick={toggle}>
          <Icon size={15} name={t.end ? 'pause' : 'play'} />
        </button>
      </div>
      {opened === 'timer' && (
        <Modal title="Rest timer">
          <div className="countdown">{clock(seconds)}</div>
          <p className="text-center muted" role="status">
            {seconds === 0
              ? 'Rest complete'
              : t.end
                ? 'Resting'
                : seconds === t.duration
                  ? 'Ready'
                  : 'Paused'}
          </p>
          <div className="seg full">
            {[60, 90, 120, 180].map((v, i) => (
              <button key={v} onClick={() => put(reset(v))} aria-pressed={v === t.duration}>
                {['60s', '90s', '2m', '3m'][i]}
              </button>
            ))}
          </div>
          <div className="actions">
            <Btn icon={t.end ? 'pause' : 'play'} className="primary grow" onClick={toggle}>
              {t.end ? 'Pause' : 'Start'}
            </Btn>
            <Btn icon="reset" onClick={() => put(reset(t.duration))}>
              Reset
            </Btn>
          </div>
          <label className="switch">
            Mute chime
            <input
              type="checkbox"
              checked={st.mute}
              onChange={() => {
                void activate()
                void prefs({ mute: !st.mute })
              }}
            />
          </label>
          <label className="switch">
            Keep Screen Awake
            <input
              type="checkbox"
              checked={st.awake}
              onChange={() => void prefs({ awake: !st.awake })}
            />
          </label>
          <p className="muted">
            {st.awake ? 'Wake lock · ' + wake + '. ' : ''}Keep IronCalc visible to hear the chime. A
            locked phone may silence it.
          </p>
        </Modal>
      )}
    </>
  )
}
