import './app/monitoring'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import './i18n'
import { App } from './app/App'
import { registerServiceWorker } from './pwa/registerSW'
import { startAnalytics } from './shared/lib/track'

registerServiceWorker()
startAnalytics()

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
