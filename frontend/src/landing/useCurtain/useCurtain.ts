import { useEffect, useState, type RefObject } from 'react'
import { arrived } from './arrived/arrived'

const LONGEST_WAIT = 8000 // ms

// Tells when something can be shown: once its pictures in the window have loaded, so nobody sees them drop in one
// by one. If it isn't complete yet, it waits for that first.
export function useCurtain(ref: RefObject<HTMLElement | null>, isComplete = true) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!isComplete) return
    const inWindow = () =>
      [...(ref.current?.querySelectorAll('img') ?? [])].filter(
        (picture) => picture.getBoundingClientRect().top < window.innerHeight,
      )

    arrived(inWindow).then(() => setOpen(true))
    const enough = setTimeout(() => setOpen(true), LONGEST_WAIT)
    return () => clearTimeout(enough)
  }, [ref, isComplete])

  return open
}
