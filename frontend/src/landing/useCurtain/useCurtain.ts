import { useEffect, useState, type RefObject } from 'react'
import { arrived } from './arrived/arrived'

const LONGEST_WAIT = 8000 // ms

// Tells when the page can be shown: once the pictures in the window have loaded, so nobody sees them drop in one by one.
export function useCurtain(pageRef: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const inWindow = () =>
      [...(pageRef.current?.querySelectorAll('img') ?? [])].filter(
        (picture) => picture.getBoundingClientRect().top < window.innerHeight,
      )

    arrived(inWindow).then(() => setOpen(true))
    const enough = setTimeout(() => setOpen(true), LONGEST_WAIT)
    return () => clearTimeout(enough)
  }, [pageRef])

  return open
}
