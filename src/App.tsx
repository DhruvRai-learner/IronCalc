import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { useApp, retry, panel } from './state/store.ts'
import { Btn, Navigation } from './ui/Navigation.tsx'
import { Settings } from './ui/Settings.tsx'
import { Workout } from './workout/Workout.tsx'
import { Calculator } from './load/Calculator.tsx'
import { Analysis } from './analysis/Analysis.tsx'
import { Records } from './records/Records.tsx'
class NutritionBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="card pad" role="alert">
        <h2>Nutrition couldn’t open</h2>
        <p>You can continue your workout. Reconnect and reload IronCalc to try the diary again.</p>
      </section>
    )
  }
}
const Nutrition = lazy(() => import('./nutrition/Nutrition.tsx'))
export default function App() {
  const { ready, page, data, toast, error, panel: open, preset } = useApp()
  const scroll = useRef<Record<string, number>>({})
  useEffect(() => {
    const dark = data.settings.dark
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#121315' : '#f6f5f1')
  }, [data.settings.dark])
  useEffect(() => {
    document.title = 'IronCalc · ' + page
    if (ready) window.scrollTo(0, scroll.current[page] ?? 0)
    const onScroll = () => {
      scroll.current[page] = window.scrollY
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [ready, page])
  return (
    <>
      {error && (
        <div className="errorbar" role="alert">
          {error}
          <Btn onClick={() => (error.includes('Reload') ? location.reload() : retry())}>
            {error.includes('Reload') ? 'Reload' : 'Retry'}
          </Btn>
        </div>
      )}
      {ready ? (
        <>
          <a className="skip" href="#content">
            Skip to content
          </a>
          <Navigation />
          <main id="content" className="wrap">
            <div hidden={page !== 'Workout'}>
              <Workout />
            </div>
            <div hidden={page !== 'Load'}>
              <Calculator key={preset?.key} />
            </div>
            <div hidden={page !== 'Analyze'}>
              <Analysis />
            </div>
            <div hidden={page !== 'Records'}>
              <Records />
            </div>
            {page === 'Nutrition' && (
              <NutritionBoundary>
                <Suspense fallback={<p>Opening diary…</p>}>
                  <Nutrition />
                </Suspense>
              </NutritionBoundary>
            )}
          </main>
          {open === 'settings' && <Settings />}
          <footer className="wrap appfooter">
            <span>IronCalc</span>
            <button onClick={() => panel('settings')}>
              {useApp.getState().offline ? 'Ready offline · ' : ''}Device settings
            </button>
          </footer>
        </>
      ) : (
        <p className="empty">Opening your training log…</p>
      )}
      {!open && toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
