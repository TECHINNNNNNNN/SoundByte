import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Spot } from '../../whereItLies/whereItLies'
import { layOn } from '../layOn/layOn'

type Part = RefObject<HTMLElement | null>

interface Parts {
  hold: Part
  lift: Part
  shadow: Part
  edge: Part
  paper: Part
}

// Quick out of your fingers, slow to come to rest. It stops turning a moment after it stops moving.
const UP = { duration: 600, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
const SETTLE = { duration: 750, easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)' }

// Brings a paper from its spot on the table to your hand. This is the only thing on the table that travels:
// a paper without a spot just fades in, and all of them fade away (see Paper.module.css).
export function usePickUp({ hold, lift, shadow, edge, paper }: Parts, findSpot: () => Spot | null) {
  const isUp = useRef(false)

  useLayoutEffect(() => {
    if (isUp.current) return // React does everything twice while you're developing
    isUp.current = true
    const spot = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : findSpot()
    if (!spot) return

    const { offsetWidth, offsetHeight, scrollTop } = hold.current!
    const { offsetTop, offsetLeft, offsetWidth: width, offsetHeight: height } = lift.current!
    const inHand = { middle: offsetLeft + width / 2, top: offsetTop - scrollTop, width, height }
    const { x, y, scale, cut } = layOn(spot, inHand, { width: offsetWidth, height: offsetHeight })

    hold.current!.animate({ translate: [`${x}px ${y}px`, 'none'], scale: [scale, 1] }, UP)
    hold.current!.animate({ rotate: [`${spot.angle}deg`, 'none'] }, SETTLE)
    hold.current!.animate({ opacity: [0, 1, 1], offset: [0, 0.08, 1] }, UP.duration) // Solid nearly at once
    // It unfolds from the length of the spot, the same way as it gets longer in useGrow
    edge.current!.animate({ transform: [`translateY(${-cut}px)`, 'none'] }, UP)
    paper.current!.animate({ transform: [`translateY(${cut}px)`, 'none'] }, UP)
    shadow.current!.animate({ transform: [`scaleY(${1 - cut / height})`, 'none'] }, UP)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it only comes up once
  }, [])
}
