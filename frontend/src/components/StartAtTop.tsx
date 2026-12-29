import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// A new page opens at its top. Going back keeps the place you were at, and so does a link with `keepPlace`.
export default function StartAtTop() {
  const { pathname, state } = useLocation()
  const how = useNavigationType()
  const lastPage = useRef(pathname)
  const keepPlace = how === 'POP' || Boolean(state?.keepPlace)

  // The browser looks for the #pricing of a link before the page is drawn, so it needs a second look.
  useLayoutEffect(() => {
    const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (visit?.type !== 'navigate') return
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  useLayoutEffect(() => {
    if (lastPage.current === pathname) return
    lastPage.current = pathname
    if (!keepPlace) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, keepPlace])

  return null
}
