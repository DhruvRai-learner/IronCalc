import { setApp } from '../state/store.ts'
export function register() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    const update = () => {
      if (navigator.serviceWorker.controller) setApp({ offline: true })
    }
    navigator.serviceWorker.addEventListener('controllerchange', update)
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(update)
      .catch(() => setApp({ offline: false }))
  }
}
