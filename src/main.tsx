import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { restoreSession } from './lib/api/session'
import './index.css'

/** A stored session is renewed before the first render, so a reload never flashes the login page. */
async function bootstrap() {
  await restoreSession()

  const container = document.getElementById('root')
  if (!container) throw new Error('Root element #root was not found')

  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
