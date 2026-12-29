import { useEffect, useState, type RefObject } from 'react'
import { useCurtain } from '../../landing/useCurtain/useCurtain'
import { useFont } from '../useFont/useFont'

const PATIENCE = 3000 // ms

// When the table can be written on, and when it can be shown. It waits for its pictures and the shows, so nothing
// pops up one by one. If the shows take too long, it goes on without them.
export function useReady(pageRef: RefObject<HTMLElement | null>, hasShows: boolean) {
  const picturesIn = useCurtain(pageRef)
  const canWrite = useFont()
  const [waitedLong, setWaitedLong] = useState(false)

  useEffect(() => {
    const enough = setTimeout(() => setWaitedLong(true), PATIENCE)
    return () => clearTimeout(enough)
  }, [])

  return { canWrite, canShow: picturesIn && canWrite && (hasShows || waitedLong) }
}
