import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const STORAGE_KEY = 'vedika_scroll_positions'

function readPositions(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

function writePosition(key: string, y: number) {
  try {
    const positions = readPositions()
    positions[key] = y
    // Cap stored keys so sessionStorage never grows unbounded
    const keys = Object.keys(positions)
    if (keys.length > 40) {
      delete positions[keys[0]]
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export function ScrollToTop() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const prevKeyRef = useRef<string>(location.key || location.pathname)

  // Track current scroll offset for the active history entry
  useEffect(() => {
    const activeKey = location.key || location.pathname
    prevKeyRef.current = activeKey

    const handleScroll = () => {
      writePosition(activeKey, window.scrollY)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      writePosition(prevKeyRef.current, window.scrollY)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [location.key, location.pathname])

  // Restore saved scroll on Back/Forward (POP); scroll to top on new navigations
  useEffect(() => {
    const activeKey = location.key || location.pathname
    if (navigationType === 'POP') {
      const savedY = readPositions()[activeKey]
      if (typeof savedY === 'number' && savedY > 0) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, left: 0, behavior: 'instant' as ScrollBehavior })
        })
        return
      }
    }
    if (!location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
    }
  }, [location.key, location.pathname, location.hash, navigationType])

  return null
}
