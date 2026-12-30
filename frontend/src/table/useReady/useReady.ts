import { useEffect, useState, type RefObject } from 'react'
import { useCurtain } from '../../landing/useCurtain/useCurtain'
import { useFont } from '../useFont/useFont'

const PATIENCE = 3000 // ms

type Place = RefObject<HTMLElement | null>

// The table comes in two steps. The photo has nothing of anyone's on it, so it's there right away (`isOpen`).
// Everything on it waits for the login, the handwriting (`canWrite`), the shows and its pictures, and then comes
// all at once (`isLaid`). If the shows take too long, it goes on without them.
export function useReady(
  page: Place,
  things: Place,
  { isLoggedIn, hasShows }: { isLoggedIn: boolean; hasShows: boolean },
) {
  const hasFont = useFont()
  const [waitedLong, setWaitedLong] = useState(false)

  useEffect(() => {
    if (!isLoggedIn) return
    const enough = setTimeout(() => setWaitedLong(true), PATIENCE)
    return () => clearTimeout(enough)
  }, [isLoggedIn])

  const canWrite = hasFont && isLoggedIn
  const isOpen = useCurtain(page)
  const isLaid = useCurtain(things, canWrite && (hasShows || waitedLong))
  return { isOpen, canWrite, isLaid }
}
