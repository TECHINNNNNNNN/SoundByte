import { useCallback, useEffect, useRef, useState } from 'react'
import digestService, { type Digest } from '../../services/digest.service'
import { serverMessage } from '../../utils/serverMessage/serverMessage'
import { timeToLook } from '../../utils/timeToLook/timeToLook'
import { justFailed } from '../justFailed/justFailed'
import { dayAndTime } from '../when/when'

const EVERY = 5000 // ms

// Someone's shows, and what happens to them while the table is open
export function useShows(isLoggedIn: boolean) {
  const [shows, setShows] = useState<Digest[] | null>(null) // Null until we've had an answer
  const [cantLoad, setCantLoad] = useState(false)
  const [failed, setFailed] = useState<{ showId: string; reason: string } | null>(null)
  const lastSeen = useRef<Digest[]>([])
  const lastLook = useRef(0)
  const asked = useRef(new Set<string>()) // They pressed "Make one now", and that has its own messages

  const put = useCallback((latest: Digest[]) => {
    const show = latest.find((now) => {
      const before = lastSeen.current.find(({ id }) => id === now.id)
      return before && !asked.current.has(now.id) && justFailed(before, now)
    })
    if (show) {
      const next = dayAndTime(new Date(show.nextTryAt ?? show.nextGenerationAt!))
      setFailed({ showId: show.id, reason: `We couldn't make the last episode. Next try: ${next}.` })
    }
    lastSeen.current = latest
    lastLook.current = Date.now()
    setShows(latest)
    setCantLoad(false)
  }, [])

  const look = useCallback(async () => {
    try {
      put(await digestService.getDigests())
    } catch (error) {
      console.error('Failed to fetch the shows:', error)
      setCantLoad(true)
    }
  }, [put])

  useEffect(() => {
    if (isLoggedIn) look()
  }, [isLoggedIn, look])

  // See every 5 seconds if there may be news. The server is only asked when there is.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!shows || !timeToLook(shows, lastLook.current, Date.now())) return
      digestService.getDigests().then(put).catch(() => {}) // Tries again in 5 seconds
    }, EVERY)
    return () => clearInterval(timer)
  }, [shows, put])

  const makeOne = useCallback(
    async (showId: string) => {
      asked.current.add(showId)
      setFailed(null)
      const progress = { step: 1, secondsLeft: null }
      setShows((all) => all && all.map((show) => (show.id === showId ? { ...show, progress } : show)))

      let reason = ''
      try {
        const { emailed } = await digestService.generateDigest(showId)
        if (!emailed) reason = "Your episode is here, but we couldn't email it."
      } catch (error) {
        console.error('Failed to make an episode:', error)
        reason = serverMessage(error)
      }
      await look()
      asked.current.delete(showId)

      // The answer can get lost on the way while the server is still working on it
      const busy = lastSeen.current.some(({ id, progress }) => id === showId && progress)
      if (reason && !busy) setFailed({ showId, reason })
    },
    [look],
  )

  const forgetFailed = useCallback(() => setFailed(null), [])

  // They may have thrown the show away while its episode was being made
  const isStillHere = shows?.some(({ id }) => id === failed?.showId)
  return { shows, cantLoad, failed: isStillHere ? failed : null, look, makeOne, forgetFailed }
}
