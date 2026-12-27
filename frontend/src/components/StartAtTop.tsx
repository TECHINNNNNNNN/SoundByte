import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// A new page opens at its top. Going back keeps the place you were at.
export default function StartAtTop() {
  const { pathname } = useLocation()
  const how = useNavigationType()
  const lastPage = useRef(pathname)

  useLayoutEffect(() => {
    if (lastPage.current === pathname) return
    lastPage.current = pathname
    if (how !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, how])

  return null
}
