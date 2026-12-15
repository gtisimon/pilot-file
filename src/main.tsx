import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Preview an alternative accent colour: ?accent=teal (remembered on this device; ?accent=amber resets).
const accent = new URLSearchParams(location.search).get('accent')
if (accent) localStorage.setItem('pf-accent', accent)
const chosen = localStorage.getItem('pf-accent')
if (chosen && chosen !== 'amber') document.documentElement.dataset.accent = chosen

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
