import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { cleanPath } from '../cleanPath/cleanPath'
import { countForGoogle, forgetGoogle } from '../googleVisits/googleVisits'
import { useCookieAnswer } from '../useCookieAnswer/useCookieAnswer'
import { countForVercel } from '../vercelVisits/vercelVisits'

const IS_LIVE = import.meta.env.VITE_VERCEL_ENV === 'production'
const GOOGLE_ID = import.meta.env.VITE_GA_ID

// Counts every page that's opened: for Vercel always, and for Google only after a yes.
export default function Counter() {
  const { pathname } = useLocation()
  const answer = useCookieAnswer()

  useEffect(() => {
    if (IS_LIVE) countForVercel(cleanPath(pathname))
  }, [pathname])

  useEffect(() => {
    if (!GOOGLE_ID) return
    if (answer === 'yes') countForGoogle(GOOGLE_ID, cleanPath(pathname))
    else forgetGoogle(GOOGLE_ID)
  }, [answer, pathname])

  return null
}
