import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Recover automatically if a user's open tab references stale hashed JS chunks
// after a new Cloudflare deployment replaces index.html and /assets/* hashes.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const key = 'vedika_chunk_reload_at'
  const last = Number(sessionStorage.getItem(key) || '0')
  if (Date.now() - last > 10_000) {
    sessionStorage.setItem(key, String(Date.now()))
    window.location.reload()
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
