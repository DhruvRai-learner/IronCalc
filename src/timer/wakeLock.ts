import { useState, useEffect } from 'react'
export function useWakeLock(active: boolean) {
  const [status, set] = useState('Inactive')
  useEffect(() => {
    let done = false,
      lock: WakeLockSentinel | undefined
    async function sync() {
      if (!active || document.hidden) {
        set('Inactive')
        return
      }
      if (!navigator.wakeLock) {
        set('Unsupported')
        return
      }
      try {
        const next = await navigator.wakeLock.request('screen')
        if (done || document.hidden) {
          void next.release()
          return
        }
        lock = next
        set('Active')
        next.onrelease = () => {
          if (!done) set('Released by device')
        }
      } catch {
        if (!done) set('Unavailable')
      }
    }
    void sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      done = true
      document.removeEventListener('visibilitychange', sync)
      void lock?.release()
    }
  }, [active])
  return status
}
