import { useCallback, useEffect, useRef, useState } from 'react'
import type { AxiosError } from '../../services/api'
import digestService, { type CreateDigestDto, type Digest } from '../../services/digest.service'
import { serverMessage } from '../../utils/serverMessage/serverMessage'
import { timeToLook } from '../../utils/timeToLook/timeToLook'
import { isSameShow } from '../isSameShow/isSameShow'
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
  const unanswered = useRef<{ id: string; show: CreateDigestDto } | null>(null) // The last order, if its answer got lost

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

  // When this is done, the new show is on the table. The answer can get lost on the way while the order did get there,
  // so without an answer, the table decides if it worked. If we can't see the table either, they'll press again, and
  // that sends the same id. Then the server knows it's the same order, and they don't get the show twice.
  const order = useCallback(
    async (show: CreateDigestDto) => {
      const isOnTable = (id: string) => lastSeen.current.some((seen) => seen.id === id)
      const last = unanswered.current
      const isAgain = last && isSameShow(last.show, show) && !isOnTable(last.id)
      const id = isAgain ? last.id : crypto.randomUUID()

      try {
        await digestService.createDigest(id, show)
        unanswered.current = null
        await look()
      } catch (error) {
        const status = (error as AxiosError).response?.status
        if (status && status < 500) throw error // A real no. After a 500 or a 502, the order can still be there
        unanswered.current = { id, show }
        await look()
        if (!isOnTable(id)) throw error
      }
    },
    [look],
  )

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
  return { shows, cantLoad, failed: isStillHere ? failed : null, look, order, makeOne, forgetFailed }
}
