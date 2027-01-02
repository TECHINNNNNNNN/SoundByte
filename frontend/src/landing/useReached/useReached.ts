import { useEffect, useState } from 'react'

const A_MOMENT = 500 // ms
const MOST = 0.6

// Tells whether someone has got to a part of the page: most of it is in the window, or they're past it.
// Back above it, they haven't.
export function useReached(id: string) {
  const [hasReached, setHasReached] = useState(false)

  useEffect(() => {
    let moment: number
    const watcher = new IntersectionObserver(
      ([part]) => {
        clearTimeout(moment)
        if (part.intersectionRatio >= MOST) moment = window.setTimeout(() => setHasReached(true), A_MOMENT)
        else setHasReached(false)
      },
      // as if the window had no end at the top, so what they've scrolled past still counts
      { threshold: MOST, rootMargin: '999999px 0px 0px' },
    )
    watcher.observe(document.getElementById(id)!)
    return () => {
      clearTimeout(moment)
      watcher.disconnect()
    }
  }, [id])

  return hasReached
}
