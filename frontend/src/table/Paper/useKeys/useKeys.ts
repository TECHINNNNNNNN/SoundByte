import { useEffect, type RefObject } from 'react'

const STOPS = 'a[href], button:not(:disabled), input:not(:disabled)'

// Escape puts the paper back, and Tab stays on the paper. Making the table `inert` would do that too, but then
// Safari draws the whole table again, and every paper comes up 0.15 seconds later.
export function useKeys(liftRef: RefObject<HTMLElement | null>, isUp: boolean, putBack: () => void) {
  useEffect(() => {
    if (!isUp) return

    const press = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return putBack()
      if (event.key !== 'Tab') return

      const lift = liftRef.current!
      const stops = [...lift.querySelectorAll<HTMLElement>(STOPS)]
      const [first, last] = [stops[0], stops[stops.length - 1]]
      const now = document.activeElement
      const leaves = event.shiftKey ? now === first || !stops.includes(now as HTMLElement) : now === last
      if (!leaves && lift.contains(now)) return
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
    }
    document.addEventListener('keydown', press)
    return () => document.removeEventListener('keydown', press)
  })
}
