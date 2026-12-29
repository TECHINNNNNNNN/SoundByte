import { useEffect, useState, type RefObject } from 'react'
import { useCurtain } from '../../landing/useCurtain/useCurtain'

const PATIENCE = 3000 // ms

// When the table can be written on, and when it can be shown. Handwriting is measured to see what fits,
// so it waits for its font. The table waits for its pictures and the shows, so nothing pops up one by one.
// If the font or the shows take too long, it goes on without them.
export function useReady(pageRef: RefObject<HTMLElement | null>, hasShows: boolean) {
  const picturesIn = useCurtain(pageRef)
  const [fontIn, setFontIn] = useState(false)
  const [waitedLong, setWaitedLong] = useState(false)

  useEffect(() => {
    const done = () => setFontIn(true)
    document.fonts.load('1em Charm', 'Aก').then(done, done)
    const enough = setTimeout(() => setWaitedLong(true), PATIENCE)
    return () => clearTimeout(enough)
  }, [])

  const canWrite = fontIn || waitedLong
  return { canWrite, canShow: picturesIn && canWrite && (hasShows || waitedLong) }
}
