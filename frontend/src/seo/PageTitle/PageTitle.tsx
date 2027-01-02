import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { titleOf } from '../titleOf/titleOf'

// Going to another page doesn't load a new file, so the browser tab has to be told.
export default function PageTitle() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = titleOf(pathname)
  }, [pathname])

  return null
}
