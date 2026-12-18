import { useState } from 'react'
import { useApp, prefs, notify } from '../state/store.ts'
import { convert, rounded } from '../domain/units.ts'
import { Modal, Units, Btn } from './Navigation.tsx'
import { BackupPanel } from '../backup/BackupPanel.tsx'
function Bodyweight() {
  const st = useApp((s) => s.data.settings),
    u = st.unit
  const [n, input] = useState(st.weight ? String(rounded(convert(st.weight, u), 2)) : '')
  return (
    <form
      className="actions"
      onSubmit={(e) => {
        e.preventDefault()
        void prefs({ weight: n ? { value: +n, unit: u } : null }).then((ok) => {
          if (ok) notify('Bodyweight saved')
        })
      }}
    >
      <label className="field grow">
        Bodyweight ({u})
        <input
          type="number"
          min="0.1"
          max="2000"
          step="any"
          placeholder="Optional"
          value={n}
          onChange={(e) => input(e.target.value)}
        />
      </label>
      <Btn type="submit" className="solid">
        Save
      </Btn>
    </form>
  )
}
export function Settings() {
  const {
    data: { settings: s },
    offline,
  } = useApp()
  return (
    <Modal title="Settings">
      <div className="line">
        <b>Weight units</b>
        <Units />
      </div>
      <label className="switch">
        Dark gym mode
        <input type="checkbox" checked={s.dark} onChange={() => void prefs({ dark: !s.dark })} />
      </label>
      <Bodyweight key={s.unit} />
      <label className="switch">
        Mute rest chime
        <input type="checkbox" checked={s.mute} onChange={() => void prefs({ mute: !s.mute })} />
      </label>
      <label className="switch">
        Keep Screen Awake during rest
        <input type="checkbox" checked={s.awake} onChange={() => void prefs({ awake: !s.awake })} />
      </label>
      <div className="notice">
        {offline ? 'Ready offline' : 'Offline cache not ready'} · Saved on this device
      </div>
      <BackupPanel />
    </Modal>
  )
}
