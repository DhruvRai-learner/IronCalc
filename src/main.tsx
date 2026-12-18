import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import App from './App.tsx'
import { hydrate } from './state/store.ts'
import { register } from './offline/register.ts'
import './styles.css'
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
)
void hydrate()
register()
