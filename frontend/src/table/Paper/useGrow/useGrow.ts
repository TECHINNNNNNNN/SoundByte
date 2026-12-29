import { useLayoutEffect, type RefObject } from 'react'

const SOFTLY = { duration: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }

const movedDown = (element: Element) => new DOMMatrix(getComputedStyle(element).transform).m42

// A sheet of paper doesn't change its size. It only gets longer when the writing needs more room, and never in a jump.
// The paper has its new length at once, and what's new is uncovered: `edge` cuts it off at the bottom, and slides
// down while `paper` slides up inside it. Nothing has to be drawn again on the way.
export function useGrow(
  liftRef: RefObject<HTMLElement | null>,
  shadowRef: RefObject<HTMLElement | null>,
  edgeRef: RefObject<HTMLElement | null>,
  paperRef: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    const [lift, shadow, edge, paper] = [liftRef.current!, shadowRef.current!, edgeRef.current!, paperRef.current!]
    const measure = () => ({ top: lift.offsetTop, width: paper.offsetWidth, height: paper.offsetHeight })
    let before = measure()

    const observer = new ResizeObserver(() => {
      const now = measure()
      const more = now.height - before.height
      const isNewWindow = now.width !== before.width

      if (more > 0 && !isNewWindow && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const hidden = more - movedDown(edge) // With what's left of the last time
        const higher = before.top - now.top + movedDown(lift)
        lift.animate({ transform: [`translateY(${higher}px)`, 'none'] }, SOFTLY)
        edge.animate({ transform: [`translateY(${-hidden}px)`, 'none'] }, SOFTLY)
        paper.animate({ transform: [`translateY(${hidden}px)`, 'none'] }, SOFTLY)
        shadow.animate({ transform: [`scaleY(${1 - hidden / now.height})`, 'none'] }, SOFTLY)
      }

      // In a new window it starts over, because the writing takes another number of lines
      paper.style.minHeight = isNewWindow ? '' : `${now.height}px`
      before = now
    })
    observer.observe(paper)
    return () => observer.disconnect()
  }, [liftRef, shadowRef, edgeRef, paperRef])
}
