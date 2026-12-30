import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const recoverFromStaleChunk = () => {
  const key = 'vedika_chunk_reload_at'
  try {
    const last = Number(sessionStorage.getItem(key) || '0')
    if (Date.now() - last > 15_000) {
      sessionStorage.setItem(key, String(Date.now()))
      window.location.reload()
    }
  } catch {
    // Ignore storage access errors in restricted webviews
  }
}

// Recover automatically if an open tab references a stale hashed chunk after deploy
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  recoverFromStaleChunk()
})

// Also catch failed static/modulepreload /assets/*.js loads during rolling deploys
window.addEventListener(
  'error',
  (event) => {
    const target = event.target as HTMLElement | null
    if (!target) return
    const src =
      (target as HTMLScriptElement).src ||
      (target as HTMLLinkElement).href ||
      ''
    if (
      (target.tagName === 'SCRIPT' || target.tagName === 'LINK') &&
      src.includes('/assets/') &&
      src.endsWith('.js')
    ) {
      recoverFromStaleChunk()
    }
  },
  true,
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
